import {documentLabel} from './document-locale.js';
import {collectGolaCuts} from './document-production-kinds.js';
import {supplementTable} from './document-supplement-pages.js';
import {mm} from './drawing-svg.js';

export function appendGolaPages(book,report,{module='all'}={}){
  const rows=collectGolaCuts(report,{module});if(!rows.length)return rows;
  const start=(continued=false)=>book.page(documentLabel('Gola · ведомость отрезков')+(continued?documentLabel(' · продолжение'):''),'gola-cuts',{width:842,height:595});
  const page=start(),y=page.content?.y||78;
  book.text(documentLabel('Отрезки по исходной модели. Количество на одно изделие; длины в мм.'),28,y+10,8.5);
  supplementTable(book,[documentLabel('Поз. деталей'),documentLabel('Профиль / материал'),documentLabel('Длина, мм'),documentLabel('Кол.'),documentLabel('Модули')],[80,430,100,55,100],rows.map(row=>[row.numbers.join(', '),row.name+(row.warnings.length?' · '+row.warnings.join(' '):''),mm(row.length),String(row.quantity),row.modules.join(', ')||'—']),{y:y+28,newPage:()=>start(true),fontSize:9.5});
  return rows;
}
