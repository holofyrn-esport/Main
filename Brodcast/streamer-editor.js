import { renderStreamerOverlay } from './streamer-overlay-render.js?v=5';

const STORAGE_KEY = 'holofyrnIndependentOverlay_v1';
const defaultConfig = () => ({
  palette: { accent: '#f31830', text: '#f5f5f6', panel: '#09090b', background: '#050506' },
  activeScene: 'starting',
  countdown: { enabled: true, minutes: 5, seconds: 0 },
  scenes: {
    starting: { enabled: true, eyebrow: '', title: 'STREAM STARTING', highlight: 'SOON', subtitle: 'STAY TUNED', showTitle: true, animateTitle: true },
    brb: { enabled: true, eyebrow: 'BE RIGHT', title: 'BE RIGHT', highlight: 'BACK', subtitle: 'STAY TUNED', showTitle: true },
    ending: { enabled: true, eyebrow: 'STREAM', title: 'THANKS', highlight: 'FOR WATCHING', subtitle: 'SEE YOU NEXT TIME', showTitle: true },
    smiHud: { enabled: true, eyebrow: '', title: '', highlight: '', subtitle: '', showTitle: false, streamerName: 'Streamer neve', cameraEnabled: true, cameraX: 4, cameraY: 50, cameraWidth: 24, cameraHeight: 25, nameplateEnabled: true, nameplateText: 'HOLOFYRN STREAMER', boostEnabled: true, boostValue: 75, boostLabel: 'BOOST', boostLogoEnabled: true, sponsorsEnabled: true, faqzyEnabled: true, eightySixEnabled: true, sponsorAnimation: true }
  },
  widgets: [
    { key: 'username', label: 'USERNAME', icon: '♟', enabled: true },
    { key: 'follower', label: 'FOLLOWER', icon: '♥', enabled: true },
    { key: 'subscriber', label: 'SUBSCRIBER', icon: '★', enabled: true },
    { key: 'donation', label: 'DONATION', icon: '$', enabled: true },
    { key: 'bits', label: 'BITS', icon: '◆', enabled: true },
    { key: 'gift', label: 'GIFT', icon: '✚', enabled: true }
  ],
  showFrame: true, showWidgets: true, showLiveBar: true,
  showDragon: true, showSponsorWordmark: true, sponsorLabel: 'HOLOFYRN',
  liveLabel: 'LIVE', viewerLabel: 'VIEWERS'
});

function loadConfig() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    const fallback = defaultConfig();
    if (!parsed || typeof parsed !== 'object') return fallback;
    const loaded = { ...fallback, ...parsed, palette: { ...fallback.palette, ...parsed.palette }, countdown: { ...fallback.countdown, ...parsed.countdown }, scenes: Object.fromEntries(Object.entries(fallback.scenes).map(([key, scene]) => [key, { ...scene, ...parsed.scenes?.[key] }])), widgets: fallback.widgets.map(item => ({ ...item, ...(parsed.widgets || []).find(row => row.key === item.key) })) };
    if (loaded.scenes.starting.title === 'STARTING' && ['STREAM', 'STREAM WILL BE'].includes(loaded.scenes.starting.eyebrow)) {
      loaded.scenes.starting.title = 'STREAM STARTING';
      loaded.scenes.starting.eyebrow = '';
    }
    return loaded;
  } catch { return defaultConfig(); }
}

