// The uploaded File stays in this tab. The same worker builds a scene when
// opening an original normally or while its upload is being validated.
const STALL_TIMEOUT_MS = 120000;
const MAX_TIMEOUT_MS = 900000;

export function startLocalModelScene(file) {
  const controller = new AbortController();
  const {signal} = controller;
  let worker, stallTimer, maxTimer, latest, listener;
  const result = (async () => {
    try {
      worker = new Worker('./vendor/model-worker.js', {type:'module'});
      return await new Promise((resolve, reject) => {
        const resetStall = () => {
          clearTimeout(stallTimer);
          stallTimer = setTimeout(() => reject(Error('Обработка модели остановилась. Попробуйте открыть модель ещё раз.')), STALL_TIMEOUT_MS);
        };
        signal.addEventListener('abort', () => reject(signal.reason), {once:true});
        maxTimer = setTimeout(() => reject(Error('Чтение заняло больше 15 минут. Попробуйте модель меньшего размера.')), MAX_TIMEOUT_MS);
        resetStall();
        worker.onmessage = ({data}) => {
          if (data.progress) {
            resetStall();
            latest = {label:data.progress, loaded:data.loaded, total:data.total, detail:data.total ? `${data.loaded} из ${data.total} объектов` : ''};
            listener?.(latest);
          } else if (data.error || !data.result) reject(Error(data.error || 'Не удалось прочитать модель.'));
          else resolve(data.result);
        };
        worker.onerror = worker.onmessageerror = () => reject(Error('Не удалось обработать модель в браузере.'));
        file.arrayBuffer().then(bytes => {
          if (worker && !signal.aborted) {
            resetStall();
            worker.postMessage({bytes, filename:file.name}, [bytes]);
          }
        }).catch(reject);
      });
    } finally {
      clearTimeout(stallTimer);
      clearTimeout(maxTimer);
      worker?.terminate();
      worker = null;
      listener = null;
    }
  })();
  // Upload validation can finish after a worker failure. The caller still gets
  // the original rejection when it consumes the task.
  result.catch(() => {});
  return {
    result,
    cancel: () => controller.abort(),
    onProgress(callback) {
      listener = callback;
      if (latest) callback(latest);
    },
  };
}
