import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { Worker } from 'worker_threads';
import { packScene } from '../app/scene-binary.js';
import { SCENE_VERSION } from '../app/scene-format.js';

const [, , modelPath, modelId, revisionArg, outScenePath, outMetaPath, outThumbPath] = process.argv;
if (!modelPath || !modelId || !revisionArg || !outScenePath || !outMetaPath) {
  console.error('Usage: node build_scene.mjs <modelPath> <modelId> <revision> <outScenePath> <outMetaPath> [outThumbPath]');
  process.exit(2);
}

const revision = Number(revisionArg);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workerScriptPath = path.resolve(__dirname, '../app/vendor/model-worker.js');
const workerScript = fs.readFileSync(workerScriptPath, 'utf8');
const fileBytes = fs.readFileSync(modelPath);
const sourceSha256 = crypto.createHash('sha256').update(fileBytes).digest('hex');
const filename = path.basename(modelPath);

const report = (stage, progress) => {
  process.stdout.write(JSON.stringify({ stage, progress }) + '\n');
};

report('parse', 0);

const ab = fileBytes.buffer.slice(fileBytes.byteOffset, fileBytes.byteOffset + fileBytes.byteLength);
const workerCode = `
import { parentPort, workerData } from 'worker_threads';
const self = { postMessage: (m) => parentPort.postMessage(m), onmessage: null };
globalThis.self = self;
${workerScript}
self.onmessage({ data: { bytes: workerData.ab, filename: workerData.filename } });
`;

const worker = new Worker(workerCode, { eval: true, workerData: { ab, filename }, transferList: [ab] });

worker.on('message', (msg) => {
  if (msg.progress) {
    if (Number.isFinite(msg.loaded) && Number.isFinite(msg.total) && msg.total > 0) {
      report('geometry', Math.min(99, Math.floor((msg.loaded / msg.total) * 100)));
    } else if (String(msg.progress).includes('Подготавливаем')) {
      report('pack', 0);
    } else {
      report('parse', 0);
    }
    return;
  }

  if (msg.error || !msg.result) {
    console.error(msg.error || 'Failed to build scene');
    process.exit(1);
  }

  try {
    const data = msg.result;
    let hasThumbnail = false;
    if (outThumbPath && data.thumbnail && data.thumbnail.length > 0) {
      const thumbBuf = Buffer.from(data.thumbnail);
      const thumbTmp = outThumbPath + '.tmp';
      fs.writeFileSync(thumbTmp, thumbBuf);
      fs.renameSync(thumbTmp, outThumbPath);
      hasThumbnail = true;
    }

    report('pack', 50);
    const packed = packScene({
      sceneVersion: SCENE_VERSION,
      modelId,
      revision,
      sourceSha256,
      withoutDrawings: false,
      data,
    });

    report('write', 90);
    const sceneTmp = outScenePath + '.tmp';
    fs.writeFileSync(sceneTmp, packed);
    fs.renameSync(sceneTmp, outScenePath);

    const meta = {
      modelId,
      revision,
      sceneVersion: SCENE_VERSION,
      sourceSha256,
      withoutDrawings: false,
      hasThumbnail,
      materialNames: Array.isArray(data.materialNames) ? data.materialNames : [],
      stats: data.stats || null,
      bytes: packed.byteLength,
      builtAt: new Date().toISOString(),
    };
    const metaTmp = outMetaPath + '.tmp';
    fs.writeFileSync(metaTmp, JSON.stringify(meta, null, 2));
    fs.renameSync(metaTmp, outMetaPath);

    report('done', 100);
    process.exit(0);
  } catch (err) {
    console.error(err?.message || String(err));
    process.exit(1);
  }
});

worker.on('error', (err) => {
  console.error(err?.message || String(err));
  process.exit(1);
});
