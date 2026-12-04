import * as THREE from '/vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { disposeModel } from './dispose.js';
import {PROJECT_FLOOR_Y} from './project-origin.js';
import { loadTextureImage,textureURL } from './texture-io.js';
import { textureGroups, loadTextureGroups } from './texture-groups.js';
import { applyMaterialAppearance, updateMaterialAppearance, updateMaterialMap, applyTextureTransform } from './material-appearance.js';
import { MAX_FILE } from './b3d.js';
import {modelFileFormat} from './model-download.js';
import {startLocalModelScene} from './local-model-scene.js';
import { PanelVisibility, visibleInHierarchy } from './panel-visibility.js';
import { PanelAreaSelection } from './panel-area-ui.js';
import { SceneVisibility } from './scene-visibility.js';
import { PartDrawings } from './drawing-ui.js';
import { AssemblyDrawings } from './assembly-ui.js';
import { XRayView, configureViewPixelRatio } from './xray-view.js';
import { AnimationControls } from './animation-ui.js';
import { ModelDimensions } from './model-dimensions.js';
import { ViewerZoom } from './viewer-zoom.js';
import { ComponentsDialog } from './components-ui.js';
import {renderProjectEdges} from './project-edge-summary.js';
import { OverallDrawings } from './overall-ui.js';
import { ViewerLayout } from './mobile-ui.js';
import { ARViewer } from './ar-ui.js';
import { HardwareHighlight, hardwareLegend } from './hardware-highlight.js';
import { getLabelScanner } from './label-scanner.js';
import { LabelHighlight } from './label-highlight.js';
import { ModelAnalysisUI } from './model-analysis-ui.js';
import {MirrorView} from './mirror-view.js';
import {restoreScene} from './restore-scene.js';
import {makePanelPreview} from './panel-preview-view.js';
import {HardwareBatches} from './hardware-batches.js';
import {modelLoadingProgress,paintLoading} from './loading-progress.js';
import {ModelRuler} from './ruler-ui.js';
import {captureViewerImage} from './viewer-screenshot.js';
import {DocumentLauncher} from './document-launcher.js';
import {CuttingPartPicker} from './cutting-part-picker.js';
import {ViewerShortcuts} from './viewer-shortcuts-ui.js';
import {ViewerPartNumbers} from './viewer-part-numbers.js';
import {VIEW_PRESETS,fitViewerCamera,resizeViewerCamera} from './viewer-camera.js';
import {mm} from './drawing-svg.js';
import {SceneNotes} from './scene-notes.js';
import {ModelTree,treeTargets} from './model-tree.js';
import {ViewerPartSearch,viewerPartReference} from './viewer-part-search.js';

const $ = id => document.getElementById(id);
const host = $('canvas-host'), viewport = $('viewport');
const modelDimensions=new ModelDimensions(host);
const autoDimensions=new ModelDimensions(host,{automatic:true});
autoDimensions.bindFontSizeControl($('auto-dimension-font-control'));
const partNumbers=new ViewerPartNumbers({invalidate:()=>{needsFrame=true;}});
const partNumbersButton=$('part-numbers');
const mobileView=$('mobile-view');
let partNumbersReady=false;
function resetPartNumbers(){
  partNumbers.reset();partNumbersReady=false;
  partNumbersButton.hidden=true;partNumbersButton.disabled=false;
  partNumbersButton.setAttribute('aria-pressed','false');
}
const componentsDialog=new ComponentsDialog();
const cuttingPicker=new CuttingPartPicker({viewport,invalidate:()=>{needsFrame=true;}});
const projectDocuments=new DocumentLauncher({notify,captureView:()=>camera&&{
  direction:camera.getWorldDirection(new THREE.Vector3()).negate().toArray(),
  up:new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion).toArray(),
  projection:camera.isOrthographicCamera?'orthographic':'perspective',
},pickCuttingParts,openOverall:source=>overallDrawings.open(source)});
export function setComponentsContext(model,base,user,signInForNotes){
  componentsDialog.setContext(model,base);
  const productionQr=model?.canManage&&user?.preferences?.productionQr
    ?{format:user.preferences.productionQr,order:model.productionOrder}:undefined;
  projectDocuments.setContext(model,base,user?.id,productionQr);
  labelScanner.signedIn=!!user;labelScanner.productionFormat=user?.preferences?.productionQr;
  labelScanner.modelOrder=model?.productionOrder;labelScanner.printQr=productionQr;
  sceneNotes.setContext(model,base,user,signInForNotes);
}
export function setAnalysisContext(model,base,user){modelAnalysis.setContext(model,base,user,current?.root,sceneVisibility);shortcuts.setScope(user??null);}
let renderer, scene, camera, perspectiveCamera, orthographicCamera, controls, grid, floor, keyLight, viewerZoom, viewerLayout;
let current = null, loadId = 0, thumbnailURL = null, currentView = 'iso';
let preliminary = null;
let textureController = null;
let xrayView = null;
let mirrorView=null;
let hardwareBatches=null;
let hardwareHighlight = null;
let busy = false, needsFrame = true, cancelPending = null;
let panelVisibility = null, selectingPanels = false, hideSelectionMode = 'parts';
let sceneVisibility = null;
let ruler = null;
const arViewer=new ARViewer(()=>current&&!busy?{model:current,rooms:sceneVisibility?.rooms,fittings:sceneVisibility?.fittings}:null);
const partDrawings = new PartDrawings({invalidate:()=>{needsFrame=true;},focusSide:focusDrawingSide});
const assemblyDrawings = new AssemblyDrawings({
  invalidate:()=>{needsFrame=true;},
  getModelInventory:()=>projectDocuments.modelInventory(),
  cancelPanels:cancelPanelSelection,
  beforeDocumentPick:()=>{
    sceneNotes.cancelPlacement();
    animationControls.pause();
    labelScanner.clear();
    selectPart(null);
  },
  openDocuments:block=>{
    if(current?.canCreateDocumentPacks&&!busy)return projectDocuments.openForBlock(block);
  },
  openPart:part=>partDrawings.show(part),
});
const overallDrawings = new OverallDrawings({invalidate:()=>{needsFrame=true;}});
const areaSelection = new PanelAreaSelection({beforeStart:()=>{cancelPanelSelection();assemblyDrawings.endPicking();},onChange:updatePanelControls});
const animationControls = new AnimationControls({invalidate:()=>{needsFrame=true;},beforeChange:()=>{
  modelAnalysis.poseChanged();
  if(Number($('explode').value)){ $('explode').value=0; $('explode').oninput({target:$('explode')}); }
},focus:focusAnimatedBlock});
const labelHighlight=new LabelHighlight({showHidden:true});
const clickHighlight=new LabelHighlight({categories:['panel','hardware','object']});
let activePart=null, activeTreeBranch=null;
const sceneNotes = new SceneNotes({
  host, viewport, buttons:[$('scene-notes-open'),$('scene-notes-mobile-open')],
  beforePlace:() => {
    cancelPanelSelection();
    assemblyDrawings.endPicking();
    animationControls.pause();
    selectPart(null);
  },
  focusAnchor:focusSceneNote,
  invalidate:() => { needsFrame=true; }
});
const modelTree = new ModelTree($('model-tree'), {
  select:record => {
    const targets=treeTargets(record);
    if (busy || !record.hasGeometry || !targets.some(visibleInHierarchy)) return;
    cancelPanelSelection();
    sceneNotes.cancelPlacement();
    assemblyDrawings.endPicking();
    animationControls.pause();
    labelScanner.clear();
    selectPart(record.node,record.node?null:record);
    if (!panelVisibility.panelMeshes.has(record.node)) focusLabelParts(targets);
  },
  toggle:nodes => {
    if (!panelVisibility || busy) return;
    const visible=nodes.filter(visibleInHierarchy);
    if (visible.length) panelVisibility.hideObjects(visible);
    else for (const node of nodes) {
      if (visibleInHierarchy(node.parent) && panelVisibility.hidden.delete(node)) node.visible=true;
    }
    applySceneVisibility();
    updatePanelControls();
  }
});
const partSearch = new ViewerPartSearch({
  button:$('part-search-open'), viewport,
  visibility:node => {
    if (busy || !panelVisibility?.panelMeshes.has(node)) return 'unavailable';
    let hidden = false;
    for (let part=node;part;part=part.parent) {
      if (part.visible) continue;
      if (!panelVisibility.hidden.has(part)) return 'unavailable';
      hidden = true;
    }
    return hidden ? 'hidden' : 'visible';
  },
  select:node => {
    cancelPanelSelection();
    sceneNotes.cancelPlacement();
    assemblyDrawings.endPicking();
    animationControls.pause();
    labelScanner.clear();
    for (let part=node;part;part=part.parent) if (panelVisibility.hidden.delete(part)) part.visible=true;
    applySceneVisibility();
    updatePanelControls();
    if (!visibleInHierarchy(node)) return;
    selectPart(node);
    focusLabelParts([node]);
  }
});
const labelScanner=getLabelScanner({
  beforeOpen:()=>{cancelPanelSelection();assemblyDrawings.endPicking();animationControls.pause();},
  onSelect:parts=>{labelHighlight.select(parts);needsFrame=true;},
  onClear:()=>{labelHighlight.clear();needsFrame=true;},
  onFocus:focusLabelParts,
  onDrawing:part=>{if(current?.canCreateDrawings)partDrawings.show(part);}
});
const modelAnalysis=new ModelAnalysisUI({onAvailabilityChange:available=>viewerLayout?.setAvailable('analysis',available),invalidate:()=>{needsFrame=true;},focus:(parts,bounds)=>{focusLabelParts(parts,bounds);if(matchMedia('(max-width:900px)').matches)viewport.scrollIntoView({block:'start'});},prepare:()=>{
  animationControls.closeAll();
  if(current){$('explode').value=0;$('explode-value').textContent='0%';sceneVisibility.explode(0);}
  cancelPanelSelection();assemblyDrawings.endPicking();labelHighlight.clear();
  $('hardware-highlight').checked=false;hardwareLegend($('hardware-highlight-legend'),null,false);
  $('xray').checked=true;$('xray').onchange();needsFrame=true;
}});
ruler=new ModelRuler(host,{beforeStart:()=>{cancelPanelSelection();assemblyDrawings.endPicking();animationControls.pause();},onChange:updatePanelControls});
viewerLayout=new ViewerLayout({onSelect:id=>{
  sceneNotes.cancelPlacement();
  modelAnalysis.setOpen(id==='analysis');
  if(id==='project')showProjectEdges();
  if(id==='ruler')ruler.start();else ruler.finish();
}});
viewerLayout.setAvailable('drawings', false);
const shortcuts=new ViewerShortcuts({container:viewerLayout.panels.get('project'),viewport,
  openSettings:()=>viewerLayout.select('project'),
  ready:()=>Boolean(current&&!busy&&!cuttingPicker.active&&!$('workspace').hidden&&!document.hidden),run:runShortcut,cancel:cancelViewerTool});