const config = loadConfig();
const independent = document.getElementById('independent-broadcast');
if (independent) {
  independent.innerHTML = `<div class="streamer-shell">
    <header class="streamer-topbar"><a class="brand" href="#"><span class="brand-icon">H</span><span>BROADCAST <b>HUB</b></span></a><div class="broadcast-auth-user"><span id="streamer-user-label"></span><button type="button" data-broadcast-change-mode>MÓDVÁLTÁS</button><button type="button" data-broadcast-logout>KILÉPÉS</button></div></header>
    <div class="streamer-title"><p class="eyebrow">FÜGGETLEN STREAMER · HOLOFYRN OVERLAY STUDIO</p><h1>Saját stream felületed</h1><p>Állítsd össze a stream arculatát kis beállítópanelekben. A változásokat az előnézet azonnal mutatja.</p></div>
    <div class="streamer-layout"><div class="streamer-controls" aria-label="Overlay beállítások">
    <details class="streamer-panel" open><summary><i>01</i><span>ARCÜLATI SZÍNEK</span><small>STÍLUS</small></summary><div class="streamer-panel-body"><div class="streamer-color-row"><div class="streamer-field"><label for="streamer-accent">Kiemelőszín</label><input id="streamer-accent" type="color"></div><div class="streamer-field"><label for="streamer-text-color">Szövegszín</label><input id="streamer-text-color" type="color"></div><div class="streamer-field"><label for="streamer-panel-color">Panel színe</label><input id="streamer-panel-color" type="color"></div><div class="streamer-field"><label for="streamer-background-color">Háttérszín</label><input id="streamer-background-color" type="color"></div></div><p class="streamer-hint">A színek a kereten, az eseménypaneleken és a kiemelt feliratokon jelennek meg.</p></div></details>
      <details class="streamer-panel" open><summary><i>02</i><span>JELENETPANELEK</span><small>START · BRB · END</small></summary><div class="streamer-panel-body"><p class="streamer-hint">Jelöld be a használni kívánt jeleneteket, majd szerkeszd a feliratokat.</p><div id="streamer-scene-settings" class="streamer-event-settings"></div><div class="streamer-field"><label for="streamer-eyebrow">Felső felirat</label><input id="streamer-eyebrow" type="text" maxlength="32"></div><div class="streamer-field"><label for="streamer-title-text">Főcím</label><input id="streamer-title-text" type="text" maxlength="32"></div><div class="streamer-field"><label for="streamer-highlight">Kiemelt sor</label><input id="streamer-highlight" type="text" maxlength="32"></div><div class="streamer-field"><label for="streamer-subtitle">Alsó felirat</label><input id="streamer-subtitle" type="text" maxlength="48"></div><label class="streamer-check"><input id="streamer-show-title" type="checkbox"> Jelenetfeliratok megjelenítése</label><div id="streamer-animation-settings"><label class="streamer-check"><input id="streamer-animate-title" type="checkbox"> A Starting Soon felirat animálása</label></div><div id="streamer-countdown-settings"><p class="streamer-section-label">STARTING SOON VISSZASZÁMLÁLÓ</p><label class="streamer-check"><input id="streamer-countdown-enabled" type="checkbox"> Visszaszámláló megjelenítése</label><div class="streamer-color-row"><div class="streamer-field"><label for="streamer-countdown-minutes">Perc</label><input id="streamer-countdown-minutes" type="number" min="0" max="120"></div><div class="streamer-field"><label for="streamer-countdown-seconds">Másodperc</label><input id="streamer-countdown-seconds" type="number" min="0" max="59"></div></div><p class="streamer-hint">A számláló az OBS overlay megnyitásakor indul el. Ez a beállítás csak a Starting Soon jelenetre vonatkozik.</p></div></div></details>
      <details class="streamer-panel"><summary><i>03</i><span>ALSÓ SÁV ELEMEI</span><small>WIDGETEK</small></summary><div class="streamer-panel-body"><label class="streamer-check"><input id="streamer-show-widgets" type="checkbox"> Alsó widget sor</label><div id="streamer-widget-settings" class="streamer-event-settings"></div><label class="streamer-check"><input id="streamer-show-live" type="checkbox"> Élő adás, idő és nézőszám</label><div class="streamer-field"><label for="streamer-live-label">Élő jelzés szövege</label><input id="streamer-live-label" type="text" maxlength="14"></div><div class="streamer-field"><label for="streamer-viewer-label">Nézőszám felirata</label><input id="streamer-viewer-label" type="text" maxlength="16"></div></div></details>
      <details class="streamer-panel"><summary><i>04</i><span>HOLOFYRN ARCULAT</span><small>EMBLÉMA · FELIRAT</small></summary><div class="streamer-panel-body"><label class="streamer-check"><input id="streamer-show-dragon" type="checkbox"> Vörös szemű sárkányembléma</label><label class="streamer-check"><input id="streamer-show-sponsor" type="checkbox"> Támogató felirat</label><div class="streamer-field"><label for="streamer-sponsor-label">Felirat</label><input id="streamer-sponsor-label" type="text" maxlength="24"></div><label class="streamer-check"><input id="streamer-show-frame" type="checkbox"> Középső kamerakeret</label></div></details>
      <div class="streamer-actions"><button id="streamer-save" class="button button-primary" type="button">BEÁLLÍTÁSOK MENTÉSE</button><button id="streamer-copy-link" class="button button-secondary" type="button">OBS LINK MÁSOLÁSA ↗</button></div><p id="streamer-save-status" class="streamer-save-status" role="status" aria-live="polite"></p><p class="streamer-hint">Az OBS-link tartalmazza az overlay beállításait, így külön böngészőforrásként is használható.</p>
    </div><section class="streamer-preview-card"><div class="streamer-preview-head"><b>Élő előnézet</b><span>16:9 · HOLOFYRN STREAM HUD</span></div><div class="streamer-canvas-wrap"><div id="streamer-preview"></div></div><p class="streamer-section-label">JELENET ELŐNÉZET</p><div id="streamer-scene-tabs" class="streamer-actions"></div><p class="streamer-hint">A minta a HoloFyrn piros-fekete overlay stílusát követi. A kapcsolók az OBS overlayen is érvényesülnek.</p></section></div>
  </div>`;
  independent.querySelector('#streamer-scene-settings').insertAdjacentHTML('afterend', `<div id="streamer-hud-settings" class="streamer-hud-settings"><p class="streamer-section-label">SMI HUD BEÁLLÍTÁSOK</p><p class="streamer-hint">A webcam külön OBS-forrás. Tedd az overlay alá, és igazítsd az X/Y/szélesség/magasság értékekhez.</p>
    <label class="streamer-check"><input type="checkbox" data-hud-prop="cameraEnabled"> Webcam keret</label><div class="streamer-hud-grid"><label>X (%)<input type="number" min="0" max="90" data-hud-prop="cameraX"></label><label>Y (%)<input type="number" min="0" max="90" data-hud-prop="cameraY"></label><label>Szélesség (%)<input type="number" min="8" max="70" data-hud-prop="cameraWidth"></label><label>Magasság (%)<input type="number" min="8" max="70" data-hud-prop="cameraHeight"></label></div>
    <label class="streamer-check"><input type="checkbox" data-hud-prop="nameplateEnabled"> HoloFyrn névpanel</label><div class="streamer-field"><label>Streamer neve</label><input type="text" maxlength="28" data-hud-prop="streamerName"></div><div class="streamer-field"><label>Panel felirata</label><input type="text" maxlength="32" data-hud-prop="nameplateText"></div>
    <label class="streamer-check"><input type="checkbox" data-hud-prop="boostEnabled"> Egyedi boost panel</label><label class="streamer-check"><input type="checkbox" data-hud-prop="boostLogoEnabled"> HoloFyrn logó a boost panelen</label><div class="streamer-hud-grid"><label>Boost (%)<input type="number" min="0" max="100" data-hud-prop="boostValue"></label><label>Boost felirat<input type="text" maxlength="12" data-hud-prop="boostLabel"></label></div>
    <label class="streamer-check"><input type="checkbox" data-hud-prop="sponsorsEnabled"> Szponzor animáció</label><label class="streamer-check"><input type="checkbox" data-hud-prop="faqzyEnabled"> Faqzy logó</label><label class="streamer-check"><input type="checkbox" data-hud-prop="eightySixEnabled"> 86 logó</label><label class="streamer-check"><input type="checkbox" data-hud-prop="sponsorAnimation"> Belépő animáció</label>
  </div>`);
}

