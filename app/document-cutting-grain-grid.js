import {rotateCuttingSide} from './document-cutting-orientation.js';

const EPS=1e-6;
const dimension={x:'width',y:'height'};
const sides=['left','bottom','right','top'];
const sizeFor=(row,axis)=>row[dimension[axis]];

export function validGrainGridCells(cells,partKeys){
  if(!Array.isArray(cells)||cells.length!==partKeys.length)return false;
  const keys=new Set(partKeys);
  return cells.every(cell=>cell&&Number.isFinite(cell.x)&&Number.isFinite(cell.y)
    &&[0,90,180,270].includes(cell.rotation)&&keys.delete(cell.partKey));
}

function slicingTree(members,kerf,axes=['y','x']){
  const tree={},pending=[{node:tree,members}];
  while(pending.length){
    const {node,members:rows}=pending.pop();
    if(rows.length===1){node.index=rows[0].index;continue;}
    let best=null;
    for(const axis of axes){
      const ordered=rows.slice().sort((a,b)=>a[axis]-b[axis]||a.index-b.index);
      let far=-Infinity;
      for(let split=1;split<ordered.length;split++){
        const preceding=ordered[split-1],next=ordered[split],balance=Math.max(split,ordered.length-split);
        far=Math.max(far,preceding[axis]+sizeFor(preceding,axis));
        if(next[axis]<far+kerf-EPS||best&&balance>=best.balance)continue;
        best={ordered,split,axis,at:far,balance};
      }
    }
    if(!best)return null;
    node.axis=best.axis;node.at=best.at;node.before={};node.after={};
    pending.push({node:node.after,members:best.ordered.slice(best.split)},
      {node:node.before,members:best.ordered.slice(0,best.split)});
  }
  return tree;
}

// Increase narrow design seams when needed by the blade or the added
// machining allowances. Equal model starts stay aligned across all rows.
function blankCoordinates(rows,axis,leadingSide,kerf){
  const dimensionName=dimension[axis];
  const byStart=rows.slice().sort((a,b)=>a.source[axis]-b.source[axis]||a.index-b.index);
  const sourceEnd=row=>row.source[axis]+row.source[dimensionName];
  const byEnd=rows.slice().sort((a,b)=>sourceEnd(a)-sourceEnd(b)||a.index-b.index);
  let cursor=0,previousEnd=-Infinity,shift=0;
  for(let start=0;start<byStart.length;){
    const sourceStart=byStart[start].source[axis],batch=[];
    while(start<byStart.length&&byStart[start].source[axis]<=sourceStart+EPS)batch.push(byStart[start++]);
    while(cursor<byEnd.length&&sourceEnd(byEnd[cursor])<=sourceStart+EPS){
      const row=byEnd[cursor++];
      previousEnd=Math.max(previousEnd,row[axis]+row[dimensionName]);
    }
    const leading=row=>sourceStart-row.offsets[leadingSide];
    shift=Math.max(shift,previousEnd+kerf-Math.min(...batch.map(leading)));
    for(const row of batch)row[axis]=leading(row)+shift;
  }
  const min=rows.reduce((value,row)=>Math.min(value,row[axis]),Infinity);
  for(const row of rows)row[axis]-=min;
}

export function compileGrainGrid(items,cells,axis,kerf,origin){
  const byKey=new Map(cells.map(cell=>[cell.partKey,cell]));
  const rows=items.map(({partKey,item},index)=>{
    const cell=byKey.get(partKey),rotation=cell.rotation,turned=rotation%180===90;
    const {sourceWidth,sourceHeight,offsets}=item.sizeAdjustment;
    return {item,index,rotation,width:turned?item.height:item.width,height:turned?item.width:item.height,
      source:{x:cell.x,y:cell.y,width:turned?sourceHeight:sourceWidth,height:turned?sourceWidth:sourceHeight,index},
      offsets:Object.fromEntries(sides.map(side=>[rotateCuttingSide(side,rotation),offsets[side]]))};
  });
  if(rows.some(row=>!Object.keys(dimension).every(axis=>sizeFor(row.source,axis)>EPS
    &&Number.isFinite(row.source[axis]+sizeFor(row.source,axis)))))return null;
  if(!slicingTree(rows.map(row=>row.source),0))return null;
  blankCoordinates(rows,'x','left',kerf);
  blankCoordinates(rows,'y','top',kerf);
  const width=rows.reduce((value,row)=>Math.max(value,row.x+row.width),0);
  const height=rows.reduce((value,row)=>Math.max(value,row.y+row.height),0);
  const variant=stockAxis=>{
    const turned=stockAxis!==axis,packWidth=turned?height:width,packHeight=turned?width:height;
    const members=rows.map(({item,index,rotation,x,y,width:partWidth,height:partHeight})=>{
      const rect=turned?{x:y,y:width-x-partWidth,width:partHeight,height:partWidth}
        :{x,y,width:partWidth,height:partHeight};
      if(origin==='top-right')rect.x=packWidth-rect.x-rect.width;
      return {...rect,item,index,rotation:(rotation+(turned?90:0))%360};
    });
    return {width:packWidth,height:packHeight,members,tree:slicingTree(members,kerf),alternateTree:slicingTree(members,kerf,['x','y'])};
  };
  const variants={x:variant('x'),y:variant('y')};
  return variants.x.tree&&variants.y.tree?variants:null;
}
