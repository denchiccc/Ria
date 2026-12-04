const finite=value=>Number.isFinite(value);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

// Labels belong to the overlay, not the 3D model. Keep their touch areas in two
// fixed outside gutters and order each column with its actual projected anchor.
// If all requested numbers cannot fit, the list still exposes every item; never
// pile extra labels on the model or on another number.
export function assemblyLabelLayout(items,{width,height,selected=null,mobile=width<=600,rightTopInset=0}={}){
  if(!finite(width)||!finite(height)||width<120||height<60)return {labels:[],omitted:items.length,gutter:0};
  const padding=10,hit=mobile?44:32,gap=mobile?2:4,pitch=hit+gap;
  const font=mobile?11:12,labelHeight=mobile?20:22;
  const valid=items.filter(item=>finite(item.x)&&finite(item.y)&&item.x>=0&&item.x<=width&&item.y>=0&&item.y<=height);
  const rightStart=Math.max(padding,rightTopInset);
  const capacityFrom=top=>Math.max(0,Math.floor((height-top-padding+gap)/pitch));
  const leftCapacity=capacityFrom(padding),rightCapacity=capacityFrom(rightStart);
  const priority=valid.slice().sort((a,b)=>(b.id===selected)-(a.id===selected)||(a.kind==='hardware')-(b.kind==='hardware')||a.order-b.order);
  const chosen=priority.slice(0,leftCapacity+rightCapacity),omitted=valid.length-chosen.length;
  const maxLabelWidth=Math.floor((width-padding*2-12)/2),maxCharacters=Math.floor((maxLabelWidth-12)/(font*.63));
  const labelText=item=>{
    const chars=Array.from(String(item.number));
    return chars.length>maxCharacters?chars.slice(0,maxCharacters-1).join('')+'…':chars.join('');
  };
  const labelWidth=text=>Math.max(28,Array.from(text).length*font*.63+12);
  const maxWidth=Math.max(28,...chosen.map(item=>labelWidth(labelText(item))));
  const cell=Math.max(hit,maxWidth),gutter=Math.ceil(cell+padding*2+10),left=padding+cell/2,right=width-left;
  const sorted=chosen.slice().sort((a,b)=>a.x-b.x||a.y-b.y||a.order-b.order);
  let split=0,best=Infinity;
  for(let count=Math.max(0,sorted.length-rightCapacity);count<=Math.min(leftCapacity,sorted.length);count++){
    const cost=sorted.reduce((sum,item,index)=>sum+Math.abs(item.x-(index<count?left:right)),0)+Math.abs(count-(sorted.length-count))*.01;
    if(cost<best){best=cost;split=count;}
  }
  const labels=[];
  for(const [side,list,cx]of [['left',sorted.slice(0,split),left],['right',sorted.slice(split),right]]){
    list.sort((a,b)=>a.y-b.y||a.x-b.x||a.order-b.order);
    const top=(side==='right'?rightStart:padding)+hit/2,bottom=height-padding-hit/2;
    const positions=list.map(item=>clamp(item.y,top,bottom));
    for(let i=1;i<positions.length;i++)positions[i]=Math.max(positions[i],positions[i-1]+pitch);
    if(positions.length&&positions.at(-1)>bottom){positions[positions.length-1]=bottom;for(let i=positions.length-2;i>=0;i--)positions[i]=Math.min(positions[i],positions[i+1]-pitch);}
    list.forEach((item,index)=>{
      const cy=positions[index],text=labelText(item),labelW=labelWidth(text);
      labels.push({...item,side,x:cx,y:cy,font,text,label:{x:cx-labelW/2,y:cy-labelHeight/2,w:labelW,h:labelHeight},hit:{x:cx-cell/2,y:cy-hit/2,w:cell,h:hit},anchor:[item.x,item.y],edge:[cx+(side==='left'?labelW/2:-labelW/2),cy]});
    });
  }
  return {labels,omitted,gutter};
}

// Clip the one selected item's exploded-placement guide. Projected original
// positions may be far outside the current camera after zooming or hiding parts.
export function clipAssemblyGuide(a,b,width,height,padding=8){
  if(![...a,...b,width,height,padding].every(finite)||width<=padding*2||height<=padding*2)return null;
  const dx=b[0]-a[0],dy=b[1]-a[1];let low=0,high=1;
  for(const [p,q]of [[-dx,a[0]-padding],[dx,width-padding-a[0]],[-dy,a[1]-padding],[dy,height-padding-a[1]]]){
    if(Math.abs(p)<1e-12){if(q<0)return null;continue;}
    const t=q/p;if(p<0)low=Math.max(low,t);else high=Math.min(high,t);if(low>high)return null;
  }
  const from=[a[0]+low*dx,a[1]+low*dy],to=[a[0]+high*dx,a[1]+high*dy];
  return Math.hypot(to[0]-from[0],to[1]-from[1])>=3?[from,to]:null;
}
