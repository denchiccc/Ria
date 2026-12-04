export const MAX_NATIVE_NOTE_CHARS=65536;

// BAZIS stores live object notes in Params/ObjectNotes and project notes in
// ModelParams/Params/ObjectNotes. This is source text, never executable markup
// or an instruction to the viewer. Only the observed plain Unicode form is
// decoded here; other explicit forms retain a visible availability warning.
export function readNativeNotes(record){
  if(!record)return {};
  const value=record.value;
  if((value===null||value===undefined||value==='')&&!record.children?.length)return {};
  const unread=reason=>({hasNotes:true,notesIssue:reason});
  if(typeof value!=='string'||record.children?.length)return unread('Заметка БАЗИС присутствует, но её формат не прочитан.');
  if(value.length>MAX_NATIVE_NOTE_CHARS)return unread('Заметка БАЗИС превышает поддерживаемый объём текста.');
  if(/^\s*\{\\rtf(?:\d+)?\b/i.test(value)||/^\s*(?:<!doctype\s+html|<html\b)/i.test(value))return unread('Заметка БАЗИС присутствует в неподдерживаемом текстовом формате.');
  const notes=value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim();
  return notes?{hasNotes:true,notes}:{};
}
