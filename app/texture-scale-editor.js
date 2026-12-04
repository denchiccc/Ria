import { textureRotation } from './material-appearance.js';
import { textureMapping } from './texture-mapping.js';

const validSize = value => Number.isFinite(value) && value >= 1 && value <= 50000;

// The preview covers a fixed physical area, so reducing a repeat really makes
// the grain smaller instead of merely resizing the preview image.
export class TextureScaleEditor {
  constructor({ width, height, rotation, mapping, onChange }) {
    this.width = width ?? 1000;
    this.height = height ?? 1000;
    this.rotation = textureRotation(rotation);
    this.mapping = textureMapping(mapping);
    this.onChange = onChange;
    this.element = document.createElement('section');
    this.element.className = 'texture-size-editor';
    this.element.setAttribute('aria-label', 'Масштаб текстуры');
    this.element.innerHTML = `<div class="texture-size-preview"><canvas width="600" height="360" aria-label="Предпросмотр повторения текстуры"></canvas><span>Выберите изображение для предпросмотра</span><small>Участок поверхности 1000 × 600 мм</small></div>
      <div class="texture-size-controls"><label class="texture-mapping-control">Расположение изображения<select aria-label="Расположение изображения"><option value="repeat">Повторять по размеру</option><option value="stretch">Растянуть на всю деталь</option></select></label><strong>Масштаб рисунка</strong><p>Мельче рисунок — больше повторов на детали.</p>
      <div class="texture-size-zoom"><button type="button" class="button secondary" data-zoom="0.5">− Мельче</button><button type="button" class="button secondary" data-zoom="2">+ Крупнее</button></div>
      <div class="texture-size-fields"><label>Ширина, мм<input type="number" min="1" max="50000" step="any" inputmode="decimal" data-size="width"></label><span>×</span><label>Высота, мм<input type="number" min="1" max="50000" step="any" inputmode="decimal" data-size="height"></label></div>
      <small data-repeat-hint>Размер одного повторения текстуры</small><p class="texture-size-error" role="alert" hidden>Введите размеры от 1 до 50 000 мм.</p>
      <div class="texture-rotation"><button type="button" class="button secondary" data-rotate>Повернуть на 90°</button><output aria-label="Поворот текстуры"></output></div></div>`;
    this.canvas = this.element.querySelector('canvas');
    const mappingSelect=this.element.querySelector('select');mappingSelect.value=this.mapping;
    mappingSelect.onchange=()=>{this.mapping=mappingSelect.value;this.update();};
    for (const input of this.element.querySelectorAll('[data-size]')) {
      input.value = Number.isFinite(this[input.dataset.size]) ? this[input.dataset.size] : '';
      input.oninput = () => { this[input.dataset.size] = input.value === '' ? NaN : Number(input.value); this.update(); };
    }
    for (const button of this.element.querySelectorAll('[data-zoom]')) button.onclick = () => {
      // Clamp the common factor, not the individual sides, to preserve aspect ratio.
      const factor = Math.max(1 / Math.min(this.width, this.height), Math.min(Number(button.dataset.zoom), 50000 / Math.max(this.width, this.height)));
      this.width *= factor; this.height *= factor;
      this.syncInputs(); this.update();
    };
    this.element.querySelector('[data-rotate]').onclick = () => { this.rotation = (this.rotation + 90) % 360; this.update(); };
    this.update(false);
  }
  get valid() { return validSize(this.width) && validSize(this.height); }
  syncInputs() {
    for (const input of this.element.querySelectorAll('[data-size]')) input.value = String(Number(this[input.dataset.size].toFixed(6)));
  }
  setImage(load) {
    if (this.image) this.image.onload = this.image.onerror = null;
    this.image = new Image();
    this.image.onload = () => this.draw();
    this.image.onerror = () => this.draw();
    this.draw();
    if (load) load(this.image);
  }
  update(notify = true) {
    const stretch=this.mapping==='stretch';
    this.element.querySelector('.texture-size-controls>strong').textContent=stretch?'Один рисунок на деталь':'Масштаб рисунка';
    this.element.querySelector('.texture-size-controls>p').textContent=stretch?'Изображение целиком вписывается от края до края каждой детали.':'Мельче рисунок — больше повторов на детали.';
    this.element.querySelector('.texture-size-preview>small').textContent=stretch?'Вся деталь · пример пропорций':'Участок поверхности 1000 × 600 мм';
    for(const control of this.element.querySelectorAll('.texture-size-zoom,.texture-size-fields,[data-repeat-hint]'))control.hidden=stretch&&this.valid;
    for (const input of this.element.querySelectorAll('[data-size]')) input.setAttribute('aria-invalid', String(!validSize(this[input.dataset.size])));
    this.element.querySelector('.texture-size-error').hidden = this.valid;
    for (const button of this.element.querySelectorAll('[data-zoom]')) button.disabled = !this.valid || (Number(button.dataset.zoom) < 1 ? Math.min(this.width, this.height) <= 1 : Math.max(this.width, this.height) >= 50000);
    this.element.querySelector('output').textContent = `${this.rotation}°`;
    this.draw();
    if (notify) this.onChange({ width: this.width, height: this.height, rotation: this.rotation, mapping:this.mapping, valid: this.valid });
  }
  draw() {
    const context = this.canvas.getContext('2d');
    context.clearRect(0, 0, 600, 360);
    const ready = !!this.image?.complete && this.image.naturalWidth > 0 && this.valid;
    this.element.querySelector('.texture-size-preview > span').hidden = ready;
    if (!ready) return;
    if(this.mapping==='stretch'){
      const quarter=this.rotation%180!==0;context.save();context.translate(300,180);context.rotate(-this.rotation*Math.PI/180);
      context.drawImage(this.image,quarter?-180:-300,quarter?-300:-180,quarter?360:600,quarter?600:360);context.restore();return;
    }
    const pattern = context.createPattern(this.image, 'repeat');
    pattern.setTransform(new DOMMatrix().rotate(-this.rotation).scale(this.width * .6 / this.image.naturalWidth, this.height * .6 / this.image.naturalHeight));
    context.fillStyle = pattern; context.fillRect(0, 0, 600, 360);
  }
  dispose() { if (this.image) this.image.onload = this.image.onerror = null; }
}
