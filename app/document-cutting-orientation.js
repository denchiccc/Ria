const sides=['left','bottom','right','top'];

export const crossGrainAxis=axis=>axis==='x'?'y':axis==='y'?'x':axis;

// Existing maps without an explicit origin used the right edge as their datum.
export const cuttingOriginOnRight=origin=>origin!=='top-left';
export const cuttingTopX=(origin,length,x,width=0)=>cuttingOriginOnRight(origin)?length-x-width:x;
export const cuttingCutSides=(origin,axis)=>axis==='y'?['сверху','снизу']:cuttingOriginOnRight(origin)?['справа','слева']:['слева','справа'];

export function rotateCuttingPoint([x,y],width,height,rotation){
  switch(rotation){
    case 90:return [height-y,x];
    case 180:return [width-x,height-y];
    case 270:return [y,width-x];
    default:return [x,y];
  }
}

export function rotateCuttingSide(side,rotation){
  const index=sides.indexOf(side);
  return index<0?side:sides[(index+rotation/90)%sides.length];
}

export function rotatedCuttingOffset({left,bottom,right,top},rotation){
  switch(rotation){
    case 90:return [top,left];
    case 180:return [right,top];
    case 270:return [bottom,right];
    default:return [left,bottom];
  }
}