const number = n => Math.round(n).toLocaleString('ru-RU');
function resetProjectEdges(){
  $('project-edges')?.setAttribute('hidden','');
  $('project-edges-content')?.replaceChildren();
}
async function showProjectEdges() {
  const model=current, section=$('project-edges'), content=$('project-edges-content');
  if(!section || !content || !model?.canCreateDrawings || !model.getPartNumbers || model.projectEdgesRequested)return;
  model.projectEdgesRequested=true;
  content.textContent='Считаем длину кромок…';
  section.hidden=false;
  try {
    const parts=await model.getPartNumbers();
    if(current===model)renderProjectEdges(content,parts,model.unresolvedEdging);
  } catch {
    if(current!==model)return;
    content.textContent='Не удалось рассчитать метраж кромок.';
    model.projectEdgesRequested=false;
  }
}
function notify(message) { $('toast-text').textContent = message; $('toast').hidden = false; }
function initViewer() {
  if (renderer) return;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch { throw new Error('Браузер не смог запустить 3D. Включите аппаратное ускорение или откройте сайт в Chrome / Edge.'); }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = $('shadows-visible').checked;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', '3D-модель. Нажатие на деталь: размеры, материал и действия. Перетаскивание: вращение, колесо: масштаб. Горячие клавиши можно настроить во вкладке «Проект».');
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); cuttingPicker.cancel(); notify('3D-контекст потерян. Обновите страницу, чтобы продолжить просмотр.'); });
  host.append(renderer.domElement);
  scene = new THREE.Scene();
  perspectiveCamera = new THREE.PerspectiveCamera(35, 1, 1, 100000);
  orthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 100000);
  camera = perspectiveCamera;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.screenSpacePanning = true;
  viewerZoom=new ViewerZoom(camera,controls,renderer.domElement,()=>current?.meshes||(preliminary?[preliminary.root]:[]),()=>{needsFrame=true;});
  installPanelPicking(renderer.domElement);
  controls.addEventListener('change', () => { if(preliminary)preliminary.cameraMoved=true;partDrawings.clearHover(); needsFrame = true; });
  controls.addEventListener('start', () => {
    if (current||preliminary) {
      $('view-name').replaceChildren(document.createTextNode('Свободный ракурс '));
      $('mobile-view').value = '';
      document.querySelectorAll('[data-view]').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
    }
  });
  scene.add(new THREE.HemisphereLight(0xffffff, 0xaab4a0, 2.2));
  keyLight = new THREE.DirectionalLight(0xfffdf6, 3.3);
  keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048); keyLight.shadow.normalBias = 1.5; keyLight.shadow.bias = -0.00008;
  scene.add(keyLight); scene.add(keyLight.target);
  const fill = new THREE.DirectionalLight(0xdbe6f5, 1.8); fill.position.set(-3000, 2000, 3000); scene.add(fill);
  floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.09 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  new ResizeObserver(resize).observe(host);
  renderer.setAnimationLoop(time => {
    if(document.hidden||$('workspace').hidden||document.querySelector('dialog[open]')){if(animationControls.controller?.playing)animationControls.pause();}
    else animationControls.update(time);
    if (needsFrame && !document.hidden && !$('workspace').hidden) { renderView(); needsFrame = false; }
  });
  document.addEventListener('visibilitychange', () => { needsFrame = true; });
  resize();
}
function selectPart(part,branch=null){
  if(part===activePart && branch===activeTreeBranch){
    if(part||branch)modelTree.setSelection(part,branch);
    return;
  }
  activePart=part;activeTreeBranch=branch;
  clickHighlight.select(modelTree.selectionTargets(part,branch));
  modelTree.setSelection(part,branch);
  $('part-actions').hidden=!part&&!branch;
  $('part-action-drawing').hidden=!current?.canCreateDrawings||!part?.userData.drawing;
  const details=part?.userData.drawing??part?.userData.partSummary;
  const name=details?.name||part?.name||branch?.name||'';
  $('part-action-name').textContent=name;
  $('part-action-name').title=name;
  const size=details?.dimensions;
  const dimensions=Array.isArray(size)&&size.length===3&&size.every(value=>Number.isFinite(value)&&value>0)?size.map(mm).join(' × ')+' мм':'';
  const material=typeof details?.material==='string'?details.material.replace(/\s+/gu,' ').trim():'';
  $('part-action-size').textContent=dimensions;
  $('part-action-size').hidden=!dimensions;
  $('part-action-size').setAttribute('aria-label',dimensions?'Размеры детали: '+dimensions:'');
  $('part-action-material').textContent=material;
  $('part-action-material').title=material;
  $('part-action-material').hidden=!material;
  $('part-action-details').hidden=!dimensions&&!material;
  const position=$('part-action-position');
  const showReference=({value,kind})=>{
    const prefix=kind==='inventory'?'Деталь ':kind==='designation'?'Обозн. ':'Поз. ';
    position.textContent=value?prefix+value:'';
    position.hidden=!value;
  };
  const model=current;
  const reference=model?.partReferenceByNode?.get(part);
  showReference(viewerPartReference(part,reference));
  if(details&&!model?.partReferenceByNode){
    model?.getPartNumbers().then(()=>{
      if(current===model&&activePart===part)showReference(viewerPartReference(part,model.partReferenceByNode.get(part)));
    }).catch(error=>console.error('Не удалось показать позицию детали',error));
  }
  needsFrame=true;
}
$('part-action-drawing').onclick=()=>{
  if(!current?.canCreateDrawings)return;
  const part=activePart;
  selectPart(null);
  if(part&&visibleInHierarchy(part))partDrawings.show(part);
};
$('part-action-hide').onclick=()=>{
  const targets=modelTree.selectionTargets(activePart,activeTreeBranch);
  selectPart(null);
  if(!targets.length||!panelVisibility?.hideObjects(targets))return;
  applySceneVisibility();
  viewerLayout.select('visibility');
  updatePanelControls();
};
function partSelectionAvailable(){
  return current&&!busy&&!sceneNotes.placing&&!ruler?.active&&!areaSelection.active&&!selectingPanels&&!assemblyDrawings.picking
    &&!cuttingPicker.active&&!document.querySelector('dialog[open]');
}
function drawingHoverAvailable(){
  return partSelectionAvailable()&&!animationControls.controller?.playing;
}
function renderView(){
  ruler.checkElementPose();
  configureViewPixelRatio(renderer,$('xray').checked);
  viewerZoom.syncClipping();
  if(grid)grid.visible=Boolean(current)&&currentView!=='bottom'&&$('grid').checked;
  if(current && $('xray').checked){
    xrayView??=new XRayView(current.root);xrayView.render(renderer,scene,camera,[grid]);
  }else {
    const draw=()=>{mirrorView?.update(renderer,scene,camera);renderer.render(scene,camera);};
    if(hardwareBatches)hardwareBatches.render(scene,camera,host.clientHeight,draw,{lod:!mirrorView?.materials.size});else draw();
  }
  if(drawingHoverAvailable())partDrawings.renderHover(renderer,camera);else partDrawings.clearHover();
  if(current && !cuttingPicker.active && $('hardware-highlight').checked)hardwareHighlight?.render(renderer,camera);
  if(activePart||activeTreeBranch){
    if(!partSelectionAvailable()||!modelTree.selectionTargets(activePart,activeTreeBranch).some(visibleInHierarchy))selectPart(null);
    else clickHighlight.render(renderer,camera);
  }
  if(current){
    if(cuttingPicker.active)cuttingPicker.render(renderer,camera);
    else{
      labelHighlight.render(renderer,camera);
      modelAnalysis.render(renderer,camera);
    }
  }
  modelDimensions.render(camera,host.clientWidth,host.clientHeight);
  autoDimensions.render(camera,host.clientWidth,host.clientHeight);
  partNumbers.render(renderer,camera,{xray:$('xray').checked});
  sceneNotes.render(camera,host.clientWidth,host.clientHeight);
  ruler.render(camera,host.clientWidth,host.clientHeight);
}
function resize() {
  if (!renderer) return;
  const width = host.clientWidth, height = host.clientHeight;
  if (!width || !height) return;
  // Mobile browser chrome changes the viewport height while scrolling. Resize
  // the drawing surface without changing the user's camera or orbit target.
  renderer.setSize(width, height, false);
  resizeViewerCamera(perspectiveCamera,width/height);resizeViewerCamera(orthographicCamera,width/height);
  needsFrame = true;
}
function setView(view = 'iso') {
  if (!current) return;
  if(!VIEW_PRESETS[view])view='iso';
  const preset=VIEW_PRESETS[view];
  currentView = view;
  const visibleBounds=sceneVisibility?.bounds();
  const bounds = visibleBounds&&!visibleBounds.isEmpty()?visibleBounds:current.bounds.clone();
  bounds.union(modelDimensions.bounds());
  bounds.union(autoDimensions.bounds());
  // BAZIS and this viewer both use +Y as up and +Z as the front.
  camera=preset.projection==='orthographic'?orthographicCamera:perspectiveCamera;
  viewerZoom.setCamera(camera);
  fitViewerCamera(camera,controls,bounds,{direction:new THREE.Vector3(...preset.direction),up:new THREE.Vector3(...preset.up)});
  showPreset(view);
  needsFrame = true;
}
function showPreset(view){
  const preset=VIEW_PRESETS[view],badge = document.createElement('span'); badge.textContent = '3D';
  $('view-name').replaceChildren(document.createTextNode(preset.label + ' '), badge);
  $('mobile-view').value = view;
  document.querySelectorAll('[data-view]').forEach(b => { b.classList.toggle('active', b.dataset.view === view); b.setAttribute('aria-pressed', String(b.dataset.view === view)); });
}
function releasePanelPreview(){
  if(!preliminary)return;
  scene.remove(preliminary.root);disposeModel(preliminary.root);preliminary=null;
}
export function showModelPreview(data,projectId){
  if(current||busy||preliminary)return false;
  initViewer();resize();
  const preview=makePanelPreview(data);
  if(!preview)return false;
  preliminary={...preview,projectId};scene.add(preview.root);
  camera=perspectiveCamera;viewerZoom.setCamera(camera);
  currentView='iso';showPreset('iso');
  fitViewerCamera(camera,controls,preview.bounds,VIEW_PRESETS.iso);
  preliminary.cameraMoved=false;
  environment(preview);
  $('empty-state').hidden=true;viewport.dataset.sceneQuality='preview';
  renderView();needsFrame=false;return true;
}
function environment(model) {
  const center = model.bounds.getCenter(new THREE.Vector3()), span = Math.max(...model.size);
  if (grid) { scene.remove(grid); grid.geometry.dispose(); grid.material.dispose(); }
  const extent = Math.ceil(span * 1.9 / 500) * 500;
  grid = new THREE.GridHelper(extent, Math.round(extent / 100), 0xbfc8b8, 0xd7ddd1);
  grid.material.transparent = true; grid.material.opacity = 0.5;
  // Sub-millimetre offsets prevent coplanar flicker without lowering the floor
  // to the bounding boxes of tilted parts or to a suspended model's bottom.
  grid.position.set(center.x, PROJECT_FLOOR_Y - 0.05, center.z);
  grid.visible = $('grid').checked; scene.add(grid);
  floor.position.set(center.x, PROJECT_FLOOR_Y - 0.1, center.z);
  floor.scale.set(span * 8, span * 8, 1);
  keyLight.position.copy(center).add(new THREE.Vector3(-span * 1.4, span * 2, span * 1.7));
  keyLight.target.position.copy(center);
  const sc = keyLight.shadow.camera;
  Object.assign(sc, { left: -span, right: span, top: span, bottom: -span, near: 1, far: span * 8 }); sc.updateProjectionMatrix();
}
function busyState(value) {
  if(value)selectPart(null);
  busy = value; $('loading').hidden = !value;
  partSearch.setBusy(value);
  for (const id of ['open-file', 'empty-open']) $(id).disabled = value;
  viewport.setAttribute('aria-busy', String(value));
}
function readModel(file) {
  const task = startLocalModelScene(file);
  task.onProgress(event => modelLoadingProgress().update(event));
  cancelPending = task.cancel;
  return task.result.finally(() => { if (cancelPending === task.cancel) cancelPending = null; });
}
export async function openModel(file, projectId = null, prepared = null, {canCreateDrawings = true, canCreateDocumentPacks = true} = {}) {
  viewerLayout.closeVisibilityPopup();
  if (busy) return;
  if (!modelFileFormat(file.name)) return notify('Выберите модель БАЗИС (.b3d) или PRO100 (.sto, .~sto).');
  if (file.size > MAX_FILE) return notify('Файл слишком большой. В этой версии можно открыть модель до 64 МБ.');
  cuttingPicker.cancel();
  const id = ++loadId;
  if(labelScanner.dialog.open)labelScanner.dialog.close();labelScanner.stop();
  $('toast').hidden = true; modelLoadingProgress().update({label:prepared?'Подготавливаем просмотр…':'Читаем геометрию модели…'}); busyState(true);
  try {
    const data = prepared || await readModel(file);
    const isPro100=data.sourceFormat==='pro100';
    if (id !== loadId) return;
    modelLoadingProgress().update({label:'Открываем сцену…'});
    await paintLoading();
    if (id !== loadId) return false;
    initViewer();
    const root = restoreScene(data), outlines = [], meshes = [];
    root.traverse(o => { if (o.userData.category === 'outline') outlines.push(o); if (o.isMesh) meshes.push(o); });
    const next = { ...data.rendered, root, outlines, meshes, bounds: new THREE.Box3(new THREE.Vector3(...data.rendered.min), new THREE.Vector3(...data.rendered.max)), size: new THREE.Vector3(...data.rendered.size) };
    modelAnalysis.reset();labelScanner.reset();areaSelection.reset();ruler.reset();arViewer.reset();projectDocuments.reset();overallDrawings.reset();animationControls.reset();assemblyDrawings.reset(); partDrawings.reset(); panelVisibility?.dispose(); panelVisibility = null; selectingPanels = false;
    xrayView?.dispose();xrayView=null;
    mirrorView?.dispose();mirrorView=null;
    hardwareBatches?.dispose();hardwareBatches=null;
    hardwareHighlight?.dispose();hardwareHighlight=null;
    if (current) { scene.remove(current.root); disposeModel(current.root); }
    textureController?.abort();
    current = next; current.projectId = projectId; current.canCreateDrawings = canCreateDrawings;
    current.canCreateDocumentPacks=canCreateDrawings&&canCreateDocumentPacks;
    resetProjectEdges();
    current.unresolvedEdging=isPro100 && (data.sourceMetrics?.unresolvedEdgingChoices>0 || data.sourceMetrics?.unsupportedEdgingContours>0 ||
      data.notices?.some(notice=>notice.code==='edge-side-choice' || notice.code==='edge-unmapped-contour'));
    componentsDialog.setModel(data.components,data.title);
    panelVisibility = new PanelVisibility(current.root,current.meshes,{includeProfiles:true});
    sceneNotes.setModel(current.root,current.meshes);
    hideSelectionMode = 'parts';
    $('hide-block-list').replaceChildren(new Option('Выбрать по названию…',''),...panelVisibility.blocks.map((block,i)=>new Option(block.path,String(i))));
    areaSelection.setModel(current.root,current.meshes);
    sceneVisibility = new SceneVisibility(current.root,current.meshes);
    modelTree.setModel(panelVisibility,sceneVisibility.fittings);
    ruler.setModel(current.root,current.meshes,PROJECT_FLOOR_Y,sceneVisibility.rooms);
    updateHardwareHighlight();
    if(canCreateDrawings)overallDrawings.setModel(current.root,sceneVisibility.rooms,data.title);
    $('room-visible').disabled=!sceneVisibility.rooms.size;
    $('room-toggle').title=sceneVisibility.rooms.size?`Распознано объектов окружения: ${sceneVisibility.rooms.size}`:'Окружение помещения не распознано.';
    $('room-hint').textContent=sceneVisibility.rooms.size?`Объектов окружения: ${sceneVisibility.rooms.size}.`:'Можно назвать группу «Помещение», «Стены» или «Интерьер» в исходном проекте и обновить модель.';
    $('room-hint').hidden=false;
    const rooms=sceneVisibility.rooms;
    let numberCatalog;
    const model=current;
    const getPartNumbers=()=>numberCatalog??=import('./document-data.js')
      .then(({documentPartNumbers})=>{
        const records=documentPartNumbers(root,{rooms});
        model.partReferenceByNode=new Map(records.map(record=>[record.node,record]));
        return records;
      })
      .catch(error=>{numberCatalog=null;throw error;});
    current.getPartNumbers=getPartNumbers;
    if(canCreateDrawings)partDrawings.setModel(root,current.meshes,getPartNumbers,{rooms,fittings:sceneVisibility.fittings});
    resetPartNumbers();
    partNumbersButton.hidden=!panelVisibility.panelMeshes.size;
    const labelParts=[...panelVisibility.panelMeshes.keys()].filter(part=>{
      for(let node=part;node;node=node.parent)if(rooms.has(node))return false;
      return true;
    });
    let labelSourceHash=data.sourceSha256;
    const canIdentifySource=!!labelSourceHash||(typeof file.arrayBuffer==='function'&&!!globalThis.crypto?.subtle);
    const getSourceSha256=canIdentifySource?()=>labelSourceHash??=(async()=>{
      const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
      return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
    })():undefined;
    if(canCreateDrawings)projectDocuments.setModel(root,rooms,data.title,getSourceSha256,current.canCreateDocumentPacks);
    partSearch.setParts(labelParts,getPartNumbers);
    labelScanner.setParts(labelParts,{title:data.title,getSourceSha256,exportParts:canCreateDrawings?async()=>{
      const [parts,{documentInventoryPart},{isProductionPanel}]=await Promise.all([
        getPartNumbers(),
        import('./document-inventory-part.js'),
        import('./document-production-kinds.js'),
      ]);
      const scannable=new Set(labelParts);
      return parts.filter(({node})=>
        scannable.has(node)&&isProductionPanel(documentInventoryPart(node)));
    }:undefined});
    $('label-drawing').hidden=!canCreateDrawings;
    if(canCreateDrawings){
      const blocks=panelVisibility.blocks.filter(({node})=>{
        for(let p=node;p&&p!==root;p=p.parent)if(rooms.has(p))return false;
        return true;
      });
      assemblyDrawings.setModel(current.root,current.meshes,getPartNumbers,current.canCreateDocumentPacks?blocks:[]);
    }
    animationControls.setModel(current.root);
    modelDimensions.setModel(root);
    autoDimensions.reset();
    $('auto-dimensions-visible').disabled=!panelVisibility.panelMeshes.size;
    current.getAutoDimensions=async()=>{
      const {buildModelAutoDimensions}=await import('./model-auto-dimensions.js');
      return current?.root===root?buildModelAutoDimensions(root,{rooms}):[];
    };
    $('dimensions-visible').disabled=!modelDimensions.entries.length;
    updateDimensionMode();
    $('dimensions-toggle').title=modelDimensions.entries.length?`Размеров в файле: ${modelDimensions.entries.length}. Значения в миллиметрах.`:'В этом файле нет поддерживаемых размеров.';
    $('explode').value = 0; $('explode-value').textContent = '0%';
    applySceneVisibility();
    current.outlines.forEach(o => { o.visible = $('edges').checked; });
    const preserveCamera=preliminary?.cameraMoved&&preliminary.projectId===projectId;
    releasePanelPreview();
    scene.add(current.root);mirrorView=new MirrorView(current.root);hardwareBatches=new HardwareBatches(current.root); environment(current);
    if(!preserveCamera)setView('iso');
    $('empty-state').hidden = true; $('model-info').hidden = false; $('no-model').hidden = true;
    document.querySelectorAll('.model-control').forEach(e => { e.hidden = false; });
    viewerLayout.setAvailable('drawings', canCreateDrawings);
    $('model-source-info').hidden=!isPro100;
    $('hardware-highlight').closest('label').hidden=isPro100;
    $('hardware-visible').closest('label').hidden=isPro100;
    if(isPro100){$('hardware-highlight').checked=false;hardwareLegend($('hardware-highlight-legend'),null,false);}
    updatePanelControls();
    if(viewerLayout.active==='ruler')ruler.start();
    if(viewerLayout.active==='project')showProjectEdges();
    assemblyDrawings.update();
    $('model-title').textContent = data.title;
    $('model-file').textContent = file.name;
    document.querySelector('.sidebar-heading .format-tag').textContent=isPro100?(/\.~sto$/i.test(file.name)?'.~sto':'.sto'):'.b3d';
    document.querySelector('#model-info .loaded span').textContent=isPro100?'Геометрия и материалы PRO100':canCreateDrawings?'Геометрия, присадка и материалы':'Геометрия и материалы';
    $('file-size').textContent = file.size < 1024 * 1024 ? `${Math.round(file.size / 1024)} КБ` : `${(file.size / 1024 / 1024).toFixed(1)} МБ`;
    $('detail-count').textContent = number(current.panelCount + current.profileCount);
    $('object-count').textContent=number(current.importedCount||0);
    $('object-count-row').hidden=!current.importedCount;$('objects-visible').disabled=!sceneVisibility.objectCount;
    $('panel-area').textContent = data.stats.panelAreaM2 == null ? 'Не удалось рассчитать' : data.stats.panelAreaM2.toLocaleString('ru-RU', {minimumFractionDigits: 4, maximumFractionDigits: 4}) + ' м²';
    $('dimensions').textContent = [...current.size].map(number).join(' × ');
    $('render-status').textContent = isPro100?`PRO100 · ${current.panelCount} панелей`:`B3D · ${next.totalHoles} отверстий`;
    const missing = data.stats.unsupported + current.errors.length;
    const details = isPro100?[`PRO100: ${current.panelCount} панелей, ${current.importedCount||0} сеточных объектов. Технологическая присадка и анимации не восстановлены.`]:[`БАЗИС ${String(data.version).split('.')[0] || 'BZ85'}: ${current.panelCount} панелей, ${current.profileCount} профилей, ${current.hardwareCount} сеток фурнитуры и ${current.parametricCount} параметрических креплений. Отверстий: ${current.totalHoles}, пазов: ${current.grooveCount}.`];
    if (data.stats.omittedHardware) details.push(`${data.stats.omittedHardware} объектов крепежа без поддерживаемой сетки пропущены.`);
    if(current.importedCount)details.push(`Импортированных 3D-элементов: ${current.importedCount}.`);
    if (missing) details.push(`Не отображаются ${missing} объектов со сложной геометрией.`);
    if(!isPro100)details.push('Форма параметрического крепежа восстановлена по его размерам; мелкая резьба и точная форма механизмов могут отличаться от изделий производителя.');
    if(isPro100&&data.warnings?.length)details.push(...data.warnings.slice(0,8));
    $('import-details').textContent = details.join(' ');
    if (thumbnailURL) URL.revokeObjectURL(thumbnailURL);
    thumbnailURL = data.thumbnail instanceof Uint8Array ? URL.createObjectURL(new Blob([data.thumbnail], { type: 'image/png' })) : null;
    $('model-preview').hidden = !thumbnailURL;
    $('preview-placeholder').toggleAttribute('hidden', !!thumbnailURL);
    if (thumbnailURL) $('model-preview').src = thumbnailURL;
    // This read-only diagnostic summary is also useful for local browser QA.
    window.viewerState = { sourceFormat:data.sourceFormat||'b3d', capabilities:data.capabilities, title: data.title, version: data.version, stats: data.stats, rendered: data.rendered, size: [...current.size], errors: [...data.issues, ...current.errors] };
    needsFrame = true;
    modelLoadingProgress().update({label:'Модель готова',loaded:1,total:1});
    await paintLoading();
    if(id!==loadId)return false;
    viewport.dataset.sceneQuality='exact';
    return true;
  } catch (e) { if (id === loadId) { releasePanelPreview();delete viewport.dataset.sceneQuality;notify(e.message); if (!current) $('empty-state').hidden = false; } return false; }
  finally { if (id === loadId) busyState(false); }
}
$('toast-close').onclick = () => { $('toast').hidden = true; };
function updatePanelControls() {
  partDrawings.clearHover();
  const selected = panelVisibility?.selected.size || 0, hidden = panelVisibility?.hidden.size || 0;
  const blocks = hideSelectionMode === 'blocks';
  $('hide-mode-parts').setAttribute('aria-pressed',String(!blocks));
  $('hide-mode-blocks').setAttribute('aria-pressed',String(blocks));
  $('hide-mode-parts').disabled = !panelVisibility?.panelMeshes.size;
  $('hide-mode-blocks').disabled = !panelVisibility?.blocks.length;
  $('hide-mode-blocks').title = panelVisibility?.blocks.length ? '' : 'В этой модели нет блоков или групп БАЗИС с геометрией';
  $('hide-block-picker').hidden = !blocks;
  for(const option of $('hide-block-list').options) if(option.value !== '') {
    const node=panelVisibility?.blocks[Number(option.value)]?.node;
    option.disabled=!node || !visibleInHierarchy(node) || !panelVisibility.blockMeshes.get(node).some(visibleInHierarchy);
  }
  $('panel-selection-hint').textContent = blocks ? 'Отметьте группы и нажмите «Скрыть». Повторное нажатие снимает выбор.' : 'Отметьте детали и нажмите «Скрыть». Повторное нажатие снимает выбор.';
  const names=blocks ? (panelVisibility?.blocks.filter(b=>panelVisibility.selected.has(b.node)).map(b=>b.path).join('; ') || '') : '';
  $('panel-selection-name').textContent=names;
  $('panel-selection-name').title=names;
  $('panel-selection-name').hidden=!selectingPanels || !names;
  for (const [kind,id] of [['facades','hide-facades'],['backs','hide-back-panels']]) {
    const available = matchingPanels(kind).filter(visibleInHierarchy).length;
    const label = kind === 'facades' ? 'Скрыть фасады' : 'Скрыть задние стенки';
    $(id).disabled = !available;
    $(id).textContent = label + (available ? ` · ${available}` : '');
    $(id).title = available ? '' : 'Нет видимых деталей с подходящим названием' + (kind === 'backs' ? ' и толщиной' : '');
  }
  const hiddenBlocks=panelVisibility ? [...panelVisibility.hidden].filter(n=>panelVisibility.blockMeshes.has(n)).length : 0;
  $('panel-hidden-count').textContent = hidden ? `Скрыто деталей: ${hidden-hiddenBlocks}` + (hiddenBlocks ? ` · блоков и групп: ${hiddenBlocks}` : '') : 'Нет отдельно скрытых деталей или групп';
  $('panel-selected-count').textContent = `${blocks ? 'Групп' : 'Выбрано'}: ${selected}`;
  $('hide-selected-panels').disabled = !selected;
  $('restore-hidden-panels').disabled = !hidden;
  $('restore-panels-in-view').hidden = !hidden;
  $('restore-panels-in-view').textContent = `Показать скрытое · ${hidden}`;
  $('panel-selection-actions').hidden = !selectingPanels;
  $('panel-selection-hint').hidden = !selectingPanels;
  $('panel-selection-tools').hidden = !current || areaSelection.active || ruler?.active || (!selectingPanels && !hidden);
  viewport.classList.toggle('panel-picking',selectingPanels||areaSelection.active);
  viewport.classList.toggle('ruler-picking',Boolean(ruler?.active)); needsFrame = true;
  modelTree.refresh();
}
function matchingPanels(kind) {
  const input = $('back-panel-max-thickness');
  const maxThickness = input.validity.valid ? input.valueAsNumber : NaN;
  return panelVisibility?.namedPanels(kind,{maxThickness,excluded:sceneVisibility?.rooms}) || [];
}
function hideNamedPanels(kind) {
  const panels = matchingPanels(kind);
  ruler?.finish();
  areaSelection.finish(); assemblyDrawings.endPicking(); selectingPanels = false;
  panelVisibility?.hidePanels(panels); updatePanelControls();
  if (matchMedia('(max-width:900px)').matches) viewport.scrollIntoView({block:'start'});
}
$('hide-facades').onclick = () => hideNamedPanels('facades');
$('hide-back-panels').onclick = () => hideNamedPanels('backs');
$('back-panel-max-thickness').oninput = updatePanelControls;
for(const mode of ['parts','blocks']) $('hide-mode-'+mode).onclick=()=>{
  if(hideSelectionMode!==mode)cancelPanelSelection();
  hideSelectionMode=mode; $('hide-block-list').value=''; beginPanelSelection(); updatePanelControls();
};
$('hide-block-list').onchange=()=>{
  const input=$('hide-block-list');
  if(input.value==='')return;
  const block=panelVisibility?.blocks[Number(input.value)];input.value='';
  if(!block)return;
  beginPanelSelection();panelVisibility.toggle(block.node);updatePanelControls();
};
function cancelPanelSelection() { ruler?.finish();areaSelection.finish();selectingPanels = false; panelVisibility?.clearSelection(); updatePanelControls(); }
async function pickCuttingParts(options) {
  if(!panelVisibility||busy||cuttingPicker.active||$('workspace').hidden)return null;
  if(!options.parts.some(({node})=>panelVisibility.panelMeshes.get(node)?.length)){
    notify('В модели нет деталей с доступной геометрией для выбора.');
    return null;
  }
  cancelPanelSelection();
  assemblyDrawings.endPicking();
  sceneNotes.cancelPlacement();
  animationControls.pause();
  selectPart(null);
  const sidebar=viewerLayout.sidebar,wasInert=sidebar.inert;
  sidebar.inert=true;
  try{return await cuttingPicker.pick(options);}
  finally{sidebar.inert=wasInert;}
}
function beginPanelSelection() {
  if (!panelVisibility || selectingPanels || !(hideSelectionMode==='blocks'?panelVisibility.blocks.length:panelVisibility.panelMeshes.size)) return;
  areaSelection.finish();
  ruler?.finish();
  assemblyDrawings.endPicking();
  selectingPanels = true; updatePanelControls();
  if (matchMedia('(max-width:900px)').matches) viewport.scrollIntoView({block:'start'});
  renderer.domElement.focus({preventScroll:true});
}
$('cancel-panel-selection').onclick = cancelPanelSelection;
$('hide-selected-panels').onclick = () => { if (!panelVisibility?.selected.size) return; panelVisibility.hideSelected(); selectingPanels = false; updatePanelControls(); };
function restorePanels() { panelVisibility?.showHidden(); applySceneVisibility(); selectingPanels = false; updatePanelControls(); }
$('restore-hidden-panels').onclick = restorePanels;
$('restore-panels-in-view').onclick = restorePanels;
function installPanelPicking(canvas) {
  const pointers = new Set(), raycaster = new THREE.Raycaster(), point = new THREE.Vector2();
  let tap = null, multiple = false, hoverFrame = 0, hoverPointer = null;
  const clearHover=()=>{
    if(hoverFrame)cancelAnimationFrame(hoverFrame);
    hoverFrame=0;hoverPointer=null;partDrawings.clearHover();
  };
  const pointRay=(x,y,rect)=>{
    point.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);
    camera.updateMatrixWorld();raycaster.setFromCamera(point,camera);
  };
  const canAnimate=()=>Boolean(current&&!busy&&animationControls.controller?.entries.length&&
    !cuttingPicker.active&&!ruler?.active&&!areaSelection.active&&!selectingPanels&&!assemblyDrawings.picking&&!sceneNotes.placing);
  const animationBlockAt=(x,y)=>{
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return null;
    pointRay(x,y,rect);
    current.root.updateWorldMatrix(true,true);
    // A stationary surface in front of a drawer also intercepts the gesture.
    const hit=raycaster.intersectObjects(current.meshes.filter(visibleInHierarchy),false)[0];
    return animationControls.controller.entryForObject(hit?.object);
  };
  shortcuts.bindAnimationClick(canvas,controls,{
    canAnimate,targetAt:animationBlockAt,
    activate:block=>animationControls.toggleEntry(block)?'Открываем блок':'Закрываем блок',
  });
  canvas.addEventListener('pointerdown', e => {
    clearHover();
    pointers.add(e.pointerId);
    if (pointers.size > 1) { multiple = true; tap = null; }
    else if (current && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey) tap = {id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  },true);
  canvas.addEventListener('pointermove', e => {
    if (tap?.id === e.pointerId && Math.hypot(e.clientX-tap.x,e.clientY-tap.y) > 6) tap.moved = true;
    if(e.pointerType==='touch'||e.buttons||tap||busy){clearHover();ruler?.clearHover();return;}
    if(ruler?.active){
      clearHover();
      const rect=canvas.getBoundingClientRect();
      pointRay(e.clientX,e.clientY,rect);ruler.hover(raycaster,camera,rect,{xray:$('xray').checked});
      return;
    }
    if(!drawingHoverAvailable()){clearHover();return;}
    hoverPointer=[e.clientX,e.clientY];
    if(!hoverFrame)hoverFrame=requestAnimationFrame(()=>{
      hoverFrame=0;
      if(!hoverPointer||!drawingHoverAvailable()){clearHover();return;}
      const [x,y]=hoverPointer;hoverPointer=null;
      const rect=canvas.getBoundingClientRect();
      if(!rect.width||!rect.height||x<rect.left||x>rect.right||y<rect.top||y>rect.bottom){clearHover();return;}
      pointRay(x,y,rect);partDrawings.hover(raycaster);
    });
  },true);
  canvas.addEventListener('pointerleave',()=>{clearHover();ruler?.clearHover();});
  canvas.addEventListener('wheel',clearHover,{passive:true});
  canvas.addEventListener('pointerup', e => {
    const choose = !busy && panelVisibility && !document.querySelector('dialog[open]') && !multiple && tap?.id === e.pointerId && !tap.moved && Math.hypot(e.clientX-tap.x,e.clientY-tap.y) <= 6;
    pointers.delete(e.pointerId); tap = null; if (!pointers.size) multiple = false;
    if (!choose) return;
    const rect = canvas.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
    pointRay(e.clientX,e.clientY,rect);
    if(cuttingPicker.active)cuttingPicker.choose(panelVisibility.pick(raycaster));
    else if(ruler.active)ruler.pick(raycaster,camera,rect,e.pointerType,{xray:$('xray').checked});
    else if(areaSelection.active) areaSelection.pick(raycaster);
    else if (selectingPanels) {
      const panel = panelVisibility.pick(raycaster,{blocks:hideSelectionMode==='blocks'});
      if (panel) { panelVisibility.toggle(panel); updatePanelControls(); }
    } else if(assemblyDrawings.picking) assemblyDrawings.pick(raycaster);
    else if(sceneNotes.placing) sceneNotes.pick(raycaster);
    else {
      const part=modelTree.pick(raycaster)||partDrawings.target(raycaster);
      if(part)labelScanner.clear();
      selectPart(part);
    }
  },true);
  canvas.addEventListener('pointercancel', e => { clearHover(); pointers.delete(e.pointerId); tap = null; if (!pointers.size) multiple = false; },true);
  window.addEventListener('blur', () => { clearHover(); pointers.clear(); tap = null; multiple = false; });
}

