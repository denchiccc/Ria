import {abortReason,createRequestAbort} from './request-abort.js';
import {SCENE_VERSION} from './scene-format.js';
import {unpackScene} from './scene-binary.js';
import {readModelResponse} from './download-progress.js';

const sceneError=(message,status=503)=>Object.assign(Error(message),{status});
const largeModelBytes = 12 * 1024 ** 2;
const complexModelObjects = 2000;
const complexModelHoles = 500;
const complexModelParametricFittings = 250;
const downloadTimeoutMs = 60000;
const unavailable = 'Подготовленный 3D-просмотр временно недоступен. Попробуйте позже.';

const stageLabels = new Map([
  ['parse', 'Сервер читает данные модели…'],
  ['geometry', 'Строим геометрию модели…'],
  ['pack', 'Собираем данные 3D-сцены…'],
  ['compress', 'Сжимаем 3D-сцену…'],
  ['write', 'Сохраняем 3D-сцену…'],
]);

export function sceneWaitProgress(phase, elapsedSeconds, stage, geometryPercent) {
  const minutes = Math.floor(elapsedSeconds / 60), seconds = elapsedSeconds % 60;
  return {
    label: phase === 'queued' ? 'Модель в очереди на подготовку…' : (stageLabels.get(stage) || 'Сервер подготавливает 3D-сцену…'),
    detail: 'Время ожидания ' + (minutes ? minutes + ' мин ' : '') + seconds + ' с',
    ...(stage === 'geometry' && geometryPercent !== undefined ? {loaded: geometryPercent, total: 100} : {}),
  };
}

function waitForScene(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(abortReason(signal));
    const abort = () => { clearTimeout(timer); reject(abortReason(signal)); };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, ms);
    signal.addEventListener('abort', abort, { once: true });
  });
}

