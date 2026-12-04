import {visibleInHierarchy} from './panel-visibility.js';
import {Plane,Raycaster,Vector2,Vector3} from '/vendor/three.module.js';
import {floorAnchors} from './ruler-floor.js';
import {RULER_MODES,createRulerIndex,pickRulerPoint,projectRulerPoint,rulerDistance,rulerPointWorld} from './ruler.js';
import {pickRulerElement,elementPose,sameElementPose,elementAnchors,highlightRulerElement,ElementDistanceJob} from './ruler-elements.js';
import {createRulerDimension,rulerDimensionGeometry} from './ruler-dimension.js';
import {constrainRulerPoint} from './ruler-orthogonal.js';

const $=id=>document.getElementById(id);
const mm=value=>value.toLocaleString('ru-RU',{maximumFractionDigits:1})+' мм';
const kinds={vertex:'вершина',edge:'ребро',surface:'поверхность',center:'центр панели',midpoint:'середина ребра',hole:'центр отверстия',element:'элемент',bottom:'низ элемента',floor:'ноль проекта'};
function pointName(point){
  for(let node=point.object;node;node=node.parent)if(node.name&&['part','hardware','object'].includes(node.userData.category))return node.name;
  return '';
}
const svgElement=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
function text(node,value){if(node.textContent!==value)node.textContent=value;}

