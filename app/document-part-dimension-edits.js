import {assemblyPageToView} from './document-assembly-snap.js';
import {documentLabel} from './document-locale.js';

export function tagPartDimension(book,start,view,key){
  const dimensionKey=JSON.stringify(['part',key]);
  const dimensionLabelContext=[key[0],view].filter(Boolean).join(' · ');
  for(const item of book.current.items.slice(start))Object.assign(item,{dimensionKey,dimensionView:view,dimensionLabelContext});
}

export function registerPartDimensionEdits(page,fileId){
  if(page.dimensionEditScope||!page.partViews?.length)return;
  const views=[];
  for(const [index,data] of page.partViews.entries()){
    const {box,scale,sourceToPage,side}=data;
    if(!box||!Number.isFinite(scale)||scale<=0)continue;
    const image={x:box.left,y:box.top,w:box.right-box.left,h:box.bottom-box.top};
    const area=data.snapArea??(page.content?{x:page.content.x,y:page.content.y,w:page.content.width,h:page.content.height}:image);
    const view={id:'part:'+index,area,image,origin:sourceToPage?.origin??data.datum??[box.left,box.top],scale,fontSize:7,
      label:[data.partNumber,side&&documentLabel(['A','B'].includes(side)?'Пласть ':'Торец ')+side].filter(Boolean).join(' · '),segments:[],snaps:[]};
    const project=sourceToPage?([u,v])=>sourceToPage.origin.map((origin,axis)=>origin+u*sourceToPage.u[axis]+v*sourceToPage.v[axis]):null;
    const sourcePaths=data.snapSourcePaths??data.sourceOutline?.map(points=>({points,closed:['A','B'].includes(side)||points.length>2}))??[];
    const paths=data.snapPaths??(project?sourcePaths.map(({points,closed})=>({points:points.map(project),closed})):[]);
    const local=point=>assemblyPageToView(view,point);
    for(const {points,closed} of paths){
      const chain=points.map(local);
      for(let i=1;i<chain.length;i++)view.segments.push([chain[i-1],chain[i]]);
      if(closed&&chain.length>=3)view.segments.push([chain.at(-1),chain[0]]);
    }
    const holes=data.snapHoles??(page.machiningProjections??[]).filter(op=>op.kind==='circle'&&op.side===side&&
      (!data.partNumber||op.partNumber===data.partNumber)&&op.center?.[0]>=box.left-.01&&op.center[0]<=box.right+.01&&
      op.center[1]>=box.top-.01&&op.center[1]<=box.bottom+.01).map(op=>op.center);
    view.snaps.push({point:local([(box.left+box.right)/2,(box.top+box.bottom)/2]),kind:'panel-center'});
    for(const center of holes)view.snaps.push({point:local(center),kind:'hole-center'});
    for(const center of data.snapHardware??(data.frame?(page.hingeCenters??[]).map(hinge=>hinge.center):[]))
      if(center)view.snaps.push({point:local(center),kind:'hardware-center'});
    views.push(view);
  }
  if(!views.length)return;
  page.dimensionEditScope='part:'+JSON.stringify([fileId,page.section,page.partNumbers??page.partNumber,page.title,
    page.partViews.map(view=>[view.partNumber,view.side,view.rotation,view.viewMode,view.manualTargets?.map(target=>target.number)])]);
  page.assemblyEditViews=views;
}
