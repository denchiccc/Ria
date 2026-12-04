export class LoadingProgress {
  constructor(container,label){
    this.container=container;this.label=label;
    container.innerHTML='<div class="model-load-track" role="progressbar" aria-valuemin="0" aria-valuemax="100"><div class="model-load-fill"></div></div><div class="model-load-caption" aria-hidden="true"><span></span><b></b></div>';
    container.setAttribute('aria-live','off');
    this.track=container.querySelector('.model-load-track');this.fill=container.querySelector('.model-load-fill');this.detail=container.querySelector('.model-load-caption span');this.percent=container.querySelector('.model-load-caption b');
  }
  update({label,loaded,total,detail=''}){
    this.container.hidden=false;
    if(this.label.textContent!==label)this.label.textContent=label;
    this.track.setAttribute('aria-label',label);
    const known=Number.isFinite(total)&&total>0,ratio=known?Math.max(0,Math.min(1,loaded/total)):0;
    this.container.classList.toggle('is-indeterminate',!known);
    this.fill.style.transform=`scaleX(${ratio})`;
    const percent=Math.floor(ratio*100);
    if(known)this.track.setAttribute('aria-valuenow',String(percent));else this.track.removeAttribute('aria-valuenow');
    this.track.setAttribute('aria-valuetext',known?`${percent}%${detail?' · '+detail:''}`:label);
    this.percent.textContent=known?`${percent}%`:'';this.detail.textContent=detail;
  }
  download(event){this.update({label:'Получаем модель…',...event});}
  hide(){this.container.hidden=true;}
}

let mainProgress;
export function modelLoadingProgress(){return mainProgress??=new LoadingProgress(document.getElementById('model-loading-progress'),document.getElementById('loading-text'));}
export const paintLoading=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
