import {documentLabel} from './document-locale.js';
import {documentEntryControls} from './document-launcher.js';
import {withRequestTimeout} from './request-abort.js';
import {documentData} from './document-data.js';
import {createDocumentBlockSource} from './document-block-source.js';
import {generateDocuments} from './document-generate.js';
import {generateDocumentBundle,DOCUMENT_FILE_TITLES} from './document-bundle.js';
import {generateProductionBundle} from './document-production-bundle.js';
import {generateStandaloneCuttingFiles} from './document-production-cutting-files.js';
import {documentArchive,documentFileName,documentPDFFileName} from './document-archive.js';
import {printDocumentSheet} from './document-sheet-print.js';
import {ASSEMBLY_VIEW_LABELS,ASSEMBLY_SPECIFICATION_SECTIONS,normalizeAssemblySpecificationSections,normalizeAssemblyViews} from './document-technical-pages.js';
import {escapeText,mm} from './drawing-svg.js';
import {cuttingGrain,cuttingMaterials,nextCuttingStockId,cuttingPartKey,cuttingPartSignature,cuttingPartSettings,documentBlankSize,MAX_CUTTING_GLUE_ALLOWANCE,validCuttingGlueAllowance} from './document-cutting-data.js';
import {deriveCuttingGrainLayout} from './document-cutting-grain-layout.js';
import {CUTTING_LABEL_LIMITS,DEFAULT_CUTTING_LABEL_FORMAT} from './document-cutting-labels.js';
import {selectDocumentDimensionModules} from './document-dimensions.js';
import {specialPanelKind} from './document-panel-kinds.js';
import {DOCUMENT_LINE_COLORS,normalizeDocumentLineStyle} from './document-line-style.js';
import {documentSettingsTemplate,applyDocumentSettingsTemplate} from './document-settings-template.js';
import {inferSheetFormat,materialSheetSettings} from './document-sheet-format.js';
import {CuttingSession,matchingCuttingPlan} from './document-cutting-session.js';
import {openMaterialUsage,closeMaterialUsage} from './material-usage-ui.js';
import {calculateMaterialUsage} from './material-usage-calculation.js';
import {cuttingPartOrderOptions} from './document-cutting-workspace.js';
import {DocumentPackageSession} from './document-package-session.js';
import {DocumentCoverSettings} from './document-cover-ui.js';
import {groupDocumentModules} from './document-module-identity.js';
import {isGolaModule} from './document-production-kinds.js';
import {AssemblyDimensionEditor} from './document-assembly-dimension-ui.js';
import {DocumentSheetViewport} from './document-sheet-viewport.js';
import {AssemblySheetSelection} from './document-sheet-selection.js';

const STAMP_FIELDS=['company','product','order','developer','quantity','client','date','readyDate','information'];
const CUTTING_LABEL_FIELDS={width:'Ширина этикетки, мм',height:'Высота этикетки, мм',gap:'Зазор между этикетками, мм'};
const CUTTING_LABEL_INPUTS=Object.keys(CUTTING_LABEL_FIELDS).map(field=>'cutting-label-'+field).concat('cutting-label-media','cutting-label-content');
const STAMP_STORAGE='mebelview-document-stamp-v1:';
const TEMPLATE_STORAGE='mebelview-document-templates-v1';
const FULL_PACKS=['general','production'];
const REFERENCE_ASSEMBLY_PACKS=['assembly-classic',...FULL_PACKS];
const ASSEMBLY_PACKS=['assembly',...REFERENCE_ASSEMBLY_PACKS];
const PACKS={production:{title:'Производственный комплект'},general:{title:'Полный комплект · отдельные PDF'},'assembly-classic':{title:'Сборочные чертежи'},assembly:{title:'Общий и сборочные чертежи'},steps:{title:'Комплект пошаговой сборки'},parts:{title:'Присадка и чертежи деталей'},'parts-length':{title:'Присадка вдоль длины'},cutting:{title:'Карты раскроя'},'cutting-specification':{title:'Спецификация раскроя'},procurement:{title:'Ведомости'}};
const PACK_ENTRIES=['steps-open','parts-open','cutting-open'];
const PACK_TABS={procurement:'Ведомости',parts:'Присадка и чертежи','assembly-classic':'Сборочные чертежи',steps:'Пошаговая сборка',assembly:'Общий чертёж'};
const CUT_MODES={saw:'Форматная пила',cnc:'Нестинг ЧПУ'};
const CUT_TABS={settings:'Параметры',materials:'Материалы и остатки',parts:'Склейка',edges:'Кромки и пазы',grain:'Непрерывный рисунок',facades:'Фасады',editor:'Редактор',print:'Печать'};
const CNC_SHARED_TABS=['materials','parts','print'];
const tabButtons=(tabs,prefix,panel)=>Object.entries(tabs).map(([id,label],index)=>
  `<button id="documents-${prefix}-${id}" type="button" role="tab" aria-controls="documents-${panel||'cut-panel-'+id}" aria-selected="${index===0}" tabindex="${index===0?0:-1}">${documentLabel(label)}</button>`).join('');
const CUTTING_FIELDS=['cutting-kerf','cutting-trim','cutting-jointing-allowance','cutting-min-remnant-length','cutting-min-remnant-width','cutting-min-strip-width','cutting-max-cut-length'];
const CUTTING_CHECKS=['cutting-model-edges','cutting-subtract-edges','cutting-jointing'];
const CUTTING_DETAIL_FIELDS=['subtractEdges','jointing','jointingAllowance','respectGrain'];
const CUTTING_PART_FIELDS=[...CUTTING_DETAIL_FIELDS,'glueAllowance'];
const FACADE_MODEL_FIELDS={subtractEdges:'modelSubtractEdges',jointing:'modelJointing'};
const CUT_PRINT_FIELDS={printMapParts:'map-parts',printMaterialSummary:'material-summary',printEdgeMarks:'edge-marks',printGrooves:'grooves'};
const CUTTING_LAYOUT_FIELDS=['cutting-optimization','cutting-workshop-extra-sheets','cutting-direction','cutting-strip-order','cutting-part-order','cutting-paper','cutting-print-mode','cutting-summary','cutting-operators','cutting-csv','cutting-dxf','cutting-dxf-origin','cutting-labels',...Object.values(CUT_PRINT_FIELDS).map(id=>'cutting-print-'+id)];
const PART_FIELDS=['part-axes','part-density','part-font-scale','part-hole-table','part-cutout-dimensions','part-length-pdf','part-only-machined','part-merge-identical'];
const PART_FONT_SCALES=[1,1.15,1.3];
const ASSEMBLY_FONT_SIZES=[10,12,14];
const ASSEMBLY_ORIENTATIONS=['landscape','portrait'];
const ASSEMBLY_VIEWS=Object.keys(ASSEMBLY_VIEW_LABELS);
const ASSEMBLY_SPECIFICATION_FIELDS=Object.keys(ASSEMBLY_SPECIFICATION_SECTIONS);
const ASSEMBLY_FIELDS=['assembly-font-size','assembly-orientation','assembly-module','assembly-separate','page-separate',
  'assembly-axonometric-only','assembly-specifications-separate',...ASSEMBLY_VIEWS.map(view=>'assembly-view-'+view),
  ...ASSEMBLY_SPECIFICATION_FIELDS.map(kind=>'assembly-section-'+kind)];
const CUTTING_DIRECTIONS=['auto','length','width'];
const CUTTING_PRIORITIES=['balanced','material','speed','workshop'];
const WORKSHOP_SHEET_BUDGETS=Array.from({length:11},(_,index)=>index);
const CUTTING_STRIP_ORDERS=['none','wide-first','narrow-first','wide-middle','narrow-middle'];
const cuttingPartOrderSelectOptions=direction=>Object.entries(cuttingPartOrderOptions(direction))
  .map(([value,label])=>`<option value="${value}">${label}</option>`).join('');
const CUT_DIRECTION_CARDS=[
  ['length','По длине','M4 12h48M4 24h48M4 36h48M19 4v8m11 0v12m11 0v12m-24 0v8'],
  ['width','По ширине','M16 4v40M34 4v40M4 25h12m0-13h18m0 22h18M34 20h18'],
  ['auto','Оптимально','M29 4v40M4 16h25M4 29h25M29 22h23M41 22v22M17 16v13'],
];
const CUT_ORDER_CARDS=[
  ['wide-first','Широкие первыми','M4 19h48M4 31h48M4 39h48'],
  ['narrow-first','Узкие первыми','M4 9h48M4 17h48M4 29h48'],
  ['wide-middle','Широкие в центре','M4 9h48M4 22h48M4 36h48'],
  ['narrow-middle','Узкие в центре','M4 18h48M4 24h48M4 30h48'],
  ['none','Без сортировки','M4 14h48M4 24h48M4 34h48'],
];
const cuttingTiles=(field,choices)=>choices.map(([value,label,path])=>`<button id="documents-cut-choice-${value}" type="button" data-cut-choice="${value}" data-cut-field="${field}" aria-pressed="false"><svg viewBox="0 0 56 48" aria-hidden="true"><rect x="4" y="4" width="48" height="40" rx="1"/><path d="${path}"/></svg><span>${label}</span></button>`).join('');
const numericValue=input=>input.value.trim()===''?null:Number(input.value);
const CUTTING_PARTS_PER_PAGE=20;
const cuttingPartSearchText=part=>[part.displayNumber,part.number,part.designation,part.name,part.material,part.module?.number,part.module?.name].join(' ').toLocaleLowerCase('ru-RU');
const cuttingSelectionLabel=part=>[part.displayNumber||part.designation||part.number,part.name||'Панель'].filter(Boolean).join(' · ');
const cuttingSelectionEntry=part=>({key:cuttingPartKey(part),node:part.node,label:cuttingSelectionLabel(part)});
const cuttingPartFilters=prefix=>`<div class="documents-cutting-part-filters">
  <label class="documents-field">Материал<select id="documents-${prefix}-material"></select></label>
  <label class="documents-field">Лист<select id="documents-${prefix}-sheet" aria-describedby="documents-${prefix}-note"></select></label>
  <p id="documents-${prefix}-note" class="documents-option-note"></p>
</div>`;

function moduleScopeChoices(report){
  const modules=report?.modules??[];
  const byNode=new Map(modules.map(module=>[module.node,module]));
  const ordered=new Set();
  if(modules.length>1)report.root?.traverse?.(node=>{
    if(node!==report.root&&byNode.has(node))ordered.add(byNode.get(node));
  });
  // Include loose parts at the root and reports without a scene tree.
  for(const module of modules)ordered.add(module);

  const nameOf=module=>module.name?.trim()||'Блок без названия';
  const totals=new Map(),seen=new Map(),choices=new Map();
  for(const module of ordered){
    const name=nameOf(module);
    totals.set(name,(totals.get(name)||0)+1);
  }
  for(const module of ordered){
    const name=nameOf(module),instance=(seen.get(name)||0)+1;
    seen.set(name,instance);
    const label=totals.get(name)>1?`${name} (экз. ${instance})`:name;
    choices.set(module.number,{label,order:choices.size});
  }
  return choices;
}

