// Reserve four white modules on every side in both the preview and the PDF.
export function appendLabelQr(items,{modules,size},x,y,width){
  const moduleWidth=width/(size+8);
  const startX=x+moduleWidth*4,startY=y+moduleWidth*4;
  for(let row=0;row<size;row++){
    for(let column=0;column<size;){
      if(!modules[row*size+column]){column++;continue;}
      const first=column;
      while(column<size&&modules[row*size+column])column++;
      items.push({kind:'rect',x:startX+first*moduleWidth,y:startY+row*moduleWidth,w:(column-first)*moduleWidth,h:moduleWidth,fill:'#000000',stroke:'none'});
    }
  }
}

export function checkLabelQrSize(symbol,width){
  if(width/(symbol.size+8)<3*72/203){
    throw Error('QR не помещается на этикетке с читаемым размером. Увеличьте ширину или высоту этикетки.');
  }
}

// Both dimensions describe the printable label itself, without any roll gap.
export function appendCenteredLabelQr(items,symbol,width,height){
  const side=Math.min(width,height)-2*2.3*72/25.4;
  checkLabelQrSize(symbol,side);
  appendLabelQr(items,symbol,(width-side)/2,(height-side)/2,side);
}
