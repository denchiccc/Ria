export const METRIKA_ID = 112754026;
export const ANALYTICS_CHOICE_KEY = 'mebelview.analytics.v1';
export const ANALYTICS_CHOICE_VERSION = '2026-09-18';
export const ANALYTICS_CHOICE_DAYS = 180;
export const ANALYTICS_PAGES = Object.freeze([
  '/', '/guide.html', '/demo.html', '/b3d-online.html', '/model-dlya-klienta.html',
  '/chertezhi-bazis.html', '/mebel-v-ar.html', '/kp-i-smeta.html', '/b3d-na-telefone.html',
  '/oshibki-zagruzki-b3d.html', '/tekstury-bazis.html', '/animaciya-bazis.html',
  '/qr-kod-detali-bazis.html', '/proekt-dlya-sborschika.html', '/komplektuyushchie-mebeli.html',
  '/obnovlenie-modeli-bazis.html', '/soglasovanie-shkafa-3d.html',
  '/mebel-ozon-wildberries-3d-ar.html',
  '/3d-model-mebeli-na-sait.html',
  '/raskroy-ldsp/',
  '/raskroy-ldsp/index.html',
  '/pro100-online.html',
  '/pro100-v-bazis.html',
]);
// The SDK can read location.href, not just the sanitised "url" passed to init.
const campaignTags = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
function campaignLabel(value) {
  if (!value || value.length > 80 || !/[a-zа-яё]/i.test(value) || !/^[a-zа-яё0-9]+(?:[-_][a-zа-яё0-9]+)*$/i.test(value)) return false;
  const words = value.split(/[-_]/);
  return words.every(word => word.length <= 20) && !/\d{5}|[a-f\d]{8}(?:-|$)/i.test(value) &&
    !/(?:^|[-_])(?:token|secret|password|phone|user|uid|order|checkout|session|account|login)(?:[-_]|$)/i.test(value);
}
function publicQuery(url) {
  const seen = new Set();
  for (const [key,value] of url.searchParams) {
    if (!campaignTags.includes(key) || !campaignLabel(value) || seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}
export function analyticsPage(url, publicAnchors = []) {
  return ANALYTICS_PAGES.includes(url.pathname) && !url.username && !url.password && publicQuery(url) &&
    (!url.hash || publicAnchors.includes(url.hash));
}
export function publicReferrer(input, origin) {
  if (!input) return true;
  try {
    const url = new URL(input);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.hash) return false;
    if (url.origin !== origin) return url.pathname === '/' && !url.search;
    return analyticsPage(url) || (!url.search && ['/legal.html','/terms.html','/privacy.html','/consent.html','/cookies.html'].includes(url.pathname));
  } catch { return false; }
}
export function analyticsPreference(raw, now = Date.now()) {
  try {
    const value = JSON.parse(raw);
    return value.version === ANALYTICS_CHOICE_VERSION && ['accepted', 'declined'].includes(value.choice) &&
      Number.isFinite(value.at) && value.at <= now && now - value.at < ANALYTICS_CHOICE_DAYS * 86400000 ? value : null;
  } catch { return null; }
}
export function analyticsChoice(raw, now = Date.now()) {
  return analyticsPreference(raw, now)?.choice ?? null;
}
export function analyticsUrl(input) {
  const url = new URL(input);
  const result = new URL(url.pathname, url.origin);
  for (const key of campaignTags) {
    const value = url.searchParams.get(key);
    if (campaignLabel(value)) result.searchParams.set(key, value);
  }
  return result.href;
}
export function analyticsReferrer(input) {
  try { const url = new URL(input); return /^https?:$/.test(url.protocol) ? url.origin + '/' : ''; }
  catch { return ''; }
}