export class ProjectDocuments{
  constructor({captureView,pickCuttingParts,openOverall,entryControls}={}){
    this.openOverall=openOverall;
    this.scopeSessions=new WeakMap();
    this.pickInScene=pickCuttingParts;
    this.captureView=captureView;
    this.generation=0;this.pages=[];this.files=[];this.pdfURLs=[];this.pdfOutputs=[];this.localSettings=new WeakMap();this.sourceDimensionCount=0;this.autoDimensionCount=0;this.dimensionModeNotice='';this.sheetSettings=new Map();this.cutMaterials=[];this.partSettings=new Map();this.cutPartPage=0;
    const dialog=document.createElement('dialog');dialog.id='documents-dialog';dialog.className='documents-dialog';dialog.setAttribute('aria-labelledby','documents-title');
    const glueFilters=cuttingPartFilters('cutting-glue-filter'),detailFilters=cuttingPartFilters('cutting-part-filter');
    const grainEditor=`<div id="documents-grain-groups" class="documents-cutting-parts documents-grain-groups">
      <h3>Группы деталей <span id="documents-grain-count"></span></h3>
      <p class="documents-option-note">В группу входят детали одного материала и толщины. Расчёт размещает их на одном листе с учётом пропила и направления текстуры.</p>
      <div class="documents-grain-actions">
        <button id="documents-grain-new-pick" type="button" class="button primary"${pickCuttingParts?'':' hidden'}>Выбрать детали в 3D</button>
        <button id="documents-grain-new" type="button" class="button secondary">Собрать в ряд вручную</button>
        <button id="documents-grain-delete" type="button" class="button secondary">Удалить группу</button>
      </div>
      <label class="documents-field" id="documents-grain-select-field" hidden>Группа<select id="documents-grain-select"></select></label>
      <div id="documents-grain-editor" hidden>
        <div class="documents-grain-fields">
          <label class="documents-field">Название<input id="documents-grain-name" type="text" maxlength="80"></label>
          <label id="documents-grain-axis-field" class="documents-field">Направление ряда на листе<select id="documents-grain-axis" aria-describedby="documents-grain-axis-note"><option value="x">Слева направо (вдоль длины)</option><option value="y">Сверху вниз (вдоль ширины)</option></select></label>
        </div>
        <p id="documents-grain-axis-note" class="documents-option-note">При раскладке в ряд детали идут на листе в порядке списка. Кнопки «Выше» и «Ниже» меняют этот порядок.</p>
        <p id="documents-grain-note" class="documents-option-note" role="status"></p>
        <div id="documents-grain-layout" class="documents-grain-layout" hidden></div>
        <button id="documents-grain-pick" type="button" class="button secondary"${pickCuttingParts?'':' hidden'}>Изменить выбор в 3D</button>
        <ol id="documents-grain-members" class="documents-grain-members" aria-label="Порядок деталей в группе"></ol>
        <div id="documents-grain-manual-add" class="documents-grain-fields">
          <label class="documents-field">Найти деталь<input id="documents-grain-search" type="search" placeholder="Номер, название или материал" autocomplete="off"></label>
          <label class="documents-field">Деталь для добавления<select id="documents-grain-part"></select></label>
        </div>
        <button id="documents-grain-add" type="button" class="button secondary">Добавить деталь</button>
      </div>
      <p id="documents-grain-error" class="form-error" role="alert" hidden></p>
    </div>`;
    dialog.innerHTML=`<header class="documents-header">
      <div><h2 id="documents-title">Комплект документов</h2><p id="documents-project"></p></div>
      <div class="documents-header-settings">
        <button id="documents-cover" type="button" class="button secondary">Титульный лист</button>
        <button id="documents-stamp-open" type="button" class="button secondary" aria-haspopup="dialog" aria-controls="documents-stamp">Рамка и штамп</button>
      </div>
      <section id="documents-package-controls"></section>
      <button id="documents-close" class="button secondary">Закрыть</button>
    </header>
    <div class="documents-navigation-shell">
      <div class="documents-tabbar" id="documents-tabbar"><div id="documents-tabs" class="documents-tabs" role="tablist" aria-label="Разделы комплекта">${tabButtons(PACK_TABS,'tab','active-panel')}</div></div>
      <div id="documents-cut-modes" class="documents-tabs" role="tablist" aria-label="${documentLabel('Способ раскроя')}" hidden>${tabButtons(CUT_MODES,'mode','active-panel')}</div>
      <div id="documents-cut-tabs" class="documents-tabs documents-cut-tabs" role="tablist" aria-label="Разделы раскроя" hidden>${tabButtons(CUT_TABS,'cut-tab')}</div>
    </div>
    <section id="documents-cnc-panel" role="tabpanel" aria-labelledby="documents-mode-cnc" hidden>
      <label class="documents-field">${documentLabel('Состав раскроя')}<select id="documents-cnc-module"></select></label>
      <details id="documents-cnc-materials" class="cnc-edge-settings documents-cutting"><summary>${documentLabel(CUT_TABS.materials)}</summary></details>
      <details id="documents-cnc-parts" class="cnc-edge-settings documents-cutting"><summary>${documentLabel(CUT_TABS.parts)}</summary></details>
      <details id="documents-cnc-edges" class="cnc-edge-settings"><summary>Кромка и припуски</summary></details>
      <details id="documents-cnc-facades" class="cnc-edge-settings"><summary>${documentLabel('Фасады')}</summary><div id="documents-cnc-facade-settings"></div></details>
      <details id="documents-cnc-print" class="cnc-edge-settings documents-cutting"><summary>${documentLabel(CUT_TABS.print)}</summary></details>
      <div id="documents-cnc-workspace"></div>
    </section>
    <div id="documents-active-panel" class="documents-active-panel" role="tabpanel" aria-labelledby="documents-tab-procurement">
    <p id="documents-status" class="documents-status" role="status" aria-live="polite"></p><p id="documents-error" class="form-error" role="alert" hidden></p>
    <details id="documents-templates" class="documents-templates"><summary>Шаблоны заполнения</summary>
      <p class="documents-option-note">Сохраните оформление, параметры раскроя, форматы материалов и данные компании для других моделей. Шаблоны хранятся в этом браузере.</p>
      <div class="documents-template-fields">
        <label class="documents-field">Сохранённый шаблон<select id="documents-template-select"><option value="">Выберите шаблон</option></select></label>
        <label class="documents-field">Название шаблона<input id="documents-template-name" type="text" maxlength="80" placeholder="Например, Цех · ЛДСП" autocomplete="off"></label>
      </div>
      <div class="documents-template-actions"><button id="documents-template-apply" type="button" class="button secondary">Применить</button><button id="documents-template-save" type="button" class="button secondary">Сохранить шаблон</button><button id="documents-template-delete" type="button" class="button secondary">Удалить</button></div>
      <p id="documents-template-status" class="documents-option-note" role="status" aria-live="polite"></p>
    </details>
    <select id="documents-pack" hidden aria-hidden="true" tabindex="-1">${Object.entries(PACKS).map(([value,pack])=>`<option value="${value}">${pack.title}</option>`).join('')}</select>
    <div class="documents-options">
      <label class="documents-field documents-module">Состав комплекта<select id="documents-module"><option value="all">Вся модель</option></select></label>
      <label id="documents-dimensions-field" class="documents-field documents-dimensions" hidden>Размеры<select id="documents-dimension-mode" aria-describedby="documents-dimension-hint"><option id="documents-dimension-auto" value="auto">Авторазмеры блоков</option><option id="documents-dimension-source" value="source">Размеры из БАЗИС</option><option value="none">Без размеров</option></select></label>
      <label id="documents-exploded-field" class="documents-check"><input id="documents-exploded" type="checkbox"> Разнесённые схемы</label>
      <button id="documents-overall-preview" type="button" class="button secondary" hidden>Открыть интерактивный чертёж</button>
      <div class="documents-actions">
        <button id="documents-build" type="button" class="button primary">Сформировать комплект</button>
        <button id="documents-pdf" type="button" class="button secondary" disabled>Скачать PDF</button>
        <a id="documents-save" class="button secondary" hidden>Скачать готовый PDF</a>
      </div>
    </div>
    <div id="documents-line-style" class="documents-line-style"><label class="documents-field">Цвет внутренних линий<select id="documents-line-color" aria-describedby="documents-line-hint">${DOCUMENT_LINE_COLORS.map(color=>`<option value="${color.value}">${color.label}</option>`).join('')}</select></label><div class="documents-line-legend"><svg viewBox="0 0 120 52" width="120" height="52" aria-hidden="true"><path id="documents-line-sample" d="M14 24h92M60 8v36" fill="none" stroke="#bcc3bf" stroke-width="1.4"/><path d="M14 8h92v36H14Z" fill="none" stroke="#111111" stroke-width="1.4"/></svg><p id="documents-line-hint">Внутренние и скрытые линии — <span id="documents-line-name">серый</span>. Видимый контур остаётся тёмным. Размеры и кромки сохраняют свой цвет.</p></div></div>
    <section id="documents-assembly-options" class="documents-assembly-options" aria-label="Настройки сборочных листов" hidden>
      <label class="documents-field">Ориентация сборочных листов<select id="documents-assembly-orientation"><option value="">Как в шаблоне</option><option value="landscape">Горизонтально</option><option value="portrait">Вертикально</option></select></label>
      <label class="documents-field">Размер цифр на сборочных чертежах<select id="documents-assembly-font-size"><option value="">Обычный</option>${ASSEMBLY_FONT_SIZES.map(size=>`<option value="${size}">${size} пт</option>`).join('')}</select></label>
      <fieldset class="documents-assembly-views" id="documents-assembly-views">
        <legend>Основные виды на сборочных чертежах</legend>
        <label id="documents-assembly-axonometric-field" class="documents-check" hidden><input id="documents-assembly-axonometric-only" type="checkbox"> ${documentLabel('Только аксонометрия')}</label>
        <div id="documents-assembly-view-choices" class="documents-assembly-view-choices">${ASSEMBLY_VIEWS.map(view=>`<label class="documents-check"><input id="documents-assembly-view-${view}" type="checkbox" value="${view}"${view==='front'?' checked':''}> ${ASSEMBLY_VIEW_LABELS[view]}</label>`).join('')}</div>
        <span id="documents-assembly-views-notice" role="status"></span>
      </fieldset>
      <fieldset id="documents-assembly-specifications" class="documents-assembly-views documents-assembly-specifications" hidden>
        <legend>${documentLabel('Разделы спецификаций')}</legend>
        <div class="documents-assembly-view-choices">
          ${ASSEMBLY_SPECIFICATION_FIELDS.map(kind=>`<label class="documents-check"><input id="documents-assembly-section-${kind}" type="checkbox" checked> ${documentLabel(ASSEMBLY_SPECIFICATION_SECTIONS[kind])}</label>`).join('')}
        </div>
        <label class="documents-check"><input id="documents-assembly-specifications-separate" type="checkbox"> ${documentLabel('Спецификации на отдельных листах')}</label>
      </fieldset>
      <div id="documents-assembly-module-options" class="documents-assembly-module-options" hidden>
        <label class="documents-field">Оформление листа блока<select id="documents-assembly-module"></select></label>
        <label class="documents-check"><input id="documents-assembly-separate" type="checkbox"> Модель на весь лист, спецификация на следующем</label>
      </div>
    </section>
    <label id="documents-rooms-field" class="documents-check"><input id="documents-include-rooms" type="checkbox"> Показывать стены и пол</label>
    <label id="documents-part-dimensions-field" class="documents-check" hidden><input id="documents-part-dimensions" type="checkbox"> Размеры обработок на чертеже</label>
    <label id="documents-compact-parts-field" class="documents-check"><input id="documents-compact-parts" type="checkbox" checked> Цеховой комплект: основной вид и нужные торцы на одном листе</label>
    <section id="documents-part-options" class="documents-part-options" aria-label="Настройки чертежей деталей" hidden>
      <label id="documents-part-axes-field" class="documents-field">Размеры присадки<select id="documents-part-axes"><option value="all">По X и Y</option><option value="x">Только X · горизонталь детали</option><option value="y">Только Y · вертикаль детали</option><option value="length">Вдоль длинной стороны</option><option value="none">Только габариты детали</option></select></label>
      <label class="documents-field">Листы деталей<select id="documents-part-density"><option value="standard">Крупные чертежи</option><option value="compact">Компактно · меньше листов</option></select></label>
      <label class="documents-field">Размер цифр на чертеже<select id="documents-part-font-scale">${PART_FONT_SCALES.map(scale=>`<option value="${scale}">${Math.round(scale*100)}%${scale===1?' · обычный':''}</option>`).join('')}</select></label>
      <label id="documents-part-hole-table-field" class="documents-check"><input id="documents-part-hole-table" type="checkbox" checked> Таблица координат отверстий</label>
      <label class="documents-check"><input id="documents-part-cutout-dimensions" type="checkbox" checked> Координаты и размеры вырезов</label>
      <label class="documents-check"><input id="documents-part-only-machined" type="checkbox"> Пропускать детали без присадки и обработок</label>
      <label class="documents-check"><input id="documents-part-merge-identical" type="checkbox" checked> Объединять одинаковые детали</label>
      <div id="documents-part-length-pdf-field"><label class="documents-check"><input id="documents-part-length-pdf" type="checkbox" checked> Добавить PDF «Присадка вдоль длины»</label></div>
      <p id="documents-part-length-hint" class="documents-option-note" hidden>В таблице координат остаются X и Y.</p>
    </section>
    <div id="documents-edge-reserve-field" class="documents-edge-reserve">
      <label class="documents-field">Запас кромки, %<input id="documents-edge-reserve" type="number" min="0" max="1000" step="any" value="0" inputmode="decimal" aria-describedby="documents-edge-reserve-hint"><span id="documents-edge-reserve-hint" class="documents-option-note">Запас начисляется на чистый метраж вместе со свесами. В ведомости каждый вклад указан отдельно.</span></label>
      <label class="documents-field">Свес ленты кромки на каждом конце, мм<input id="documents-cutting-edge-overhang" type="number" min="0" max="1000" step="any" value="0" inputmode="decimal" aria-describedby="documents-cutting-edge-overhang-note"><span id="documents-cutting-edge-overhang-note" class="documents-option-note">Добавляется с обоих концов каждого кромимого участка. Процент запаса начисляется после свесов.</span></label>
    </div>
    <section id="documents-register-editor" hidden></section>
    <p id="documents-dimension-hint" class="documents-dimension-hint" hidden></p>
    <div id="documents-additions" class="documents-additions"><div><label class="documents-check"><input id="documents-frame-facades" type="checkbox" aria-describedby="documents-frame-hint"> Чертежи рамочных фасадов</label><p id="documents-frame-hint" class="documents-option-note"></p></div></div>
    <details id="documents-cutting" class="documents-cutting" hidden open><summary>Настройки раскроя</summary>
      <section id="documents-cut-panel-settings" class="documents-cut-panel" role="tabpanel" aria-labelledby="documents-cut-tab-settings">
      <p class="documents-option-note">Пила делит лист на полосы, затем режет полосы на заготовки.</p>
      <p id="documents-cutting-scope" class="documents-option-note" hidden></p><div class="documents-cutting-common"><div class="documents-field documents-cutting-kerf"><label for="documents-cutting-kerf"><strong>Толщина диска / ширина пропила, мм</strong> <span class="documents-required">Обязательно</span></label><input id="documents-cutting-kerf" type="number" min="0" max="100000" step="any" inputmode="decimal" required aria-describedby="documents-cutting-kerf-hint documents-cutting-common-error"><p id="documents-cutting-kerf-hint" class="documents-option-note documents-cutting-field-note">Укажите фактическую ширину реза вашего станка. Для расчёта без пропила введите 0.</p></div><div class="documents-field"><label for="documents-cutting-trim"><strong>Обрезка с каждого края листа, мм</strong> <span class="documents-required">Обязательно</span></label><input id="documents-cutting-trim" type="number" min="0" max="100000" step="any" value="10" inputmode="decimal" required aria-describedby="documents-cutting-trim-hint documents-cutting-common-error"><p id="documents-cutting-trim-hint" class="documents-option-note documents-cutting-field-note">Отступ от каждого края листа до деталей. Укажите 0, если обрезка не нужна.</p></div></div>
      <p id="documents-cutting-common-error" class="form-error" hidden></p>
      <div class="documents-cutting-strategy">
        <select id="documents-cutting-direction" aria-hidden="true" tabindex="-1" hidden><option value="auto">Автоматически</option><option value="length">Продольно · вдоль длины листа</option><option value="width">Вертикально · вдоль ширины листа</option></select>
        <select id="documents-cutting-strip-order" aria-hidden="true" tabindex="-1" hidden><option value="none">По расчёту</option><option value="wide-first">От широких к узким</option><option value="narrow-first">От узких к широким</option><option value="wide-middle">Широкие в середине</option><option value="narrow-middle">Узкие в середине</option></select>
        <div class="documents-cut-choices"><h3 id="documents-direction-label">Первые резы</h3><div class="documents-cut-tiles directions" role="group" aria-labelledby="documents-direction-label">${cuttingTiles('direction',CUT_DIRECTION_CARDS)}</div></div>
        <div class="documents-cut-choices"><h3 id="documents-order-label">Порядок полос</h3><p class="documents-option-note">Задаёт последовательность широких и узких полос на карте.</p><div class="documents-cut-tiles strips" role="group" aria-labelledby="documents-order-label">${cuttingTiles('strip-order',CUT_ORDER_CARDS)}</div></div>
      </div>
      <p id="documents-cutting-direction-note" class="documents-option-note"></p>
      <label class="documents-field documents-cutting-priority">Детали внутри полосы<select id="documents-cutting-part-order" aria-describedby="documents-cutting-part-order-hint">${cuttingPartOrderSelectOptions('auto')}</select><span id="documents-cutting-part-order-hint" class="documents-option-note">Ширина детали измеряется поперёк полосы.</span></label>
      <label class="documents-field documents-cutting-priority">Приоритет раскроя<select id="documents-cutting-optimization" aria-describedby="documents-cutting-optimization-hint"><option value="balanced">Баланс материала и операций</option><option value="material">Экономия материала</option><option value="speed" hidden>Меньше операций (старый расчёт)</option><option value="workshop">Меньше операций</option></select><span id="documents-cutting-optimization-hint" class="documents-option-note">После размещения всех деталей расчёт сравнивает расход новых листов. При одинаковом расходе учитывает выбранный приоритет.</span></label>
      <label id="documents-cutting-workshop-field" class="documents-field documents-cutting-priority" hidden>Дополнительные листы<select id="documents-cutting-workshop-extra-sheets" aria-describedby="documents-cutting-workshop-hint">${WORKSHOP_SHEET_BUDGETS.map(count=>`<option value="${count}">${count===0?'Без дополнительных листов':'До '+count}</option>`).join('')}</select><span id="documents-cutting-workshop-hint" class="documents-option-note">Лимит сверх варианта с минимальным расходом. Расчёт использует запас, если он упрощает работу.</span></label>
      <details id="documents-cutting-machine" class="documents-cutting-parts">
        <summary>Ограничения станка</summary>
        <div class="documents-cutting-strategy">
          <label class="documents-field">Минимальная ширина заготовки для реза, мм<input id="documents-cutting-min-strip-width" type="number" min="0" max="100000" step="any" value="0" inputmode="decimal" aria-describedby="documents-cutting-min-strip-width-note documents-cutting-common-error"><span id="documents-cutting-min-strip-width-note" class="documents-option-note">По короткой стороне куска перед резом. Подрезка края исключается. 0 — без ограничения.</span></label>
          <label class="documents-field">Максимальная длина реза, мм<input id="documents-cutting-max-cut-length" type="number" min="0" max="100000" step="any" value="0" inputmode="decimal" aria-describedby="documents-cutting-max-cut-length-note documents-cutting-common-error"><span id="documents-cutting-max-cut-length-note" class="documents-option-note">Применяется и к подрезке. 0 — без ограничения.</span></label>
        </div>
      </details>
      </section>
      <section id="documents-cut-panel-materials" class="documents-cut-panel" role="tabpanel" aria-labelledby="documents-cut-tab-materials" hidden>
        <section class="documents-cutting-material-setup" aria-labelledby="documents-cutting-material-setup-title">
          <header class="documents-cutting-setup-heading">
            <h3 id="documents-cutting-material-setup-title">Листы и остатки</h3>
            <div id="documents-cutting-setup-actions" class="documents-cutting-setup-actions" hidden><button id="documents-cutting-stock-open" type="button" class="button secondary">Открыть склад</button></div>
          </header>
          <section id="documents-cutting-stock-panel" hidden></section>
          <p id="documents-cutting-remnant-hint" class="documents-option-note">Остаток попадёт в список полезных, если обе стороны достигнут заданных минимумов.</p>
          <div class="documents-cutting-strategy documents-cutting-remnant-limits">
            <label class="documents-field">Длинная сторона полезного остатка от, мм<input id="documents-cutting-min-remnant-length" type="number" min="0" max="100000" step="any" value="0" inputmode="decimal" aria-describedby="documents-cutting-remnant-hint documents-cutting-common-error"></label>
            <label class="documents-field">Короткая сторона полезного остатка от, мм<input id="documents-cutting-min-remnant-width" type="number" min="0" max="100000" step="any" value="0" inputmode="decimal" aria-describedby="documents-cutting-remnant-hint documents-cutting-common-error"></label>
          </div>
          <div id="documents-cutting-materials" class="documents-cutting-materials"></div>
        </section>
      </section>
      <section id="documents-cut-panel-parts" class="documents-cut-panel" role="tabpanel" aria-labelledby="documents-cut-tab-parts" hidden>
        <button type="button" id="documents-cutting-glue-pick" class="button primary documents-cutting-scene-pick"${pickCuttingParts?'':' hidden'}>Выбрать детали в 3D</button>
        ${glueFilters}
        <label class="documents-field documents-cutting-search">Поиск в деталях<input id="documents-cutting-parts-search" type="search" placeholder="Позиция, название или материал" autocomplete="off"></label>
        <fieldset class="documents-cutting-glue">
          <legend>Припуск на склейку</legend>
          <div class="documents-cutting-glue-controls">
            <label class="documents-field">На каждую сторону, мм<input id="documents-cutting-glue-allowance" type="number" min="0" max="${MAX_CUTTING_GLUE_ALLOWANCE}" step="any" inputmode="decimal" aria-describedby="documents-cutting-glue-hint"></label>
            <button type="button" id="documents-cutting-glue-apply" class="button secondary" disabled>На склейку</button>
            <button type="button" id="documents-cutting-glue-clear" class="button secondary" disabled>Снять припуск</button>
          </div>
          <p id="documents-cutting-glue-hint" class="documents-option-note">Отметьте детали ниже. Укажите больше 0 и до ${MAX_CUTTING_GLUE_ALLOWANCE} мм на каждый из четырёх краёв заготовки.</p>
          <p id="documents-cutting-glue-selection" class="documents-option-note" role="status"></p>
          <p id="documents-cutting-glue-status" class="documents-option-note" role="status" hidden></p>
        </fieldset>
        <div id="documents-cutting-model-parts" class="documents-cutting-model-parts"></div>
        <div class="documents-cutting-part-pages"><button type="button" id="documents-cutting-model-parts-prev" class="button secondary">Назад</button><span id="documents-cutting-model-parts-page" role="status"></span><button type="button" id="documents-cutting-model-parts-next" class="button secondary">Далее</button></div>
      </section>
      <section id="documents-cut-panel-edges" class="documents-cut-panel" role="tabpanel" aria-labelledby="documents-cut-tab-edges" hidden>
        <section class="documents-cutting-parts" aria-labelledby="documents-cutting-sizing-title"><h3 id="documents-cutting-sizing-title" class="documents-cutting-sizing-title">Кромка и припуски</h3><label class="documents-check"><input id="documents-cutting-model-edges" type="checkbox" checked aria-describedby="documents-cutting-size-hint"> Учитывать подрезку и прифуговку из БАЗИС</label><div id="documents-cutting-manual-edges" class="documents-cutting-size-options" hidden><label class="documents-check"><input id="documents-cutting-subtract-edges" type="checkbox" aria-describedby="documents-cutting-size-hint"> Вычитать толщину кромки</label><label class="documents-check"><input id="documents-cutting-jointing" type="checkbox" aria-controls="documents-cutting-jointing-field" aria-describedby="documents-cutting-size-hint"> Добавлять припуск на прифуговку</label><label id="documents-cutting-jointing-field" class="documents-field documents-cutting-jointing" hidden>Припуск на каждую кромимую сторону, мм<input id="documents-cutting-jointing-allowance" type="number" min="0" max="100" step="any" inputmode="decimal" disabled aria-describedby="documents-cutting-jointing-hint documents-cutting-common-error"><span id="documents-cutting-jointing-hint" class="documents-option-note">Укажите вручную, больше 0 и не более 100 мм. Припуск добавляется только на стороны с кромкой.</span></label></div><p id="documents-cutting-size-hint" class="documents-option-note documents-cutting-size-hint" role="status" aria-live="polite"></p>
        <div class="documents-cutting-part-pick"${pickCuttingParts?'':' hidden'}>
          <button type="button" id="documents-cutting-edge-pick" class="button primary">Выбрать детали в 3D</button>
          <p id="documents-cutting-edge-selection" class="documents-option-note" role="status"></p>
        </div>
        <details id="documents-cutting-parts" class="documents-cutting-parts"><summary>Настройки деталей <span id="documents-cutting-parts-count"></span></summary><p class="documents-option-note">Индивидуальные настройки заменяют общие для выбранной детали. Ниже показан итоговый размер заготовки.</p>${detailFilters}<label class="documents-field documents-cutting-search">Найти деталь или модуль<input id="documents-cutting-part-search" type="search" placeholder="Номер, название, материал или модуль" autocomplete="off"></label><div id="documents-cutting-part-list" class="documents-cutting-part-list"></div><div class="documents-cutting-part-pages"><button id="documents-cutting-part-prev" type="button" class="button secondary">Назад</button><span id="documents-cutting-part-page" role="status" aria-live="polite"></span><button id="documents-cutting-part-next" type="button" class="button secondary">Далее</button></div><button id="documents-cutting-parts-reset" type="button" class="button secondary">Вернуть общие настройки всем деталям</button></details></section>
      </section>
      <section id="documents-cut-panel-grain" class="documents-cut-panel" role="tabpanel" aria-labelledby="documents-cut-tab-grain" hidden>
        ${grainEditor}
      </section>
      <section id="documents-cut-panel-facades" class="documents-cut-panel" role="tabpanel" aria-labelledby="documents-cut-tab-facades" hidden>
        <div class="documents-facade-actions">
          <button id="documents-cutting-facade-pick" type="button" class="button primary">Выбрать фасады в 3D</button>
          <p id="documents-cutting-facade-selection" class="documents-option-note" role="status"></p>
        </div>
        <p class="documents-option-note">Настройки применяются к выбранным фасадам каждого материала. Вычет использует толщину кромки из модели.</p>
        <div id="documents-cutting-facade-groups" class="documents-facade-groups"></div>
      </section>
      <section id="documents-cut-panel-editor" class="documents-cut-panel" role="tabpanel" aria-labelledby="documents-cut-tab-editor" hidden>
        <div id="documents-cutting-editor-empty" class="documents-cutting-empty"><p class="documents-option-note">Рассчитайте карты, чтобы перемещать детали между листами и менять их положение.</p><button id="documents-cutting-editor-build" type="button" class="button primary">Рассчитать раскрой</button></div>
        <section id="documents-cutting-workspace" hidden></section>
      </section>
      <section id="documents-cut-panel-print" class="documents-cut-panel" role="tabpanel" aria-labelledby="documents-cut-tab-print" hidden>
      <div id="documents-cutting-print" class="documents-print-options">
        <p class="documents-option-note">Формат и цвет применяются к PDF-картам. Дополнительные файлы войдут в архив.</p>
        <div class="documents-cutting-strategy">
          <label class="documents-field">Формат бумаги<select id="documents-cutting-paper"><option value="a4">А4</option><option value="a3">А3</option></select></label>
          <label class="documents-field">Цвет печати<select id="documents-cutting-print-mode"><option value="color">Цветная</option><option value="mono">Оттенки серого</option><option value="outline">Только контуры</option></select></label>
        </div>
        <div class="documents-print-toggles">
        <div><label class="documents-check"><input id="documents-cutting-print-map-parts" type="checkbox" aria-describedby="documents-cutting-print-map-parts-hint" checked> Таблица деталей на карте</label><p id="documents-cutting-print-map-parts-hint" class="documents-option-note">Позиции, размеры и количество деталей на конкретном листе.</p></div>
        <div><label class="documents-check"><input id="documents-cutting-print-material-summary" type="checkbox" aria-describedby="documents-cutting-print-material-summary-hint" checked> Расход материала</label><p id="documents-cutting-print-material-summary-hint" class="documents-option-note">Добавляет в PDF каждого материала сводку по расходу.</p></div>
        <div><label class="documents-check"><input id="documents-cutting-print-edge-marks" type="checkbox" aria-describedby="documents-cutting-print-edge-marks-hint" checked> Обозначения кромки</label><p id="documents-cutting-print-edge-marks-hint" class="documents-option-note">Помечает кромимые стороны заготовки на схеме.</p></div>
        <div><label class="documents-check"><input id="documents-cutting-print-grooves" type="checkbox" aria-describedby="documents-cutting-print-grooves-hint" checked> Пазы</label><p id="documents-cutting-print-grooves-hint" class="documents-option-note">Наносит на заготовки пазы, которые есть в модели.</p></div>
        <div><label class="documents-check"><input id="documents-cutting-summary" type="checkbox" aria-describedby="documents-cutting-summary-hint"> Отдельная сводка всех материалов</label><p id="documents-cutting-summary-hint" class="documents-option-note">Добавляет отдельный PDF с суммарным расходом по материалам.</p></div>
        <div><label class="documents-check"><input id="documents-cutting-operators" type="checkbox" aria-describedby="documents-cutting-operators-hint"> Номера резов на карте</label><p id="documents-cutting-operators-hint" class="documents-option-note">Ставит номер операции рядом с линией реза.</p></div>
        <div><label class="documents-check"><input id="documents-cutting-csv" type="checkbox" aria-describedby="documents-cutting-csv-hint"> Ведомость деталей CSV</label><p id="documents-cutting-csv-hint" class="documents-option-note">Добавляет таблицу, которую можно открыть в Excel.</p></div>
        <div><label class="documents-check"><input id="documents-cutting-dxf" type="checkbox" aria-describedby="documents-cutting-dxf-hint"> Чертежи раскроя DXF</label><p id="documents-cutting-dxf-hint" class="documents-option-note">Добавляет векторные карты листов для CAD.</p></div>
        <label id="documents-cutting-dxf-origin-field" class="documents-field documents-cutting-priority" hidden>Начало координат DXF<select id="documents-cutting-dxf-origin"><option value="bottom-left">Левый нижний угол</option><option value="bottom-right">Правый нижний угол</option><option value="top-left">Левый верхний угол</option><option value="top-right">Правый верхний угол</option></select><span class="documents-option-note">Выберите угол листа, от которого ваша программа отсчитывает координаты.</span></label>
        <div><label class="documents-check"><input id="documents-cutting-labels" type="checkbox" aria-describedby="documents-cutting-labels-hint" aria-controls="documents-cutting-label-format"> Этикетки деталей и остатков</label><p id="documents-cutting-labels-hint" class="documents-option-note">Создаёт PDF этикеток для деталей и полезных остатков.</p></div>
        <fieldset id="documents-cutting-label-format" class="documents-cutting-label-format" hidden>
          <legend>Термопринтер</legend>
          <div class="documents-cutting-strategy">
            ${Object.entries(CUTTING_LABEL_FIELDS).map(([field,label])=>{
              const [min,max]=CUTTING_LABEL_LIMITS[field];
              return `<label class="documents-field">${label}<input id="documents-cutting-label-${field}" type="number" min="${min}" max="${max}" step="any" inputmode="decimal" value="${DEFAULT_CUTTING_LABEL_FORMAT[field]}" aria-describedby="documents-cutting-label-hint documents-cutting-label-error"></label>`;
            }).join('')}
            <label class="documents-field">Рулон<select id="documents-cutting-label-media" aria-describedby="documents-cutting-label-hint"><option value="gapped">Готовые этикетки с зазором</option><option value="continuous">Сплошная лента</option></select></label>
            <label class="documents-field">Этикетки деталей<select id="documents-cutting-label-content" aria-describedby="documents-cutting-label-qr-hint"><option value="info">С информацией</option><option value="info-qr">С информацией и QR-кодом</option><option value="qr">Только QR-код</option></select></label>
          </div>
          <p id="documents-cutting-label-qr-hint" class="documents-option-note" hidden></p>
          <p id="documents-cutting-label-hint" class="documents-option-note"></p>
          <p id="documents-cutting-label-error" class="form-error" role="alert" hidden></p>
        </fieldset>
        </div>
      </div>
      </section>
    </details>
    <p id="documents-intro" class="documents-intro">Общие виды с размерами, схема модулей, список фурнитуры и сборочные чертежи с таблицами деталей по материалам.</p>
    <section class="documents-output" id="documents-output">
      <label id="documents-file-field" class="documents-field" hidden>Документ раздела<select id="documents-file"></select></label>
      <div id="documents-downloads" class="documents-downloads" hidden></div>
      <div class="documents-body" id="documents-body" hidden>
        <aside class="documents-index">
          <label for="documents-page">Лист комплекта</label><select id="documents-page"></select>
          <button id="documents-sheet-list-toggle" type="button" class="documents-sheet-list-toggle" aria-expanded="false" aria-controls="documents-sheet-list" hidden>Листы для PDF <span id="documents-sheet-count-mobile"></span></button>
          <div id="documents-sheet-list">
            <div id="documents-sheet-actions" class="documents-sheet-actions" hidden>
              <label><input id="documents-sheet-all" type="checkbox"> Все листы</label>
              <span id="documents-sheet-count" role="status"></span>
            </div>
            <nav id="documents-list" aria-label="Список чертежей и спецификаций"></nav>
          </div>
        </aside>
        <section class="documents-preview">
          <div class="documents-navigation">
            <button id="documents-prev" class="button secondary" aria-label="Предыдущий лист">Назад</button><span id="documents-count"></span>
            <button id="documents-next" class="button secondary" aria-label="Следующий лист">Далее</button>
            <div class="documents-sheet-zoom" role="group" aria-label="Масштаб листа">
              <button id="documents-zoom-out" type="button" class="button secondary" aria-label="Уменьшить лист" title="Уменьшить лист" disabled>−</button>
              <span id="documents-zoom-percent">100%</span>
              <button id="documents-zoom" type="button" class="button secondary" aria-label="Увеличить лист" title="Увеличить лист" disabled>+</button>
              <button id="documents-zoom-fit" type="button" class="button secondary" disabled>Вписать лист</button>
            </div>
            <button id="documents-print-sheet" type="button" class="button secondary">Печать листа</button>
            <button id="documents-edit-dimensions" type="button" class="button secondary" aria-pressed="false" aria-controls="documents-dimension-editor" hidden>Править размеры</button>
          </div>
          <div id="documents-dimension-editor" class="documents-dimension-editor" hidden>
            <div class="documents-dimension-controls">
              <label id="documents-dimension-axis-field">Направление<select id="documents-dimension-axis"><option value="x">По горизонтали</option><option value="y">По вертикали</option><option value="linear">По двум точкам</option></select></label>
              <label id="documents-dimension-snap-field">Привязка<select id="documents-dimension-snap">
                <option value="all">Все точки</option><option value="corner">Углы</option>
                <option value="panel-edge">Края панелей</option><option value="panel-center">Центры панелей</option>
                <option value="hardware-edge">Края крепежа</option><option value="hardware-center">Центры крепежа</option>
                <option value="hole-center">Центры отверстий</option><option value="none">Без привязки</option>
              </select></label>
              <button id="documents-dimension-add" type="button" class="button primary">Добавить размер</button>
              <button id="documents-dimension-cancel" type="button" class="button secondary" hidden>Отменить построение</button>
            </div>
            <div class="documents-dimension-controls">
              <button id="documents-dimension-hide" type="button" class="button secondary" disabled>Убрать выбранные</button>
              <button id="documents-dimension-clear" type="button" class="button secondary" disabled>Снять выделение</button>
              <button id="documents-dimension-restore" type="button" class="button secondary" hidden>Вернуть убранные размеры</button>
            </div>
            <details id="documents-dimension-list"><summary>Выбрать размеры из списка</summary><fieldset id="documents-dimension-pick" class="documents-dimension-list"></fieldset></details>
            <p id="documents-dimension-edit-hint" role="status"></p>
          </div>
          <label id="documents-page-separate-field" class="documents-check" hidden><input id="documents-page-separate" type="checkbox"> Модель на весь лист, спецификация на следующем</label>
          <div class="documents-paper" id="documents-paper"><div id="documents-sheet"></div></div>
        </section>
      </div>
    </section></div>
    <dialog id="documents-stamp" class="app-dialog documents-stamp" aria-labelledby="documents-stamp-heading">
      <div class="documents-stamp-heading"><h2 id="documents-stamp-heading">Рамка и штамп</h2><button id="documents-stamp-close" type="button" class="button primary">Готово</button></div>
      <label id="documents-layout-field" class="documents-field documents-layout">Оформление листов<select id="documents-layout" autofocus><option value="standard">Без рамки и штампа</option><option value="technical">С рамкой и штампом</option></select></label>
      <h3 id="documents-stamp-title">Заказ и изделие</h3><div class="documents-stamp-fields">
      <label class="documents-field">Изделие<input id="documents-product" type="text" maxlength="160"></label>
      <label class="documents-field">Номер заказа<input id="documents-order" type="text" maxlength="80"></label>
      <label class="documents-field documents-quantity">Количество изделий<input id="documents-quantity" type="number" min="1" step="1" value="1" inputmode="numeric" required aria-describedby="documents-quantity-error"><span id="documents-quantity-error" class="form-error" hidden>Укажите целое количество от 1.</span></label>
      <label class="documents-field">Компания<input id="documents-company" type="text" maxlength="120" autocomplete="organization"></label>
      <label class="documents-field">Разработчик / менеджер<input id="documents-developer" type="text" maxlength="100" autocomplete="name"></label>
      <label class="documents-field">Клиент<input id="documents-client" type="text" maxlength="120"></label>
      <label class="documents-field">Дата заказа<input id="documents-date" type="date"></label>
      <label class="documents-field">Дата готовности<input id="documents-readyDate" type="date"></label>
      <label class="documents-field documents-order-information">Информация о заказе<textarea id="documents-information" rows="2" maxlength="500"></textarea></label>
    </div></dialog>`;
    document.getElementById('viewport').append(dialog);this.dialog=dialog;this.$=id=>document.getElementById('documents-'+id);
    this.cuttingSession=new CuttingSession(this);
    this.packageSession=new DocumentPackageSession(this);
    this.sheetSelection=new AssemblySheetSelection();
    this.sheetViewport=new DocumentSheetViewport(id=>this.$(id),{onZoom:()=>this.assemblyEditor.refreshCursor()});
    this.assemblyEditor=new AssemblyDimensionEditor(id=>this.$(id),{isBusy:()=>this.busy,onDraw:()=>this.sheetViewport.refresh(),onChange:()=>{
      const workbookData=this.workbookData;
      this.clearPDF();
      this.workbookData=workbookData;
      this.packageSession.clearDrawingOutputs?.();
    }});
    this.cover=new DocumentCoverSettings(dialog,{
      report:()=>this.optionsReport,
      defaults:()=>({title:this.$('product').value.trim()||this.source?.title||'',company:this.$('company').value.trim()}),
      captureView,
      onSave:()=>{this.saveSettings();if(FULL_PACKS.includes(this.pack()))this.invalidate();},
    });
    this.$('cover').onclick=()=>this.cover.show(Boolean(captureView));
    this.$('stamp-open').onclick=()=>this.$('stamp').showModal();
    this.$('stamp-close').onclick=()=>{if(this.validateQuantity({focus:true}))this.$('stamp').close();};
    this.separateSpecifications=new Set();
    this.cncMountId=0;
    this.cutMode='saw';
    this.cutTab='settings';
    this.modelPartsPage=0;
    this.cuttingPartFilter={material:'',sheet:''};
    this.glueSelection=new Set();
    this.edgeSelection=new Set();
    this.facadeSelection=new Map();
    this.$('mode-cnc').setAttribute('aria-controls','documents-cnc-panel');
    this.bindTabs('mode',CUT_MODES,mode=>this.selectCutMode(mode));
    this.$('cnc-module').onchange=()=>{
      this.$('module').value=this.$('cnc-module').value;
      this.changeModule();
      this.selectCutMode('cnc',true);
    };
    this.bindTabs('tab',PACK_TABS,pack=>this.changePack(pack));
    this.bindTabs('cut-tab',CUT_TABS,tab=>{
      this.setCutTab(tab);this.dialog.scrollTop=0;
      if(tab==='editor')this.alignCuttingMap();
    });
    for(const prefix of ['cutting-glue-filter','cutting-part-filter']){
      this.$(prefix+'-material').onchange=event=>this.changeCuttingPartFilter({material:event.target.value});
      this.$(prefix+'-sheet').onchange=event=>this.changeCuttingPartFilter({sheet:event.target.value});
    }
    this.$('cutting-parts-search').oninput=()=>{this.modelPartsPage=0;this.renderModelParts();};
    this.$('cutting-model-parts-prev').onclick=()=>{this.modelPartsPage--;this.renderModelParts();};
    this.$('cutting-model-parts-next').onclick=()=>{this.modelPartsPage++;this.renderModelParts();};
    this.$('cutting-model-parts').addEventListener('change',({target})=>{
      const part=this.visibleModelParts?.[target.dataset.gluePart];
      if(this.busy||!part)return;
      const key=cuttingPartKey(part);
      if(target.checked)this.glueSelection.add(key);else this.glueSelection.delete(key);
      this.updateGlueControls();
    });
    this.$('cutting-glue-allowance').oninput=()=>{
      this.$('cutting-glue-allowance').setCustomValidity('');
      this.$('cutting-glue-allowance').setAttribute('aria-invalid','false');
    };
    this.$('cutting-model-parts').addEventListener('click',event=>{
      const row=event.target.closest('[data-cutting-part-settings]');
      const part=this.visibleModelParts?.[row?.dataset.cuttingPartSettings];
      if(part&&!this.busy)this.openCuttingPartSettings(part);
    });
    this.$('cutting-glue-apply').onclick=()=>this.changeGlueAllowance();
    this.$('cutting-glue-clear').onclick=()=>this.changeGlueAllowance({clear:true});
    this.$('cutting-glue-pick').onclick=()=>this.chooseGlueParts();
    this.$('cutting-edge-pick').onclick=()=>this.chooseEdgeParts();
    this.$('cutting-facade-pick').onclick=()=>this.chooseFacadeParts();
    this.$('cutting-facade-groups').addEventListener('click',event=>{
      const button=event.target.closest('[data-enable-facade-material]');
      if(button)this.setCuttingMaterialIncluded(button.closest('form').dataset.facadeMaterial,true);
    });
    this.$('cutting-facade-groups').addEventListener('submit',event=>{
      event.preventDefault();
      this.applyFacadeSettings(event.target);
    });
    this.$('overall-preview').onclick=()=>{
      if(this.source?.blockNode)this.openOverall?.(this.source);
      else document.getElementById('overall-open')?.click();
    };
    this.$('cutting-stock-open').onclick=()=>this.cuttingSession.openStock();
    this.grainGroups=[];this.grainIndex=0;
    this.bindGrainGroups();
    this.entryControls=entryControls??documentEntryControls(document,pack=>this.open(pack),()=>this.showMaterialUsage());
    this.$('pack').onchange=()=>this.changePack(this.pack());
    this.$('close').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{
      if(this.cuttingPickClosed){this.cuttingPickClosed();return;}
      if(dialog.open)return;
      this.leaveCnc();
      if(this.$('stamp').open)this.$('stamp').close();
      if(this.cover.dialog.open)this.cover.dialog.close();this.generation++;this.abort?.abort();this.cuttingSession.close();this.clearPDF();this.pages=[];this.files=[];this.clearSheetPreview();this.$('list').replaceChildren();this.busy=false;for(const id of PACK_ENTRIES)this.$(id).disabled=!this.source;
    });
    this.$('cutting-editor-build').onclick=this.$('build').onclick=()=>this.build({showWorkspace:true});this.$('pdf').onclick=()=>this.download();
    this.$('file').onchange=()=>this.selectFile(Number(this.$('file').value));
    this.$('compact-parts').onchange=()=>{this.updateLayout();this.saveSettings();this.invalidate();};
    for(const field of ['edge-reserve','cutting-edge-overhang']){
      this.$(field).oninput=()=>{
        this.validateEdgePurchase(field);this.saveSettings();
        if(this.pack()!=='procurement')this.packageSession.invalidate('procurement');
        this.invalidate({keepCutting:true});
      };
      this.$(field).onchange=()=>{if(this.pack()==='procurement'&&this.validateEdgePurchase(field))this.packageSession.refreshRegister?.();};
    }
    this.$('page').onchange=()=>this.select(Number(this.$('page').value));
    this.$('list').onclick=e=>{const i=e.target.closest('[data-page]')?.dataset.page;if(i!==undefined)this.select(Number(i));};
    this.$('list').onchange=event=>{
      const index=event.target.dataset.sheetInclude;
      if(index!==undefined)this.changeSheetSelection(Number(index),event.target.checked);
    };
    this.$('sheet-all').onchange=event=>this.changeSheetSelection(null,event.target.checked);
    this.$('sheet-list-toggle').onclick=event=>{
      const button=event.currentTarget;
      button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
    };
    this.$('prev').onclick=()=>this.select(this.index-1);this.$('next').onclick=()=>this.select(this.index+1);
    this.$('print-sheet').onclick=()=>this.printSheet();
    this.$('module').onchange=()=>this.changeModule();
    for(const id of ['assembly-font-size','assembly-orientation'])this.$(id).onchange=()=>{this.saveSettings();this.invalidateAssemblyOptions();};
    const changeAssemblyPresentation=()=>{
      this.updateLayout();
      this.saveSettings();
      this.invalidateAssemblyOptions();
    };
    this.$('assembly-axonometric-only').onchange=changeAssemblyPresentation;
    this.$('assembly-specifications').onchange=changeAssemblyPresentation;
    this.$('assembly-view-choices').onchange=event=>{
      const notice=this.$('assembly-views-notice');
      if(!this.selectedAssemblyViews().length){
        event.target.checked=true;
        notice.textContent='Оставьте хотя бы один вид. Чтобы заменить его, сначала выберите другой.';
        return;
      }
      notice.textContent='';
      if(REFERENCE_ASSEMBLY_PACKS.includes(this.pack())){
        this.classicViews=this.selectedAssemblyViews();
        if(this.pack()!=='assembly-classic')this.packageSession.invalidate('assembly-classic');
      }else{
        this.standardViews=this.selectedAssemblyViews();
        if(this.pack()!=='assembly')this.packageSession.invalidate('assembly');
      }
      this.saveSettings();
      this.invalidate({keepCutting:true});
    };
    this.$('assembly-module').onchange=()=>this.syncAssemblyModule();
    this.$('assembly-separate').onchange=event=>this.setAssemblySplit(this.selectedAssemblyGroup()?.modules.map(module=>module.number),event.target.checked);
    this.$('page-separate').onchange=event=>{
      const page=this.pages[this.index];
      if(!page?.assemblyModuleSheet)return;
      this.setAssemblySplit(page.moduleNumbers,event.target.checked);
      void this.build({moduleSheet:page.moduleNumber});
    };
    this.$('exploded').onchange=()=>{this.saveSettings();this.invalidateAssemblyOptions();};
    this.$('frame-facades').onchange=()=>{this.saveSettings();this.invalidate();};
    for(const id of CUTTING_FIELDS)this.$(id).oninput=()=>{this.updateCuttingOptions();if(this.cuttingValidationVisible)this.validateCutting();this.saveSettings();this.invalidateCuttingSettings();};
    for(const id of CUTTING_CHECKS)this.$(id).onchange=()=>{
      this.updateCuttingOptions();
      if(id==='cutting-model-edges'){
        this.syncCuttingMaterialControls();
        if(this.cutMode==='cnc'||this.cutTab==='facades')this.renderFacadeParts();
      }
      if(this.cuttingValidationVisible)this.validateCutting();
      this.saveSettings();this.invalidateCuttingSettings();
    };
    for(const id of CUTTING_LAYOUT_FIELDS)this.$(id).onchange=()=>{this.updateCuttingDirection();this.updatePrintControls();this.saveSettings();this.invalidate();};
    for(const id of CUTTING_LABEL_INPUTS)this.$(id).onchange=()=>{
      this.updatePrintControls();this.validateLabelFormat();this.saveSettings();this.invalidate({keepCutting:true});
    };
    for(const [field,choices] of [['direction',CUT_DIRECTION_CARDS],['strip-order',CUT_ORDER_CARDS]]){
      for(const [value] of choices)this.$('cut-choice-'+value).onclick=()=>{
        const control=this.$('cutting-'+field);control.value=value;control.onchange();
      };
    }
    for(const id of PART_FIELDS)this.$(id).onchange=()=>{
      this.updatePartDrawingOptions();this.saveSettings();
      if(this.pack()!=='parts')this.packageSession.invalidate('parts');
      this.invalidate();
    };
    this.bindCuttingMaterials();
    this.$('cutting-part-search').oninput=()=>{this.cutPartPage=0;this.renderCuttingParts();};
    this.$('cutting-part-prev').onclick=()=>{this.cutPartPage--;this.renderCuttingParts();};this.$('cutting-part-next').onclick=()=>{this.cutPartPage++;this.renderCuttingParts();};
    this.$('cutting-parts-reset').onclick=()=>{
      if(this.busy)return;
      for(const part of this.cuttingParts()){
        const saved=this.cuttingPartOverride(part);
        if(!saved)continue;
        this.saveCuttingPartOverride(part,Object.fromEntries(Object.entries(saved).filter(([field])=>!CUTTING_DETAIL_FIELDS.includes(field))));
      }
      this.updateCuttingOptions();if(this.cuttingValidationVisible)this.validateCutting();this.saveSettings();this.invalidateCuttingSettings();
    };
    this.$('cutting-part-list').addEventListener('change',event=>this.changeCuttingPart(event.target));
    this.$('cutting-part-list').addEventListener('input',event=>{if(event.target.dataset.field==='jointingAllowance')this.changeCuttingPart(event.target);});
    this.$('layout').onchange=()=>{
      const framed=this.$('layout').value==='technical';
      if(this.pack()==='assembly-classic')this.classicIncludeStamp=framed;
      else this.standardIncludeStamp=framed;
      this.updateLayout();this.saveSettings();this.invalidate({allPackages:true,keepCutting:true});
    };
    this.$('dimension-mode').onchange=()=>{this.dimensionModeNotice='';this.updateDimensionAvailability();this.saveSettings();this.invalidateAssemblyOptions();};
    this.$('line-color').onchange=()=>{this.updateLineStyle();this.saveSettings();this.invalidate();};
    this.$('part-dimensions').onchange=()=>{this.saveSettings();this.invalidate();};
    this.$('include-rooms').onchange=()=>{this.saveSettings();this.invalidateAssemblyOptions();};
    this.templates=[];
    this.$('template-select').onchange=()=>{this.$('template-name').value=this.selectedTemplate()?.name||'';};
    this.$('template-save').onclick=()=>this.saveTemplate();
    this.$('template-apply').onclick=()=>this.applyTemplate();
    this.$('template-delete').onclick=()=>this.deleteTemplate();
    for(const id of STAMP_FIELDS)this.$(id).oninput=()=>{
      if(id==='quantity'){this.validateQuantity();this.cncCleanup?.invalidate?.();}
      this.saveSettings();
      this.invalidate({allPackages:true,keepCutting:id!=='quantity'});
    };
    this.$('quantity').onchange=()=>{if(this.pack()==='procurement')this.packageSession.refreshRegister?.();};
  }
  bindTabs(prefix,tabs,select){
    const ids=Object.keys(tabs);
    for(const [index,id] of ids.entries()){
      const button=this.$(prefix+'-'+id);
      button.onclick=()=>{if(!this.busy)select(id);};
      button.onkeydown=event=>{
        const target={ArrowLeft:(index+ids.length-1)%ids.length,ArrowRight:(index+1)%ids.length,Home:0,End:ids.length-1}[event.key];
        if(target===undefined||this.busy)return;
        event.preventDefault();select(ids[target]);this.$(prefix+'-'+ids[target]).focus();
      };
    }
  }
  updateTabs(prefix,tabs,active){
    for(const id of Object.keys(tabs)){
      const button=this.$(prefix+'-'+id),selected=id===active;
      button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;button.disabled=!!this.busy;
    }
  }
  changeModule(){
    if(this.$('module').value==='whole-product'&&this.source?.blockNode){
      this.openSource(this.modelSource,this.pack());
      if(this.$('module').value==='all')return;
      this.$('module').value='all';
    }
    this.lastModule=this.$('module').value;
    this.dimensionModeNotice='';
    this.updateRoomsAvailability();this.updateDimensionAvailability();this.updateAdditionalAvailability();
    this.renderAssemblyModules();this.renderCuttingMaterials();this.saveSettings();
    this.invalidate({allPackages:true});this.packageSession.activate(this.pack());
  }
  changePack(pack){
    if(this.visiblePack===pack)return;
    this.leaveCnc();this.$('pack').value=pack;this.visiblePack=pack;this.showAssemblyViews(pack);this.updateLayout();this.updateAdditionalAvailability();this.saveSettings();
    this.invalidate({keepPackages:true,keepCutting:true});this.packageSession.activate(pack);if(this.cuttingRequested())this.cuttingSession.open();
    this.dialog.scrollTop=0;
  }
  leaveCnc(){
    ++this.cncMountId;
    if(this.cutMode==='cnc'){
      for(const tab of CNC_SHARED_TABS){
        const target=this.$('cnc-'+tab),panel=this.$('cut-panel-'+tab);
        if(panel.parentNode===target)this.$('cutting').append(panel);
        target.open=false;
      }
      const shared=this.$('cnc-edges').querySelector('.documents-cutting-parts');
      if(shared)this.$('cut-panel-edges').append(shared);
      this.$('cnc-edges').open=false;
      const facades=this.$('cnc-facade-settings');
      if(facades.childElementCount)this.$('cut-panel-facades').append(...facades.children);
      this.$('cnc-facades').open=false;
    }
    this.cncCleanup?.();
    this.cncCleanup=null;
    this.cutMode='saw';
  }
  updateWorkspaceNav(){
    const cutting=this.cuttingRequested(),cnc=cutting&&this.cutMode==='cnc';
    this.$('tabbar').hidden=cutting;
    this.$('cut-modes').hidden=!cutting;
    this.updateTabs('mode',CUT_MODES,this.cutMode);
    this.$('active-panel').hidden=cnc;
    this.$('cnc-panel').hidden=!cnc;
    this.$('cut-tabs').hidden=!cutting||cnc;
    this.$('cover').hidden=cutting;
    if(cutting)this.$('active-panel').setAttribute('aria-labelledby','documents-mode-saw');
  }
  async selectCutMode(mode,refresh=false){
    if(mode===this.cutMode&&!refresh)return;
    this.leaveCnc();
    this.cutMode=mode;
    this.updateWorkspaceNav();
    if(mode!=='cnc')return;
    const id=this.cncMountId,container=this.$('cnc-workspace');
    const current=()=>this.dialog.open&&this.cutMode==='cnc'&&this.cncMountId===id;
    const sourceModule=this.$('module'),selector=this.$('cnc-module');
    selector.replaceChildren(...Array.from(sourceModule.options,option=>new Option(option.text,option.value)));
    selector.value=sourceModule.value;
    container.textContent=documentLabel('Загружаем редактор ЧПУ…');
    try{
      const {mountCncWorkspace}=await import('./cnc-workspace.js');
      if(!current())return;
      container.replaceChildren();
      for(const tab of CNC_SHARED_TABS){
        const panel=this.$('cut-panel-'+tab);
        this.$('cnc-'+tab).append(panel);panel.hidden=false;
      }
      this.$('cnc-materials').open=true;
      this.$('cnc-edges').append(this.$('cut-panel-edges').firstElementChild);
      this.$('cnc-facade-settings').append(...this.$('cut-panel-facades').children);
      this.renderFacadeParts();
      this.cncCleanup=mountCncWorkspace(container,{
        report:this.optionsReport,source:this.source,model:this.context?.model,module:this.selectedModule(),
        viewerId:this.context?.viewerId,
        productionQr:this.context?.productionQr,
        getSourceSha256:this.modelSource?.getSourceSha256,
        options:{...this.settings(),module:sourceModule.value},
        sharedMaterials:true,
        getCutting:()=>({...this.cuttingDefaults(),parts:Object.fromEntries(this.partSettings),materials:Object.fromEntries(this.sheetSettings)}),
        getPrintSettings:()=>this.settings().cutting,
        getStamp:()=>Object.fromEntries(STAMP_FIELDS.map(id=>[id,id==='quantity'?Number(this.$(id).value):this.$(id).value.trim()])),
        saveLabelSettings:settings=>{
          for(const [field,value] of Object.entries(settings))this.$('cutting-label-'+field).value=value;
          this.updatePrintControls();this.saveSettings();
        },
        onPartSettings:part=>this.openCuttingPartSettings(part),
        getFacades:()=>new Set(this.facadeGroups().flatMap(group=>group.parts)),
        openFacadePicker:this.pickInScene?()=>this.chooseFacadeParts():null,
      });
    }catch(error){
      if(current())container.textContent=documentLabel('Не удалось открыть редактор ЧПУ.')+' '+error.message;
    }
  }
  setCutTab(tab){
    if(!Object.hasOwn(CUT_TABS,tab))return;
    this.cutTab=tab;this.updateTabs('cut-tab',CUT_TABS,tab);
    for(const id of Object.keys(CUT_TABS)){
      const panel=this.$('cut-panel-'+id);
      panel.hidden=id!==tab&&!(this.cutMode==='cnc'&&CNC_SHARED_TABS.includes(id));
    }
    const cutting=this.pack()==='cutting',hasPlan=!!this.cuttingSession.plan&&!this.cuttingSession.invalid;
    this.$('output').hidden=cutting&&tab!=='print';
    this.$('cutting-editor-empty').hidden=hasPlan;
    this.$('cutting-editor-build').disabled=!!this.busy||this.$('build').disabled;
    this.dialog.classList.toggle('documents-map-editing',cutting&&tab==='editor'&&hasPlan);
    if(tab==='parts')this.renderModelParts();
    if(tab==='edges')this.renderCuttingPartFilters();
    if(tab==='facades')this.renderFacadeParts();
  }
  cuttingPartFilterState(){
    const materials=this.includedCuttingMaterials(),filter=this.cuttingPartFilter;
    const material=materials.find(entry=>entry.key===filter.material);
    if(!material){filter.material='';filter.sheet='';}
    const session=this.cuttingSession;
    const plan=session.module===this.$('module').value?session.plan:null;
    const group=material&&(this.cutMode==='cnc'?this.cncCleanup?.materialSheets?.(material.key):plan?.groups.find(entry=>entry.key===material.key));
    const sheets=group?.sheets.filter(sheet=>sheet.placements.length)??[];
    const sheet=sheets.find(entry=>String(entry.number)===filter.sheet);
    if(!sheet)filter.sheet='';
    return {materials,material,sheets,sheet};
  }
  renderCuttingPartFilters(){
    const {materials,material,sheets,sheet}=this.cuttingPartFilterState();
    const options=[['','Все материалы'],...materials.map(entry=>[entry.key,`${entry.material} · ${entry.thickness} мм`])];
    const sheetOptions=[['','Все листы'],...sheets.map(entry=>{
      const stock=entry.stock;
      return [entry.number,`Лист ${entry.number} · ${stock.length} × ${stock.width} мм · ${entry.placements.length} дет.`];
    })];
    const option=([value,label])=>`<option value="${escapeText(String(value))}">${escapeText(label)}</option>`;
    const note=!material?'Выберите материал, чтобы отфильтровать по листу.'
      :!sheets.length?'Листы появятся после расчёта раскроя.'
      :sheet&&this.cuttingSession.invalid?'Состав листа показан по последнему расчёту. После пересчёта он может измениться.'
      :sheet?'Настройки детали действуют на все её экземпляры в серии.'
      :'В списке все детали материала, включая неразмещённые.';
    for(const prefix of ['cutting-glue-filter','cutting-part-filter']){
      const materialControl=this.$(prefix+'-material'),sheetControl=this.$(prefix+'-sheet');
      materialControl.innerHTML=options.map(option).join('');
      materialControl.value=this.cuttingPartFilter.material;materialControl.disabled=!!this.busy||!materials.length;
      sheetControl.innerHTML=sheetOptions.map(option).join('');
      sheetControl.value=this.cuttingPartFilter.sheet;sheetControl.disabled=!!this.busy||!sheets.length;
      this.$(prefix+'-note').textContent=note;
    }
  }
  cuttingPartRows(search=''){
    const {material,sheet}=this.cuttingPartFilterState();
    const allowed=material?new Set(material.parts):null,copies=new Map();
    for(const placed of sheet?.placements??[]){
      const key=cuttingPartKey(placed.part),signature=cuttingPartSignature(placed.part);
      const token=key+'|'+signature;
      copies.set(token,(copies.get(token)??0)+1);
    }
    const query=search.trim().toLocaleLowerCase('ru-RU');
    return this.cuttingParts().flatMap((part,index)=>{
      if(allowed&&!allowed.has(part)||query&&!cuttingPartSearchText(part).includes(query))return [];
      const count=sheet?copies.get(cuttingPartKey(part)+'|'+cuttingPartSignature(part)):undefined;
      return !sheet||count?[{part,index,copies:count}]:[];
    });
  }
  selectedCuttingPartRows(selection,search){
    const rows=this.cuttingPartRows(search);
    if(!selection.size)return rows;
    const selected=[],other=[];
    for(const row of rows)(selection.has(cuttingPartKey(row.part))?selected:other).push(row);
    return selected.concat(other);
  }
  changeCuttingPartFilter({material=this.cuttingPartFilter.material,sheet=''}={}){
    if(this.busy)return;
    this.cuttingPartFilter={material,sheet};
    this.cutPartPage=0;this.modelPartsPage=0;
    this.renderModelParts();
    this.renderCuttingParts();
  }
  openCuttingPartSettings(part){
    const key=cuttingPartKey(part),signature=cuttingPartSignature(part);
    const matches=row=>cuttingPartKey(row.part)===key&&cuttingPartSignature(row.part)===signature;
    let rows=this.selectedCuttingPartRows(this.edgeSelection),index=rows.findIndex(matches);
    if(index<0){
      this.cuttingPartFilter={material:'',sheet:''};
      rows=this.selectedCuttingPartRows(this.edgeSelection);
      index=rows.findIndex(matches);
    }
    if(index<0)return;
    this.$('cutting-part-search').value='';
    this.cutPartPage=Math.floor(index/CUTTING_PARTS_PER_PAGE);
    this.$('cutting-parts').open=true;
    if(this.cutMode==='cnc')this.$('cnc-edges').open=true;else this.setCutTab('edges');
    this.renderCuttingParts();
    const field=this.$('cutting-model-edges').checked?'respectGrain':'subtractEdges';
    const control=this.$('cutting-part-'+rows[index].index+'-'+field);
    control?.scrollIntoView?.({block:'center'});
    control?.focus();
  }
  async chooseCuttingParts(trigger,{title,parts,selectedKeys,canSelect,minimum=0,hint}){
    if(!this.pickInScene||!this.dialog.open||this.busy||this.cuttingPickClosed||!parts.length)return null;
    const source=this.source,dialog=this.dialog,scroll=dialog.scrollTop;
    const closed=new Promise(resolve=>{this.cuttingPickClosed=resolve;});
    dialog.close();
    let selected=null,error=null;
    try{
      const sceneParts=source?.sceneNodes?parts.map(part=>({...part,node:source.sceneNodes.get(part.node)})).filter(part=>part.node):parts;
      selected=await this.pickInScene({title,parts:sceneParts,selectedKeys,canSelect,minimum,hint});
    }catch(reason){error=reason;}
    finally{
      await closed;
      this.cuttingPickClosed=null;
      if(this.source===source){
        dialog.showModal();
        dialog.scrollTop=scroll;
        this.$(trigger)?.focus({preventScroll:true});
        if(error){
          this.$('error').textContent=error.message||'Не удалось открыть выбор деталей.';
          this.$('error').hidden=false;
        }
      }
    }
    if(this.source!==source||!Array.isArray(selected))return null;
    const eligible=new Set(parts.map(part=>part.key)),keys=[...new Set(selected.filter(key=>eligible.has(key)))];
    if(keys.length<minimum||canSelect&&keys.some((key,index)=>!canSelect(key,keys.slice(0,index))))return null;
    return keys;
  }
  async pickPartsForList(trigger,title,previous,search){
    const parts=this.cuttingParts().filter(part=>part.node).map(cuttingSelectionEntry),scope=new Set(parts.map(part=>part.key));
    const keys=await this.chooseCuttingParts(trigger,{
      title,parts,selectedKeys:[...previous].filter(key=>scope.has(key)),
    });
    if(!keys)return null;
    const visible=new Set(this.cuttingPartRows(this.$(search).value).map(({part})=>cuttingPartKey(part)));
    if(keys.some(key=>!visible.has(key))){
      this.cuttingPartFilter={material:'',sheet:''};
      this.$(search).value='';
    }
    return new Set([...previous].filter(key=>!scope.has(key)).concat(keys));
  }
  async chooseGlueParts(){
    const selected=await this.pickPartsForList('cutting-glue-pick','Детали на склейку',this.glueSelection,'cutting-parts-search');
    if(!selected)return;
    this.glueSelection=selected;
    this.modelPartsPage=0;
    this.$('cutting-glue-status').hidden=true;
    this.renderModelParts();
    this.renderCuttingParts();
  }
  async chooseEdgeParts(){
    const selected=await this.pickPartsForList('cutting-edge-pick','Детали для настройки кромки и припусков',this.edgeSelection,'cutting-part-search');
    if(!selected)return;
    this.edgeSelection=selected;
    this.cutPartPage=0;
    this.$('cutting-parts').open=true;
    this.renderCuttingParts();
  }
  async chooseFacadeParts(){
    const parts=this.cutMaterials.flatMap(material=>material.parts).filter(part=>part.node);
    const signatures=new Map(parts.map(part=>[cuttingPartKey(part),cuttingPartSignature(part)]));
    const keys=await this.chooseCuttingParts('cutting-facade-pick',{
      title:'Фасады для раскроя',parts:parts.map(cuttingSelectionEntry),
      selectedKeys:[...this.facadeSelection].filter(([key,signature])=>signatures.get(key)===signature).map(([key])=>key),
    });
    if(!keys)return;
    for(const key of signatures.keys())this.facadeSelection.delete(key);
    for(const key of keys)this.facadeSelection.set(key,signatures.get(key));
    this.$('cutting-facade-groups').replaceChildren();
    this.cuttingSession.updateFacadeSelection?.(Object.fromEntries(this.facadeSelection));
    this.cncCleanup?.facadesChanged?.();
    this.saveSettings();
    this.renderFacadeParts();
  }
  facadeGroups(){
    if(!this.facadeSelection.size)return [];
    return this.cutMaterials.flatMap(material=>{
      const parts=material.parts.filter(part=>{
        const signature=this.facadeSelection.get(cuttingPartKey(part));
        return signature!==undefined&&signature===cuttingPartSignature(part);
      });
      return parts.length?[{...material,parts}]:[];
    });
  }
  grainLockedPartKeys(){return new Set(this.grainGroups.filter(group=>group.partKeys.length>1).flatMap(group=>group.partKeys));}
  renderFacadeParts(){
    const groups=this.facadeGroups(),locked=this.grainLockedPartKeys(),container=this.$('cutting-facade-groups');
    const folded=new Set([...container.querySelectorAll('form[data-facade-material]')]
      .filter(form=>form.querySelector('.documents-facade-members:not([open])')).map(form=>form.dataset.facadeMaterial));
    const drafts=new Map([...container.querySelectorAll('form[data-facade-material]')].map(form=>[
      form.dataset.facadeMaterial,Object.fromEntries([...form.elements].filter(input=>input.name).map(input=>[input.name,input.value])),
    ]));
    const count=groups.reduce((sum,group)=>sum+group.parts.length,0);
    this.$('cutting-facade-pick').disabled=this.busy||!this.pickInScene||!this.cutMaterials.some(material=>material.parts.some(part=>part.node));
    this.$('cutting-facade-selection').textContent=count?`Выбрано деталей: ${count} · материалов: ${groups.length}`:'Фасады не выбраны.';
    const settings=Object.fromEntries(this.partSettings),defaults=this.cuttingDefaults();
    const disabled=this.busy?' disabled':'';
    container.innerHTML=groups.map((group,index)=>{
      const draft=drafts.get(group.key)||{},lockedCount=group.parts.filter(part=>locked.has(cuttingPartKey(part))).length;
      const effective=group.parts.map(part=>cuttingPartSettings(part,defaults,settings,this.sheetSettings));
      const thicknesses=[...new Set(group.parts.flatMap(part=>(part.drawing?.butts||[]).map(edge=>edge.thickness))
        .filter(value=>Number.isFinite(value)&&value>0))].sort((a,b)=>a-b);
      const select=(field,label,on,off,inherit,lock=false)=>{
        const values=new Set(effective.filter((_,i)=>!lock||!locked.has(cuttingPartKey(group.parts[i]))).map(row=>
          field==='jointing'&&row.modelJointing||field==='subtractEdges'&&row.modelSubtractEdges?'model':row[field]));
        const keep=values.size===1?`Не менять · ${values.has('model')?'по торцам из БАЗИС':values.has(true)?on:off}`:values.size?'Не менять · настройки разные':'Задано группами';
        const choices=[['keep',keep],['on',on],['off',off],['inherit',inherit]];
        const lockedField=lock&&lockedCount===group.parts.length;
        return `<label class="documents-field">${label}<select name="${field}"${lockedField?' disabled':disabled}>${choices.map(([value,text])=>`<option value="${value}"${draft[field]===value?' selected':''}>${text}</option>`).join('')}</select></label>`;
      };
      const modelAllowances=effective.some(row=>row.modelJointing);
      const allowances=new Set(effective.filter(row=>row.jointing&&!row.modelJointing).map(row=>row.jointingAllowance));
      const current=[...allowances][0],placeholder=modelAllowances?'Не менять':allowances.size===1&&Number.isFinite(current)?`Не менять · ${mm(current)}`:allowances.size>1?'Не менять · припуски разные':'Не менять';
      const allowance=Number.isFinite(Number(draft.jointingAllowance))?draft.jointingAllowance:'';
      return `<form data-facade-material="${escapeText(group.key)}">
        <fieldset class="documents-cutting-part">
          <legend>${escapeText(group.material)} · ${mm(group.thickness)} мм</legend>
          ${this.cuttingMaterialIncluded(group)?'':`<p class="documents-option-note">Материал выключен. При включении в раскрой войдут все его детали в выбранном составе.</p>
          <button type="button" class="button secondary" data-enable-facade-material${disabled}>Включить материал в раскрой</button>`}
          <details class="documents-facade-members"${folded.has(group.key)?'':' open'}><summary>Выбранные детали · ${group.parts.length}</summary>
            <ul>${group.parts.map(part=>`<li class="documents-cutting-picked">${escapeText(cuttingSelectionLabel(part))}${part.module?.name?' · '+escapeText(part.module.name):''}</li>`).join('')}</ul>
          </details>
          <p class="documents-option-note">${thicknesses.length?`Кромка в модели, мм: ${thicknesses.map(mm).join(', ')}`:'В модели нет кромки с заданной толщиной.'}</p>
          <div class="documents-cutting-part-fields">
            ${select('subtractEdges','Подрезка на кромку','Вычитать толщину','Не вычитать',defaults.edgeSettingsMode==='model'?'По торцам из БАЗИС':'По настройкам материала')}
            ${select('jointing','Прифуговка','Добавлять припуск','Без прифуговки',defaults.edgeSettingsMode==='model'?'По торцам из БАЗИС':'По общим настройкам')}
            ${select('respectGrain','Текстура','Учитывать направление','Разрешить поворот','По настройкам материала',true)}
            <label class="documents-field">Припуск на кромимую сторону, мм<input name="jointingAllowance" type="number" min="0" max="100" step="any" inputmode="decimal" value="${escapeText(allowance??'')}" placeholder="${escapeText(placeholder)}" aria-describedby="documents-facade-result-${index}"${disabled}></label>
          </div>
          ${lockedCount?`<p class="documents-option-note">У деталей в группах непрерывного рисунка (${lockedCount}) направление задано группой.</p>`:''}
          <button type="submit" class="button primary"${disabled}>Применить к выбранным · ${group.parts.length}</button>
          <p id="documents-facade-result-${index}" data-facade-result class="documents-option-note" role="status" hidden></p>
        </fieldset>
      </form>`;
    }).join('');
  }
  applyFacadeSettings(form){
    const group=this.facadeGroups().find(group=>group.key===form.dataset.facadeMaterial);
    if(this.busy||!group)return;
    const result=form.querySelector('[data-facade-result]'),report=(node,message,error)=>{node.textContent=message;node.hidden=false;node.classList.toggle('form-error',error);};
    const {elements}=form,allowance=elements.jointingAllowance.disabled?null:numericValue(elements.jointingAllowance);
    if(allowance!==null&&!(Number.isFinite(allowance)&&allowance>0&&allowance<=100)){
      report(result,'Укажите припуск больше 0 и не более 100 мм.',true);elements.jointingAllowance.focus();return;
    }
    const changes=CUTTING_DETAIL_FIELDS.filter(field=>field!=='jointingAllowance'&&!elements[field].disabled&&elements[field].value!=='keep')
      .map(field=>[field,elements[field].value]);
    if(!changes.length&&allowance===null){report(result,'Выберите настройки, которые хотите применить.',true);return;}
    const locked=this.grainLockedPartKeys(),defaults=this.cuttingDefaults(),updates=[];
    const changeSize=allowance!==null||changes.some(([field])=>field!=='respectGrain');
    for(const part of group.parts){
      const saved={...(this.cuttingPartOverride(part)||{}),signature:cuttingPartSignature(part)};
      for(const [field,value] of changes){
        if(field==='respectGrain'&&locked.has(cuttingPartKey(part)))continue;
        const modelField=FACADE_MODEL_FIELDS[field];
        if(value==='inherit'){
          delete saved[field];
          if(modelField)delete saved[modelField];
        }else{
          saved[field]=value==='on';
          if(modelField&&defaults.edgeSettingsMode==='model')saved[modelField]=false;
        }
        if(field==='jointing'&&value==='inherit')delete saved.jointingAllowance;
      }
      if(allowance!==null&&elements.jointing.value!=='inherit'){
        if(defaults.edgeSettingsMode==='model'&&elements.jointing.value==='keep'&&saved.modelJointing!==false){
          saved.jointing=true;
          saved.modelJointing=false;
        }
        saved.jointingAllowance=allowance;
      }
      if(changeSize){
        const effective=cuttingPartSettings(part,defaults,{[cuttingPartKey(part)]:saved},this.sheetSettings);
        const {error}=documentBlankSize(part,effective);
        if(error){report(result,`${cuttingSelectionLabel(part)}. ${error.reason}`,true);return;}
      }
      updates.push({part,saved});
    }
    for(const {part,saved} of updates)this.saveCuttingPartOverride(part,saved);
    form.reset();
    this.updateCuttingOptions();
    if(this.cuttingValidationVisible)this.validateCutting();
    this.saveSettings();
    this.invalidateCuttingSettings();
    const updated=[...this.$('cutting-facade-groups').querySelectorAll('form[data-facade-material]')].find(row=>row.dataset.facadeMaterial===group.key);
    if(updated){
      report(updated.querySelector('[data-facade-result]'),`Настройки применены к деталям материала: ${group.parts.length}.`,false);
      updated.querySelector('button[type="submit"]').focus({preventScroll:true});
    }
  }
  renderModelParts(){
    this.renderCuttingPartFilters();
    const quantity=Number(this.$('quantity').value)||1;
    const rows=this.selectedCuttingPartRows(this.glueSelection,this.$('cutting-parts-search').value);
    const startPage=Math.max(0,Math.ceil(rows.length/CUTTING_PARTS_PER_PAGE)-1);
    this.modelPartsPage=Math.max(0,Math.min(startPage,this.modelPartsPage));
    const start=this.modelPartsPage*CUTTING_PARTS_PER_PAGE,shown=rows.slice(start,start+CUTTING_PARTS_PER_PAGE);
    this.visibleModelParts=shown.map(row=>row.part);
    const format=value=>Number(value).toLocaleString('ru',{maximumFractionDigits:2});
    const dimensions=values=>values.map(format).join(' × ');
    const defaults=this.cuttingDefaults(),parts=Object.fromEntries(this.partSettings);
    this.$('cutting-model-parts').innerHTML=shown.length?shown.map(({part,copies},index)=>{
      const key=cuttingPartKey(part),name=[part.displayNumber||part.designation||part.number,part.name].filter(Boolean).join(' · ');
      const context=[part.designation&&part.designation!==(part.displayNumber||part.number)?part.designation:'',part.material,part.module?.name].filter(Boolean).join(' · ');
      const size=(part.drawing?.dimensions||part.dimensions||[]).slice(0,3);
      const allowance=this.cuttingPartOverride(part)?.glueAllowance;
      let blankLabel='';
      if(allowance!==undefined){
        const effective=cuttingPartSettings(part,defaults,parts,this.sheetSettings);
        const blank=documentBlankSize(part,effective);
        blankLabel=blank.adjustment?`На склейку +${format(allowance)} мм на сторону · заготовка ${dimensions([blank.adjustment.width,blank.adjustment.height])} мм`:blank.error.reason;
      }
      return `<div><label class="documents-cutting-glue-part"><input type="checkbox" data-glue-part="${index}"${this.glueSelection.has(key)?' checked':''}${this.busy?' disabled':''}><strong>${escapeText(name)}</strong></label><span>${escapeText(context)}</span><b>${escapeText(dimensions(size))} мм <small>· ${copies??quantity} шт.${copies?' на листе':''}</small></b><button type="button" class="button secondary documents-cutting-part-open" data-cutting-part-settings="${index}"${this.busy?' disabled':''}>Настройки</button>${blankLabel?`<span class="documents-cutting-glue-blank">${escapeText(blankLabel)}</span>`:''}</div>`;
    }).join(''):'<p class="documents-option-note">Детали не найдены.</p>';
    this.$('cutting-model-parts-page').textContent=rows.length?`${start+1}–${start+shown.length} из ${rows.length}`:'';
    this.$('cutting-model-parts-prev').disabled=!!this.busy||this.modelPartsPage<=0;
    this.$('cutting-model-parts-next').disabled=!!this.busy||this.modelPartsPage>=startPage;
    this.updateGlueControls();
  }
  updateGlueControls(){
    const selected=this.cuttingParts().filter(part=>this.glueSelection.has(cuttingPartKey(part)));
    this.$('cutting-glue-selection').textContent=selected.length?`Отмечено деталей: ${selected.length}`:'';
    this.$('cutting-glue-allowance').disabled=!!this.busy;
    this.$('cutting-glue-pick').disabled=!!this.busy||!this.cuttingParts().some(part=>part.node);
    this.$('cutting-glue-apply').disabled=!!this.busy||!selected.length;
    this.$('cutting-glue-clear').disabled=!!this.busy||!selected.some(part=>Object.hasOwn(this.cuttingPartOverride(part)||{},'glueAllowance'));
  }
  changeGlueAllowance({clear=false}={}){
    const selected=this.cuttingParts().filter(part=>this.glueSelection.has(cuttingPartKey(part)));
    if(this.busy||!selected.length)return;
    const input=this.$('cutting-glue-allowance'),allowance=numericValue(input);
    if(!clear&&!validCuttingGlueAllowance(allowance)){
      input.setCustomValidity(`Укажите припуск на склейку больше 0 и не более ${MAX_CUTTING_GLUE_ALLOWANCE} мм на сторону.`);
      input.setAttribute('aria-invalid','true');input.reportValidity();input.focus();return;
    }
    input.setCustomValidity('');input.setAttribute('aria-invalid','false');
    let changed=0;
    for(const part of selected){
      const saved={...(this.cuttingPartOverride(part)||{}),signature:cuttingPartSignature(part)};
      if(clear){
        if(!Object.hasOwn(saved,'glueAllowance'))continue;
        delete saved.glueAllowance;
      }else{
        if(saved.glueAllowance===allowance)continue;
        saved.glueAllowance=allowance;
      }
      this.saveCuttingPartOverride(part,saved);changed++;
    }
    if(changed){
      this.saveSettings();this.invalidateCuttingSettings();
      if(this.cuttingValidationVisible)this.validateCutting();
      this.modelPartsPage=0;
    }
    const status=this.$('cutting-glue-status');
    status.textContent=clear?`Припуск снят с деталей: ${changed}`:`Припуск применён к деталям: ${changed}`;
    status.hidden=false;
    this.renderModelParts();
  }
  updatePrintControls(){
    this.$('cutting-dxf-origin-field').hidden=!this.$('cutting-dxf').checked;
    const canPrintQr=!!this.modelSource?.getSourceSha256;
    this.$('cutting-label-content').disabled=!canPrintQr;
    if(!canPrintQr)this.$('cutting-label-content').value='info';
    const format=this.cuttingLabelFormat(),enabled=this.$('cutting-labels').checked;
    const qrHint=this.$('cutting-label-qr-hint');
    qrHint.hidden=canPrintQr&&format.content==='info';
    qrHint.textContent=canPrintQr?'Сканируйте код в открытой модели через «Сканировать бирку».':'Для этой модели данные QR-кода недоступны.';
    this.$('cutting-label-format').hidden=!enabled;
    if(!enabled)this.$('cutting-label-error').hidden=true;
    this.$('cutting-label-hint').textContent=format.media==='continuous'
      ?'Одна этикетка на страницу PDF. После этикетки добавляется пустой участок заданной длины. Печать в масштабе 100%.'
      :'Одна этикетка на страницу PDF. Укажите этот же зазор в драйвере принтера. Печать в масштабе 100%.';
  }
  cuttingLabelFormat(){
    const format=Object.fromEntries(Object.keys(CUTTING_LABEL_FIELDS).map(field=>[field,numericValue(this.$('cutting-label-'+field))]));
    const content=this.$('cutting-label-content').value;
    return {...format,media:this.$('cutting-label-media').value==='continuous'?'continuous':'gapped',content:['info-qr','qr'].includes(content)?content:'info'};
  }
  validateLabelFormat({focus=false}={}){
    const format=this.cuttingLabelFormat(),enabled=this.$('cutting-labels').checked;
    let first=null;
    for(const [field,[min,max]] of Object.entries(CUTTING_LABEL_LIMITS)){
      const input=this.$('cutting-label-'+field),value=format[field];
      const valid=!enabled||Number.isFinite(value)&&value>=min&&value<=max;
      input.setCustomValidity(valid?'':`${CUTTING_LABEL_FIELDS[field]} — от ${min} до ${max} мм.`);
      input.setAttribute('aria-invalid',String(!valid));
      if(!valid)first??=input;
    }
    const error=this.$('cutting-label-error');error.textContent=first?.validationMessage||'';error.hidden=!first;
    if(first&&focus){this.setCutTab('print');first.reportValidity();first.focus();}
    return !first;
  }
  invalidateCuttingSettings(){
    this.cncCleanup?.invalidate?.();
    for(const pack of ['cutting','procurement'])if(pack!==this.pack())this.packageSession.invalidate(pack);
    this.invalidate();
  }
  invalidate({keepCutting=false,keepPackages=false,allPackages=false}={}){
    if(!keepPackages)this.packageSession.invalidate(allPackages?undefined:this.pack());
    this.clearPDF();this.pages=[];this.files=[];this.clearSheetPreview();this.$('file-field').hidden=true;this.$('body').hidden=true;this.$('pdf').disabled=true;this.$('error').hidden=true;
    this.$('status').textContent=keepPackages?'':'Настройки изменены. Сформируйте документы заново.';
    if(keepCutting||!allPackages&&!this.cuttingRequested())this.cuttingSession.render();else this.cuttingSession.invalidate();
    this.setCutTab(this.cutTab);
  }
  pack(){return Object.hasOwn(PACKS,this.$('pack').value)?this.$('pack').value:'general';}
  coverSettings(){return this.cover.settings();}

  invalidateAssemblyOptions(){
    for(const pack of ['assembly','assembly-classic'])if(pack!==this.pack())this.packageSession.invalidate(pack);
    this.invalidate({keepCutting:true});
  }
  selectedAssemblyViews(){return ASSEMBLY_VIEWS.filter(view=>this.$('assembly-view-'+view).checked);}
  selectedAssemblySpecificationSections(){
    return ASSEMBLY_SPECIFICATION_FIELDS.filter(kind=>this.$('assembly-section-'+kind).checked);
  }
  syncAssemblyPresentation(pack){
    const classic=REFERENCE_ASSEMBLY_PACKS.includes(pack),onlyIso=classic&&this.$('assembly-axonometric-only').checked;
    this.$('assembly-axonometric-field').hidden=!classic;
    this.$('assembly-specifications').hidden=!classic;
    this.$('assembly-view-choices').hidden=onlyIso;
    this.$('assembly-views-notice').hidden=onlyIso;
    for(const view of ASSEMBLY_VIEWS)this.$('assembly-view-'+view).disabled=!!this.busy||onlyIso||(classic&&view==='front');
    this.$('assembly-specifications-separate').disabled=!!this.busy||!this.selectedAssemblySpecificationSections().length;
  }
  showAssemblyViews(pack){
    const reference=REFERENCE_ASSEMBLY_PACKS.includes(pack);
    this.$('layout').value=(pack==='assembly-classic'?this.classicIncludeStamp:this.standardIncludeStamp)?'technical':'standard';
    const views=reference?(this.classicViews??['front','right','top']):(this.standardViews??['front']);
    for(const view of ASSEMBLY_VIEWS)this.$('assembly-view-'+view).checked=views.includes(view)||(reference&&view==='front');
    this.syncAssemblyPresentation(pack);
    this.$('assembly-views-notice').textContent='';
  }
  renderAssemblyModules(){
    const select=this.$('assembly-module'),module=this.$('module').value,selected=select.value;
    const modules=(this.optionsReport?.modules??[]).filter(item=>!isGolaModule(item)&&!item.bounds.isEmpty()&&(module==='all'||module===item.number));
    const choices=this.moduleChoices??moduleScopeChoices(this.optionsReport);
    this.assemblyGroups=groupDocumentModules(modules).sort((a,b)=>
      choices.get(a.representative.number).order-choices.get(b.representative.number).order);
    select.replaceChildren(...this.assemblyGroups.map(group=>{
      const {number}=group.representative;
      const {label}=choices.get(number);
      return new Option(label+(group.quantity>1?` · ${group.quantity} одинаковых`:''),number);
    }));
    if(this.assemblyGroups.some(group=>group.representative.number===selected))select.value=selected;
    this.$('assembly-module-options').hidden=!this.assemblyGroups.length||REFERENCE_ASSEMBLY_PACKS.includes(this.pack());
    this.syncAssemblyModule();
  }

  selectedAssemblyGroup(){
    return this.assemblyGroups?.[this.$('assembly-module').selectedIndex];
  }

  syncAssemblyModule(){
    const selected=this.selectedAssemblyGroup();
    this.$('assembly-separate').checked=selected?.modules.some(module=>this.separateSpecifications.has(module.number))??false;
  }

  setAssemblySplit(numbers,checked){
    if(this.busy||!numbers?.length)return;
    for(const number of numbers){if(checked)this.separateSpecifications.add(number);else this.separateSpecifications.delete(number);}
    this.syncAssemblyModule();
    this.saveSettings();
    this.invalidateAssemblyOptions();
  }

  settings({persisted=false}={}){
    this.updateDimensionAvailability();
    const pack=this.pack(),wholeModel=this.$('module').value==='all';
    const layout=persisted&&pack==='assembly-classic'?(this.standardIncludeStamp?'technical':'standard'):this.$('layout').value;
    return {
      pack,layout,includeStamp:layout==='technical',
      exploded:this.$('exploded').checked,...(persisted?{explodedExplicit:true}:{}),compactParts:this.$('compact-parts').checked,
      edgeReservePercent:numericValue(this.$('edge-reserve')),
      includeRooms:(persisted||ASSEMBLY_PACKS.includes(pack)&&wholeModel)&&this.$('include-rooms').checked,
      dimensionMode:this.$('dimension-mode').value,
      ...(persisted?{cover:this.cover.saved}:{}),
      drawingStyle:normalizeDocumentLineStyle({hiddenLineColor:this.$('line-color').value}),
      assemblyDrawing:{
        orientation:this.$('assembly-orientation').value||null,
        fontSize:Number(this.$('assembly-font-size').value)||null,
        views:persisted&&REFERENCE_ASSEMBLY_PACKS.includes(pack)?this.standardViews:this.selectedAssemblyViews(),
        ...(persisted?{classicViews:REFERENCE_ASSEMBLY_PACKS.includes(pack)?this.selectedAssemblyViews():this.classicViews,classicIncludeStamp:this.classicIncludeStamp}:{}),
        separateSpecifications:[...this.separateSpecifications],
        classicAxonometricOnly:this.$('assembly-axonometric-only').checked,
        classicSeparateSpecifications:this.$('assembly-specifications-separate').checked,
        classicSpecificationSections:this.selectedAssemblySpecificationSections(),
      },
      partDimensions:this.$('compact-parts').checked||this.$('part-dimensions').checked,
      partDrawing:{axes:this.$('part-axes').value,density:this.$('part-density').value,fontScale:Number(this.$('part-font-scale').value),holeTable:this.$('part-hole-table').checked,showCutoutDimensions:this.$('part-cutout-dimensions').checked,includeLengthPDF:this.$('part-length-pdf').checked,onlyMachined:this.$('part-only-machined').checked,mergeIdentical:this.$('part-merge-identical').checked},
      includeFrameFacades:(persisted||pack==='general')&&this.$('frame-facades').checked,
      includeCuttingPlans:this.cuttingRequested(),
      cutting:{
        direction:this.$('cutting-direction').value,stripOrder:this.$('cutting-strip-order').value,partOrder:this.$('cutting-part-order').value,
        optimization:CUTTING_PRIORITIES.includes(this.$('cutting-optimization').value)?this.$('cutting-optimization').value:'balanced',
        workshopExtraSheets:Number(this.$('cutting-workshop-extra-sheets').value),
        kerf:numericValue(this.$('cutting-kerf')),trim:numericValue(this.$('cutting-trim')),
        minRemnantLength:numericValue(this.$('cutting-min-remnant-length')),minRemnantWidth:numericValue(this.$('cutting-min-remnant-width')),
        edgeOverhang:numericValue(this.$('cutting-edge-overhang')),
        minStripWidth:numericValue(this.$('cutting-min-strip-width')),maxCutLength:numericValue(this.$('cutting-max-cut-length')),
        ...this.cuttingDefaults(),
        parts:Object.fromEntries(this.partSettings),materials:Object.fromEntries(this.sheetSettings),
        ...(persisted&&this.facadeSelection.size?{facadeSelection:Object.fromEntries(this.facadeSelection)}:{}),
        grainGroups:this.grainGroups.filter(group=>persisted||this.grainGroupState(group).active).map(group=>({...group,partKeys:[...group.partKeys]})),
        paper:this.$('cutting-paper').value,printMode:this.$('cutting-print-mode').value,
        summary:this.$('cutting-summary').checked,operators:this.$('cutting-operators').checked,
         csv:this.$('cutting-csv').checked,dxf:this.$('cutting-dxf').checked,
         dxfOrigin:this.$('cutting-dxf-origin').value,labels:this.$('cutting-labels').checked,labelFormat:this.cuttingLabelFormat(),
         ...Object.fromEntries(Object.entries(CUT_PRINT_FIELDS).map(([key,id])=>[key,this.$('cutting-print-'+id).checked])),
      },
      stamp:Object.fromEntries(STAMP_FIELDS.map(id=>[id,id==='quantity'?Number(this.$(id).value):this.$(id).value.trim()])),
    };
  }
  cuttingRequested(){return ['cutting','cutting-specification'].includes(this.pack());}
  settingsKey(source=this.source){
    const model=this.context?.model;
    if(!model?.id)return null;
    return STAMP_STORAGE+model.id+(source?.blockKey?':r'+model.revision+':block:'+source.blockKey:'');
  }
  assemblyEditKey(){
    const model=this.context?.model;
    return model?.id?'mebelview.assembly-dimensions:'+JSON.stringify([this.context.viewerId??null,model.id,model.revision]):this.modelSource?.root;
  }
  assemblySheetSelectionKey(){
    const scope=this.assemblyEditKey();
    if(typeof scope!=='string')return this.source?.root;
    return scope+':sheet-selection:'+JSON.stringify(this.source?.blockKey??null);
  }
  savedSettings(source){
    let settings=this.localSettings.get(source.blockNode??source.root);
    const key=this.settingsKey(source);
    if(!settings&&key)try{settings=JSON.parse(localStorage.getItem(key));}catch{/* Use defaults if storage is unavailable. */}
    return settings;
  }
  updateLineStyle(){const style=normalizeDocumentLineStyle({hiddenLineColor:this.$('line-color').value});this.$('line-color').value=style.hiddenLineColor;this.$('line-sample').setAttribute('stroke',style.hiddenLineColor);this.$('line-name').textContent=DOCUMENT_LINE_COLORS.find(color=>color.value===style.hiddenLineColor).label.toLocaleLowerCase('ru-RU');}
  saveSettings(){if(!this.source)return;const settings=this.settings({persisted:true});this.localSettings.set(this.source.blockNode??this.source.root,settings);const key=this.settingsKey();if(key)try{localStorage.setItem(key,JSON.stringify(settings));}catch{/* Private browsing or full storage must not prevent document creation. */}}
  restoreSettings(supplied){
    let settings=supplied??this.savedSettings(this.source);
    if(!settings&&this.source.blockNode){
      const product=this.savedSettings(this.modelSource);
      if(product)settings={...documentSettingsTemplate(product),stamp:{...product.stamp,product:this.source.title}};
    }
    this.cover.restore(settings?.cover);
    const assembly=settings?.assemblyDrawing;
    this.$('assembly-orientation').value=ASSEMBLY_ORIENTATIONS.includes(assembly?.orientation)?assembly.orientation:'';
    this.$('assembly-font-size').value=ASSEMBLY_FONT_SIZES.includes(assembly?.fontSize)?assembly.fontSize:'';
    this.standardViews=normalizeAssemblyViews(assembly?.views);
    this.classicViews=normalizeAssemblyViews(assembly?.classicViews??['front','right','top']);
    this.standardIncludeStamp=settings?.includeStamp??(settings?.layout==='technical');
    this.classicIncludeStamp=assembly?.classicIncludeStamp??true;
    this.$('assembly-axonometric-only').checked=assembly?.classicAxonometricOnly===true;
    this.$('assembly-specifications-separate').checked=assembly?.classicSeparateSpecifications===true;
    const sections=normalizeAssemblySpecificationSections(assembly?.classicSpecificationSections);
    for(const kind of ASSEMBLY_SPECIFICATION_FIELDS)this.$('assembly-section-'+kind).checked=sections.includes(kind);
    this.showAssemblyViews(settings?.pack);
    this.separateSpecifications=new Set(Array.isArray(assembly?.separateSpecifications)?assembly.separateSpecifications.filter(number=>typeof number==='string'):[]);
    this.renderAssemblyModules();
    this.$('exploded').checked=settings?.explodedExplicit===true&&settings.exploded===true;
    this.$('pack').value=Object.hasOwn(PACKS,settings?.pack)?settings.pack:'general';
    this.$('line-color').value=normalizeDocumentLineStyle(settings?.drawingStyle).hiddenLineColor;this.updateLineStyle();
    this.$('part-dimensions').checked=settings?.partDimensions!==false;
    this.$('compact-parts').checked=settings?.compactParts!==false;
    this.$('part-axes').value=['all','x','y','length','none'].includes(settings?.partDrawing?.axes)?settings.partDrawing.axes:'all';
    this.$('part-density').value=settings?.partDrawing?.density==='compact'?'compact':'standard';
    this.$('part-font-scale').value=PART_FONT_SCALES.includes(settings?.partDrawing?.fontScale)?settings.partDrawing.fontScale:1;
    this.$('part-hole-table').checked=settings?.partDrawing?.holeTable!==false;
    this.$('part-cutout-dimensions').checked=settings?.partDrawing?.showCutoutDimensions!==false;
    this.$('part-length-pdf').checked=settings?.partDrawing?.includeLengthPDF!==false;
    this.$('part-only-machined').checked=settings?.partDrawing?.onlyMachined===true;
    this.$('part-merge-identical').checked=settings?.partDrawing?.mergeIdentical!==false;
    this.$('edge-reserve').value=Number.isFinite(settings?.edgeReservePercent)&&settings.edgeReservePercent>=0&&settings.edgeReservePercent<=1000?settings.edgeReservePercent:0;this.validateEdgePurchase('edge-reserve');
    this.$('include-rooms').checked=settings?.includeRooms===true;
    this.dimensionModeNotice='';this.$('dimension-mode').value=['source','none'].includes(settings?.dimensionMode)?settings.dimensionMode:'auto';
    this.$('frame-facades').checked=settings?.includeFrameFacades===true;
    this.$('cutting-optimization').value=CUTTING_PRIORITIES.includes(settings?.cutting?.optimization)?settings.cutting.optimization:'balanced';
    this.$('cutting-workshop-extra-sheets').value=WORKSHOP_SHEET_BUDGETS.includes(settings?.cutting?.workshopExtraSheets)?settings.cutting.workshopExtraSheets:0;
    this.$('cutting-direction').value=CUTTING_DIRECTIONS.includes(settings?.cutting?.direction)?settings.cutting.direction:'auto';
    this.$('cutting-strip-order').value=CUTTING_STRIP_ORDERS.includes(settings?.cutting?.stripOrder)?settings.cutting.stripOrder:'none';
    this.$('cutting-part-order').value=Object.hasOwn(cuttingPartOrderOptions(),settings?.cutting?.partOrder)?settings.cutting.partOrder:'none';
    this.$('cutting-paper').value=settings?.cutting?.paper==='a3'?'a3':'a4';
    this.$('cutting-print-mode').value=['mono','outline'].includes(settings?.cutting?.printMode)?settings.cutting.printMode:'color';
    this.$('cutting-summary').checked=settings?.cutting?.summary===true;
    this.$('cutting-operators').checked=settings?.cutting?.operators===true;
    this.$('cutting-csv').checked=settings?.cutting?.csv===true;
    this.$('cutting-dxf').checked=settings?.cutting?.dxf===true;
    this.$('cutting-dxf-origin').value=['top-left','top-right','bottom-right'].includes(settings?.cutting?.dxfOrigin)?settings.cutting.dxfOrigin:'bottom-left';
    this.$('cutting-labels').checked=settings?.cutting?.labels===true;
    const labelContent=settings?.cutting?.labelFormat?.content;
    this.$('cutting-label-content').value=['info-qr','qr'].includes(labelContent)?labelContent:'info';
    for(const field of [...Object.keys(CUTTING_LABEL_FIELDS),'media']){
      const fallback=DEFAULT_CUTTING_LABEL_FORMAT[field];
      const control=this.$('cutting-label-'+field),value=settings?.cutting?.labelFormat?.[field];
      control.value=field==='media'?value==='continuous'?'continuous':fallback:Number.isFinite(value)?value:fallback;
      control.setCustomValidity('');
    }
    for(const [key,id] of Object.entries(CUT_PRINT_FIELDS))this.$('cutting-print-'+id).checked=settings?.cutting?.[key]!==false;
    this.updatePrintControls();
    for(const [id,field] of [['cutting-min-remnant-length','minRemnantLength'],['cutting-min-remnant-width','minRemnantWidth'],['cutting-edge-overhang','edgeOverhang'],['cutting-min-strip-width','minStripWidth'],['cutting-max-cut-length','maxCutLength']]){
      const value=settings?.cutting?.[field],input=this.$(id);
      input.value=value===null?'':Number.isFinite(value)?value:0;
      input.setCustomValidity('');input.setAttribute('aria-invalid','false');
    }
    this.sheetSettings=new Map();
    for(const [key,sheet] of Object.entries(settings?.cutting?.materials||{}))if(sheet&&typeof sheet==='object'){
      const saved={length:Number.isFinite(sheet.length)?sheet.length:null,width:Number.isFinite(sheet.width)?sheet.width:null,grainAxis:sheet.grainAxis==='y'?'y':'x',respectGrain:sheet.respectGrain!==false,included:sheet.included!==false};
      for(const field of ['lengthManual','widthManual'])if(sheet[field]===true)saved[field]=true;
      if(sheet.allowNewSheets===false)saved.allowNewSheets=false;
      if(typeof sheet.subtractEdges==='boolean')saved.subtractEdges=sheet.subtractEdges;
      if(Array.isArray(sheet.stock)){
        const ids=new Set();
        saved.stock=sheet.stock.flatMap(row=>{
          if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id)||!['sheet','remnant'].includes(row.kind))return [];
          ids.add(row.id);
          return [{id:row.id,kind:row.kind,length:Number.isFinite(row.length)?row.length:null,width:Number.isFinite(row.width)?row.width:null,
            quantity:Number.isFinite(row.quantity)?row.quantity:null,trim:row.trim!==false,...(['x','y'].includes(row.grainAxis)?{grainAxis:row.grainAxis}:{}),
            ...(typeof row.warehouseId==='string'?{warehouseId:row.warehouseId}:{})}];
        });
      }
      this.sheetSettings.set(key,saved);
    }
    this.partSettings=new Map();
    for(const [key,part] of Object.entries(settings?.cutting?.parts||{}))if(part&&typeof part.signature==='string'){
      const saved={signature:part.signature};for(const field of ['subtractEdges','jointing','respectGrain'])if(typeof part[field]==='boolean')saved[field]=part[field];
      for(const field of ['jointingAllowance','glueAllowance'])if(Object.hasOwn(part,field))saved[field]=Number.isFinite(part[field])?part[field]:null;
      for(const [field,modelField] of Object.entries(FACADE_MODEL_FIELDS))if(typeof saved[field]==='boolean'&&part[modelField]===false)saved[modelField]=false;
      this.partSettings.set(key,saved);
    }
    this.facadeSelection=new Map(Object.entries(settings?.cutting?.facadeSelection||{}).filter(([key,signature])=>key&&typeof signature==='string'));
    this.$('cutting-facade-groups').replaceChildren();
    this.cutPartPage=0;this.$('cutting-part-search').value='';
    this.grainGroups=[];
    const groups=settings?.cutting?.grainGroups;
    if(Array.isArray(groups))for(const group of groups){
      if(typeof group?.id!=='string'||!group.id||!Array.isArray(group.partKeys)||this.grainGroups.some(item=>item.id===group.id))continue;
      const partKeys=[...new Set(group.partKeys.filter(key=>typeof key==='string'&&key))];
      const grid=group.layout==='grid'?{
        layout:'grid',
        cells:(Array.isArray(group.cells)?group.cells:[]).filter(cell=>typeof cell?.partKey==='string'&&
          Number.isFinite(cell.x)&&cell.x>=0&&Number.isFinite(cell.y)&&cell.y>=0&&[0,90,180,270].includes(cell.rotation))
          .map(({partKey,x,y,rotation})=>({partKey,x,y,rotation})),
      }:{};
      this.grainGroups.push({id:group.id,name:typeof group.name==='string'&&group.name.trim()?group.name.trim().slice(0,80):'Группа '+(this.grainGroups.length+1),axis:group.axis==='y'?'y':'x',partKeys,...grid});
    }
    this.grainIndex=0;this.$('grain-search').value='';
    for(const [field,fallback] of [['kerf',''],['trim',10]]){const value=settings?.cutting?.[field],input=this.$('cutting-'+field);input.value=value===null?'':Number.isFinite(value)?value:fallback;input.setCustomValidity('');input.setAttribute('aria-invalid','false');}
    this.$('cutting-model-edges').checked=!settings||settings.cutting?.edgeSettingsMode==='model';
    this.$('cutting-subtract-edges').checked=settings?.cutting?.subtractEdges===true;this.$('cutting-jointing').checked=settings?.cutting?.jointing===true;
    this.$('cutting-jointing-allowance').value=Number.isFinite(settings?.cutting?.jointingAllowance)?settings.cutting.jointingAllowance:'';
    this.$('cutting-jointing-allowance').setCustomValidity('');this.$('cutting-jointing-allowance').setAttribute('aria-invalid','false');
    for(const id of STAMP_FIELDS){
      const value=settings?.stamp?.[id],input=this.$(id);
      if(id==='quantity'){input.value=Number.isSafeInteger(value)&&value>0?value:1;continue;}
      if(id==='date'||id==='readyDate'){input.value=typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value:'';continue;}
      input.value=typeof value==='string'?value.slice(0,input.maxLength):id==='product'?String(this.source.title||'').slice(0,160):'';
    }
    this.cuttingValidationVisible=false;this.$('cutting-common-error').hidden=true;this.validateQuantity();this.updateLayout();this.updateAdditionalAvailability();this.renderCuttingMaterials();
  }
  selectedTemplate(){return this.templates.find(template=>template.name===this.$('template-select').value);}
  renderTemplates(selected=''){
    this.$('template-select').innerHTML='<option value="">Выберите шаблон</option>'+this.templates.map(template=>`<option value="${escapeText(template.name)}">${escapeText(template.name)}</option>`).join('');
    this.$('template-select').value=selected;
  }
  loadTemplates(){
    try{
      const saved=JSON.parse(localStorage.getItem(TEMPLATE_STORAGE));
      this.templates=Array.isArray(saved)?saved.filter(template=>typeof template?.name==='string'&&template.name.trim()&&template.name.length<=80&&template.settings&&typeof template.settings==='object').slice(0,50):[];
    }catch{this.templates=[];}
    this.renderTemplates();this.$('template-name').value='';this.$('template-status').textContent='';
    fetch('/api/document-templates',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
      if(!data||!Array.isArray(data.templates))return;
      const serverTemplates=data.templates.filter(t=>typeof t?.name==='string'&&t.name.trim()&&t.name.length<=80&&t.settings&&typeof t.settings==='object').slice(0,50);
      if(serverTemplates.length){
        this.templates=serverTemplates;
        try{localStorage.setItem(TEMPLATE_STORAGE,JSON.stringify(serverTemplates));}catch{}
        if(this.dialog.open)this.renderTemplates(this.$('template-select').value);
      }else if(this.templates.length){
        fetch('/api/document-templates',{method:'PUT',headers:{'Content-Type':'application/json','X-Requested-With':'BazisView'},body:JSON.stringify({templates:this.templates})}).catch(()=>{});
      }
    }).catch(()=>{});
  }
  writeTemplates(templates,selected,message){
    try{localStorage.setItem(TEMPLATE_STORAGE,JSON.stringify(templates));}
    catch{this.$('template-status').textContent='Не удалось сохранить шаблоны. Проверьте, разрешено ли браузеру хранить данные сайта.';return;}
    this.templates=templates;this.renderTemplates(selected);this.$('template-name').value=selected;this.$('template-status').textContent=message;
    fetch('/api/document-templates',{method:'PUT',headers:{'Content-Type':'application/json','X-Requested-With':'BazisView'},body:JSON.stringify({templates})}).catch(()=>{});
  }
  saveTemplate(){
    if(this.busy||!this.source)return;
    const name=this.$('template-name').value.trim().replace(/\s+/g,' ').slice(0,80);
    if(!name){this.$('template-status').textContent='Введите название шаблона.';this.$('template-name').focus();return;}
    const existing=this.templates.find(template=>template.name===name);
    if(!existing&&this.templates.length>=50){this.$('template-status').textContent='Сохранено 50 шаблонов. Удалите ненужный или сохраните под существующим названием.';return;}
    const template={name,settings:documentSettingsTemplate(this.settings({persisted:true}))};
    const templates=existing?this.templates.map(item=>item===existing?template:item):[...this.templates,template];
    this.writeTemplates(templates,name,existing?'Шаблон обновлён.':'Шаблон сохранён. Его можно применить к другой модели в этом браузере.');
  }
  applyTemplate(){
    if(this.busy||!this.source)return;
    const template=this.selectedTemplate();
    if(!template){this.$('template-status').textContent='Выберите сохранённый шаблон.';return;}
    const pack=this.pack();
    this.restoreSettings({...applyDocumentSettingsTemplate(template.settings,this.settings({persisted:true})),pack});
    this.saveSettings();this.invalidate({allPackages:true});this.packageSession.activate(pack);this.$('template-status').textContent='Шаблон применён. Проверьте параметры и сформируйте документы.';
  }
  deleteTemplate(){
    if(this.busy)return;
    const template=this.selectedTemplate();if(!template)return;
    this.writeTemplates(this.templates.filter(item=>item!==template),'','Шаблон удалён.');
  }
  selectedModule(){return this.$('module').value==='all'?null:this.optionsReport?.modules.find(m=>m.number===this.$('module').value);}
  updateAdditionalAvailability(){
    if(!this.optionsReport)return;const module=this.selectedModule(),frames=(this.optionsReport.frameFacades||[]).filter(f=>!module||f.moduleNumber===module.number);
    const cutting=cuttingMaterials(this.optionsReport,module);this.cutMaterials=cutting.materials;
    this.$('frame-facades').disabled=!!this.busy||!frames.length;if(!frames.length)this.$('frame-facades').checked=false;
    this.$('frame-hint').textContent=frames.length?`Найдено рамочных фасадов: ${frames.length}.`:'В выбранном составе рамочные фасады не найдены.';
    const active=this.includedCuttingMaterials(),excluded=this.cutMaterials.filter(material=>!this.cuttingMaterialIncluded(material));
    this.$('cutting-scope').textContent=this.cutMaterials.length?(active.length?`Материалов для раскроя: ${active.length} из ${this.cutMaterials.length}. Размеры листов задаются только для включённых материалов.`:'Нет включённых материалов для раскроя. Отметьте нужные материалы в настройках.'):'В выбранном составе нет подходящих плитных деталей для раскроя.';
    if(excluded.length)this.$('cutting-scope').textContent+=` Исключено материалов: ${excluded.length}, деталей: ${excluded.reduce((sum,material)=>sum+material.partCount,0)}.`;
    if(cutting.excluded?.length)this.$('cutting-scope').textContent+=` Не включено деталей: ${cutting.excluded.length}.`;
    const surfaces=(module?module.parts:this.optionsReport.parts||[]).filter(specialPanelKind).length;
    if(surfaces)this.$('cutting-scope').textContent+=this.pack()==='cutting'?` Столешницы и пристенки (${surfaces}) в карты раскроя не входят; их чертежи доступны в общем комплекте.`:` Столешницы и пристенки (${surfaces}) — на отдельных листах с размерами и вырезами; размеры плит для них не нужны.`;
    this.$('build').disabled=!!this.busy||this.pack()==='cutting'&&!this.cutMaterials.length;
    this.updateCuttingVisibility();this.syncCuttingMaterialControls();this.renderGrainGroups();
  }
  updateCuttingVisibility(){const panel=this.$('cutting');panel.hidden=!this.cuttingRequested();this.$('cut-tabs').hidden=panel.hidden||this.cutMode==='cnc';if(!panel.hidden)panel.open=true;this.$('cutting-scope').hidden=this.pack()!=='cutting';this.updateCuttingOptions();this.setCutTab(this.cutTab);}
  updateCuttingDirection(disabled=!!this.busy||!this.includedCuttingMaterials().length){
    const direction=this.$('cutting-direction').value,order=this.$('cutting-strip-order').value;
    const partOrder=this.$('cutting-part-order'),partOrderOptions=cuttingPartOrderSelectOptions(direction);
    if(partOrder.innerHTML!==partOrderOptions){
      const selected=partOrder.value;
      partOrder.innerHTML=partOrderOptions;
      partOrder.value=selected;
    }
    for(const [active,choices] of [[direction,CUT_DIRECTION_CARDS],[order,CUT_ORDER_CARDS]])for(const [value] of choices){
      const button=this.$('cut-choice-'+value);
      button.disabled=disabled;
      button.setAttribute('aria-pressed',String(value===active));
    }
    const workshop=this.$('cutting-optimization').value==='workshop';
    this.$('cutting-workshop-field').hidden=!workshop;
    this.$('cutting-workshop-extra-sheets').disabled=disabled||!workshop;
    this.$('cutting-optimization-hint').textContent=workshop
      ?'Расчёт учитывает повороты крупных заготовок, перенастройку упора и число резов. Направление первых резов сохраняется.'
      :this.$('cutting-optimization').value==='speed'?'Ранее сохранённый режим с приоритетом числа резов и настроек упора.':'После размещения всех деталей расчёт сравнивает расход новых листов. При одинаковом расходе учитывает выбранный приоритет.';
    this.$('cut-panel-settings').classList.toggle('is-width-first',direction==='width');
    this.$('cutting-direction-note').textContent=(direction==='length'?'Горизонтальные полосы раскладываются сверху вниз.'
      :direction==='width'?'Вертикальные полосы раскладываются слева направо.':'Направление выбирается при расчёте.')+' Начало координат — левый верхний угол.';
  }
  updateCuttingOptions(){
    const subtract=this.$('cutting-subtract-edges').checked,jointing=this.$('cutting-jointing').checked,input=this.$('cutting-jointing-allowance'),allowance=numericValue(input);
    const active=this.includedCuttingMaterials().length>0,disabled=!!this.busy||!active;
    for(const id of CUTTING_LAYOUT_FIELDS)this.$(id).disabled=disabled;
    this.updateCuttingDirection(disabled);
    for(const field of ['kerf','trim','min-remnant-length','min-remnant-width','min-strip-width','max-cut-length']){this.$('cutting-'+field).required=active;this.$('cutting-'+field).disabled=!!this.busy||!active;}
    const modelEdges=this.$('cutting-model-edges').checked;
    this.$('cutting-model-edges').disabled=disabled;
    this.$('cutting-manual-edges').hidden=modelEdges;
    for(const id of ['cutting-subtract-edges','cutting-jointing'])this.$(id).disabled=disabled||modelEdges;
    this.$('cutting-jointing-field').hidden=modelEdges||!jointing;input.required=!modelEdges&&jointing&&this.cuttingParts().some(part=>this.partUsesCommonAllowance(part));input.disabled=disabled||modelEdges||!jointing;
    this.$('cutting-jointing').setAttribute('aria-expanded',String(!modelEdges&&jointing));
    if(modelEdges||!jointing){input.setCustomValidity('');input.setAttribute('aria-invalid','false');}
    if(modelEdges){
      this.$('cutting-size-hint').textContent='Вычет кромки и припуск берутся из БАЗИС для каждого торца. Для выбранных фасадов их можно изменить во вкладке «Фасады».';
      this.renderCuttingParts();
      return;
    }
    const parts=this.cuttingParts(),defaults=this.cuttingDefaults();
    const withDeduction=parts.filter(part=>cuttingPartSettings(part,defaults,this.partSettings,this.sheetSettings).subtractEdges).length;
    const hasExceptions=subtract?withDeduction<parts.length:withDeduction>0;
    let text=hasExceptions
      ?`С учётом настроек материалов и деталей подрезка на кромку включена для ${withDeduction} из ${parts.length} дет.`
      :subtract?'Из размеров модели вычитается толщина кромки на каждой кромимой стороне.':'Размеры берутся как в модели, без вычета толщины кромки.';
    if(jointing)text+=Number.isFinite(allowance)&&allowance>0&&allowance<=100?` На каждую кромимую сторону добавляется припуск на прифуговку ${allowance} мм.`:' Укажите припуск на прифуговку: он добавляется на каждую кромимую сторону.';
    else text+=' Припуск на прифуговку не добавляется.';
    if(subtract&&jointing)text+=' Когда припуск равен толщине кромки, обе поправки на этой стороне компенсируют друг друга.';
    const count=parts.filter(part=>this.cuttingPartOverride(part)).length;
    if(count)text+=` Индивидуальные настройки: ${count} дет. — они имеют приоритет над общими.`;
    this.$('cutting-size-hint').textContent=text;this.renderCuttingParts();
  }
  cuttingMaterialIncluded(material){return this.sheetSettings.get(material.key)?.included!==false;}
  setCuttingMaterialIncluded(key,included){
    const material=this.cutMaterials.find(row=>row.key===key);
    if(this.busy||!material||this.cuttingMaterialIncluded(material)===included)return;
    this.sheetSettings.set(key,{...this.sheetSettings.get(key),included});
    this.cncCleanup?.syncMaterial?.(key,included);
    this.cutPartPage=0;
    this.updateAdditionalAvailability();
    this.syncCuttingMaterialControls();
    if(this.cuttingValidationVisible)this.validateCutting();
    this.saveSettings();
    this.invalidateCuttingSettings();
  }
  includedCuttingMaterials(){return this.cutMaterials.filter(material=>this.cuttingMaterialIncluded(material));}
  cuttingParts(){return this.includedCuttingMaterials().flatMap(material=>material.parts);}
  addGrainGroup(partKeys=[],layout){
    let number=1;
    while(this.grainGroups.some(group=>group.id==='grain-'+number))number++;
    this.grainGroups.push({id:'grain-'+number,name:'Группа '+number,axis:'x',partKeys,...layout});
    this.grainIndex=this.grainGroups.length-1;
    this.$('grain-search').value='';
  }
  saveGrainGroups(focus){
    this.renderGrainGroups();
    this.renderCuttingParts();
    this.saveSettings();
    this.invalidate();
    if(focus)this.$(focus)?.focus({preventScroll:true});
  }
  grainSceneEntries(group){
    const assigned=new Set(this.grainGroups.filter(other=>other!==group).flatMap(other=>other.partKeys));
    return this.includedCuttingMaterials().flatMap(material=>material.parts.flatMap(part=>{
      if(!part.node||assigned.has(cuttingPartKey(part)))return [];
      const grain=cuttingGrain(part);
      return grain.known&&!grain.axis?[]:[{...cuttingSelectionEntry(part),materialKey:material.key}];
    }));
  }
  canPickGrainGroup(entries,group){
    if(group?.partKeys.some(key=>!entries.some(entry=>entry.key===key)))return false;
    const seen=new Set();
    for(const {materialKey} of entries){
      if(seen.has(materialKey))return true;
      seen.add(materialKey);
    }
    return false;
  }
  async chooseGrainParts(group){
    const parts=this.grainSceneEntries(group),materials=new Map(parts.map(part=>[part.key,part.materialKey]));
    if(!this.canPickGrainGroup(parts,group))return;
    const fromModel=!group||group.layout==='grid';
    let keys=await this.chooseCuttingParts(group?'grain-pick':'grain-new-pick',{
      title:'Непрерывный рисунок',parts,selectedKeys:group?.partKeys||[],minimum:2,
      hint:fromModel?'Выберите детали одного материала на общей плоскости. Раскладка повторит их положение на модели.':'Выберите детали одного материала по порядку, в котором они должны идти в ряду.',
      canSelect:(key,keys)=>!keys.length||materials.get(key)===materials.get(keys[0]),
    });
    if(!keys)return;
    let layout;
    if(fromModel){
      try{
        const selected=new Set(keys),front=this.captureView?.();
        layout=deriveCuttingGrainLayout(this.cuttingParts().filter(part=>selected.has(cuttingPartKey(part))),{frontDirection:front?.direction});
        keys=layout.cells.map(cell=>cell.partKey);
      }catch(error){
        this.$('grain-error').textContent=error.message;
        this.$('grain-error').hidden=false;
        return;
      }
    }
    if(group){
      Object.assign(group,layout,{partKeys:keys});
    }else this.addGrainGroup(keys,layout);
    this.saveGrainGroups(group?'grain-pick':'grain-name');
  }
  bindGrainGroups(){
    const update=focus=>this.saveGrainGroups(focus);
    this.$('grain-new-pick').onclick=()=>this.chooseGrainParts();
    this.$('grain-pick').onclick=()=>this.chooseGrainParts(this.grainGroups[this.grainIndex]);
    this.$('grain-new').onclick=()=>{
      if(this.busy||!this.cuttingParts().length)return;
      this.addGrainGroup();
      update('grain-name');
    };
    this.$('grain-select').onchange=()=>{
      this.grainIndex=Number(this.$('grain-select').value);
      this.$('grain-search').value='';this.renderGrainGroups();
    };
    this.$('grain-delete').onclick=()=>{
      if(this.busy||!this.grainGroups[this.grainIndex])return;
      this.grainGroups.splice(this.grainIndex,1);
      this.grainIndex=Math.max(0,Math.min(this.grainIndex,this.grainGroups.length-1));
      this.$('grain-search').value='';update(this.grainGroups.length?'grain-select':'grain-new');
    };
    this.$('grain-name').onchange=()=>{
      const group=this.grainGroups[this.grainIndex];
      if(this.busy||!group)return;
      group.name=this.$('grain-name').value.trim().slice(0,80)||'Группа '+(this.grainIndex+1);update();
    };
    this.$('grain-axis').onchange=()=>{
      const group=this.grainGroups[this.grainIndex];
      if(this.busy||!group||group.layout==='grid')return;
      group.axis=this.$('grain-axis').value==='y'?'y':'x';update();
    };
    this.$('grain-search').oninput=()=>this.renderGrainCandidates();
    this.$('grain-add').onclick=()=>{
      const group=this.grainGroups[this.grainIndex],key=this.$('grain-part').value;
      if(this.busy||!group||group.layout==='grid'||!this.grainCandidates().some(({part})=>cuttingPartKey(part)===key))return;
      group.partKeys.push(key);update('grain-search');
    };
    this.$('grain-members').onclick=event=>{
      const button=event.target.closest('[data-grain-action]');
      const group=this.grainGroups[this.grainIndex],index=Number(button?.dataset.index);
      if(this.busy||!button||!group?.partKeys[index]||group.layout==='grid')return;
      if(button.dataset.grainAction==='remove'){
        group.partKeys.splice(index,1);update('grain-search');return;
      }
      const next=index+(button.dataset.grainAction==='up'?-1:1);
      if(!group.partKeys[next])return;
      const [key]=group.partKeys.splice(index,1);
      group.partKeys.splice(next,0,key);update('grain-member-'+next+'-remove');
    };
  }
  grainGroupState(group){
    const parts=new Map(this.includedCuttingMaterials().flatMap(material=>material.parts.map(part=>[cuttingPartKey(part),{part,materialKey:material.key}])));
    const members=group.partKeys.map(key=>parts.get(key));
    if(members.length&&!members.some(Boolean)){
      const available=new Set(cuttingMaterials(this.optionsReport||{parts:[]}).materials.flatMap(material=>material.parts.map(cuttingPartKey)));
      if(group.partKeys.every(key=>available.has(key)))return {active:false,note:'Группа вне выбранного состава или её материал выключен.'};
    }
    if(members.some(key=>!key))return {active:true,error:'Выберите состав со всеми деталями группы или удалите недоступные позиции.'};
    if(members.length<2)return {active:true,error:'Добавьте в группу минимум две детали.'};
    if(new Set(members.map(item=>item.materialKey)).size!==1)return {active:true,error:'В группу можно объединить детали одного материала и толщины.'};
    if(members.some(({part})=>{const grain=cuttingGrain(part);return grain.known&&!grain.axis;}))return {active:true,error:'Уберите из группы детали с наклонным направлением текстуры.'};
    if(group.layout==='grid'&&(group.cells.length!==group.partKeys.length||
      group.cells.some((cell,index)=>cell.partKey!==group.partKeys[index]))){
      return {active:true,error:'Выберите детали в 3D ещё раз, чтобы восстановить их расположение.'};
    }
    return {active:true};
  }
  grainCandidates(){
    const group=this.grainGroups[this.grainIndex];
    if(!group||group.layout==='grid')return [];
    const materials=this.includedCuttingMaterials();
    const assigned=new Set(this.grainGroups.flatMap(entry=>entry.partKeys));
    const materialKey=group.partKeys[0]&&materials.find(material=>material.parts.some(part=>cuttingPartKey(part)===group.partKeys[0]))?.key;
    if(group.partKeys.length&&!materialKey)return [];
    const query=this.$('grain-search').value.trim().toLocaleLowerCase('ru');
    return materials.filter(material=>!materialKey||material.key===materialKey).flatMap(material=>material.parts
      .filter(part=>{
        if(assigned.has(cuttingPartKey(part)))return false;
        const grain=cuttingGrain(part);
        return (!grain.known||!!grain.axis)&&[part.displayNumber,part.number,part.designation,part.name,material.material,part.module?.name,part.module?.number].join(' ').toLocaleLowerCase('ru').includes(query);
      })
      .map(part=>({part,material})));
  }
  renderGrainCandidates(){
    const select=this.$('grain-part'),matches=this.grainCandidates();
    select.innerHTML=matches.length?matches.map(({part,material})=>`<option value="${escapeText(cuttingPartKey(part))}">${escapeText(part.displayNumber||part.number||'Деталь')} · ${escapeText(part.name||'Панель')} · ${escapeText(material.material)} · ${escapeText(material.thickness)} мм</option>`).join(''):'<option value="">Подходящих деталей нет</option>';
    select.disabled=!!this.busy||!matches.length;
    this.$('grain-add').disabled=select.disabled;
  }
  renderGrainLayout(group,parts){
    const target=this.$('grain-layout');
    target.hidden=group.layout!=='grid';
    if(target.hidden){target.innerHTML='';return;}
    const cells=group.cells.flatMap(cell=>{
      const part=parts.get(cell.partKey),size=part?.drawing?.dimensions??part?.dimensions;
      if(!size||size.length<2||!size.slice(0,2).every(value=>Number.isFinite(value)&&value>0))return [];
      const [w,h]=cell.rotation%180?[size[1],size[0]]:size;
      return [{...cell,w,h,label:part.displayNumber||part.designation||part.number||''}];
    });
    if(!cells.length){target.innerHTML='';target.hidden=true;return;}
    const width=Math.max(...cells.map(cell=>cell.x+cell.w)),height=Math.max(...cells.map(cell=>cell.y+cell.h));
    const pad=Math.max(width,height)*.018;
    const diagram=cells.map(({x,y,w,h,label})=>{
      const font=Math.min(w/Math.max(3,label.length*.7),h*.32,Math.max(width,height)*.046);
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}"/><text x="${x+w/2}" y="${y+h/2}" font-size="${font}">${escapeText(label)}</text>`;
    }).join('');
    target.innerHTML=`<svg viewBox="${-pad} ${-pad} ${width+2*pad} ${height+2*pad}" role="img" aria-label="Расположение выбранных деталей на модели">${diagram}</svg>`;
  }
  renderGrainGroups(){
    const group=this.grainGroups[this.grainIndex],select=this.$('grain-select'),busy=!!this.busy;
    this.$('grain-count').textContent=this.grainGroups.length?`(${this.grainGroups.length})`:'';
    this.$('grain-select-field').hidden=!group;this.$('grain-editor').hidden=!group;
    this.$('grain-new').disabled=busy||!this.cuttingParts().length;
    this.$('grain-new-pick').disabled=busy||!this.pickInScene||!this.canPickGrainGroup(this.grainSceneEntries());
    this.$('grain-pick').disabled=busy||!this.pickInScene||!group||!this.canPickGrainGroup(this.grainSceneEntries(group),group);
    this.$('grain-delete').disabled=busy||!group;
    this.$('grain-error').hidden=true;
    if(!group)return;
    select.innerHTML=this.grainGroups.map((item,index)=>`<option value="${index}">${escapeText(item.name)} (${item.partKeys.length})</option>`).join('');
    select.value=String(this.grainIndex);select.disabled=busy;
    this.$('grain-name').value=group.name;this.$('grain-axis').value=group.axis;
    for(const id of ['grain-name','grain-axis','grain-search'])this.$(id).disabled=busy;
    const parts=new Map((this.optionsReport?.parts||[]).map(part=>[cuttingPartKey(part),part]));
    const state=this.grainGroupState(group),grid=group.layout==='grid';
    for(const id of ['grain-axis-field','grain-axis-note','grain-manual-add','grain-add'])this.$(id).hidden=grid;
    this.$('grain-note').textContent=state.error||state.note||(grid?'Расположение на листе повторяет модель. Между деталями остаётся место для пропила.':'Порядок на листе соответствует списку.');
    this.renderGrainLayout(group,parts);
    this.$('grain-members').innerHTML=group.partKeys.map((key,index)=>{
      const part=parts.get(key);
      const label=part?`${part.displayNumber||part.number||'Деталь'} · ${part.name||'Панель'}`:'Недоступная деталь';
      const button=(action,title,disabled)=>`<button id="documents-grain-member-${index}-${action}" type="button" class="button secondary" data-grain-action="${action}" data-index="${index}" aria-label="${title}: ${escapeText(label)}"${disabled?' disabled':''}>${title}</button>`;
      const actions=grid?'':`<div class="documents-grain-actions">${button('up','Выше',busy||index===0)}${button('down','Ниже',busy||index===group.partKeys.length-1)}${button('remove','Убрать',busy)}</div>`;
      return `<li><span>${escapeText(label)}</span>${actions}</li>`;
    }).join('');
    this.renderGrainCandidates();
  }
  validateGrainGroups({focus=false}={}){
    const index=this.grainGroups.findIndex(group=>this.grainGroupState(group).error);
    if(index<0)return true;
    if(focus)this.showGrainGroupError(index,this.grainGroupState(this.grainGroups[index]).error);
    return false;
  }
  showGrainGroupError(index,message){
    this.grainIndex=index;this.renderGrainGroups();
    this.$('grain-error').textContent=message;
    this.$('grain-error').hidden=false;
    this.$('cutting').open=true;this.setCutTab('grain');this.$('grain-select').focus();
  }
  bindCuttingMaterials(){
    const container=this.$('cutting-materials');
    container.addEventListener('input',({target:input})=>{
      const index=Number(input.dataset.material),field=input.dataset.field,material=this.cutMaterials[index];
      if(this.busy||!material)return;
      const current=this.sheetSettings.get(material.key);
      if(input.dataset.stock!==undefined){
        const rowIndex=Number(input.dataset.stock),row=current.stock?.[rowIndex];
        if(!row||!['length','width','quantity','trim','grainAxis'].includes(field))return;
        const value=field==='trim'?input.checked:field==='grainAxis'?input.value:numericValue(input);
        this.sheetSettings.set(material.key,{...current,stock:current.stock.map((item,i)=>i===rowIndex?{...item,[field]:value}:item)});
      }else{
        if(field==='included'){this.setCuttingMaterialIncluded(material.key,input.checked);return;}
        if(!['length','width','grainAxis','respectGrain','allowNewSheets','subtractEdges'].includes(field))return;
        const boolean=['respectGrain','allowNewSheets'].includes(field);
        const saved={...current};
        if(field==='subtractEdges'&&input.value==='inherit')delete saved[field];
        else saved[field]=boolean?input.checked:field==='grainAxis'?input.value:field==='subtractEdges'?input.value==='on':numericValue(input);
        if(['length','width'].includes(field))saved[field+'Manual']=true;
        this.sheetSettings.set(material.key,saved);
        if(field==='subtractEdges')this.updateCuttingOptions();
        if(['length','width','allowNewSheets'].includes(field))this.syncCuttingMaterialControls();
      }
      if(this.cuttingValidationVisible)this.validateCutting();
      this.saveSettings();this.invalidateCuttingSettings();
    });
    container.onclick=event=>{
      const button=event.target.closest('[data-stock-action]'),index=Number(button?.dataset.material),material=this.cutMaterials[index];
      if(this.busy||!material||!this.cuttingMaterialIncluded(material))return;
      const settings=this.sheetSettings.get(material.key),action=button.dataset.stockAction;
      const rows=[...(settings.stock||[])];
      let focus;
      if(action==='remove'){
        rows.splice(Number(button.dataset.stock),1);
        focus=`sheet-${index}-add-remnant`;
      }else if(action==='sheet'||action==='remnant'){
        rows.push({id:nextCuttingStockId(rows,action),kind:action,length:action==='sheet'?settings.length:null,width:action==='sheet'?settings.width:null,quantity:1,trim:action==='sheet'});
        focus=`sheet-${index}-stock-${rows.length-1}-length`;
      }else return;
      this.sheetSettings.set(material.key,{...settings,stock:rows});
      this.renderCuttingStock(index,rows);
      this.syncCuttingMaterialControls();
      if(this.cuttingValidationVisible)this.validateCutting();
      this.saveSettings();this.invalidateCuttingSettings();this.$(focus)?.focus();
    };
  }
  renderCuttingStock(index,rows){
    this.$(`sheet-${index}-stock-rows`).innerHTML=rows.map((row,i)=>{
      const prefix=`sheet-${index}-stock-${i}`,attrs=`data-material="${index}" data-stock="${i}"`;
      const number=(field,label,min,step)=>`<label class="documents-field">${label}<input id="documents-${prefix}-${field}" ${attrs} data-field="${field}" type="number" inputmode="${step===1?'numeric':'decimal'}" min="${min}" max="100000" step="${step}" value="${Number.isFinite(row[field])?row[field]:''}" aria-describedby="documents-${prefix}-error"></label>`;
      return `<fieldset class="documents-cutting-stock-row">
        <legend>${row.warehouseId?'Со склада · '+escapeText(row.id.split(' [')[0]):(row.kind==='sheet'?'Лист':'Остаток')+' '+escapeText(row.id)}</legend>
        <div class="documents-cutting-stock-fields">
          ${number('length','Длина, мм',0,'any')}${number('width','Ширина, мм',0,'any')}${number('quantity','Количество',1,1)}
          <label class="documents-field">Текстура<select id="documents-${prefix}-grainAxis" ${attrs} data-field="grainAxis"><option value=""${!row.grainAxis?' selected':''}>По материалу</option><option value="x"${row.grainAxis==='x'?' selected':''}>По длине</option><option value="y"${row.grainAxis==='y'?' selected':''}>По ширине</option></select></label>
        </div>
        <div class="documents-cutting-stock-actions">
          <label class="documents-check"><input id="documents-${prefix}-trim" ${attrs} data-field="trim" type="checkbox"${row.trim!==false?' checked':''}> Подрезать края</label>
          <button id="documents-${prefix}-remove" type="button" class="button secondary" ${attrs} data-stock-action="remove" aria-label="Удалить ${escapeText(row.id)} из раскроя">Удалить</button>
        </div>
        <p class="documents-option-note">Укажите фактический формат и количество одинаковых заготовок. Направление рисунка относится к этому формату.</p>
        <p id="documents-${prefix}-error" class="form-error" hidden></p>
      </fieldset>`;
    }).join('');
    this.$(`sheet-${index}-stock-count`).textContent=rows.length?`(${rows.length})`:'';
  }
  syncCuttingMaterialControls(){
    for(const [index,material] of this.cutMaterials.entries()){
      const included=this.cuttingMaterialIncluded(material),checkbox=this.$(`sheet-${index}-included`);
      if(checkbox){checkbox.checked=included;checkbox.disabled=!!this.busy;}
      const settings=this.sheetSettings.get(material.key)||{},enabled=!this.busy&&included,newSheets=settings.allowNewSheets!==false;
      for(const field of ['allowNewSheets','grainAxis','respectGrain','subtractEdges','add-sheet','add-remnant']){
        const control=this.$(`sheet-${index}-${field}`);
        if(control)control.disabled=!enabled||(field==='subtractEdges'&&this.$('cutting-model-edges').checked);
      }
      for(const field of ['length','width']){
        const input=this.$(`sheet-${index}-${field}`);if(!input)continue;
        input.disabled=!enabled||!newSheets;input.required=included&&newSheets;
        if(!input.required){input.setCustomValidity('');input.setAttribute('aria-invalid','false');}
      }
      const source=this.$(`sheet-${index}-format-note`);
      if(source){
        const inferred=inferSheetFormat(material.material,material.thickness);
        source.textContent=!newSheets?'Раскрой использует только указанные листы и остатки.'
          :inferred&&!(settings.lengthManual||settings.widthManual)&&settings.length===inferred.length&&settings.width===inferred.width?'Формат листа прочитан из материала модели.'
          :[settings.length,settings.width].every(value=>Number.isFinite(value)&&value>0)?'':'Укажите формат листа для этого материала.';
        source.hidden=!source.textContent;
      }
      for(const [rowIndex] of (settings.stock||[]).entries()){
        for(const field of ['length','width','quantity','trim','grainAxis','remove']){
          const control=this.$(`sheet-${index}-stock-${rowIndex}-${field}`);if(!control)continue;
          control.disabled=!enabled||!!settings.stock[rowIndex].warehouseId&&field!=='remove';
          if(['length','width','quantity'].includes(field)){
            control.required=included;
            if(!included){control.setCustomValidity('');control.setAttribute('aria-invalid','false');}
          }
        }
        if(!included){const message=this.$(`sheet-${index}-stock-${rowIndex}-error`);if(message){message.hidden=true;message.textContent='';}}
      }
      if(!included){const message=this.$(`sheet-${index}-error`);if(message){message.textContent='';message.hidden=true;}}
    }
  }
  cuttingDefaults(){return {edgeSettingsMode:this.$('cutting-model-edges').checked?'model':'manual',subtractEdges:this.$('cutting-subtract-edges').checked,jointing:this.$('cutting-jointing').checked,jointingAllowance:numericValue(this.$('cutting-jointing-allowance'))};}
  cuttingPartOverride(part){const saved=this.partSettings.get(cuttingPartKey(part));return saved&&saved.signature===cuttingPartSignature(part)&&CUTTING_PART_FIELDS.some(field=>Object.hasOwn(saved,field))?saved:null;}
  saveCuttingPartOverride(part,saved){
    const key=cuttingPartKey(part);
    for(const [field,modelField] of Object.entries(FACADE_MODEL_FIELDS))if(typeof saved[field]!=='boolean')delete saved[modelField];
    if(CUTTING_PART_FIELDS.some(field=>Object.hasOwn(saved,field)))this.partSettings.set(key,saved);else this.partSettings.delete(key);
  }
  partUsesCommonAllowance(part){const saved=this.cuttingPartOverride(part);return (saved?.jointing??this.$('cutting-jointing').checked)&&!Object.hasOwn(saved||{},'jointingAllowance');}
  changeCuttingPart(input){
    const index=Number(input.dataset.part),field=input.dataset.field,part=this.cuttingParts()[index];
    if(!part||!CUTTING_DETAIL_FIELDS.includes(field)||this.busy||input.disabled)return;
    const saved={...(this.cuttingPartOverride(part)||{}),signature:cuttingPartSignature(part)};
    if(field==='jointingAllowance'){if(input.value.trim()==='')delete saved[field];else saved[field]=numericValue(input);}
    else if(input.value==='inherit')delete saved[field];else saved[field]=input.value==='on';
    this.saveCuttingPartOverride(part,saved);
    if(field!=='jointingAllowance')this.updateCuttingOptions();
    else{
      this.updateCuttingPartCount(this.cuttingPartRows(this.$('cutting-part-search').value));
      if(!this.cuttingValidationVisible)this.refreshCuttingPartErrors();
    }
    if(this.cuttingValidationVisible)this.validateCutting();this.saveSettings();this.invalidateCuttingSettings();
    if(field!=='jointingAllowance')this.$(`cutting-part-${index}-${field}`)?.focus();
  }
  updateCuttingPartCount(rows){
    this.$('cutting-parts-count').textContent=`(${rows.length} дет., свои настройки: ${rows.filter(({part})=>this.cuttingPartOverride(part)).length})`;
  }
  renderCuttingParts(){
    this.renderCuttingPartFilters();
    const defaults=this.cuttingDefaults(),settings=Object.fromEntries(this.partSettings);
    const parts=this.cuttingParts();
    const selectedCount=parts.filter(part=>this.edgeSelection.has(cuttingPartKey(part))).length;
    this.$('cutting-edge-pick').disabled=!!this.busy||!parts.some(part=>part.node);
    this.$('cutting-edge-selection').textContent=selectedCount?`Выбрано деталей: ${selectedCount}`:'';
    const matches=this.selectedCuttingPartRows(this.edgeSelection,this.$('cutting-part-search').value);
    const grouped=new Map(this.grainGroups.filter(group=>group.partKeys.length>1)
      .flatMap(group=>group.partKeys.map(key=>[key,group.name])));
    this.updateCuttingPartCount(matches);
    const last=Math.max(0,Math.ceil(matches.length/CUTTING_PARTS_PER_PAGE)-1);this.cutPartPage=Math.max(0,Math.min(this.cutPartPage,last));
    this.visibleCuttingParts=matches.slice(this.cutPartPage*CUTTING_PARTS_PER_PAGE,(this.cutPartPage+1)*CUTTING_PARTS_PER_PAGE);
    this.$('cutting-part-list').innerHTML=this.visibleCuttingParts.map(({part,index,copies})=>{
      const saved=this.cuttingPartOverride(part)||{},effective=cuttingPartSettings(part,defaults,settings,this.sheetSettings),size=(part.drawing?.dimensions||part.dimensions).map(value=>Number(value.toFixed(2))).join(' × '),disabled=this.busy?' disabled':'';
      const key=cuttingPartKey(part),group=grouped.get(key),selected=this.edgeSelection.has(key)?' documents-cutting-picked':'';
      const nativeEdges=defaults.edgeSettingsMode==='model';
      const manualJointing=!nativeEdges&&effective.jointing;
      const select=(field,label,on,off,inherit,locked=false)=>`<label class="documents-field">${label}<select id="documents-cutting-part-${index}-${field}" data-part="${index}" data-field="${field}"${locked?' disabled':disabled}><option value="inherit"${typeof saved[field]!=='boolean'?' selected':''}>${inherit}</option><option value="on"${saved[field]===true?' selected':''}>${on}</option><option value="off"${saved[field]===false?' selected':''}>${off}</option></select></label>`;
      return `<fieldset class="documents-cutting-part${selected}"><legend>${escapeText(part.displayNumber||part.number||'Деталь')} · ${escapeText(part.name||'Панель')}</legend><p class="documents-option-note">${escapeText([part.module?.number,part.module?.name].filter(Boolean).join(' · '))}${part.module?' · ':''}${escapeText(size)} мм · ${escapeText(part.material)}${copies?` · ${copies} шт. на листе`:''}</p><div class="documents-cutting-part-fields">${select('subtractEdges','Толщина кромки','Вычитать','Не вычитать','По материалу',nativeEdges)}${select('jointing','Прифуговка','Добавлять','Не добавлять','По общим настройкам',nativeEdges)}${select('respectGrain','Направление текстуры','Учитывать','Разрешить поворот','По материалу',!!group)}<label class="documents-field"${manualJointing?'':' hidden'}>Припуск на сторону, мм<input id="documents-cutting-part-${index}-jointingAllowance" data-part="${index}" data-field="jointingAllowance" type="number" min="0" max="100" step="any" inputmode="decimal" value="${Number.isFinite(saved.jointingAllowance)?saved.jointingAllowance:''}" placeholder="${Number.isFinite(defaults.jointingAllowance)?defaults.jointingAllowance:'Укажите припуск'}" aria-describedby="documents-cutting-part-${index}-error"${disabled||(!manualJointing?' disabled':'')}></label></div>${group?`<p class="documents-option-note">Подбор текстуры: ${escapeText(group)}</p>`:''}<p id="documents-cutting-part-${index}-blank" class="documents-option-note"></p><p id="documents-cutting-part-${index}-error" class="form-error" hidden></p></fieldset>`;
    }).join('')||'<p class="documents-option-note">Детали не найдены. Измените поиск или фильтр.</p>';
    this.$('cutting-part-page').textContent=matches.length?`${this.cutPartPage*CUTTING_PARTS_PER_PAGE+1}–${Math.min(matches.length,(this.cutPartPage+1)*CUTTING_PARTS_PER_PAGE)} из ${matches.length}`:'0 деталей';
    this.$('cutting-part-prev').disabled=!!this.busy||this.cutPartPage===0;this.$('cutting-part-next').disabled=!!this.busy||this.cutPartPage===last;
    this.$('cutting-parts-reset').disabled=!!this.busy||!this.cuttingParts().some(part=>CUTTING_DETAIL_FIELDS.some(field=>Object.hasOwn(this.cuttingPartOverride(part)||{},field)));this.$('cutting-part-search').disabled=!!this.busy;
    this.refreshCuttingPartErrors();
  }
  refreshCuttingPartErrors(){
    const defaults=this.cuttingDefaults(),parts=Object.fromEntries(this.partSettings);
    for(const {part,index} of this.visibleCuttingParts||[]){
      const effective=cuttingPartSettings(part,defaults,parts,this.sheetSettings);
      const valid=effective.modelJointing||!effective.jointing||Number.isFinite(effective.jointingAllowance)&&effective.jointingAllowance>0&&effective.jointingAllowance<=100;
      const input=this.$(`cutting-part-${index}-jointingAllowance`),message=this.$(`cutting-part-${index}-error`),error=valid?'':'Укажите припуск на прифуговку больше 0 и не более 100 мм на каждую кромимую сторону.';
      input?.setCustomValidity(error);input?.setAttribute('aria-invalid',String(!valid));if(message){message.textContent=error;message.hidden=valid;}
      const preview=this.$(`cutting-part-${index}-blank`);
      if(!preview)continue;
      const blank=valid?documentBlankSize(part,effective):null;
      if(blank?.adjustment){
        const {width,height}=blank.adjustment;
        const edge=effective.modelSubtractEdges?'Подрезка по торцам из БАЗИС':effective.subtractEdges?'Толщина кромки вычитается':'Толщина кромки сохраняется';
        const jointing=effective.modelJointing?'Прифуговка по торцам из БАЗИС':effective.jointing?`Прифуговка +${mm(effective.jointingAllowance)} мм на кромимую сторону`:'Прифуговка выключена';
        const glue=effective.glueAllowance>0?` · Склейка +${mm(effective.glueAllowance)} мм на сторону`:'';
        preview.textContent=`Заготовка для раскроя: ${mm(width)} × ${mm(height)} мм · ${edge} · ${jointing}${glue}`;
      }else preview.textContent=blank?.error?.reason??'Размер заготовки появится после ввода припуска.';
    }
  }
  renderCuttingMaterials(){
    const openStock=this.cutMaterials.map((_,index)=>this.$(`sheet-${index}-stock`)?.open);
    this.$('cutting-materials').innerHTML=this.cutMaterials.map((material,index)=>{
      const saved=materialSheetSettings(material,this.sheetSettings.get(material.key));
      this.sheetSettings.set(material.key,saved);
      const prefix=`sheet-${index}`,attrs=`data-material="${index}"`;
      const input=(field,label)=>`<label class="documents-field">${label}<input id="documents-${prefix}-${field}" ${attrs} data-field="${field}" type="number" min="0" max="100000" step="any" inputmode="decimal" value="${Number.isFinite(saved[field])?saved[field]:''}" aria-describedby="documents-${prefix}-error documents-${prefix}-format-note"></label>`;
      return `<fieldset id="documents-sheet-${index}" class="documents-cutting-material">
        <legend>${escapeText(material.material)} · ${escapeText(material.thickness)} мм</legend>
        <label class="documents-check"><input id="documents-${prefix}-included" ${attrs} data-field="included" type="checkbox"${saved.included!==false?' checked':''}> Включать в раскрой</label>
        <p class="documents-option-note">Деталей в модели: ${material.partCount}.</p>
        <label class="documents-check"><input id="documents-${prefix}-allowNewSheets" ${attrs} data-field="allowNewSheets" type="checkbox"${saved.allowNewSheets!==false?' checked':''} aria-describedby="documents-${prefix}-error"> Добавлять новые листы при нехватке</label>
        <div class="documents-cutting-fields">${input('length','Длина нового листа, мм')}${input('width','Ширина нового листа, мм')}
          <label class="documents-field">Текстура материала<select id="documents-${prefix}-grainAxis" ${attrs} data-field="grainAxis"><option value="x"${saved.grainAxis==='y'?'':' selected'}>Вдоль длины листа</option><option value="y"${saved.grainAxis==='y'?' selected':''}>Вдоль ширины листа</option></select></label>
        </div>
        <p id="documents-${prefix}-format-note" class="documents-option-note"></p>
        <label class="documents-check"><input id="documents-${prefix}-respectGrain" ${attrs} data-field="respectGrain" type="checkbox"${saved.respectGrain!==false?' checked':''}> Учитывать направление текстуры</label>
        <p class="documents-option-note">При включённой настройке рисунок детали совмещается с выбранным направлением текстуры листа.</p>
        <label class="documents-field documents-cutting-priority">Вычет толщины кромки<select id="documents-${prefix}-subtractEdges" ${attrs} data-field="subtractEdges"><option value="inherit"${typeof saved.subtractEdges!=='boolean'?' selected':''}>По общим настройкам</option><option value="on"${saved.subtractEdges===true?' selected':''}>Вычитать для этого материала</option><option value="off"${saved.subtractEdges===false?' selected':''}>Не вычитать для этого материала</option></select></label>
        <p class="documents-option-note">Вычет уменьшает заготовку на толщину ленты с каждой кромимой стороны.</p>
        <details id="documents-${prefix}-stock" class="documents-cutting-stock"${openStock[index]?' open':''}>
          <summary>Листы в наличии и остатки <span id="documents-${prefix}-stock-count"></span></summary>
          <p class="documents-option-note">Расчёт сначала использует подходящие остатки, затем листы в наличии. Подрезка строки использует общий отступ.</p>
          <div id="documents-${prefix}-stock-rows" class="documents-cutting-stock-rows"></div>
          <div class="documents-cutting-stock-actions">
            <button id="documents-${prefix}-add-sheet" type="button" class="button secondary" ${attrs} data-stock-action="sheet">Добавить лист</button>
            <button id="documents-${prefix}-add-remnant" type="button" class="button secondary" ${attrs} data-stock-action="remnant">Добавить остаток</button>
          </div>
        </details>
        <p id="documents-${prefix}-error" class="form-error" hidden></p>
      </fieldset>`;
    }).join('');
    this.cutMaterials.forEach((material,index)=>this.renderCuttingStock(index,this.sheetSettings.get(material.key).stock||[]));
    this.syncCuttingMaterialControls();this.renderCuttingParts();
    if(this.cuttingValidationVisible)this.validateCutting();
  }
  validateCutting({focus=false}={}){
    if(!this.cuttingRequested())return true;this.cuttingValidationVisible=true;let first=null,invalidPart=null;const active=this.includedCuttingMaterials().length>0;
    if(!this.validateLabelFormat({focus}))return false;
    for(const [field,label,max=100000] of [['kerf','толщину диска / ширину пропила'],['trim','обрезку края'],['min-remnant-length','минимальную длину полезного остатка'],['min-remnant-width','минимальную ширину полезного остатка'],['min-strip-width','минимальную ширину заготовки для реза'],['max-cut-length','максимальную длину реза']]){
      const input=this.$('cutting-'+field),value=numericValue(input),valid=!active||Number.isFinite(value)&&value>=0&&value<=max;
      input.setCustomValidity(valid?'':`Укажите ${label}: число от 0 до ${max} мм.`);input.setAttribute('aria-invalid',String(!valid));if(!valid&&!first)first=input;
    }
    const jointingInput=this.$('cutting-jointing-allowance'),allowance=numericValue(jointingInput),commonNeeded=!this.$('cutting-model-edges').checked&&this.$('cutting-jointing').checked&&this.cuttingParts().some(part=>this.partUsesCommonAllowance(part)),validAllowance=!commonNeeded||Number.isFinite(allowance)&&allowance>0&&allowance<=100;
    jointingInput.setCustomValidity(validAllowance?'':'Укажите припуск на прифуговку: больше 0 и не более 100 мм на каждую кромимую сторону.');jointingInput.setAttribute('aria-invalid',String(!validAllowance));if(!validAllowance&&!first)first=jointingInput;
    const defaults=this.cuttingDefaults(),parts=Object.fromEntries(this.partSettings);
    for(const [index,part] of this.cuttingParts().entries()){
      const effective=cuttingPartSettings(part,defaults,parts,this.sheetSettings),valid=effective.modelJointing||!effective.jointing||Number.isFinite(effective.jointingAllowance)&&effective.jointingAllowance>0&&effective.jointingAllowance<=100;
      if(!valid&&!invalidPart)invalidPart={index,part,message:`${part.displayNumber||part.number||part.name}: укажите припуск на прифуговку больше 0 и не более 100 мм на каждую кромимую сторону.`};
    }
    if(invalidPart&&focus&&!first){
      this.cuttingPartFilter={material:'',sheet:''};
      const row=this.selectedCuttingPartRows(this.edgeSelection).findIndex(item=>item.index===invalidPart.index);
      this.$('cutting-part-search').value='';this.cutPartPage=Math.floor(row/CUTTING_PARTS_PER_PAGE);this.$('cutting-parts').open=true;this.renderCuttingParts();first=this.$(`cutting-part-${invalidPart.index}-jointingAllowance`);
    }
    this.refreshCuttingPartErrors();
    this.$('cutting-common-error').textContent=first?.validationMessage||invalidPart?.message||'';this.$('cutting-common-error').hidden=!first&&!invalidPart;
    const trim=numericValue(this.$('cutting-trim'));
    for(const [index,material] of this.cutMaterials.entries()){
      const settings=this.sheetSettings.get(material.key)||{},included=this.cuttingMaterialIncluded(material);
      const requireNew=included&&settings.allowNewSheets!==false,rows=settings.stock||[];
      const errors=[];
      const dimensionError=(value,label,cut,description)=>{
        if(!Number.isFinite(value)||value<=0||value>100000)return `Укажите ${label} ${description}: положительное число до 100000 мм.`;
        return Number.isFinite(cut)&&cut>=0&&value<=cut*2?`После обрезки ${label==='длину'?'длина':'ширина'} ${description} должна быть больше нуля.`:'';
      };
      for(const [field,label] of [['length','длину'],['width','ширину']]){
        const input=this.$(`sheet-${index}-${field}`);
        const error=requireNew?dimensionError(numericValue(input),label,trim,'листа'):'';
        input.setCustomValidity(error);input.setAttribute('aria-invalid',String(!!error));
        if(error){errors.push(error);if(!first)first=input;}
      }
      const allow=this.$(`sheet-${index}-allowNewSheets`),stockError=included&&!requireNew&&!rows.length?'Добавьте хотя бы один лист или остаток, либо разрешите новые листы.':'';
      allow.setCustomValidity(stockError);allow.setAttribute('aria-invalid',String(!!stockError));
      if(stockError){errors.push(stockError);if(!first)first=allow;}
      const message=this.$(`sheet-${index}-error`);message.textContent=errors.join(' ');message.hidden=!errors.length;
      for(const [rowIndex,row] of rows.entries()){
        const rowErrors=[];
        const prefix=`sheet-${index}-stock-${rowIndex}`,description=row.kind==='sheet'?'листа':'остатка';
        for(const [field,label] of [['length','длину'],['width','ширину'],['quantity','количество']]){
          const input=this.$(`${prefix}-${field}`),value=numericValue(input);
          let error='';
          if(included)error=field==='quantity'?
            (!Number.isSafeInteger(value)||value<1||value>100000?'Укажите целое количество от 1 до 100000.':''):
            dimensionError(value,label,row.trim===false?0:trim,description);
          input.setCustomValidity(error);input.setAttribute('aria-invalid',String(!!error));
          if(error){rowErrors.push(error);if(!first)first=input;}
        }
        const rowMessage=this.$(`${prefix}-error`);
        rowMessage.textContent=rowErrors.join(' ');rowMessage.hidden=!rowErrors.length;
      }
    }
    if(first&&focus){
      this.$('cutting').open=true;
      if(/^documents-(?:sheet-\d+-|cutting-min-remnant-)/.test(first.id))this.setCutTab('materials');
      else if(/-jointing|^documents-cutting-part-/.test(first.id))this.setCutTab('edges');
      else this.setCutTab('settings');
      if(first.id.includes('-stock-'))this.$(`sheet-${first.id.split('-')[2]}-stock`).open=true;
      if(['documents-cutting-min-strip-width','documents-cutting-max-cut-length'].includes(first.id))this.$('cutting-machine').open=true;
      first.reportValidity();first.focus();
    }
    return !first&&!invalidPart&&this.validateGrainGroups({focus});
  }
  updatePartDrawingOptions(){
    const dedicated=this.pack()==='parts-length',alongLength=dedicated||this.$('part-axes').value==='length';
    this.$('part-axes-field').hidden=dedicated;
    this.$('part-length-pdf-field').hidden=alongLength;
    this.$('part-hole-table-field').hidden=alongLength;
    this.$('part-length-hint').hidden=!alongLength;
  }
  updateLayout(){
    const pack=this.pack(),assembly=ASSEMBLY_PACKS.includes(pack);
    this.updateTabs('tab',PACK_TABS,pack==='parts-length'?'parts':pack);
    this.$('active-panel').setAttribute('aria-labelledby',Object.hasOwn(PACK_TABS,pack)?'documents-tab-'+pack:'documents-title');
    this.updateWorkspaceNav();this.$('title').textContent=this.cuttingRequested()?documentLabel('Раскрой'):this.source?.blockNode?'Комплект документов на блок':'Комплект документов';this.$('exploded-field').hidden=pack!=='assembly';this.$('additions').hidden=pack!=='general';this.$('part-dimensions-field').hidden=!['general','parts'].includes(pack)||this.$('compact-parts').checked;this.$('compact-parts-field').hidden=!['general','parts'].includes(pack);this.$('edge-reserve-field').hidden=!['production','general','procurement'].includes(pack);this.$('pdf').textContent=pack==='production'?'Скачать комплект (ZIP)':pack==='general'?'Скачать все PDF (ZIP)':'Скачать раздел';this.$('line-style').hidden=['cutting','procurement','assembly-classic'].includes(pack);
    this.$('part-options').hidden=!['parts','parts-length'].includes(pack);this.updatePartDrawingOptions();
    this.$('assembly-options').hidden=!assembly;
    this.syncAssemblyPresentation(pack);
    this.$('assembly-module-options').hidden=pack!=='assembly'||!this.assemblyGroups?.length;
    if(pack!=='procurement')this.$('register-editor').hidden=true;
    this.$('overall-preview').hidden=pack!=='assembly'||!!this.source?.blockNode&&!this.openOverall;
    this.$('cutting-print').hidden=pack==='cutting-specification';
    this.$('build').textContent={cutting:'Рассчитать раскрой',procurement:'Сформировать ведомости',parts:'Сформировать чертежи','assembly-classic':'Сформировать сборочные чертежи',assembly:'Сформировать общий чертёж',steps:'Сформировать сборку'}[pack]||'Сформировать комплект';
    this.$('dimensions-field').hidden=!assembly;this.$('dimension-hint').hidden=!assembly;this.updateDimensionAvailability();
    this.$('intro').textContent=pack==='production'?'Ведомости материалов и фасадов Excel, спецификация, сборочные чертежи и присадка деталей.':pack==='assembly-classic'?(this.$('assembly-axonometric-only').checked?
      documentLabel('На листе модуля остаётся аксонометрия с позициями деталей.'):
      'После общих видов идёт отдельный лист на каждый модуль. Справа от вида спереди указаны высоты центров присадки. Для петель отсчёт идёт от ближайшего края фасада, для направляющих и полок — от ближайшего края корпуса.'):
      pack==='assembly'?'Сборочные виды и спецификации деталей модулей.':pack==='general'?'Сборочные чертежи, пошаговая сборка, присадка и ведомость комплектующих.':pack==='cutting-specification'?'Спецификация деталей и материалов раскроя: позиции, размеры и кромки.':pack==='steps'?'Схемы по шагам и список крепежа на модуль. Неподтверждённые соединения отмечены для проверки.':pack==='parts-length'?'Чертежи с привязками вдоль длинной стороны. В таблице остаются координаты по X и Y.':'';
    this.updateCuttingVisibility();this.updateRoomsAvailability();
  }
  updateRoomsAvailability(){const available=ASSEMBLY_PACKS.includes(this.pack())&&this.$('module').value==='all';this.$('rooms-field').hidden=!available;this.$('include-rooms').disabled=!!this.busy||!available;}
  updateDimensionAvailability(report=this.optionsReport){
    this.sourceDimensionCount=Array.isArray(report?.sourceDimensions)?report.sourceDimensions.length:0;
    const module=this.$('module').value;this.autoDimensionCount=report?selectDocumentDimensionModules(report).filter(m=>module==='all'||m.number===module).length:0;
    this.$('dimension-auto').disabled=!this.autoDimensionCount;this.$('dimension-source').disabled=!this.sourceDimensionCount;
    const mode=this.$('dimension-mode'),value=mode.value,unavailable=value==='auto'&&!this.autoDimensionCount||value==='source'&&!this.sourceDimensionCount;
    if(unavailable||!['auto','source','none'].includes(value)){
      mode.value=this.autoDimensionCount?'auto':this.sourceDimensionCount?'source':'none';
      if(unavailable)this.dimensionModeNotice=(value==='auto'?'В выбранном составе нет блоков для авторазмеров.':'В этом B3D нет доступных линейных размеров БАЗИС.')+' Выбран режим «'+({auto:'Авторазмеры блоков',source:'Размеры из БАЗИС',none:'Без размеров'}[mode.value])+'».';
    }
    mode.setAttribute('aria-invalid','false');this.updateDimensionHint();
  }
  updateDimensionHint(){
    const mode=this.$('dimension-mode').value,blocks=this.autoDimensionCount>0,parts=[];
    if(this.dimensionModeNotice)parts.push(this.dimensionModeNotice);
    if(this.sourceDimensionCount)parts.push(`В B3D найдены линейные размеры: ${this.sourceDimensionCount}.`);
    else if(!this.dimensionModeNotice.includes('нет доступных линейных'))parts.push('В этом B3D нет доступных линейных размеров БАЗИС.');
    if(this.pack()==='assembly-classic'&&mode!=='none')parts.push(mode==='source'?'На видах модуля показаны размеры БАЗИС, габариты и высоты присадки из модели.':'На видах модуля показаны габариты и высоты присадки из модели.');
    else if(mode==='source')parts.push(blocks?'На выбранных видах печатаются размеры из файла, недостающие габариты блоков и внутренние размеры.':'Размеры из файла, без автоматического дополнения: в выбранном составе нет блоков для авторазмеров.');
    else if(mode==='auto')parts.push(`Для каждого блока печатаются выбранные виды и второй лист с габаритами, шириной секций и просветами между полками.`);
    else parts.push('Чертежи будут без размерных линий. Размеры деталей сохранятся в таблицах.');
    this.$('dimension-hint').textContent=parts.join(' ');
  }
  validateQuantity({focus=false}={}){
    const input=this.$('quantity'),value=Number(input.value),valid=Number.isSafeInteger(value)&&value>0;
    input.setCustomValidity(valid?'':'Укажите целое количество от 1.');
    input.setAttribute('aria-invalid',String(!valid));
    this.$('quantity-error').hidden=valid;
    if(!valid&&focus){
      const stamp=this.$('stamp');
      if(!stamp.open)stamp.showModal();
      input.focus();
    }
    return valid;
  }
  validateEdgePurchase(field){
    const input=this.$(field),value=numericValue(input),valid=Number.isFinite(value)&&value>=0&&value<=1000;
    const message=field==='edge-reserve'?'Укажите запас кромки от 0 до 1000%.':'Свес кромки должен быть от 0 до 1 000 мм.';
    input.setCustomValidity(valid?'':message);input.setAttribute('aria-invalid',String(!valid));return valid;
  }
  clearPDF(){for(const url of new Set([this.pdfURL,...this.pdfURLs||[]].filter(Boolean)))setTimeout(()=>URL.revokeObjectURL(url),10000);this.pdfURLs=[];this.pdfOutputs=[];this.attachmentOutputs=[];this.workbookOutputs=[];this.workbookData=null;this.pdfURL=null;this.$('downloads').replaceChildren();this.$('downloads').hidden=true;this.$('save').hidden=true;this.$('save').removeAttribute('href');this.$('pdf').hidden=false;}
  warmPDF(){if(!this.pdfWarmup)this.pdfWarmup=(async()=>{const {preloadDocumentPDF}=await import('./document-pdf.js');await preloadDocumentPDF?.();})().catch(()=>{this.pdfWarmup=null;});return this.pdfWarmup;}
  publishOutput(output){const a=document.createElement('a'),url=URL.createObjectURL(output.blob);this.pdfURLs.push(url);a.href=url;a.download=output.name;a.className='button secondary';const extension=output.name.split('.').at(-1).toUpperCase();a.textContent=output.title+' · '+(extension==='XLSX'?'Excel':extension);this.$('downloads').append(a);this.$('downloads').hidden=false;return output;}
  publishPDF(file,blob,index){const output={name:file.archivePath?.startsWith(documentLabel('02_Раскрой/'))?file.archivePath.split('/').at(-1):documentPDFFileName(this.source.title,file.title),blob,title:file.title,...(file.archivePath?{archivePath:file.archivePath}:{})};this.pdfOutputs[index]=output;return this.publishOutput(output);}
  setModel(root,rooms,title,getSourceSha256,inventory=null,allowPacks=true){this.reset();this.modelSource={root,rooms:new Set(rooms),title,getSourceSha256,allowPacks};this.source=this.modelSource;this.blockInventory=inventory;this.entryControls.setAvailable(true,allowPacks);}
  setContext(model,base,viewerId,productionQr){this.context={model,base,viewerId,productionQr};}
  reset(){
    closeMaterialUsage();
    this.resetScope();
    this.scopeSessions=new WeakMap();
    this.modelSource=null;this.source=null;this.context=null;this.blockInventory=null;
    this.entryControls.setAvailable(false);
  }
  resetScope(saved){
    this.generation++;this.abort?.abort();
    if(this.dialog.open)this.dialog.close();
    this.clearPDF();this.busy=false;
    this.cuttingSession.clear();
    if(saved?.cutting)Object.assign(this.cuttingSession,saved.cutting);
    this.packageSession.reset(saved?.documents);
    this.report=null;this.optionsReport=null;this.moduleChoices=null;this.pages=[];this.files=[];
    this.cutMaterials=[];this.sheetSettings=new Map();this.partSettings=new Map();
    this.cutPartPage=0;this.modelPartsPage=0;this.cuttingPartFilter={material:'',sheet:''};
    this.glueSelection.clear();this.edgeSelection.clear();this.facadeSelection.clear();
    this.$('cutting-facade-groups').replaceChildren();
    const allowance=this.$('cutting-glue-allowance');
    allowance.value='';allowance.setCustomValidity('');allowance.setAttribute('aria-invalid','false');
    this.$('cutting-glue-status').hidden=true;
    this.cutTab=saved?.cutTab??'settings';this.lastModule=saved?.module??null;
    this.sourceDimensionCount=0;this.autoDimensionCount=0;this.dimensionModeNotice='';
  }
  open(pack='general'){return this.openSource(this.modelSource??this.source,pack);}
  showMaterialUsage(){
    const source=this.modelSource,context=this.context;
    if(!source)return;
    const settings=this.savedSettings(source);
    const session=this.source===source?this.cuttingSession:this.scopeSessions.get(source.root)?.cutting;
    const plan=matchingCuttingPlan(session,settings,'all');
    let report;
    openMaterialUsage({
      title:source.title,
      modelKey:context?.viewerId&&context.model.id?context.viewerId+'/'+context.model.id:null,
      loadUsage:async(signal,formats)=>{
        if(!report){
          let items=[];
          if(context){
            items=await withRequestTimeout(signal,15000,async requestSignal=>{
              const response=await fetch(context.base+'/components',{cache:'no-store',signal:requestSignal});
              if(!response.ok)throw Error('Не удалось прочитать дополнения технолога. Повторите расчёт.');
              return (await response.json()).items;
            });
          }
          if(signal.aborted||source!==this.modelSource)throw new DOMException('Aborted','AbortError');
          report=items.length?documentData(source.root,{...source,manual:items,revision:context.model.revision}):this.modelInventory();
        }
        return calculateMaterialUsage(report,{settings,plan,formats});
      },
      onCalculate:source.allowPacks===false?undefined:()=>{
        if(source!==this.modelSource)return;
        this.open('cutting');
        if(this.$('module').value!=='all'){
          this.$('module').value='all';
          this.changeModule();
        }
        this.setCutTab('materials');
      },
    });
  }
  modelInventory(){
    const model=this.modelSource;
    return this.blockInventory??=documentData(model.root,model);
  }
  openForBlock(blockNode){
    if(!this.modelSource||!blockNode||this.cuttingPickClosed||this.modelSource.allowPacks===false||this.context?.model.canCreateDocumentPacks===false)return;
    let source=this.source?.blockNode===blockNode?this.source:this.scopeSessions.get(blockNode)?.source;
    if(!source){
      const model=this.modelSource;
      source=createDocumentBlockSource(model.root,blockNode,{rooms:model.rooms,report:this.modelInventory()});
    }
    return this.openSource(source,'procurement');
  }
  openSource(source,pack){
    if(!source||this.cuttingPickClosed||this.modelSource?.allowPacks===false||this.context?.model.canCreateDocumentPacks===false)return;
    if(this.source!==source){
      const previous=this.source;
      if(previous)this.scopeSessions.set(previous.blockNode??previous.root,{
        source:previous,cutting:this.cuttingSession.snapshot(),documents:this.packageSession.snapshot(),
        module:this.lastModule,cutTab:this.cutTab,
      });
      this.resetScope(this.scopeSessions.get(source.blockNode??source.root));
      this.source=source;
      if(this.context)this.context={...this.context};
    }
    if(this.dialog.open){if(!this.busy)this.changePack(pack);return;}
    this.$('project').textContent=this.source.title;this.$('body').hidden=true;this.$('pdf').disabled=true;this.$('error').hidden=true;this.$('status').textContent='';this.controls(false);this.dialog.showModal();
    const report=documentData(source.root,source);
    this.optionsReport=report;
    if(source===this.modelSource)this.blockInventory=report;
    this.moduleChoices=moduleScopeChoices(report);
    this.$('module').replaceChildren(new Option(source.blockNode?'Блок целиком':'Вся модель','all'),
      ...Array.from(this.moduleChoices,([number,{label}])=>new Option(label,number)),
      ...(source.blockNode?[new Option('Вся модель','whole-product')]:[]));
    this.$('module').value=this.lastModule??this.cuttingSession.module??'all';
    this.updateDimensionAvailability(report);this.restoreSettings();this.loadTemplates();
    this.$('pack').value=Object.hasOwn(PACKS,pack)?pack:'general';
    this.visiblePack=this.pack();this.showAssemblyViews(this.visiblePack);this.updateLayout();this.updateAdditionalAvailability();
    if(this.cuttingRequested())this.cuttingSession.open();this.packageSession.activate(this.pack());
  }
  controls(busy){this.busy=busy;this.$('cutting-label-format').disabled=busy;for(const id of ['build','pack',...PACK_ENTRIES,'module','exploded','layout','dimension-mode','line-color','part-dimensions','include-rooms',...CUTTING_FIELDS,...CUTTING_CHECKS,...STAMP_FIELDS,...PART_FIELDS,...ASSEMBLY_FIELDS,...CUTTING_LAYOUT_FIELDS,'cover','stamp-open','file','compact-parts','edge-reserve','cutting-edge-overhang','template-select','template-name','template-save','template-apply','template-delete','overall-preview'])this.$(id).disabled=busy;this.syncAssemblyPresentation(this.pack());this.syncCuttingMaterialControls();this.updateRoomsAvailability();this.updateDimensionAvailability();this.updateAdditionalAvailability();this.updateCuttingDirection();this.updateTabs('tab',PACK_TABS,this.pack());this.updateTabs('mode',CUT_MODES,this.cutMode);this.updateSheetSelection();this.cuttingSession.render();this.setCutTab(this.cutTab);this.packageSession.render?.();}
  async build({throwOnError=false,showWorkspace=false,moduleSheet}={}){
    if(!this.source||this.busy)return;
    if(['production','general','procurement'].includes(this.pack())){
      const invalid=['edge-reserve','cutting-edge-overhang'].find(field=>!this.validateEdgePurchase(field));
      if(invalid){this.$(invalid).reportValidity();this.$(invalid).focus();return;}
    }
    if(this.pack()==='cutting'&&!this.includedCuttingMaterials().length){this.setCutTab('materials');this.$('error').textContent=this.cutMaterials.length?'Нет включённых материалов для раскроя. Отметьте нужные материалы в настройках.':'В выбранном составе нет подходящих плитных деталей для раскроя.';this.$('error').hidden=false;return;}this.updateDimensionAvailability();if((this.$('layout').value==='technical'||['procurement','production'].includes(this.pack())||this.cuttingRequested())&&!this.validateQuantity({focus:true}))return;if(!this.validateCutting({focus:true}))return;const options=this.settings();this.saveSettings();const generation=++this.generation,cancelled=()=>generation!==this.generation||!this.dialog.open;
    this.clearPDF();this.pages=[];this.clearSheetPreview();this.controls(true);this.$('body').hidden=true;this.$('error').hidden=true;this.abort=new AbortController();void this.warmPDF();
    try{
      this.$('status').textContent='Читаем состав модели…';await new Promise(r=>setTimeout(r,0));
      let manual=[];
      if(this.context&&!this.source.blockNode){
        manual=await withRequestTimeout(this.abort.signal,15000,async signal=>{
          const response=await fetch(this.context.base+'/components',{cache:'no-store',signal});
          if(!response.ok)throw Error('Не удалось прочитать дополнения технолога. Повторите формирование.');
          return (await response.json()).items;
        });
      }
      if(cancelled())return;
      this.report=documentData(this.source.root,{...this.source,manual,revision:this.context?.model.revision,includeRooms:options.includeRooms});
      const generationOptions={...options,includeHardwareInventory:false,module:this.$('module').value,exploded:this.$('exploded').checked,cancelled,onProgress:t=>{this.$('status').textContent=t+'…';}};
      if(this.cuttingRequested()&&this.includedCuttingMaterials().length){
        if(options.cutting.labels&&options.cutting.labelFormat.content!=='info'){
          generationOptions.sourceSha256=await this.modelSource.getSourceSha256();
          generationOptions.productionQr=this.context?.productionQr;
          if(cancelled())return;
        }
        this.$('status').textContent='Рассчитываем карты раскроя…';
        await new Promise(resolve=>setTimeout(resolve,0));
        if(cancelled())return;
        const plan=this.cuttingSession.prepare(this.report,generationOptions,this.settings({persisted:true}));
        if(plan)generationOptions.cutting={...options.cutting,plan};
      }
      const production=options.pack==='production'?await generateProductionBundle(this.report,generationOptions):null;
      const register=options.pack==='procurement'?await this.packageSession.generateRegister(this.report,generationOptions):null;
      let files=production?.files??register?.files;
      if(options.pack==='general')files=await generateDocumentBundle(this.report,generationOptions);
      if(options.pack==='cutting')files=await generateStandaloneCuttingFiles(this.report,generationOptions);
      if(!files){
        const title=documentLabel(options.pack==='parts'&&options.partDrawing.axes==='length'?PACKS['parts-length'].title:PACKS[options.pack].title);
        const pages=await generateDocuments(this.report,generationOptions);
        if(options.pack==='assembly-classic'&&!pages.length)throw Error(documentLabel('В модели нет деталей для сборочных чертежей.'));
        files=[{id:options.pack,title,pages}];
      }
      if(options.pack==='parts'&&options.partDrawing.axes!=='length'&&options.partDrawing.includeLengthPDF&&!cancelled()){
        const pages=await generateDocuments(this.report,{...generationOptions,pack:'parts-length',allowEmptyParts:true});
        if(pages.length)files.push({id:'parts-length',title:documentLabel(PACKS['parts-length'].title),pages});
      }
      if(FULL_PACKS.includes(options.pack)&&!cancelled()){
        const {documentCoverPage}=await import('./document-cover.js');
        const cover=await documentCoverPage(this.optionsReport,this.coverSettings(),{cancelled});
        if(cover)files.unshift({id:'cover',title:documentLabel('Титульный лист'),archivePath:documentLabel('00_Титульный лист.pdf'),pages:[cover]});
      }
      if(cancelled())return;
      this.assemblyEditor.prepare(files,this.assemblyEditKey());
      this.files=files;this.workbookData=production?.orderData??register?.workbookData??null;
      this.$('file').innerHTML=files.map((file,i)=>`<option value="${i}">${escapeText(file.title)} · ${file.pages.length} л.</option>`).join('');this.$('file-field').hidden=files.length<2;
      if(options.pack==='cutting')this.$('pdf').textContent=files.length>1||files.some(file=>file.attachments?.length)?'Скачать раскрой (ZIP)':'Скачать PDF';
      this.selectFile(0);this.$('body').hidden=false;this.$('intro').textContent=options.pack==='production'?'Ведомости материалов и фасадов Excel, спецификация, сборочные чертежи и присадка деталей.':this.$('intro').textContent;this.$('status').textContent=this.workbookData?`Готово: ${files.filter(file=>file.includePDFInArchive!==false).length} PDF и ведомости Excel. Файлы будут собраны по папкам в ZIP.`:`Готово: ${files.length} PDF, ${files.reduce((sum,file)=>sum+file.pages.length,0)} листов. Выберите документ для просмотра или скачайте весь комплект.`;
      if(moduleSheet){
        const fileIndex=files.findIndex(file=>file.pages.some(page=>page.assemblyModuleSheet&&page.moduleNumber===moduleSheet));
        if(fileIndex>=0){
          if(fileIndex!==this.fileIndex)this.selectFile(fileIndex);
          this.select(this.pages.findIndex(page=>page.assemblyModuleSheet&&page.moduleNumber===moduleSheet));
          requestAnimationFrame(()=>{if(!cancelled())this.$('page-separate').focus({preventScroll:true});});
        }
      }
      if(showWorkspace&&options.pack==='cutting'&&generationOptions.cutting.plan){
        if(this.cutTab!=='print')this.setCutTab('editor');
        this.cuttingSession.render();
        if(this.cutTab==='editor')this.alignCuttingMap();
      }
      this.packageSession.record(options.pack,{files,workbookData:this.workbookData});
      return true;
    }catch(e){if(!cancelled()){
      this.$('error').textContent=e.message||'Не удалось сформировать комплект.';
      this.$('error').hidden=false;this.$('status').textContent='';
      const groupIndex=this.grainGroups.findIndex(group=>group.id===e.grainGroupId);
      if(groupIndex>=0){this.controls(false);this.showGrainGroupError(groupIndex,e.message);}
      if(throwOnError)throw e;
    }}
    finally{if(!cancelled()&&this.busy)this.controls(false);}
  }
  alignCuttingMap(){
    const map=this.$('cutting-workspace').querySelector?.('.cw-map-header'),navigation=this.$('cut-tabs');
    if(!map||!navigation.getBoundingClientRect)return;
    this.dialog.scrollTop+=map.getBoundingClientRect().top-navigation.getBoundingClientRect().bottom-12;
  }
  selectedDocumentPages(file){return this.sheetSelection.pages(file,this.assemblySheetSelectionKey());}
  canDownloadDocuments(){
    return this.pages.length>0&&(!!this.workbookData||this.files.some(file=>file.attachments?.length||this.selectedDocumentPages(file).length));
  }
  updateSheetSelection(){
    const flags=this.sheetSelection.flags(this.files[this.fileIndex],this.assemblySheetSelectionKey());
    const toggle=this.$('sheet-list-toggle');
    this.$('sheet-actions').hidden=toggle.hidden=!flags;
    this.$('pdf').disabled=!!this.busy||!this.canDownloadDocuments();
    if(!flags)return;
    const count=flags.filter(Boolean).length,all=this.$('sheet-all');
    all.checked=count===flags.length;
    all.indeterminate=count>0&&count<flags.length;
    all.disabled=!!this.busy;
    this.$('sheet-count').textContent=documentLabel('В PDF')+' '+count+' / '+flags.length;
    this.$('sheet-count-mobile').textContent=count+' / '+flags.length;
    for(const input of this.$('list').querySelectorAll('[data-sheet-include]')){
      input.checked=flags[Number(input.dataset.sheetInclude)];
      input.disabled=!!this.busy;
    }
  }
  changeSheetSelection(index,included){
    if(this.busy||!this.sheetSelection.setIncluded(this.files[this.fileIndex],this.assemblySheetSelectionKey(),index,included))return;
    const workbookData=this.workbookData;
    this.clearPDF();
    this.workbookData=workbookData;
    this.$('status').textContent='';
    this.packageSession.clearDrawingOutputs?.();
    this.updateSheetSelection();
  }
  selectFile(index){
    if(!this.files?.length)return;
    this.fileIndex=Math.max(0,Math.min(this.files.length-1,index));
    this.$('file').value=String(this.fileIndex);
    const file=this.files[this.fileIndex],selectable=!!this.sheetSelection.keys(file);
    this.pages=file.pages;
    this.$('page').innerHTML=this.pages.map((p,i)=>`<option value="${i}">${i+1}. ${escapeText(p.title)}</option>`).join('');
    this.$('list').innerHTML=this.pages.map((p,i)=>{
      const title=escapeText(p.title),button=`<button type="button" data-page="${i}"><span>${i+1}</span>${title}</button>`;
      if(!selectable)return button;
      const label=escapeText(documentLabel('Включить в PDF')+' — '+p.title);
      return `<div class="documents-sheet-row">${button}<label class="documents-sheet-include"><input type="checkbox" data-sheet-include="${i}" aria-label="${label}" title="${label}"></label></div>`;
    }).join('');
    this.$('sheet-list-toggle').setAttribute('aria-expanded','false');
    this.select(0);
    this.updateSheetSelection();
  }
  clearSheetPreview(){this.assemblyEditor.setPage(null);this.sheetViewport.setPage(null);}
  select(index){if(!this.pages.length)return;this.index=Math.max(0,Math.min(this.pages.length-1,index));this.sheetViewport.setPage(this.pages[this.index]);this.assemblyEditor.setPage(this.pages[this.index]);this.$('page').value=String(this.index);this.$('count').textContent=`${this.index+1} / ${this.pages.length}`;this.$('prev').disabled=this.index===0;this.$('next').disabled=this.index===this.pages.length-1;for(const b of this.$('list').querySelectorAll('[data-page]'))b.setAttribute('aria-current',Number(b.dataset.page)===this.index?'page':'false');this.$('paper').scrollTo(0,0);
    const activePage=this.pages[this.index];
    this.$('page-separate-field').hidden=!activePage.assemblyModuleSheet||activePage.assemblyClassicSheet===true;
    this.$('page-separate').checked=activePage.assemblySpecificationsSeparate===true;
  }
  async printSheet(){
    const page=this.pages[this.index];
    if(this.busy||!page)return;
    try{await printDocumentSheet(page,{filename:documentPDFFileName(this.source.title,page.title),printLabel:this.$('print-sheet').textContent});}
    catch(error){this.$('error').textContent=error.message;this.$('error').hidden=false;}
  }
  async download(){if(this.busy||!this.canDownloadDocuments())return;if(this.pdfURL){this.$('save').click();return;}const generation=this.generation,cancelled=()=>generation!==this.generation||!this.dialog.open;this.controls(true);this.$('error').hidden=true;
    try{const {documentPDF}=await import('./document-pdf.js');const outputs=[];
      for(const [index,file] of this.files.entries()){
        const pages=this.selectedDocumentPages(file);
        if(!pages.length)continue;
        let output=this.pdfOutputs[index];
        if(!output){
          const blob=await documentPDF(pages,this.source.title+' · '+file.title,{cancelled,onProgress:t=>{this.$('status').textContent=file.title+' · '+t;}});
          if(cancelled())return;
          output=this.publishPDF(file,blob,index);
        }
        if(file.includePDFInArchive!==false)outputs.push(output);
      }
      if(!this.attachmentOutputs.length){
        this.attachmentOutputs=this.files.flatMap(file=>file.attachments||[]).map(attachment=>this.publishOutput(attachment));
      }
      outputs.push(...this.attachmentOutputs);
      if(this.workbookData){
        if(!this.workbookOutputs?.length){this.$('status').textContent='Готовим ведомости Excel…';const {documentOrderWorkbooks}=await import('./document-order-workbooks.js');const workbooks=await documentOrderWorkbooks(this.workbookData,{cancelled});if(cancelled())return;this.workbookOutputs=workbooks.map(file=>this.publishOutput({...file,archivePath:documentLabel('01_Ведомости')+'/'+file.name}));}
        outputs.push(...this.workbookOutputs);
      }
      this.packageSession.remember(outputs);
      const zip=outputs.length>1||!!this.workbookData;
      const archive=zip?await documentArchive(outputs,{cancelled,paths:outputs.some(output=>output.archivePath)}):outputs[0]?.blob;if(cancelled()||!archive)return;
      this.pdfURL=URL.createObjectURL(archive);const a=this.$('save');a.href=this.pdfURL;a.download=zip?documentFileName(this.source.title+documentLabel(this.pack()==='cutting'?'-карты-раскроя':'-комплект-документов'))+'.zip':outputs[0].name;a.textContent=zip?'Скачать готовый ZIP':'Скачать готовый PDF';a.hidden=false;this.$('pdf').hidden=true;a.click();this.$('status').textContent=zip?`Готово: ${outputs.length} файлов в ZIP. Каждый файл доступен для скачивания отдельно.`:'PDF готов. Если загрузка не началась, нажмите «Скачать готовый PDF».';

    }catch(e){if(!cancelled()){this.$('error').hidden=false;this.$('error').textContent=e.message;}}
    finally{if(!cancelled())this.controls(false);}
  }
}