const $ = id => document.getElementById(id);
const escapeAttribute = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
let activeScene = config.activeScene || 'starting';
const scenes = [ ['starting', 'Starting soon'], ['brb', 'Be right back'], ['ending', 'Ending'], ['smiHud', 'SMI HUD'] ];
const persist = () => { config.activeScene = activeScene; localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); if ($('streamer-preview')) renderStreamerOverlay($('streamer-preview'), config); };
function fieldRow(item, collection) {
  return `<div class="streamer-event-setting"><label><input type="checkbox" data-collection="${collection}" data-key="${item.key}" data-prop="enabled" ${item.enabled ? 'checked' : ''}> ${item.key.toUpperCase()}</label><input type="text" aria-label="${item.key} felirat" data-collection="${collection}" data-key="${item.key}" data-prop="label" value="${escapeAttribute(item.label)}"><input type="color" aria-label="${item.key} színe" data-collection="${collection}" data-key="${item.key}" data-prop="color" value="${/^#[0-9a-f]{6}$/i.test(item.color || '') ? item.color : config.palette.accent}"></div>`;
}
function render() {
  if (!$('streamer-preview')) return;
  renderStreamerOverlay($('streamer-preview'), config);
  $('streamer-accent').value = config.palette.accent;
  $('streamer-text-color').value = config.palette.text;
  $('streamer-panel-color').value = config.palette.panel;
  $('streamer-background-color').value = config.palette.background;
  $('streamer-show-widgets').checked = config.showWidgets;
  $('streamer-show-live').checked = config.showLiveBar;
  $('streamer-show-frame').checked = config.showFrame;
  $('streamer-show-dragon').checked = config.showDragon;
  $('streamer-show-sponsor').checked = config.showSponsorWordmark;
  $('streamer-sponsor-label').value = config.sponsorLabel;
  $('streamer-live-label').value = config.liveLabel;
  $('streamer-viewer-label').value = config.viewerLabel;
  const scene = config.scenes[activeScene];
  $('streamer-eyebrow').value = scene.eyebrow;
  $('streamer-title-text').value = scene.title;
  $('streamer-highlight').value = scene.highlight;
  $('streamer-subtitle').value = scene.subtitle;
  $('streamer-show-title').checked = scene.showTitle;
  $('streamer-animation-settings').hidden = activeScene !== 'starting';
  $('streamer-animate-title').checked = scene.animateTitle !== false;
  $('streamer-countdown-settings').hidden = activeScene !== 'starting';
  $('streamer-countdown-enabled').checked = config.countdown.enabled;
  $('streamer-countdown-minutes').value = config.countdown.minutes;
  $('streamer-countdown-seconds').value = config.countdown.seconds;
  $('streamer-scene-settings').innerHTML = scenes.map(([key, label]) => `<div class="streamer-event-setting"><label><input type="checkbox" data-scene-enabled="${key}" ${config.scenes[key].enabled ? 'checked' : ''}> ${label}</label><button type="button" class="button button-secondary" data-select-scene="${key}" aria-label="${label} előnézete">Szerkeszt</button><span></span></div>`).join('');
  const hud = config.scenes.smiHud;
  $('streamer-hud-settings').hidden = activeScene !== 'smiHud';
  document.querySelectorAll('[data-hud-prop]').forEach(input => { const val = hud[input.dataset.hudProp]; input.value = val ?? ''; if (input.type === 'checkbox') input.checked = val !== false; });
  ['streamer-eyebrow','streamer-title-text','streamer-highlight','streamer-subtitle'].forEach(id => { const field = $(id)?.closest('.streamer-field'); if (field) field.hidden = activeScene === 'smiHud'; });
  $('streamer-show-title').closest('.streamer-check').hidden = activeScene === 'smiHud';
  $('streamer-widget-settings').innerHTML = config.widgets.map(item => fieldRow(item, 'widgets')).join('');
  $('streamer-scene-tabs').innerHTML = scenes.filter(([key]) => config.scenes[key].enabled).map(([key, label]) => `<button class="button ${key === activeScene ? 'button-primary' : 'button-secondary'}" type="button" data-select-scene="${key}">${label.toUpperCase()}</button>`).join('');
  const label = $('streamer-user-label');
  const user = document.getElementById('broadcast-user-label-independent');
  if (label && user) label.textContent = user.textContent;
}

