export function embedCode(url){
  const parsed=new URL(url);
  if(!['https:','http:'].includes(parsed.protocol)||parsed.pathname!=='/embed.html'||!/^#[a-f0-9]{64}$/.test(parsed.hash)||parsed.username||parsed.password||parsed.search)throw Error('Некорректная ссылка для вставки.');
  const source=parsed.href.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
  return `<iframe src="${source}" title="3D-модель мебели — МЕБЕЛЬ VIEW" width="100%" height="600" style="border:0;border-radius:12px" loading="lazy" allow="fullscreen; xr-spatial-tracking" allowfullscreen referrerpolicy="no-referrer"></iframe>`;
}