function focusDrawingSide(part,side) {
  if(!current||!part||part.userData.bentPanel||part.userData.drawing?.bent)return;
  if(assemblyDrawings.dialog.open)assemblyDrawings.dialog.close();
  for(let node=part;node&&node!==current.root;node=node.parent) if(panelVisibility.hidden.delete(node))node.visible=true;
  applySceneVisibility();updatePanelControls();
  current.root.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(part);
  const local=({A:[0,0,1],B:[0,0,-1],left:[-1,0,0],right:[1,0,0],bottom:[0,-1,0],top:[0,1,0]})[side];
  const up=side==='A'||side==='B'?[0,1,0]:side==='left'||side==='right'?[0,0,1]:[0,0,-1];
  fitViewerCamera(camera,controls,bounds,{direction:new THREE.Vector3(...local).transformDirection(part.matrixWorld),up:new THREE.Vector3(...up).transformDirection(part.matrixWorld),padding:1.2});
  $('view-name').textContent=`${part.name} · ${side}`;
  $('mobile-view').value = '';
  document.querySelectorAll('[data-view]').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false');});
  if(matchMedia('(max-width:900px)').matches)viewport.scrollIntoView({block:'start'});
  needsFrame=true;
}

function focusAnimatedBlock(block) {
  if(!current||!block)return;
  current.root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(block);if(bounds.isEmpty())return;
  const direction=new THREE.Vector3(1.2,.65,2.5).transformDirection(block.matrixWorld);
  fitViewerCamera(camera,controls,bounds,{direction,padding:1.2});needsFrame=true;
  if(matchMedia('(max-width:900px)').matches)viewport.scrollIntoView({block:'start'});
}

