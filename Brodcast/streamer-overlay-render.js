const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const safeColor = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value || '') ? value : fallback;

export function renderStreamerOverlay(root, config = {}) {
  const palette = config.palette || {};
  const scene = config.scenes?.[config.activeScene] || config.scenes?.starting || {};
  const widgets = Array.isArray(config.widgets) ? config.widgets : [];
  const countdown = config.countdown || { minutes: 5, seconds: 0, enabled: true };
  const countdownValue = Math.max(0, Number(countdown.minutes) || 0) * 60 + Math.max(0, Math.min(59, Number(countdown.seconds) || 0));
  const countdownText = `${String(Math.floor(countdownValue / 60)).padStart(2, '0')}:${String(countdownValue % 60).padStart(2, '0')}`;
  if (config.activeScene === 'smiHud') {
    const hud = scene;
    const x = Math.max(0, Math.min(90, Number(hud.cameraX) || 0));
    const y = Math.max(0, Math.min(90, Number(hud.cameraY) || 0));
    const width = Math.max(8, Math.min(70, Number(hud.cameraWidth) || 24));
    const height = Math.max(8, Math.min(70, Number(hud.cameraHeight) || 30));
    const boost = Math.max(0, Math.min(100, Number(hud.boostValue) || 0));
    root.innerHTML = `<div class="streamer-canvas streamer-hud-canvas" data-scene="smiHud" style="--s-accent:${safeColor(palette.accent, '#f31830')};--s-text:${safeColor(palette.text, '#f5f5f6')};--s-panel:${safeColor(palette.panel, '#09090b')};--hud-camera-x:${x}%;--hud-camera-y:${y}%;--hud-camera-width:${width}%;--hud-camera-height:${height}%;--hud-boost:${boost}%">
      ${hud.cameraEnabled !== false ? '<div class="smi-webcam-frame"></div>' : ''}
      ${hud.nameplateEnabled !== false ? `<div class="smi-nameplate"><img src="assets/holofyrn-logo.webp" alt="HoloFyrn"><div><small>${escapeHtml(hud.nameplateText || 'HOLOFYRN STREAMER')}</small><strong>${escapeHtml(hud.streamerName || 'Streamer neve')}</strong></div></div>` : ''}
      ${hud.boostEnabled !== false ? `<div class="smi-boost-gauge">${hud.boostLogoEnabled !== false ? '<img src="assets/holofyrn-logo.webp" alt="HoloFyrn">' : ''}<strong>${boost}</strong><small>${escapeHtml(hud.boostLabel || 'BOOST')}</small><i></i></div>` : ''}
      ${hud.sponsorsEnabled !== false && (hud.faqzyEnabled !== false || hud.eightySixEnabled !== false) ? `<div class="smi-sponsors${hud.sponsorAnimation !== false ? ' is-animated' : ''}">${hud.faqzyEnabled !== false ? '<div class="smi-sponsor-logo"><img src="../assets/Faqzy-Logo.png" alt="Faqzy"></div>' : ''}${hud.eightySixEnabled !== false ? '<div class="smi-sponsor-logo"><img src="../assets/86-esport.webp" alt="86"></div>' : ''}</div>` : ''}
    </div>`;
    return;
  }
  root.innerHTML = `<div class="streamer-canvas" data-scene="${escapeHtml(config.activeScene || 'starting')}" style="--s-accent:${safeColor(palette.accent, '#f31830')};--s-text:${safeColor(palette.text, '#f5f5f6')};--s-panel:${safeColor(palette.panel, '#09090b')};--s-bg:${safeColor(palette.background, '#050506')}">
    <div class="streamer-art"></div>
    ${config.activeScene === 'starting' ? '<div class="streamer-angular-shards" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' : ''}
    ${scene.showTitle === false ? '' : `<div class="streamer-brand${config.activeScene === 'starting' && scene.animateTitle !== false ? ' is-animated' : ''}">${scene.eyebrow ? `<small>${escapeHtml(scene.eyebrow)}</small>` : ''}<strong>${escapeHtml(scene.title || '')}<em>${escapeHtml(scene.highlight || '')}</em></strong><p>${escapeHtml(scene.subtitle || '')}</p></div>`}
    ${config.showFrame === false || config.activeScene === 'starting' ? '' : '<div class="streamer-frame"></div>'}
    ${config.showDragon === false ? '' : '<img class="streamer-dragon" src="assets/streamer-dragon.png" alt="HoloFyrn vörös szemű sárkányembléma">'}
    ${config.showSponsorWordmark === false ? '' : `<div class="streamer-sponsor-wordmark"><span>${escapeHtml(config.sponsorLabel || 'HOLOFYRN')}</span><small>SUPPORTED BY</small></div>`}
    ${config.activeScene === 'starting' && countdown.enabled ? `<div class="streamer-countdown" data-countdown data-seconds="${countdownValue}">${countdownText}</div>` : ''}
    ${config.showWidgets === false ? '' : `<div class="streamer-bottom-events">${widgets.filter(item => item.enabled).map(item => `<div class="streamer-bottom-chip" style="--item-color:${safeColor(item.color, safeColor(palette.accent, '#f31830'))}"><b>${escapeHtml(item.icon || '•')}</b>${escapeHtml(item.label || '')}</div>`).join('')}</div>`}
    ${config.showLiveBar === false ? '' : `<div class="streamer-livebar"><span><i></i>${escapeHtml(config.liveLabel || 'LIVE')}</span><span>◷ &nbsp;00:00</span><span>♟ &nbsp;0 ${escapeHtml(config.viewerLabel || 'VIEWERS')}</span></div>`}
  </div>`;
}
