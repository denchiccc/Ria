export function abortReason(signal) {
  return signal.reason ?? new DOMException('Запрос отменён.', 'AbortError');
}

// A route owns the parent signal. Each request also needs its own deadline.
export function createRequestAbort(parent) {
  const controller = new AbortController();
  const abort = reason => controller.abort(reason);
  const cancel = () => abort(abortReason(parent));
  if (parent?.aborted) cancel();
  else parent?.addEventListener('abort', cancel, {once: true});
  return {
    signal: controller.signal,
    abort,
    dispose() { parent?.removeEventListener('abort', cancel); },
  };
}

export async function withRequestTimeout(parent, milliseconds, operation) {
  if (parent?.aborted) throw abortReason(parent);
  const request = createRequestAbort(parent);
  let timeoutError;
  const timer = setTimeout(() => {
    if (request.signal.aborted) return;
    timeoutError = new DOMException('Время ожидания ответа истекло.', 'TimeoutError');
    request.abort(timeoutError);
  }, milliseconds);
  try {
    return await operation(request.signal);
  } catch (error) {
    // Some browsers reject fetch with AbortError even for an explicit timeout.
    if (timeoutError) throw timeoutError;
    if (parent?.aborted) throw abortReason(parent);
    throw error;
  } finally {
    clearTimeout(timer);
    request.dispose();
  }
}