export async function loadPreparedScene(base, model, signal, onProgress, {
  timeoutMs,
  pollMs = 800,
  idleMs = 30000,
  queuedFallbackMs,
  serverOnly = false,
  onPreparing,
  onPreview,
} = {}) {
  const withoutDrawings = model.canCreateDrawings === false;
  const required = serverOnly || withoutDrawings || model.canDownload === false;
  // Drilling the panels and building parametric fittings can dominate scene
  // preparation even when both the compressed file and the object tree are small.
  const stats = model.stats;
  const expensiveGeometry = stats?.holes >= complexModelHoles || stats?.parametricHardware >= complexModelParametricFittings;
  const complex = stats?.objects >= complexModelObjects || expensiveGeometry;
  const waitForPreparation = required || complex || model.bytes >= largeModelBytes;
  let requestPreview = waitForPreparation && typeof onPreview === 'function';
  const preparationTimeoutMs = timeoutMs ?? (required ? 900000 : complex ? 300000 : downloadTimeoutMs);
  const request = createRequestAbort(signal);
  const requestSignal = request.signal;
  const abortOnTimeout = () => request.abort();
  let timer = setTimeout(abortOnTimeout, preparationTimeoutMs);
  let idleTimer, preparationTick, stalled = false;
  const resetIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      stalled = true;
      abortOnTimeout();
    }, idleMs);
  };
  try {
    let phase, stage, geometryPercent, waitingSince, queuedSince;
    const reportWait = () => onPreparing?.(phase, Math.floor((performance.now() - waitingSince) / 1000), stage, geometryPercent);
    for (;;) {
      resetIdle();
      const response = await fetch(base + '/scene', {
        cache: 'no-cache', signal: requestSignal,
        headers: { 'X-Model-Revision': String(model.revision), ...(requestPreview ? {'X-Scene-Preview':'1'} : {}) },
      });
      if (response.status === 409) throw sceneError('Модель обновлена. Повторите загрузку.', 409);
      if (response.status === 401 || response.status === 403) throw sceneError('Доступ к модели закрыт. Войдите снова.', response.status);
      if (response.status === 404) throw sceneError('Модель не найдена или доступ закрыт.', 404);
      if (response.status === 202 && waitForPreparation) {
        const nextPhase = response.headers.get('X-Scene-Phase') || 'preparing';
        const nextStage = nextPhase === 'building' ? response.headers.get('X-Scene-Stage') : null;
        const rawPercent = response.headers.get('X-Scene-Progress');
        const nextPercent = nextStage === 'geometry' && /^(?:100|[1-9]?\d)$/.test(rawPercent) ? Number(rawPercent) : undefined;
        if (waitingSince === undefined) {
          waitingSince = performance.now();
          if (onPreparing) preparationTick = setInterval(reportWait, 1000);
        }
        if (phase !== nextPhase || stage !== nextStage || geometryPercent !== nextPercent) {
          if (phase !== nextPhase) queuedSince = nextPhase === 'queued' ? performance.now() : undefined;
          phase = nextPhase;
          stage = nextStage;
          geometryPercent = nextPercent;
          reportWait();
        }
        if(requestPreview && response.headers.get('X-Scene-Preview')==='1'){
          const data=await response.json().catch(()=>null);
          if(data?.modelId===model.id && data.revision===model.revision && data.withoutDrawings===withoutDrawings && data.preview && !requestSignal.aborted){
            requestPreview=false;
            void Promise.resolve().then(()=>{if(!requestSignal.aborted)return onPreview(data.preview);}).catch(()=>{});
          }
        }else await response.body?.cancel();
        clearTimeout(idleTimer);
        const remainingQueueMs = !required && !expensiveGeometry && queuedFallbackMs !== undefined && queuedSince !== undefined
          ? queuedFallbackMs - (performance.now() - queuedSince)
          : Infinity;
        if (remainingQueueMs <= 0) return null;
        await waitForScene(Math.min(pollMs, remainingQueueMs), requestSignal);
        continue;
      }
      clearInterval(preparationTick);
      if (response.status !== 200) {
        if (!required) return null;
        const result = await response.json().catch(() => null);
        throw sceneError(result?.error || unavailable, response.status >= 400 ? response.status : 503);
      }
      if (waitingSince !== undefined && !required) {
        // A large original is especially costly on connections that also need
        // time to receive the scene after its preparation has finished.
        clearTimeout(timer);
        timer = setTimeout(abortOnTimeout, timeoutMs ?? downloadTimeoutMs);
      }
      const payload = unpackScene(await readModelResponse(response, {
        scene: true, maxBytes: 256 * 1024 ** 2,
        onProgress: event => { resetIdle(); onProgress?.(event); },
      }));
      if (payload.sceneVersion !== SCENE_VERSION || payload.modelId !== model.id || payload.revision !== model.revision ||
        !payload.data?.scene?.object || !payload.data?.rendered || !/^[a-f0-9]{64}$/.test(payload.sourceSha256)) {
        if (required) throw sceneError('Подготовленный 3D-просмотр не удалось прочитать. Обновите страницу немного позже.', 502);
        return null;
      }
      if ((payload.withoutDrawings === true) !== withoutDrawings) {
        throw sceneError('Настройки доступа изменились. Повторите загрузку.', 409);
      }
      if (Array.isArray(payload.data.thumbnail)) payload.data.thumbnail = new Uint8Array(payload.data.thumbnail);
      return { ...payload.data, sourceSha256: payload.sourceSha256 };
    }
  } catch (error) {
    if (signal?.aborted) throw abortReason(signal);
    if (error.status) throw error;
    if (required && stalled) throw sceneError('Сервер перестал передавать 3D-сцену. Проверьте соединение и откройте модель ещё раз.');
    if (required) throw sceneError(requestSignal.aborted
      ? 'Подготовка 3D-просмотра заняла слишком долго. Попробуйте открыть модель ещё раз.'
      : unavailable);
    return null;
  } finally {
    clearInterval(preparationTick);
    clearTimeout(timer);
    clearTimeout(idleTimer);
    request.dispose();
  }
}
