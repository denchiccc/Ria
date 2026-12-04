import './presence.js';
import {METRIKA_ID, ANALYTICS_CHOICE_KEY, ANALYTICS_CHOICE_VERSION, ANALYTICS_CHOICE_DAYS, analyticsPage, analyticsPreference, analyticsUrl, analyticsReferrer, publicReferrer} from './analytics-policy.js';

// This module is never included in the application, estimates or private models.
const pageUrl = new URL(location.href);
const publicAnchors = [...document.querySelectorAll('a[href^="#"]')].map(link=>link.getAttribute('href')).filter(hash=>document.getElementById(hash.slice(1)));
const trackable = () => analyticsPage(new URL(location.href), publicAnchors) && publicReferrer(document.referrer, location.origin);
const preferencesPage = pageUrl.pathname === '/cookies.html';
const production = location.origin === 'https://mebelview.ru';
const privacySignal = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
const readPreference = fallback => { try { return analyticsPreference(localStorage.getItem(ANALYTICS_CHOICE_KEY)); } catch { return fallback; } };
let preference = readPreference(null), generation = 0, started = false, loading = false, expiryTimer;
const expiresAt = () => (preference?.at ?? 0) + ANALYTICS_CHOICE_DAYS * 86400000;
const permitted = () => production && trackable() && !privacySignal() && preference?.choice === 'accepted' && Date.now() < expiresAt();
let banner, preferences, status;

function stop(clearIdentifiers) {
  generation++; loading = false;
  if (started && typeof window.ym === 'function') window.ym(METRIKA_ID, 'destruct');
  started = false;
  const tag = document.getElementById('mebel-metrika-tag');
  if (tag) { tag.onload = null; tag.onerror = null; tag.remove(); }
  if (!clearIdentifiers) return;
  // Remove first-party Metrika cookies we can access. Third-party cookies remain
  // under the browser/Yandex controls described in cookies.html.
  try {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (!/^_ym_[a-z0-9_]+$/i.test(name) && name !== 'gdpr') continue;
      for (const domain of ['', '; Domain=' + location.hostname])
        document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax' + domain + (location.protocol === 'https:' ? '; Secure' : '');
    }
  } catch { /* Cookie storage can be blocked independently of Web Storage. */ }
  for (const storageName of ['localStorage','sessionStorage']) {
    try {
      const storage = window[storageName];
      for (const key of Object.keys(storage)) {
        if (key.startsWith('_ym_') || key.startsWith('_ym' + METRIKA_ID + '_') ||
            key.startsWith('ytm_tf_' + METRIKA_ID + '_') || key.startsWith('ytm_tag_' + METRIKA_ID + '_') ||
            (storageName === 'localStorage' && key === 'zz')) storage.removeItem(key);
      }
    } catch { /* Browser settings may prevent access to Web Storage. */ }
  }
}
async function start() {
  if (!permitted() || started || loading) return;
  loading = true; const current = ++generation;
  try {
    // Do not count the signed-in owner's checks. Failure cannot block the page.
    const response = await fetch('/api/session', {cache:'no-store', signal:AbortSignal.timeout(5000)});
    if (!response.ok || (await response.json()).user?.isAdmin) { if (current === generation) loading = false; return; }
    if (current !== generation) return;
    if (!permitted()) { sync(); return; }
    const queue = window.ym || function () { (queue.a = queue.a || []).push(arguments); };
    window.ym = queue; queue.l ||= Date.now();
    const tag = document.createElement('script'); tag.id = 'mebel-metrika-tag'; tag.async = true;
    tag.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + METRIKA_ID;
    tag.onload = () => {
      if (current !== generation) return;
      if (!permitted()) { sync(); return; }
      loading = false; started = true;
      window.ym(METRIKA_ID, 'init', {
        ssr:true, webvisor:true, clickmap:true, ecommerce:'dataLayer', accurateTrackBounce:true,
        trackLinks:true, trackHash:false, url:analyticsUrl(location.href), referrer:analyticsReferrer(document.referrer),
      });
    };
    tag.onerror = () => { loading = false; tag.remove(); };
    document.head.append(tag);
  } catch { if (current === generation) loading = false; }
}
function renderChoice() {
  if (banner) banner.hidden = Boolean(preference) || privacySignal() || !trackable();
  if (status) status.textContent = privacySignal() ? 'Метрика отключена: браузер передаёт запрет отслеживания.' :
    preference?.choice === 'accepted' ? 'Вы разрешили Метрику на открытых информационных страницах.' :
    preference?.choice === 'declined' ? 'Метрика отключена. Основные функции сайта доступны.' : 'Метрика отключена, пока вы не сделаете выбор.';
}
function sync() {
  clearTimeout(expiryTimer);
  if (preference && expiresAt() <= Date.now()) preference = null;
  if (preference) expiryTimer = setTimeout(refresh, Math.min(expiresAt() - Date.now(), 2_147_483_647));
  if (permitted()) start(); else stop(preference?.choice !== 'accepted' || privacySignal());
  renderChoice();
}
function refresh() {
  preference = readPreference(preference);
  sync();
}
function choose(value) {
  preference = {choice:value, at:Date.now(), version:ANALYTICS_CHOICE_VERSION};
  try { localStorage.setItem(ANALYTICS_CHOICE_KEY, JSON.stringify(preference)); } catch { /* Session-only choice if storage is unavailable. */ }
  sync();
}
function buttons(parent) {
  const actions = document.createElement('div'); actions.className = 'analytics-actions';
  for (const [value, text] of [['accepted', 'Разрешить Метрику'], ['declined', 'Без аналитики']]) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = text;
    button.disabled = value === 'accepted' && privacySignal();
    button.addEventListener('click', () => choose(value)); actions.append(button);
  }
  parent.append(actions);
}
if (trackable() || preferencesPage) {
  if (preferencesPage) {
    preferences = document.createElement('section'); preferences.className = 'analytics-preferences'; preferences.id = 'analytics-preferences';
    preferences.innerHTML = '<h2>Выбор аналитики</h2><p>Разрешение добровольное и не связано с регистрацией. Его можно изменить здесь в любой момент.</p>';
    status = document.createElement('p'); status.setAttribute('role', 'status'); preferences.append(status); buttons(preferences);
    document.querySelector('.legal-shell article').prepend(preferences);
  } else {
    banner = document.createElement('section'); banner.className = 'analytics-banner ym-hide-content'; banner.setAttribute('aria-label', 'Cookie и аналитика');
    banner.innerHTML = '<p>С вашего разрешения Яндекс Метрика использует cookie, считает посещения, а Вебвизор записывает действия на открытых страницах. <a href="/cookies.html#analytics-preferences">Подробнее и настройки</a></p>';
    buttons(banner); document.body.append(banner);
    const footer = document.querySelector('footer');
    if (footer && !footer.querySelector('a[href*="cookies.html"]')) {
      const link = document.createElement('a'); link.href = '/cookies.html#analytics-preferences'; link.className = 'analytics-settings-link'; link.textContent = 'Настройки cookies'; footer.append(link);
    }
  }
  sync();
  window.addEventListener('storage', event => { if (event.key === ANALYTICS_CHOICE_KEY || event.key === null) refresh(); });
  window.addEventListener('hashchange', sync);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
}
