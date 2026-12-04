// Labels are plain names or drawing positions, never commands, URLs or GUIDs.
export function labelName(value) {
  if (typeof value !== 'string' || value.length > 512 || /[\u0000-\u0008\u000e-\u001f]/u.test(value)) return '';
  const name = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  if (!name || /^\{?[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}\}?$/iu.test(name) || /^(?:https?:\/\/|www\.)/iu.test(name)) return '';
  return name.toLocaleLowerCase('ru-RU');
}

const positionPrefix=/^(?:№|#|поз(?:иция)?[.\s:№#]+)\s*/u;

export function matchLabelNames(texts, parts) {
  const names = [...new Set(texts.map(labelName).filter(Boolean))];
  const positions = new Set(names.map(name => name.replace(positionPrefix, '').trim()).filter(Boolean));
  const positionMatches = parts.filter(part => positions.has(labelName(part.userData?.bazisPosition)));
  const matches = positionMatches.length ? positionMatches : parts.filter(part => names.includes(labelName(part.name)));
  return {status: matches.length ? 'matched' : names.length ? 'not-found' : 'ignored', matches, names};
}
