const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const safeColor = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value || '') ? value : fallback;

export function renderStreamerOverlay(root, config = {}) {
  const palette = config.palette || {};
  const scene = config.scenes?.[config.activeScene] || config.scenes?.starting || {};
  const widgets = Array.isArray(config.widgets) ? config.widgets : [];
  const countdown = config.countdown || { minutes: 5, seconds: 0, enabled: true };
  const countdownValue = Math.max(0, Number(countdown.minutes) || 0) * 60 + Math.max(0, Math.min(59, Number(countdown.seconds) || 0));
  const countdownText = `${String(Math.floor(countdownValue / 60)).padStart(2, '0')}:${String(countdownValue % 60).padStart(2, '0')}`;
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
