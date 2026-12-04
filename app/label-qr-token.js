const prefix = 'MV1:';
const partKeyPattern = /^\d+(?:\.\d+)*$/;

export function labelQrSourceTag(sourceSha256) {
  return typeof sourceSha256 === 'string' && /^[0-9a-f]{64}$/i.test(sourceSha256)
    ? sourceSha256.slice(0, 24).toLowerCase()
    : null;
}

export function isLabelQrToken(text) {
  return typeof text === 'string' && text.startsWith(prefix);
}

export function encodeLabelQrToken(sourceSha256, node) {
  const sourceTag = labelQrSourceTag(sourceSha256);
  const partKey = node?.userData?.analysisKey;
  if (!sourceTag || typeof partKey !== 'string' || partKey.length > 768 || !partKeyPattern.test(partKey)) {
    throw new Error('Не удалось определить позицию детали в исходной модели.');
  }
  return prefix + sourceTag + ':' + partKey;
}

export function parseLabelQrToken(text) {
  if (!isLabelQrToken(text) || text.length > prefix.length + 25 + 768) return null;
  const fields = text.slice(prefix.length).split(':');
  if (fields.length !== 2) return null;
  const [sourceTag, partKey] = fields;
  if (!/^[0-9a-f]{24}$/.test(sourceTag) || !partKeyPattern.test(partKey)) return null;
  return {sourceTag, partKey};
}
