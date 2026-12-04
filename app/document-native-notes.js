import {documentLabel} from './document-locale.js';
import {documentNoteRecords,modelNoteOwnerLabel} from './model-note-records.js';
import {wrapDocumentText} from './document-pages.js';

// A separate readable sheet preserves every source note without shrinking an
// assembly sketch or writing warnings across a cutting pattern.
export function appendNativeNotePages(book,report,{module='all',width=842,height=595,section='basis-notes'}={}){
  const notes=documentNoteRecords(report,{module});if(!notes.length)return false;
  let page,y,left,right,bottom;
  const begin=continued=>{
    page=book.page(documentLabel('Заметки БАЗИС')+(continued?documentLabel(' · продолжение'):''),section,{width,height});
    page.nativeNotes=true;page.nativeNoteOwnerKeys=notes.map(n=>n.key);
    const content=page.content;left=content?.x??28;right=content?content.x+content.width:width-28;bottom=content?.bottom??height-42;y=Math.max(content?.y??78,72);
    book.rect(left,y,right-left,38,'#fff7df','#cdbd8b');book.text(documentLabel('В исходной модели есть заметки. Прочитайте их перед работой.'),left+8,y+16,9,true,'#51451e');
    book.text(documentLabel('Текст и принадлежность сохранены из БАЗИСа; размеры автоматически не изменяются.'),left+8,y+29,7,false,'#51451e');y+=56;
  };
  begin(false);
  for(const note of notes){
    const heading=wrapDocumentText(modelNoteOwnerLabel(note),right-left,10),text=wrapDocumentText(note.text||documentLabel('Текст заметки не прочитан. ')+(note.issue||documentLabel('Проверьте заметку в исходной модели.')),right-left-12,10);
    if(y+(heading.length+Math.min(3,text.length))*14+18>bottom)begin(true);
    for(const line of heading){if(y+14>bottom)begin(true);book.text(line,left,y,10,true,'#202824');y+=14;}
    for(const line of text){if(y+14>bottom){begin(true);book.text(documentLabel('Продолжение предыдущей заметки'),left,y,9,true,'#202824');y+=16;}book.text(line,left+12,y,10,false,'#202824');Object.assign(page.items.at(-1),{nativeNoteKey:note.key,nativeNoteSourceId:note.sourceId});y+=14;}
    y+=16;
  }
  return true;
}