export class ModelRuler {
  constructor(host,{beforeStart,onChange}) {
    this.host=host;this.beforeStart=beforeStart;this.onChange=onChange;
    this.root=null;this.meshes=[];this.index=[];this.points=[];this.measurements=[];this.active=false;this.mode='vertices';this.orthogonal=false;this.previewPoint=null;
    this.elements=[];this.elementHighlights=[];this.distanceJob=new ElementDistanceJob();this.measuring=false;this.pose=[];
    this.svg=svgElement('svg');this.svg.classList.add('model-ruler');this.svg.setAttribute('role','img');this.svg.setAttribute('hidden','');
    this.pending=svgElement('g');this.pending.classList.add('ruler-pending');
    const pendingMark=svgElement('path'),pendingName=svgElement('text');
    pendingMark.setAttribute('d','M-6 0H6M0-6V6');pendingMark.classList.add('ruler-line');
    pendingName.textContent='A';pendingName.setAttribute('y','-13');this.pending.append(pendingMark,pendingName);this.svg.append(this.pending);host.append(this.svg);
    this.preview=svgElement('g');this.preview.classList.add('ruler-preview');
    const previewCircle=svgElement('circle');previewCircle.setAttribute('r','7');
    this.previewText=svgElement('text');this.previewText.setAttribute('y','22');
    this.preview.append(previewCircle,this.previewText);this.svg.append(this.preview);
    this.svg.addEventListener('pointermove',event=>this.moveDimension(event));
    this.svg.addEventListener('pointerup',event=>this.endDimensionDrag(event));
    this.svg.addEventListener('pointercancel',event=>this.endDimensionDrag(event));
    this.svg.addEventListener('lostpointercapture',()=>this.cancelDimensionDrag());
    for(const id of ['ruler-snap','ruler-snap-in-view']){
      const select=$(id);select.replaceChildren(...RULER_MODES.map(mode=>new Option(mode.label,mode.id)));select.value=this.mode;
      select.onchange=()=>{
        const mode=select.value;
        if(mode!==this.mode&&[this.mode,mode].some(m=>m==='elements'||m==='floor'))this.clearCurrent();
        this.mode=mode;this.previewPoint=null;this.message='';this.changed();
      };
    }
    for(const id of ['ruler-orthogonal','ruler-orthogonal-in-view'])$(id).onchange=()=>{
      this.orthogonal=$(id).checked;this.previewPoint=null;this.message='';this.lastHover=-Infinity;this.changed();
    };
    $('ruler-start').onclick=()=>this.active?this.finish():this.start();
    $('ruler-clear').onclick=$('ruler-clear-in-view').onclick=()=>{if(this.active)this.clear();};
    $('ruler-undo').onclick=$('ruler-undo-in-view').onclick=()=>this.undo();
    $('ruler-done').onclick=()=>this.finish();
    this.updateUI();
  }
  setModel(root,meshes,floorY=0,rooms=new Set()){this.reset();this.floorY=floorY;this.root=root;this.meshes=meshes;this.rooms=rooms;this.index=createRulerIndex(meshes);this.updateUI();}
  start(){
    if(!this.root||this.active)return;
    this.beforeStart();this.active=true;this.message='';this.changed();
    if(matchMedia('(max-width:900px)').matches)$('viewport').scrollIntoView({block:'start',behavior:'instant'});
    this.host.querySelector('canvas')?.focus({preventScroll:true});
  }
  finish(){
    if(!this.active)return;
    this.cancelDimensionDrag();
    this.active=false;this.message='';this.previewPoint=null;this.clearCurrent();this.changed();
  }
  clearCurrent(){this.distanceJob.cancel();this.measuring=false;this.elements=[];this.pose=[];this.elementHighlights.forEach(dispose=>dispose());this.elementHighlights=[];this.points=[];this.message='';this.previewPoint=null;}
  clear(){this.cancelDimensionDrag();this.clearCurrent();for(const measure of this.measurements)measure.group.remove();this.measurements=[];this.changed();}
  undo(){
    if(!this.root||!this.active)return;
    this.cancelDimensionDrag();
    if(this.points.length===1){
      this.clearCurrent();this.changed();return;
    }
    if(this.elements.length===2&&this.points.length!==2){
      const first=this.elements[0];this.clearCurrent();
      this.elements=[first];this.points=[first];this.pose=elementPose(this.elements);
      this.elementHighlights.push(highlightRulerElement(first,0));this.changed();return;
    }
    const measure=this.measurements.pop();
    if(!measure)return;
    measure.group.remove();this.clearCurrent();this.mode=measure.mode;this.orthogonal=measure.orthogonal??false;
    if(measure.mode==='elements'){
      const first=measure.elements[0];this.elements=[first];this.points=[first];this.pose=elementPose(this.elements);
      this.elementHighlights.push(highlightRulerElement(first,0));
    }else if(measure.mode!=='floor')this.points=[measure.points[0]];
    this.changed();
  }
  reset(){this.active=false;this.root=null;this.meshes=[];this.rooms=new Set();this.index=[];this.clear();}
  changed(){this.updateUI();this.svg.toggleAttribute('hidden',!this.measurements.length&&!this.points.length&&!this.previewPoint);this.onChange();}
  target(raycaster,camera,rect,radius,{xray=false}={},mode=this.mode){
    return pickRulerPoint(this.meshes,raycaster,{camera,width:rect.width,height:rect.height,index:this.index,radius,xray,mode});
  }
  measurementTarget(raycaster,camera,rect,radius,options){
    const pick=mode=>this.target(raycaster,camera,rect,radius,options,mode),selected=pick(this.mode);
    if(!this.orthogonal||this.points.length!==1)return selected?{point:selected}:null;
    const project=point=>constrainRulerPoint(this.points[0],point,camera);
    if(selected?.kind==='hole')return project(selected);
    const edge=selected?.kind==='edge'?selected:pick('edges');
    const edgeDimension=project(edge);
    if(edgeDimension&&!edgeDimension.dimension.projected)return edgeDimension;
    const selectedDimension=selected===edge?edgeDimension:project(selected);
    return selectedDimension||edgeDimension||project(pick('surface'));
  }
  hover(raycaster,camera,rect,options){
    if(this.mode==='elements'||this.mode==='floor')return;
    if(!this.active||performance.now()-(this.lastHover??-Infinity)<100)return;
    this.lastHover=performance.now();const target=this.measurementTarget(raycaster,camera,rect,14,options);
    this.previewPoint=target?.point??null;this.onChange();
  }
  clearHover(){if(this.previewPoint){this.previewPoint=null;this.onChange();}}
  pick(raycaster,camera,rect,pointerType,options){
    if(!this.active)return;
    if(this.mode==='floor'){this.pickFloor(raycaster);return;}
    if(this.mode==='elements'){this.pickElement(raycaster);return;}
    const target=this.measurementTarget(raycaster,camera,rect,pointerType==='touch'?20:14,options);this.previewPoint=null;
    if(!target){this.message=this.orthogonal&&this.points.length===1?'Нажмите на видимое ребро или поверхность для точки B.':this.mode==='vertices'?'Рядом нет вершины. Нажмите ближе к углу детали.':this.mode==='edges'?'Рядом нет ребра. Нажмите на контур детали.':this.mode==='holes'?'Рядом нет центра отверстия. Приблизьте присадку или скройте крепёж.':'Рядом нет выбранной привязки. Приблизьте модель или измените режим.';this.changed();return;}
    const {point,dimension:forcedDimension}=target;
    if(this.points.length===1){
      const pair=[this.points[0],point],dimension=forcedDimension||createRulerDimension(pair,camera);
      if(rulerDimensionGeometry(pair,dimension).distance<.001){
        this.message=dimension?'Точки совпадают в этом виде. Выберите другую точку B.':'Точки совпадают. Выберите другую точку B.';this.changed();return;
      }
    }
    if(this.points.length===2)this.clearCurrent();
    this.points.push(point);this.message='';if(this.points.length===2)this.keepMeasurement(camera,forcedDimension);this.changed();
  }
  pickFloor(raycaster){
    const element=pickRulerElement(this.meshes,raycaster);
    if(!element){this.message='Нажмите на видимую деталь или фурнитуру.';this.changed();return;}
    const points=floorAnchors(element,this.root,this.floorY);
    if(!points){this.message='Не удалось определить нижнюю точку элемента.';this.changed();return;}
    this.clearCurrent();this.elements=[element];this.pose=elementPose(this.elements);
    this.elementHighlights.push(highlightRulerElement(element,0));this.points=points;
    const height=rulerPointWorld(points[0]).y-this.floorY;
    this.message=height<-.001?`Нижняя точка ниже пола на ${mm(-height)}.`:Math.abs(height)<.001?'Нижняя точка находится на уровне пола.':'Размер готов. Выберите другой элемент для нового замера.';
    this.keepMeasurement();this.changed();
  }
  pickElement(raycaster){
    const element=pickRulerElement(this.meshes,raycaster);
    if(!element){this.message='Нажмите на видимую деталь или фурнитуру.';this.changed();return;}
    if(this.elements.length===1&&this.elements[0].object===element.object){this.message='Этот элемент уже выбран. Выберите другой элемент B.';this.changed();return;}
    if(this.elements.length===2)this.clearCurrent();
    this.elements.push(element);this.pose=elementPose(this.elements);
    this.elementHighlights.push(highlightRulerElement(element,this.elements.length-1));
    this.points=this.elements.length===1?[element]:[];this.message='';
    if(this.elements.length===2){
      this.measuring=true;this.changed();
      this.distanceJob.run(this.elements,result=>{
        if(!this.checkElementPose())return;
        this.measuring=false;this.points=elementAnchors(this.elements,result);
        this.keepMeasurement();this.message=result.overlap?'0 мм — элементы соприкасаются или пересекаются.':'Размер готов. Следующее нажатие добавит новый размер.';this.changed();
      },()=>{this.measuring=false;this.message='Не удалось измерить геометрию. Сбросьте выбор и попробуйте ещё раз.';this.changed();});
    }else this.changed();
  }
  checkElementPose(){
    if(this.elements.length&&!sameElementPose(this.pose,elementPose(this.elements))){
      this.clearCurrent();this.message='Положение деталей изменилось. Выберите элементы заново.';this.changed();return false;
    }
    return true;
  }
  updateUI(){
    const canvas=this.host.querySelector('canvas');
    if(canvas){
      this.canvasLabel??=canvas.getAttribute('aria-label');
      if(this.active)canvas.setAttribute('aria-label',`3D-модель. Линейка: выберите ${this.mode==='floor'?'элемент для замера до пола':this.mode==='elements'?'два элемента':'две точки'}. Перетаскивание вращает модель. Escape завершает измерение.`);
      else if(this.canvasLabel)canvas.setAttribute('aria-label',this.canvasLabel);
    }
    $('ruler-start').disabled=!this.root;$('ruler-start').setAttribute('aria-pressed',String(this.active));
    $('ruler-start').textContent=this.active?'Завершить измерение':'Начать измерение';
    $('ruler-clear').disabled=$('ruler-clear-in-view').disabled=!this.measurements.length&&!this.points.length&&!this.elements.length;
    $('ruler-undo').disabled=$('ruler-undo-in-view').disabled=!this.active||!this.measurements.length&&!this.points.length&&!this.elements.length;
    this.svg.classList.toggle('is-editing',this.active);
    for(const measure of this.measurements)measure.label.setAttribute('tabindex',this.active?'0':'-1');
    $('ruler-tools').hidden=!this.active;
    for(const id of ['ruler-snap','ruler-snap-in-view'])$(id).value=this.mode;
    // Keep navigation copy in the UI, without changing the shared geometry
    // module (and invalidating every prepared model for a text-only update).
    text($('ruler-snap-hint'),this.mode==='holes'?'Центр входа сверления, для сквозных — также выхода. По данным присадки; крепёж можно скрыть во вкладке «Вид».':RULER_MODES.find(m=>m.id===this.mode).hint);
    const floor=this.mode==='floor',elements=this.mode==='elements',count=elements?this.elements.length:this.points.length;
    for(const id of ['ruler-orthogonal','ruler-orthogonal-in-view']){const checkbox=$(id);checkbox.checked=this.orthogonal;checkbox.disabled=elements||floor;}
    text($('ruler-heading'),floor?'Расстояние до пола':elements?'Расстояние между элементами':'Расстояние между точками');
    text($('ruler-result-label'),floor?'От нижней точки до пола':elements?'Минимальный зазор A → B':'Расстояние A → B');
    $('ruler-point-help').hidden=elements||floor;
    const hint=this.message||(this.measuring?'Считаем расстояние между поверхностями…':!this.root?'Откройте модель для измерения.':this.active?(count===0?(floor?'Выберите элемент для замера до пола.':elements?'Выберите первый элемент A (жёлтый).':'Выберите первую точку A.'):count===1?(elements?'Теперь выберите второй элемент B (синий).':this.orthogonal?'Выберите точку B на модели. Размер пойдёт по оси, пунктир покажет привязку к точке.':'Теперь выберите вторую точку B.'):'Размер готов. Следующее нажатие начнёт новое измерение.'):`Нажмите «Начать измерение» и выберите ${floor?'элемент для замера до пола':elements?'два элемента':'две точки'} на модели.`);
    text($('ruler-status'),hint);text($('ruler-live'),hint);
    const selected=elements?this.elements:this.points;
    for(let i=0;i<2;i++)text($('ruler-binding-'+(i?'b':'a')),`${i?'B':'A'} — ${selected[i]?kinds[selected[i].kind]:(floor?(i?'ноль проекта':'выберите элемент'):count===i?'выберите '+(elements?'элемент':'точку'):'…')}`);
    $('ruler-tools').classList.toggle('has-message',Boolean(this.message&&(this.points.length!==2||floor&&rulerPointWorld(this.points[0]).y<this.floorY-.001)));
    text($('ruler-point-info'),(elements?this.elements:this.points).map((p,i)=>`${i?'B':'A'} — ${kinds[p.kind]}${p.label?' · '+p.label:''}${pointName(p)?' · '+pointName(p):''}`).join('\n'));
    $('ruler-result').hidden=this.points.length!==2;
    $('ruler-hidden-hint').hidden=!this.points.length||this.points.every(p=>visibleInHierarchy(p.object));
    this.updateResult();
  }
  updateResult(){
    if(this.points.length!==2){text($('ruler-distance-in-view'),this.measuring?'Измеряем…':'Линейка');return;}
    const result=rulerDistance(...this.points),height=rulerPointWorld(this.points[0]).y-this.floorY;
    const last=this.measurements.at(-1),current=last?.points[0]===this.points[0]&&last?.points[1]===this.points[1]?last:null;
    const distance=current?rulerDimensionGeometry(current.points,current.viewDimension).distance:result.distance;
    const label=mm(this.mode==='floor'?(Math.abs(height)<.001?0:height):distance);
    if(current?.viewDimension&&this.mode!=='floor')text($('ruler-result-label'),current.orthogonal?'Прямой размер по оси':'Размер в выбранном виде');
    text($('ruler-distance'),label);text($('ruler-distance-in-view'),label);
    const axis=current?.viewDimension?.axis;
    const dimensions=axis?{width:Math.abs(axis.x)*distance,height:Math.abs(axis.y)*distance,depth:Math.abs(axis.z)*distance}:result;
    for(const key of ['width','height','depth'])text($('ruler-'+key),mm(dimensions[key]));
  }
  keepMeasurement(camera=this.camera,dimension){
    const group=svgElement('g'),extensions=svgElement('path'),halo=svgElement('path'),line=svgElement('path'),arrows=svgElement('path'),hit=svgElement('path');
    group.classList.add('ruler-measurement');extensions.classList.add('ruler-extension');halo.classList.add('ruler-line-halo');line.classList.add('ruler-line');arrows.classList.add('ruler-arrows');hit.classList.add('ruler-drag-line');
    const label=svgElement('g'),box=svgElement('rect'),value=svgElement('text'),title=svgElement('title');
    label.classList.add('ruler-drag-label');label.setAttribute('tabindex','0');label.setAttribute('role','button');box.setAttribute('height','24');box.setAttribute('y','-12');box.setAttribute('rx','4');value.setAttribute('y','.5');
    title.textContent='Перетащите размерную линию или переместите стрелками клавиатуры';label.append(box,value,title);group.append(extensions,halo,line,arrows,hit,label);this.svg.append(group);
    const view=camera?createRulerDimension(this.points,camera,{meshes:this.meshes,rooms:this.rooms}):null;
    let viewDimension=dimension?{...view,...dimension}:view;
    if(viewDimension&&['elements','floor'].includes(this.mode)){
      const projected=rulerDimensionGeometry(this.points,viewDimension).distance;
      if(Math.abs(projected-rulerDistance(...this.points).distance)>.001)viewDimension=null;
    }
    if(viewDimension?.planeAnchor){
      const world=rulerPointWorld(viewDimension.planeAnchor);
      viewDimension.planeAnchor={object:this.root,local:this.root.worldToLocal(world)};
    }
    const measure={points:[...this.points],elements:[...this.elements],mode:this.mode,orthogonal:this.orthogonal&&!['elements','floor'].includes(this.mode),viewDimension,offset:new Vector3(),group,extensions,halo,line,arrows,hit,label,box,value};
    if(viewDimension?.projected){
      measure.witness=svgElement('path');measure.witness.classList.add('ruler-projection-witness');
      measure.witnessPoint=svgElement('circle');measure.witnessPoint.setAttribute('r','3');
      group.append(measure.witness,measure.witnessPoint);
    }
    group.addEventListener('pointerdown',event=>this.beginDimensionDrag(event,measure));
    label.addEventListener('keydown',event=>this.nudgeDimension(event,measure));
    this.measurements.push(measure);
  }
  dimensionLabel(measure){
    if(measure.mode!=='floor')return mm(rulerDimensionGeometry(measure.points,measure.viewDimension).distance);
    const height=rulerPointWorld(measure.points[0]).y-this.floorY;
    return mm(Math.abs(height)<.001?0:height);
  }
  pointerOnPlane(event,plane,camera){
    const rect=this.host.getBoundingClientRect();
    if(!rect.width||!rect.height)return null;
    const point=new Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),ray=new Raycaster();
    ray.setFromCamera(point,camera);return ray.ray.intersectPlane(plane,new Vector3());
  }
  movementAxis(midpoint,dx,dy,camera,width,height){
    const origin=projectRulerPoint(midpoint,camera,width,height);
    if(!origin||Math.hypot(dx,dy)<.001)return null;
    const view=camera.isPerspectiveCamera?midpoint.clone().sub(camera.getWorldPosition(new Vector3())).normalize():camera.getWorldDirection(new Vector3());
    let selected=null,best=-1;
    for(const axis of [new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)]){
      if(Math.abs(axis.dot(view))>.9995)continue;
      const end=projectRulerPoint(midpoint.clone().add(axis),camera,width,height);
      if(!end)continue;
      const screen=end.sub(origin),length=screen.length();
      if(length<1e-7)continue;
      const alignment=Math.abs(screen.x*dx+screen.y*dy)/length;
      if(alignment>best){selected=axis;best=alignment;}
    }
    return selected;
  }
  axisPlane(axis,midpoint,camera){
    const normal=camera.isPerspectiveCamera?midpoint.clone().sub(camera.getWorldPosition(new Vector3())).normalize():camera.getWorldDirection(new Vector3());
    normal.addScaledVector(axis,-normal.dot(axis)).normalize();
    return new Plane().setFromNormalAndCoplanarPoint(normal,midpoint);
  }
  beginDimensionDrag(event,measure){
    if(!this.active||event.button!==0||event.isPrimary===false||!this.camera)return;
    this.cancelDimensionDrag();
    const endpoints=rulerDimensionGeometry(measure.points,measure.viewDimension,measure.offset).points;
    const midpoint=endpoints[0].clone().add(endpoints[1]).multiplyScalar(.5);
    event.preventDefault();event.stopPropagation();this.previewPoint=null;
    this.drag={id:event.pointerId,measure,midpoint,origin:{clientX:event.clientX,clientY:event.clientY},axis:null,offset:measure.offset.clone(),camera:this.camera};
    this.svg.setPointerCapture(event.pointerId);measure.group.classList.add('is-dragging');this.onChange();
  }
  moveDimension(event){
    if(this.drag?.id!==event.pointerId)return;
    event.preventDefault();event.stopPropagation();
    const drag=this.drag,{measure,midpoint,origin,offset,camera}=drag;
    if(!drag.axis){
      const dx=event.clientX-origin.clientX,dy=event.clientY-origin.clientY,rect=this.host.getBoundingClientRect();
      if(Math.hypot(dx,dy)<4)return;
      drag.axis=this.movementAxis(midpoint,dx,dy,camera,rect.width,rect.height);
      if(!drag.axis)return;
      drag.plane=this.axisPlane(drag.axis,midpoint,camera);
      drag.start=this.pointerOnPlane(origin,drag.plane,camera);
    }
    const point=this.pointerOnPlane(event,drag.plane,camera);
    if(point&&drag.start){measure.offset.copy(offset).addScaledVector(drag.axis,point.sub(drag.start).dot(drag.axis));this.onChange();}
  }
  endDimensionDrag(event){
    if(this.drag?.id!==event.pointerId)return;
    event.preventDefault();event.stopPropagation();this.cancelDimensionDrag();
  }
  cancelDimensionDrag(){
    if(!this.drag)return;
    const {id,measure}=this.drag;this.drag=null;measure.group.classList.remove('is-dragging');
    if(this.svg.hasPointerCapture(id))this.svg.releasePointerCapture(id);
  }
  nudgeDimension(event,measure){
    const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if(!this.active||!direction||!this.camera)return;
    const rect=this.host.getBoundingClientRect(),endpoints=rulerDimensionGeometry(measure.points,measure.viewDimension,measure.offset).points;
    const midpoint=endpoints[0].clone().add(endpoints[1]).multiplyScalar(.5);
    const screen=projectRulerPoint(midpoint,this.camera,rect.width,rect.height);if(!screen)return;
    event.preventDefault();event.stopPropagation();
    const axis=this.movementAxis(midpoint,...direction,this.camera,rect.width,rect.height);if(!axis)return;
    const step=event.shiftKey?30:10,plane=this.axisPlane(axis,midpoint,this.camera);
    const point=this.pointerOnPlane({clientX:rect.left+screen.x+direction[0]*step,clientY:rect.top+screen.y+direction[1]*step},plane,this.camera);
    if(point){measure.offset.addScaledVector(axis,point.sub(midpoint).dot(axis));this.onChange();}
  }
  renderMeasurement(measure,camera,width,height){
    const geometry=rulerDimensionGeometry(measure.points,measure.viewDimension,measure.offset);
    const source=geometry.source.map(point=>projectRulerPoint(point,camera,width,height));
    const projected=geometry.points.map(point=>projectRulerPoint(point,camera,width,height));
    const visible=measure.points.every(point=>visibleInHierarchy(point.object))&&source.every(Boolean)&&projected.every(Boolean);
    measure.group.setAttribute('display',visible?'inline':'none');
    if(!visible)return false;
    const [a,b]=projected,path=`M${a.x},${a.y}L${b.x},${b.y}`;
    for(const line of [measure.halo,measure.line])line.setAttribute('d',path);
    const extensions=source.map((point,index)=>`M${point.x},${point.y}L${projected[index].x},${projected[index].y}`);
    measure.extensions.setAttribute('d',measure.witness?extensions[0]:extensions.join(''));
    if(measure.witness){
      const target=source[1],shown=target.distanceToSquared(b)>1;
      measure.witness.setAttribute('d',shown?extensions[1]:'');
      measure.witnessPoint.setAttribute('display',shown?'inline':'none');
      measure.witnessPoint.setAttribute('cx',target.x);measure.witnessPoint.setAttribute('cy',target.y);
    }
    const delta=b.clone().sub(a),distance=delta.length(),unit=distance>.001?delta.multiplyScalar(1/distance):new Vector2(0,1),normal=new Vector2(-unit.y,unit.x),direction=distance<28?-1:1;
    const hitA=a.clone().addScaledVector(unit,14),hitB=b.clone().addScaledVector(unit,-14);
    measure.hit.setAttribute('d',distance>32?`M${hitA.x},${hitA.y}L${hitB.x},${hitB.y}`:'');
    const arrow=(tip,sign)=>{
      const base=tip.clone().addScaledVector(unit,sign*direction*7),left=base.clone().addScaledVector(normal,2.6),right=base.clone().addScaledVector(normal,-2.6);
      return `M${left.x},${left.y}L${tip.x},${tip.y}L${right.x},${right.y}`;
    };
    measure.arrows.setAttribute('d',arrow(a,1)+arrow(b,-1));
    const label=this.dimensionLabel(measure),labelWidth=label.length*7+16;
    text(measure.value,label);measure.box.setAttribute('width',labelWidth);measure.box.setAttribute('x',-labelWidth/2);
    const x=Math.max(labelWidth/2+8,Math.min(width-labelWidth/2-8,(a.x+b.x)/2)),y=Math.max(16,Math.min(height-16,(a.y+b.y)/2-18));
    measure.label.setAttribute('transform',`translate(${x} ${y})`);measure.label.setAttribute('aria-label',`Размер ${label}. Переместить перетаскиванием или стрелками.`);
    return true;
  }
  render(camera,width,height){
    this.checkElementPose();
    if(!this.root||width<=0||height<=0){this.svg.setAttribute('hidden','');return;}
    this.camera=camera;camera.updateMatrixWorld(true);this.updateResult();this.svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    let shown=0;
    for(const measure of this.measurements)if(this.renderMeasurement(measure,camera,width,height))shown++;
    const point=this.points.length===1&&visibleInHierarchy(this.points[0].object)?projectRulerPoint(rulerPointWorld(this.points[0]),camera,width,height):null;
    this.pending.setAttribute('display',point?'inline':'none');if(point)this.pending.setAttribute('transform',`translate(${point.x} ${point.y})`);
    const previewPoint=this.active&&this.previewPoint&&visibleInHierarchy(this.previewPoint.object)?projectRulerPoint(rulerPointWorld(this.previewPoint),camera,width,height):null;
    this.svg.toggleAttribute('hidden',!shown&&!point&&!previewPoint);
    this.preview.setAttribute('display',previewPoint?'inline':'none');
    if(previewPoint){this.preview.setAttribute('transform',`translate(${previewPoint.x} ${previewPoint.y})`);text(this.previewText,kinds[this.previewPoint.kind]);}
    $('ruler-hidden-hint').hidden=!this.measurements.some(measure=>measure.points.some(p=>!visibleInHierarchy(p.object)));
    this.svg.setAttribute('aria-label',shown?`Размеров на модели: ${shown}`:'Привязка линейки');
  }
}