function focusLabelParts(parts,analysisBounds) {
  if(!current||!parts.length)return;
  current.root.updateWorldMatrix(true,true);
  const bounds=analysisBounds?new THREE.Box3(new THREE.Vector3(...analysisBounds[0]),new THREE.Vector3(...analysisBounds[1])).applyMatrix4(current.root.matrixWorld):new THREE.Box3();
  if(!analysisBounds)parts.forEach(part=>bounds.union(new THREE.Box3().setFromObject(part)));
  if(bounds.isEmpty())return;
  const direction=camera.position.clone().sub(controls.target).normalize();
  fitViewerCamera(camera,controls,bounds,{direction,padding:1.45,minRadius:50});needsFrame=true;
}

function focusSceneNote(node,localPoint,surfaces=[]) {
  if(!current||!node)return false;
  cancelPanelSelection();
  assemblyDrawings.endPicking();
  animationControls.pause();
  for(let part=node;part&&part!==current.root;part=part.parent){
    if(panelVisibility.hidden.delete(part))part.visible=true;
    if(sceneVisibility.rooms.has(part))$('room-visible').checked=true;
    if(sceneVisibility.fittings.has(part)||part.userData.category==='hardware')$('hardware-visible').checked=true;
    if(part.userData.category==='object')$('objects-visible').checked=true;
    if(part.userData.category==='helper')$('helpers-visible').checked=true;
  }
  applySceneVisibility();
  updatePanelControls();
  if(!visibleInHierarchy(node))return false;
  node.updateWorldMatrix(true,true);
  const point=node.localToWorld(new THREE.Vector3(...localPoint));
  if(!point.toArray().every(Number.isFinite))return false;

  // Find a viewing direction from the chosen surface, including a cabinet back.
  // The exact anchor remains the camera target, even on a large panel.
  let direction=camera.position.clone().sub(controls.target).normalize(),nearest=Infinity;
  for(const mesh of surfaces){
    if(!visibleInHierarchy(mesh))continue;
    const geometry=mesh.geometry;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const bounds=geometry.boundingBox,local=mesh.worldToLocal(point.clone());
    if(bounds.isEmpty()||bounds.distanceToPoint(local)>.5)continue;
    const normalMatrix=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    for(const axis of ['x','y','z'])for(const [side,sign] of [['min',-1],['max',1]]){
      const face=local.clone();
      face[axis]=bounds[side][axis];
      const distance=mesh.localToWorld(face).distanceToSquared(point);
      if(distance>=nearest)continue;
      nearest=distance;
      direction.set(0,0,0);
      direction[axis]=sign;
      direction.applyNormalMatrix(normalMatrix);
    }
  }
  camera=perspectiveCamera;
  viewerZoom.setCamera(camera);
  const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3()).length();
  const radius=THREE.MathUtils.clamp(size*.28,60,480),extent=new THREE.Vector3(radius,radius,radius);
  const bounds=new THREE.Box3(point.clone().sub(extent),point.clone().add(extent));
  if(!fitViewerCamera(camera,controls,bounds,{direction,up:[0,1,0],padding:1.05}))return false;
  currentView='iso';
  $('view-name').textContent='Место заметки';
  mobileView.value='';
  document.querySelectorAll('[data-view]').forEach(button=>{button.classList.remove('active');button.setAttribute('aria-pressed','false');});
  if(matchMedia('(max-width:900px)').matches)viewport.scrollIntoView({block:'start'});
  needsFrame=true;
  return true;
}

