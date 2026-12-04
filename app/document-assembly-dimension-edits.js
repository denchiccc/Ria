import {mm} from './drawing-svg.js';
import {dimensionLabelWidth} from './document-dimension-layout.js';
import {assemblyViewToPage} from './document-assembly-snap.js';
export {registerAssemblyDimensionView,dimensionEditScope,assemblyPageToView,assemblyViewToPage,pointInAssemblyRect,snapAssemblyPoint} from './document-assembly-snap.js';

const point=p=>Array.isArray(p)&&[2,3].includes(p.length)&&p.every(Number.isFinite);
export const manualDimensionGroupId=item=>JSON.stringify([item.view,JSON.stringify(['manual',item.id])]);
export const dimensionGroupId=item=>item.dimensionKey?JSON.stringify([item.dimensionView,item.dimensionKey]):null;
export function manualAssemblyDimension(view,dimension){
  const {a,b,rail,axis,id}=dimension;
  const du=axis==='y'?0:b[0]-a[0],dv=axis==='x'?0:b[1]-a[1];
  const planar=Math.hypot(du,dv);
  if(planar<.01)return [];
  const value=view.spatial?Math.hypot(du,dv,b[2]-a[2]):planar;
  if(!Number.isFinite(value))return [];
  const u=[du/planar,dv/planar],n=[-u[1],u[0]],offset=(rail[0]-a[0])*n[0]+(rail[1]-a[1])*n[1];
  const start=[a[0]+n[0]*offset,a[1]+n[1]*offset],end=[start[0]+du,start[1]+dv];
  const marks=[start,end].map(point=>assemblyViewToPage(view,point)),anchors=[a,b].map(point=>assemblyViewToPage(view,point));
  const tag={dimensionKey:JSON.stringify(['manual',id]),dimensionView:view.id,dimensionSource:'manual'};
  const line=([x1,y1],[x2,y2],role)=>({kind:'line',x1,y1,x2,y2,role,width:.5,color:'#222222',...tag});
  const items=[line(...marks,'dimension')];
  for(const [i,point] of marks.entries()){
    const outward=Math.sign(offset)||1,extension=[point[0]+n[0]*outward*2,point[1]+n[1]*outward*2];
    items.push(line(anchors[i],extension,'extension'),
      line([point[0]-1.7,point[1]+1.7],[point[0]+1.7,point[1]-1.7],'tick'));
  }
  const text=mm(value),size=Math.min(14,Math.max(5,view.fontSize??8)),width=dimensionLabelWidth(text,size);
  const x=(marks[0][0]+marks[1][0])/2,y=(marks[0][1]+marks[1][1])/2;
  items.push({kind:'text',text,x:axis==='y'?x-3:x-width/2,y:axis==='y'?y+width/2:y-3,
    ...(axis==='y'?{angle:90}:{}),size,bold:false,color:'#222222',...tag});
  return items;
}

export function applyAssemblyDimensionEdits(page,items,edits){
  const hidden=new Set(edits?.hidden??[]),views=new Map((page.assemblyEditViews??[]).map(view=>[view.id,view]));
  return items.filter(item=>!hidden.has(dimensionGroupId(item))).concat((edits?.added??[]).flatMap(dimension=>{
    const view=views.get(dimension.view);
    if(!view||!point(dimension.a)||!point(dimension.b)||!point(dimension.rail)||!(view.spatial?dimension.axis==='linear':['x','y','linear'].includes(dimension.axis)))return [];
    return manualAssemblyDimension(view,dimension);
  }));
}
