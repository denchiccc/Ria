// Small local thumbnails, with bounded decoding concurrency and no uploads.
export class ImagePreviews {
  constructor(){this.urls=new Map();this.jobs=[];this.active=0;this.epoch=0;}
  clear(){this.epoch++;for(const value of this.urls.values()) if(typeof value==='string')URL.revokeObjectURL(value);this.urls.clear();for(const job of this.jobs)job.resolve(null);this.jobs=[];}
  async set(img,file){
    if(!file)return;const epoch=this.epoch;
    if(!this.urls.has(file))this.urls.set(file,new Promise(resolve=>{this.jobs.push({file,resolve,epoch});this.pump();}));
    const value=await this.urls.get(file);if(value && epoch===this.epoch)img.src=value;
  }
  pump(){
    while(this.active<2 && this.jobs.length){
      const job=this.jobs.shift();this.active++;
      (async()=>{let bitmap;try{
        bitmap=await createImageBitmap(job.file,{resizeWidth:160,resizeQuality:'low'});
        const scale=Math.min(1,160/bitmap.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(!blob||job.epoch!==this.epoch){job.resolve(null);return;}
        const url=URL.createObjectURL(blob);this.urls.set(job.file,url);job.resolve(url);
      }catch{job.resolve(null);}finally{bitmap?.close();this.active--;this.pump();}})();
    }
  }
}
