import {documentLabel} from './document-locale.js';
import {schedule} from './document-production-assembly-layout.js';
import {mm} from './drawing-svg.js';

const fittingNames={eccentric:'Эксцентрик',pin:'Полкодержатель',dowel:'Шкант',bracket:'Уголок',confirmat:'Евровинт',tie:'Стяжка',
  'hinge-height':'Петля','runner-height':'Напр.'};
const compare=(a,b)=>a.localeCompare(b,'ru',{numeric:true});
const column=(key,label,max)=>({key,label:documentLabel(label),max});

// X is measured across the mounted panel as seen in the module front view.
// Face B still means the original drill side of the part, even when the
// joiner turns the panel over on the bench.
export function assemblyMountingSchedules(entries){
  const operations=new Map(),faces=new Map();
  let showSetback=false;
  for(const entry of entries){
    const {bore,mountPosition,drillPosition}=entry;
    if(!bore||!mountPosition||!drillPosition||!['A','B'].includes(bore.side)||!(bore.diameter>0&&bore.depth>0))continue;
    const kind=fittingNames[entry.fittingType]??fittingNames[entry.kind];
    if(!kind)continue;
    const size=mm(bore.diameter)+' × '+mm(bore.depth)+(bore.through?' '+documentLabel('насквозь'):'');
    const cells=[String(mountPosition),String(drillPosition),bore.side,documentLabel(kind),size];
    const face=entry.kind==='face-joint';
    let station=bore.label||'';
    if(face){
      const x=entry.b?.x-entry.leftBase?.x,y=entry.b?.y-entry.bottomBase?.y;
      if(!Number.isFinite(x+y))continue;
      cells.push(mm(x));
      station=mm(y)+(station?' ('+station+')':'');
    }else{
      const setback=entry.edgeSetback;
      const valid=Number.isFinite(setback?.value)&&setback.value>=0&&['bottom','top'].includes(setback.edge);
      cells.push(valid?mm(setback.value)+(setback.edge==='top'?' ↓':' ↑'):'');
      if(valid&&setback.value>=.005)showSetback=true;
    }
    const key=JSON.stringify(cells),groups=face?faces:operations;
    if(!groups.has(key))groups.set(key,{cells,stations:new Set()});
    groups.get(key).stations.add(station);
  }
  function table(groups,kind,title,lastColumns){
    const rows=[...groups.values()].sort((a,b)=>compare(a.cells[1],b.cells[1])||compare(a.cells[0],b.cells[0])||
      compare(a.cells.slice(2).join('/'),b.cells.slice(2).join('/'))).map(({cells,stations})=>({
        cells:[...cells,[...stations].filter(Boolean).sort(compare).join(', ')||'—']
      }));
    return schedule(documentLabel(title),kind,[
      column('mounted','Крепим поз.'),column('panel','Сверлим поз.'),column('face','Сторона'),column('fitting','Крепёж'),
      column('drill','Ø × глубина, мм'),...lastColumns
    ],rows,30);
  }
  const tables=[];
  if(operations.size){
    const extra=[];
    if(showSetback)extra.push(column('setback','До края детали, мм'));
    else for(const row of operations.values())row.cells.pop();
    extra.push(column('holes','Отверстия на чертеже детали',125));
    tables.push(table(operations,'production-mounting-bores','Монтажные отверстия',extra));
  }
  if(faces.size)tables.push(table(faces,'production-face-joints','Присадка в пласти. Координаты от краёв сверлимой детали на виде спереди',[
    column('x','X от левого края, мм'),column('y','Y от низа, мм (отверстие)',155)
  ]));
  return tables;
}
