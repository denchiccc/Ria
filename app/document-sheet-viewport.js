import {DocumentRenderer} from './document-render.js';
import {dimensionEditScope} from './document-assembly-snap.js';

const svgNS='http://www.w3.org/2000/svg';
const maxZoom=32,step=1.35;

export class DocumentSheetViewport{
  constructor(get,{onZoom}){
    this.paper=get('paper');this.sheet=get('sheet');this.onZoom=onZoom;
    this.zoomIn=get('zoom');this.zoomOut=get('zoom-out');this.fit=get('zoom-fit');this.percent=get('zoom-percent');
    this.zoom=1;this.regions=new Map();
    this.zoomIn.onclick=()=>this.setZoom(this.zoom*step);
    this.zoomOut.onclick=()=>this.setZoom(this.zoom/step);
    this.fit.onclick=()=>this.setZoom(1);
    this.paper.addEventListener('wheel',event=>{
      if(!dimensionEditScope(this.page)||!event.deltaY||event.altKey||event.shiftKey)return;
      if(!event.ctrlKey&&!this.sheet.classList.contains('is-dimension-editing'))return;
      event.preventDefault();
      const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?this.paper.clientHeight:1);
      const turns=Math.max(-1,Math.min(1,pixels/100));
      this.setZoom(this.zoom*step**-turns,event.clientX,event.clientY);
    },{passive:false});
    this.paper.addEventListener('scroll',()=>this.refresh());
    new ResizeObserver(()=>this.refresh()).observe(this.paper);
    this.paper.addEventListener('pointerdown',event=>{
      if(event.button!==1||this.zoom===1)return;
      event.preventDefault();
      this.paper.setPointerCapture(event.pointerId);
      this.pan={x:event.clientX,y:event.clientY,left:this.paper.scrollLeft,top:this.paper.scrollTop};
    });
    this.paper.addEventListener('pointermove',event=>{
      if(!this.pan)return;
      this.paper.scrollTo(this.pan.left+this.pan.x-event.clientX,this.pan.top+this.pan.y-event.clientY);
    });
    this.paper.addEventListener('lostpointercapture',()=>{this.pan=null;});
  }

  setPage(page){
    if(page!==this.page){
      clearTimeout(this.timer);
      this.releaseDetail();
      this.regions.clear();
      this.detailUnavailable=false;
    }
    this.page=page;
    if(!page)this.setZoom(1);
    this.updateControls();
  }

  updateControls(){
    this.zoomIn.disabled=!this.page||this.zoom===maxZoom;
    this.zoomOut.disabled=this.fit.disabled=!this.page||this.zoom===1;
    this.percent.textContent=Math.round(this.zoom*100)+'%';
  }

  setZoom(zoom,clientX,clientY){
    const next=Math.min(maxZoom,Math.max(1,zoom<1.01?1:zoom));
    const paper=this.paper,box=paper.getBoundingClientRect(),before=this.sheet.getBoundingClientRect();
    if(next===this.zoom)return;
    clientX??=box.left+paper.clientWidth/2;clientY??=box.top+paper.clientHeight/2;
    const x=(clientX-before.left)/Math.max(1,before.width),y=(clientY-before.top)/Math.max(1,before.height);
    this.zoom=next;
    this.sheet.style.width=next===1?'':next*100+'%';
    this.sheet.classList.toggle('is-zoomed',next>1);
    if(next===1){
      paper.scrollTo(0,0);
      this.sheet.querySelectorAll('[data-preview-detail]').forEach(node=>node.remove());
      this.releaseDetail();
      this.regions.clear();
    }else{
      const after=this.sheet.getBoundingClientRect();
      paper.scrollTo(paper.scrollLeft+after.left+x*after.width-clientX,paper.scrollTop+after.top+y*after.height-clientY);
    }
    this.updateControls();this.onZoom();this.refresh();
  }

  refresh(){
    clearTimeout(this.timer);
    if(this.zoom===1||!dimensionEditScope(this.page)||!this.paper.clientWidth||this.detailUnavailable)return;
    this.timer=setTimeout(()=>this.refine(),100);
  }

  refine(){
    const svg=this.sheet.querySelector('svg'),matrix=svg?.getScreenCTM();
    if(!matrix||!this.paper.clientWidth)return;
    const box=this.paper.getBoundingClientRect(),left=box.left+this.paper.clientLeft,top=box.top+this.paper.clientTop;
    const inverse=matrix.inverse(),a=new DOMPoint(left,top).matrixTransform(inverse);
    const b=new DOMPoint(left+this.paper.clientWidth,top+this.paper.clientHeight).matrixTransform(inverse);
    const scale=matrix.a;
    try{
      for(const base of svg.querySelectorAll('[data-preview-image]')){
        const index=Number(base.dataset.previewImage),item=this.page.items[index],detail=item.previewDetail;
        const previous=base.nextElementSibling;
        const padding=40/scale;
        const x=Math.max(item.x,a.x-padding),y=Math.max(item.y,a.y-padding);
        const w=Math.min(item.x+item.w,b.x+padding)-x,h=Math.min(item.y+item.h,b.y+padding)-y;
        if(w<=0||h<=0||item.w*scale<=detail.width*detail.pixelRatio){
          if(previous?.hasAttribute('data-preview-detail'))previous.remove();
          this.regions.delete(index);
          continue;
        }
        const key=[x,y,w,h,scale].map(n=>n.toFixed(3)).join('/');
        if(previous?.getAttribute('data-preview-detail')===key)continue;
        let image=this.regions.get(index);
        if(image?.key!==key){
          const pixels=Math.min(scale,2400/Math.max(w,h)),scaleX=detail.width/item.w,scaleY=detail.height/item.h;
          const region={x:(x-item.x)*scaleX,y:(y-item.y)*scaleY,w:w*scaleX,h:h*scaleY,
            width:Math.max(1,Math.round(w*pixels)),height:Math.max(1,Math.round(h*pixels))};
          if(this.sceneFactory!==detail.scene){
            this.scene?.dispose();
            this.scene=detail.scene();
            this.sceneFactory=detail.scene;
          }
          this.renderer??=new DocumentRenderer();
          this.renderer.setDrawingStyle(detail.style);
          const href=detail.render(this.renderer,this.scene,region);
          if(!href.startsWith('data:image/png'))continue;
          image={key,href};this.regions.set(index,image);
        }
        const node=document.createElementNS(svgNS,'image');
        for(const [name,value] of Object.entries({x,y,width:w,height:h,href:image.href,preserveAspectRatio:'none','data-preview-detail':key}))
          node.setAttribute(name,value);
        if(previous?.hasAttribute('data-preview-detail'))previous.replaceWith(node);
        else base.after(node);
      }
    }catch{
      // The original image keeps the sheet usable if a second WebGL context is unavailable.
      this.detailUnavailable=true;
      this.releaseDetail();
    }
  }

  releaseDetail(){
    this.renderer?.dispose();this.renderer=null;
    this.scene?.dispose();this.scene=null;this.sceneFactory=null;
  }
}