document.addEventListener('input', event => {
  const target = event.target;
  if (target.matches('[data-collection]')) {
    const item = config[target.dataset.collection].find(row => row.key === target.dataset.key);
    if (item) item[target.dataset.prop] = target.type === 'checkbox' ? target.checked : target.value;
  } else if (target.id === 'streamer-accent') config.palette.accent = target.value;
  else if (target.id === 'streamer-text-color') config.palette.text = target.value;
  else if (target.id === 'streamer-panel-color') config.palette.panel = target.value;
  else if (target.id === 'streamer-background-color') config.palette.background = target.value;
  else if (target.id === 'streamer-eyebrow') config.scenes[activeScene].eyebrow = target.value;
  else if (target.id === 'streamer-title-text') config.scenes[activeScene].title = target.value;
  else if (target.id === 'streamer-highlight') config.scenes[activeScene].highlight = target.value;
  else if (target.id === 'streamer-subtitle') config.scenes[activeScene].subtitle = target.value;
  else if (target.id === 'streamer-show-title') config.scenes[activeScene].showTitle = target.checked;
  else if (target.id === 'streamer-animate-title') config.scenes[activeScene].animateTitle = target.checked;
  else if (target.id === 'streamer-countdown-enabled') config.countdown.enabled = target.checked;
  else if (target.id === 'streamer-countdown-minutes') config.countdown.minutes = Math.max(0, Math.min(120, Number(target.value) || 0));
  else if (target.id === 'streamer-countdown-seconds') config.countdown.seconds = Math.max(0, Math.min(59, Number(target.value) || 0));
  else if (target.id === 'streamer-show-widgets') config.showWidgets = target.checked;
  else if (target.id === 'streamer-show-live') config.showLiveBar = target.checked;
  else if (target.id === 'streamer-show-frame') config.showFrame = target.checked;
  else if (target.id === 'streamer-show-dragon') config.showDragon = target.checked;
  else if (target.id === 'streamer-show-sponsor') config.showSponsorWordmark = target.checked;
  else if (target.id === 'streamer-sponsor-label') config.sponsorLabel = target.value;
  else if (target.id === 'streamer-live-label') config.liveLabel = target.value;
  else if (target.id === 'streamer-viewer-label') config.viewerLabel = target.value;
  else if (target.matches('[data-hud-prop]')) { const prop = target.dataset.hudProp; config.scenes.smiHud[prop] = target.type === 'checkbox' ? target.checked : target.type === 'number' ? Math.max(Number(target.min), Math.min(Number(target.max), Number(target.value) || 0)) : target.value; }
  else return;
  persist();
});
document.addEventListener('change', event => {
  const target = event.target;
  if (target.matches('[data-scene-enabled]')) {
    config.scenes[target.dataset.sceneEnabled].enabled = target.checked;
    if (!scenes.some(([key]) => config.scenes[key].enabled)) {
      config.scenes[target.dataset.sceneEnabled].enabled = true;
      target.checked = true;
    }
    if (!target.checked && activeScene === target.dataset.sceneEnabled) activeScene = scenes.find(([key]) => config.scenes[key].enabled)?.[0] || 'starting';
  }
  else if (target.matches('[data-collection]')) {
    const item = config[target.dataset.collection].find(row => row.key === target.dataset.key);
    if (item) item[target.dataset.prop] = target.type === 'checkbox' ? target.checked : target.value;
  } else return;
  persist();
  if (target.matches('[data-scene-enabled]')) render();
});
document.addEventListener('click', event => {
  const button = event.target.closest('[data-select-scene]');
  if (!button) return;
  activeScene = button.dataset.selectScene;
  persist();
  render();
});
function overlayUrl() {
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify({ ...config, activeScene })))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  return new URL(`streamer-overlay.html?config=${encoded}`, location.href).href;
}
function saveStatus(text) { const node = $('streamer-save-status'); if (node) node.textContent = text; }
$('streamer-save')?.addEventListener('click', () => { persist(); saveStatus('A beállítások elmentve ezen az eszközön.'); });
$('streamer-copy-link')?.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(overlayUrl()); saveStatus('Az OBS overlay-link a vágólapra került.'); }
  catch { saveStatus(overlayUrl()); }
});
window.addEventListener('hub-auth-state', event => {
  const label = $('streamer-user-label');
  if (label) label.textContent = event.detail?.email || '';
});
render();
