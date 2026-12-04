import {documentLabel} from './document-locale.js';
import {cuttingGrooveLegendRows,drawCuttingGrooveLegend} from './document-cutting-groove-labels.js';
import {mm} from './drawing-svg.js';

function keyRanges(values){
  const groups=new Map(),result=[];
  for(const value of values){const match=/^(\D+)(\d+)$/u.exec(String(value));if(!match)continue;const [,prefix,n]=match;if(!groups.has(prefix))groups.set(prefix,new Set());groups.get(prefix).add(Number(n));}
  for(const [prefix,values]of groups){const numbers=[...values].sort((a,b)=>a-b);
    for(let i=0;i<numbers.length;i++){let end=i;while(numbers[end+1]===numbers[end]+1)end++;result.push(end>i?prefix+numbers[i]+'–'+prefix+numbers[end]:prefix+numbers[i]);i=end;}}
  return result.join(', ');
}
// Equal parameter sets share one readable explanation; the unique map keys
// still address every physical occurrence and source operation independently.
export function compactCuttingGrooveLegend(legend){
  const groups=new Map();
  for(const row of legend||[]){
    if(row.mode==='unplaced')continue;
    const description=row.text.slice(row.key.length+3),key=JSON.stringify([row.width,row.widthKind,row.widthKind==='profile-bounds'?row.length:null,row.depth,row.edgeOffsets,description]);
    if(!groups.has(key))groups.set(key,{...row,description,keys:[],sourceOperations:[]});
    const group=groups.get(key);group.keys.push(row.key);group.sourceOperations.push({key:row.key,partNumber:row.partNumber,partOccurrence:row.partOccurrence,sourceOperationId:row.sourceOperationId,edgeOffsets:row.edgeOffsets});
  }
  return [...groups.values()].map(row=>({...row,legendText:keyRanges(row.keys)+' · '+row.description}));
}

/** Optional free space is used first. Continuations retain the original map's
 * physical sheet number; neither the map nor its dimensions are shrunk. */
export function appendCuttingGrooveNotes(book,layout,{x=28,y=80,w=786,bottom=540,newPage,title=documentLabel('Обработки на карте раскроя')}={}){
  const legend=compactCuttingGrooveLegend(layout.legend),missing=layout.unplaced||[];
  if(!legend.length&&!missing.length)return y;
  const current=book.current,area=book.area;let cursor=y,started=false;
  const begin=()=>{
    if(newPage){const region=newPage();({x,y:cursor,w,bottom}=region);}
    else{const page=book.page(title,'cutting-grooves',{width:current.width||842,height:current.height||595});const region=page.content||{x:28,y:78,width:(page.width||842)-56,bottom:(page.height||595)-50};x=region.x;cursor=region.y+12;w=region.width;bottom=region.bottom;}
    book.current.cuttingGrooveNotes=true;started=false;
  };
  const hasCutouts=[...legend,...missing].some(row=>row.machiningKind==='cutout');
  const heading=()=>{
    if(started)return;
    book.current.cuttingGrooveNotes=true;
    book.text(hasCutouts?documentLabel('Пазы и вырезы · размеры и отступы'):documentLabel('Пазы · ширина, глубина и отступы'),x,cursor+9,8,true,'#333333');
    book.text(documentLabel('Отступы — от края заготовки на карте до ближайшей границы ')+(hasCutouts?documentLabel('обработки.'):documentLabel('паза.')),x,cursor+21,7.5,false,'#444444');
    cursor+=29;started=true;
  };
  const fit=height=>{if(cursor+height+(started?0:29)>bottom)begin();heading();};
  const printRow=row=>{
    const lines=cuttingGrooveLegendRows([row],{x,y:0,w,fontSize:7.5,lineHeight:10}).rows[0].lines;
    // Long names can continue across pages at the original font size.
    for(const line of lines){
      fit(10);
      drawCuttingGrooveLegend(book,[{...row,legendText:line}],{x,y:cursor,w,fontSize:7.5,lineHeight:10});cursor+=10;
    }
    cursor+=5;
  };
  const unplacedRows=missing.map(row=>{
    const part=[row.partNumber?'№'+row.partNumber:'',row.partName,row.blankWidth&&row.blankHeight?documentLabel('На карте: ширина ')+mm(row.blankWidth)+documentLabel(' мм · высота ')+mm(row.blankHeight)+documentLabel(' мм'):'',row.locationText].filter(Boolean).join(' · ');
    return {...row,legendText:row.text+' · '+part};
  });
  const rows=[...legend,...unplacedRows].sort((a,b)=>Number(a.key.slice(1))-Number(b.key.slice(1)));
  rows.forEach(printRow);
  book.current=current;book.area=area;return cursor;
}
