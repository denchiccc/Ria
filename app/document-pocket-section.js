import {documentMessage} from './document-locale.js';
export function drawPocketSection(book, section, rect, mm) {
  const {axis, position, breadth, thickness, z, openings} = section;
  const {x, y, w, h} = rect, font = 7.5;
  const scale = Math.min((w - 80) / breadth, (h - 48) / thickness);
  const left = x + (w - breadth * scale) / 2, bottom = y + h - 13;
  const px = u => left + u * scale, py = v => bottom - v * scale;
  const line = (x1, y1, x2, y2, width = .3) => book.line(x1, y1, x2, y2, '#222222', width);
  const tick = (x, y) => line(x-2, y+2, x+2, y-2);
  book.text(documentMessage`Разрез А–А · ${axis === 0 ? 'X' : 'Y'} = ${mm(position)} мм · ${section.label}`,
    x + 3, y + 8, 8, true);
  book.text(documentMessage`По горизонтали +${axis === 0 ? 'Y' : 'X'}, пласть A сверху`, x + 3, y + 19, 6.5);
  for (const [[u1,v1],[u2,v2]] of section.segments) line(px(u1), py(v1), px(u2), py(v2), .7);
  const dimensions = [], rail = bottom + 8;
  const breaks = [...new Set([0, ...openings.flat(), breadth])].sort((a,b) => a-b);
  for (let i = 1; i < breaks.length; i++) {
    const a = breaks[i-1], b = breaks[i], text = mm(b - a);
    if (b - a <= .025) continue;
    dimensions.push(b-a);
    line(px(a), rail, px(b), rail);
    for (const u of [a,b]) { line(px(u), bottom+1, px(u), rail+2); tick(px(u),rail); }
    if ((b-a)*scale >= (text.length+1)*font*.57) book.text(text, (px(a)+px(b))/2-text.length*font*.27, rail-2, font);
  }
  const vertical = (u, low, high, right) => {
    const railX = px(u) + (right ? 9 : -9);
    line(railX,py(low),railX,py(high));
    for (const v of [low,high]) { line(px(u),py(v),railX+(right?2:-2),py(v)); tick(railX,py(v)); }
    const text = mm(high-low);
    book.text(text, railX+(right?3:-3-text.length*font*.55), (py(low)+py(high))/2+font*.34, font);
  };
  vertical(0,0,thickness,false);
  vertical(breadth,z[0],z[1],true);
  book.text(documentMessage`Ширина ${mm(breadth)} мм · цепочка ${dimensions.map(mm).join(' + ')} мм · глубина выемки ${mm(z[1]-z[0])} мм`,
    x + 3, y + 30, font);
  if(book.current)(book.current.pocketSections ??= []).push({axis,position,breadth,thickness,depth:z[1]-z[0],openings});
}