document.querySelectorAll('[data-view]').forEach(button => {
  const {view}=button.dataset;
  mobileView.add(new Option(button.textContent.trim(),view,false,view===currentView));
  button.onclick=()=>setView(view);
});
mobileView.onchange=()=>setView(mobileView.value);
$('fit').onclick = () => setView(currentView);
async function saveViewerSnapshot(event) {
  if(!current||busy)return;
  const button=event.currentTarget,title=$('model-title').textContent||'Модель';button.disabled=true;
  try{
    renderView();
    const blob=await captureViewerImage(host);
    const link=document.createElement('a'),url=URL.createObjectURL(blob);
    link.href=url;link.download=title.replace(/[<>:"/\\|?*]/g,'_')+' · снимок.png';
    link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }catch(error){notify(error.message||'Не удалось сохранить снимок. Попробуйте ещё раз.');}
  finally{button.disabled=false;}
}
$('viewer-snapshot').onclick=$('ruler-snapshot').onclick=saveViewerSnapshot;
$('edges').onchange = e => { current?.outlines.forEach(o => { o.visible = e.target.checked; }); needsFrame = true; };
function updateHardwareHighlight(){
  const enabled=$('hardware-highlight').checked;
  if(enabled&&current)hardwareHighlight??=new HardwareHighlight(current.root,{fittings:sceneVisibility?.fittings});
  hardwareLegend($('hardware-highlight-legend'),hardwareHighlight,enabled&&!!current);needsFrame=true;
}
$('hardware-highlight').onchange=()=>{
  if($('hardware-highlight').checked){$('hardware-visible').checked=true;applySceneVisibility();}
  updateHardwareHighlight();
};
$('xray-quick').onclick = () => $('xray').click();
$('xray').onchange = () => {
  const active=$('xray').checked;$('xray-hint').hidden=!active;ruler.clearHover();
  $('xray-quick').setAttribute('aria-pressed',String(active));
  $('edges').disabled=active;$('textures-visible').disabled=active;needsFrame=true;
};
$('grid').onchange = e => { if (grid) grid.visible = e.target.checked; needsFrame = true; };
$('shadows-visible').onchange = e => {
  if(renderer)renderer.shadowMap.enabled=e.target.checked;
  needsFrame=true;
};
function applySceneVisibility(){
  partDrawings.clearHover();
  sceneVisibility?.apply({room:$('room-visible').checked,objects:$('objects-visible').checked,hardware:$('hardware-visible').checked,helpers:$('helpers-visible').checked},panelVisibility?.hidden);
  if(floor&&current)floor.visible=$('room-visible').checked;
  needsFrame=true;
}
for(const id of ['room-visible','hardware-visible','objects-visible','helpers-visible'])$(id).onchange=()=>{cancelPanelSelection();applySceneVisibility();updatePanelControls();};
async function updateDimensionMode(){
  const native=$('dimensions-visible'),automatic=$('auto-dimensions-visible');
  modelDimensions.setEnabled(native.checked&&!native.disabled);
  autoDimensions.setEnabled(automatic.checked&&!automatic.disabled);
  needsFrame=true;
  if(!current||!automatic.checked||automatic.disabled||autoDimensions.root)return;
  const model=current;
  try{
    model.autoDimensions??=model.getAutoDimensions();
    const entries=await model.autoDimensions;
    if(current!==model||!automatic.checked||autoDimensions.root)return;
    autoDimensions.setAutomatic(model.root,entries);
    autoDimensions.setEnabled(true);
    needsFrame=true;
    if(!entries.length){automatic.checked=false;notify('В этой модели нет геометрии для авторазмеров.');}
  }catch(error){
    if(current!==model)return;
    model.autoDimensions=null;
    if(automatic.checked){automatic.checked=false;notify('Не удалось рассчитать авторазмеры.');}
    console.error(error);
  }
}
for(const [id,other] of [['dimensions-visible','auto-dimensions-visible'],['auto-dimensions-visible','dimensions-visible']]){
  $(id).onchange=event=>{
    if(event.target.checked)$(other).checked=false;
    updateDimensionMode();
  };
}
$('explode').oninput = e => {
  partDrawings.clearHover();
  if (!current) return;
  modelAnalysis.poseChanged();
  animationControls.closeAll();
  sceneVisibility.explode(Number(e.target.value)/100);
  $('explode-value').textContent = `${e.target.value}%`; needsFrame = true;
};
function updateMaterialMaps() {
  if(current)updateMaterialAppearance(current.root,$('textures-visible').checked);
  needsFrame = true;
}
$('textures-visible').onchange = updateMaterialMaps;
export async function captureModelThumbnail(width = 480, height = 360) {
  if (!current || !renderer) return null;
  renderView();
  const src = renderer.domElement;
  if (!src.width || !src.height) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f6f7f5';
  ctx.fillRect(0, 0, width, height);
  const scale = Math.min(width / src.width, height / src.height);
  const dw = Math.round(src.width * scale), dh = Math.round(src.height * scale);
  ctx.drawImage(src, Math.round((width - dw) / 2), Math.round((height - dh) / 2), dw, dh);
  return await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}
export async function applyModelTextures(modelId, materials, resourceBase = `/api/models/${modelId}`, options = {}) {
  const model = current; if (!model || model.projectId !== modelId) return {loaded:0,failed:0,cancelled:true};
  textureController?.abort(); const controller = new AbortController(); textureController = controller;
  if(options.prefetch)controller.signal.addEventListener('abort',options.prefetch.cancel,{once:true});
  // Bound the whole refresh too, so a large set of unavailable images cannot stall the view.
  const deadline = setTimeout(()=>controller.abort(),45000);
  model.texturePending??=new Set();
  applyMaterialAppearance(model.root,materials);updateMaterialMaps();
  for(const slot of options.slots||materials.filter(m=>m.hasTexture).map(m=>m.slot))model.texturePending.add(slot);
  for(const m of materials)if(m.mode==='color'||!m.hasTexture)model.texturePending.delete(m.slot);
  const groups=textureGroups(model.root,materials,model.texturePending);
  let refreshed;
  try {
    refreshed=await loadTextureGroups(groups,{
      signal:controller.signal,onProgress:options.onProgress,
      load:info=>options.prefetch?options.prefetch.load(info):loadTextureImage(textureURL(resourceBase,info),{signal:controller.signal}),
      apply:({info,targets},image)=>{
        if(model!==current || controller.signal.aborted)return;
        const base=new THREE.Texture(image);base.colorSpace=THREE.SRGBColorSpace;base.wrapS=base.wrapT=THREE.RepeatWrapping;
        base.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
        for(const m of targets){
          const map=base.clone();map.needsUpdate=true;
          applyTextureTransform(map,m,info);
          m._baseColor??=m.color.getHex();m._bazisMap?.dispose();m._bazisMap=map;
          updateMaterialMap(m,$('textures-visible').checked);
        }
        base.dispose();model.texturePending.delete(info.slot);needsFrame=true;
      }
    });
  } finally {clearTimeout(deadline);if(options.prefetch)controller.signal.removeEventListener('abort',options.prefetch.cancel);}
  if(model!==current || textureController!==controller)return {...refreshed,cancelled:true};
  $('texture-summary').textContent=`С текстурой: ${materials.filter(m=>m.hasTexture&&m.mode!=='color').length} · С цветом: ${materials.filter(m=>m.mode==='color').length} · Всего материалов: ${materials.length}`;
  if(!options.onProgress && (refreshed.failed||refreshed.cancelled))notify('Часть текстур не загрузилась для просмотра. Переоткройте модель, когда соединение восстановится.');
  if(window.viewerState){const mapped=new Set();model.root.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m._bazisMap)mapped.add(m);});});window.viewerState.textures=mapped.size;}
  return refreshed;
}
function zoom(factor) {
  if (!current) return;
  viewerZoom.step(factor);
}
$('zoom-in').onclick = () => zoom(0.82); $('zoom-out').onclick = () => zoom(1.22);
partNumbersButton.onclick=async()=>{
  if(!current||busy)return;
  const model=current;
  if(!partNumbersReady){
    partNumbersButton.disabled=true;
    try{
      const parts=await model.getPartNumbers();
      if(current!==model)return;
      partNumbers.setModel(parts.map(({node,displayNumber})=>({node,number:displayNumber})),model.meshes);
      partNumbersReady=true;
      if(!parts.length){partNumbersButton.hidden=true;return;}
    }catch(error){
      console.error('Не удалось показать номера деталей',error);
      return;
    }finally{if(current===model)partNumbersButton.disabled=false;}
  }
  const enabled=partNumbersButton.getAttribute('aria-pressed')!=='true';
  partNumbers.setEnabled(enabled);
  partNumbersButton.setAttribute('aria-pressed',String(enabled));
  needsFrame=true;
};
$('fullscreen').onclick = async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await viewport.requestFullscreen(); }
  catch { notify('Полноэкранный режим недоступен в этом окне браузера.'); }
};
function cancelViewerTool() {
  if(sceneNotes.cancelPlacement())return true;
  if(activePart||activeTreeBranch){selectPart(null);return true;}
  if(ruler.active){ruler.finish();return true;}
  if(areaSelection.active){areaSelection.finish();return true;}
  if(assemblyDrawings.picking){assemblyDrawings.endPicking();return true;}
  if(selectingPanels){cancelPanelSelection();return true;}
  return false;
}
function runShortcut(id) {
  if(id==='clearSelection'){
    if(assemblyDrawings.dialog.open)return assemblyDrawings.clearSelectedItem();
    if(!(activePart||activeTreeBranch)||!partSelectionAvailable())return false;
    selectPart(null);
    return 'Выделение снято';
  }
  const toggles={xray:['xray','Рентген'],highlight:['hardware-highlight','Подсветка крепежа'],textures:['textures-visible','Текстуры'],edges:['edges','Контуры'],grid:['grid','Сетка'],dimensions:['dimensions-visible','Размеры из БАЗИСа'],rooms:['room-visible','Окружение помещения'],objects:['objects-visible','3D-объекты'],hardware:['hardware-visible','Крепёж и фурнитура'],helpers:['helpers-visible','Вспомогательные объекты']};
  if(toggles[id]){
    const [control,label]=toggles[id],input=$(control);
    if(input.disabled)return label+': недоступно в текущем режиме или модели';
    input.click();return label+(input.checked?' — включено':' — выключено');
  }
  if(id==='ruler'||id==='rulerElements'||id==='rulerFloor'){
    if(id==='ruler'&&ruler.active){ruler.finish();return 'Измерение завершено';}
    if(id!=='ruler'){
      const select=$('ruler-snap');select.value=id==='rulerFloor'?'floor':'elements';select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    viewerLayout.select('ruler');ruler.start();
    return id==='rulerFloor'?'Выберите элемент для замера до нуля проекта':id==='rulerElements'?'Выберите два элемента':'Линейка включена';
  }
  if(id==='rulerClear'){
    if(!ruler.active)return 'Откройте линейку для сброса размеров';
    ruler.clear();return 'Размеры сброшены';
  }
  if(id==='area'){$('panel-area-start').click();return areaSelection.active?'Выберите панели для расчёта площади':'Расчёт площади завершён';}
  if(id==='hideSelected'){
    if(selectingPanels&&panelVisibility.selected.size){$('hide-selected-panels').click();return 'Выбранные элементы скрыты';}
    if(selectingPanels)cancelPanelSelection();else beginPanelSelection();return selectingPanels?`Выберите ${hideSelectionMode==='blocks'?'группы':'детали'} и нажмите сочетание ещё раз`:'Выбор отменён';
  }
  const buttons={facades:'hide-facades',backs:'hide-back-panels',restore:'restore-hidden-panels',pause:'animation-pause',fit:'fit',zoomIn:'zoom-in',zoomOut:'zoom-out',fullscreen:'fullscreen'};
  if(buttons[id]){
    const button=$(buttons[id]);if(button.disabled)return 'Нет доступных элементов для этого действия';button.click();return;
  }
  if(['iso','front','side','top','isometric'].includes(id)){setView(id);return;}
  if(id==='animate'){
    const entries=animationControls.selected();if(!entries.length)return 'В модели нет блоков с анимацией';
    const controller=animationControls.controller;
    const opened=entries.some(e=>(controller.tracks.get(e)?.target??e.amount)>.5);
    animationControls.play(opened?0:1);return opened?'Закрываем блоки':'Открываем блоки';
  }
  if(id==='explode'){
    const input=$('explode');input.value=Number(input.value)?0:50;input.dispatchEvent(new Event('input',{bubbles:true}));
    return Number(input.value)?'Детали разнесены на 50%':'Детали собраны';
  }
}
export function clearModel() {
  releasePanelPreview();delete viewport.dataset.sceneQuality;
  viewerLayout.closeVisibilityPopup();
  cuttingPicker.cancel();
  viewerLayout.setAvailable('drawings', false);
  sceneNotes.reset();
  modelTree.reset();
  partSearch.reset();
  selectPart(null);
  ruler.reset();
  modelAnalysis.reset();
  labelScanner.reset();
  areaSelection.reset();
  arViewer.reset();
  overallDrawings.reset();
  componentsDialog.reset();
  resetProjectEdges();
  projectDocuments.reset();
  modelDimensions.reset();$('dimensions-visible').disabled=true;
  autoDimensions.reset();$('auto-dimensions-visible').disabled=true;
  resetPartNumbers();
  textureController?.abort();
  ++loadId; cancelPending?.(); busyState(false);
  animationControls.reset();assemblyDrawings.reset();
  partDrawings.reset();
  panelVisibility?.dispose(); panelVisibility = null; selectingPanels = false;
  sceneVisibility=null;$('room-visible').disabled=true;$('objects-visible').disabled=true;$('room-hint').hidden=true;
  xrayView?.dispose();xrayView=null;
  mirrorView?.dispose();mirrorView=null;
  hardwareBatches?.dispose();hardwareBatches=null;
  hardwareHighlight?.dispose();hardwareHighlight=null;hardwareLegend($('hardware-highlight-legend'),null,false);
  if (current) { scene.remove(current.root); disposeModel(current.root); current = null; }
  if (thumbnailURL) { URL.revokeObjectURL(thumbnailURL); thumbnailURL = null; }
  if (grid) grid.visible = false;
  if (floor) floor.visible = false;
  $('model-source-info').hidden=true;
  $('hardware-highlight').closest('label').hidden=false;$('hardware-visible').closest('label').hidden=false;
  $('model-info').hidden = true; $('empty-state').hidden = false; $('no-model').hidden = false;
  $('model-preview').removeAttribute('src');
  document.querySelectorAll('.model-control').forEach(e => { e.hidden = true; });
  window.viewerState = null; needsFrame = true;
  updatePanelControls();
}
