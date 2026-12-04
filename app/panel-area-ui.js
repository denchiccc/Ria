import {PanelVisibility,visibleInHierarchy} from './panel-visibility.js';
import {selectedPanelArea} from './panel-area.js';

const $=id=>document.getElementById(id);
const format=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:4});
export class PanelAreaSelection {
  constructor({beforeStart,onChange}) {
    this.beforeStart=beforeStart;this.onChange=onChange;this.active=false;this.picker=null;this.parts=[];
    $('panel-area-start').onclick=()=>this.active?this.finish():this.start();
    $('panel-area-clear').onclick=()=>{this.picker?.clearSelection();this.render();};
    $('panel-area-done').onclick=()=>this.finish();
    $('panel-area-add').onclick=()=>{
      const part=this.parts[Number($('panel-area-part').value)];
      if(part&&this.active){this.picker.toggle(part);this.render();}
    };
  }
  setModel(root,meshes) {
    this.reset();this.picker=new PanelVisibility(root,meshes);
    this.parts=[...this.picker.panelMeshes.keys()].sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true})||a.userData.objectId-b.userData.objectId);
    this.render();
  }
  start() {
    if(!this.parts.length)return;
    this.beforeStart();this.active=true;this.last=null;this.picker.clearSelection();this.render();
    if(matchMedia('(max-width:900px)').matches)$('viewport').scrollIntoView({block:'start',behavior:'instant'});
    $('canvas-host').querySelector('canvas')?.focus({preventScroll:true});
  }
  finish() {
    if(!this.active)return;
    this.last=selectedPanelArea(this.picker.selected.keys());
    this.active=false;this.picker.clearSelection();this.render();
  }
  pick(ray) {
    const panel=this.picker?.pick(ray);
    if(panel){this.picker.toggle(panel);this.render();}
  }
  reset() {
    this.picker?.dispose();this.picker=null;this.parts=[];this.active=false;this.last=null;this.render();
  }
  render() {
    const result=this.active?selectedPanelArea(this.picker.selected.keys()):this.last;
    $('panel-area-start').disabled=!this.parts.length;
    $('panel-area-start').textContent=this.active?'Завершить расчёт площади':'Расчёт площади панелей';
    $('panel-area-start').setAttribute('aria-pressed',String(this.active));
    $('panel-area-tools').hidden=!this.active;
    $('panel-area-list').hidden=!this.active;
    $('panel-area-result').hidden=!result;
    const summary=result?`${format(result.areaM2)} м² · панелей: ${result.count}`:'';
    const warning=result?.missing?` Не рассчитано панелей: ${result.missing}. Показана только известная площадь.`:'';
    $('panel-area-result').textContent=(this.active?'':'Последний расчёт: ')+summary+warning;
    $('panel-area-live').textContent=summary+warning;
    $('panel-area-clear').disabled=!result?.count;
    const select=$('panel-area-part'),previous=select.value;
    select.replaceChildren();
    this.parts.forEach((part,index)=>{
      if(!visibleInHierarchy(part))return;
      const option=document.createElement('option'),size=part.userData.panelAreaSize;
      option.value=index;option.textContent=`${this.picker.selected.has(part)?'✓ ':''}${part.name} · №${part.userData.objectId}${size?` · ${format(size.width)} × ${format(size.height)} мм`:''}`;
      select.append(option);
    });
    if([...select.options].some(o=>o.value===previous))select.value=previous;
    $('panel-area-add').disabled=!select.options.length;
    this.onChange();
  }
}
