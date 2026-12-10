// Sound for the whole device (not per child): one Sound button, top right on home and every game, in the shared top bar
// (shared/world.js). A tap opens its menu (shared/volume.js): Mute, Sound Effects (slider) and Music (slider). A game's
// own effects follow mute through onChange; the voice follows it too.
// The pure part (isMuted, setMuted, toggle) has no DOM, so node --test can prove it.

import { KEYS, level, attachSoundMenu, ICONS } from './volume.js';
import { isOn as musicIsOn, setOn as musicSetOn } from './music-toggle.js';

export const KEY = 'ltw.mute';

export function isMuted(storage) {
  try { return !!storage && storage.getItem(KEY) === '1'; } catch (_) { return false; }
}
export function setMuted(m, storage) {
  try { storage.setItem(KEY, m ? '1' : '0'); return true; } catch (_) { return false; }
}
// Upgrade: a game that kept its own mute (Sky Hop's save) hands it over once, while the device has no choice yet.
export function adopt(oldMuted, storage) {
  try { if (oldMuted && storage.getItem(KEY) === null) setMuted(true, storage); } catch (_) { /* ignore */ }
}
export function toggle(storage) {
  const m = !isMuted(storage);
  setMuted(m, storage);
  return m;
}

const CSS = '.ltw-mute{display:flex;align-items:center;justify-content:center;padding:0}.ltw-mute svg{width:34px;height:34px}'
  + '.ltw-mute:not(.sound-off) .ltw-slash{display:none}.ltw-mute.sound-off .ltw-waves{opacity:.25}';

// The Sound button (its look is the caller's class; the icon's states are styled here). It shows a slash while the
// device is muted. Each callback runs once now, so a game starts in step with the device, and again on every change:
//   onChange(muted); onEffects(p) the Sound Effects slider; onMusicOn(on) music on or off; onMusic(p) the Music slider.
export function muteButton({ storage, onChange = () => {}, onEffects = () => {}, onMusicOn = () => {}, onMusic = () => {}, className = 'ltw-btn ltw-mute' } = {}) {
  if (!document.getElementById('ltw-mute-css')) {
    const st = document.createElement('style');
    st.id = 'ltw-mute-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.innerHTML = ICONS.speaker;
  b.setAttribute('aria-label', 'Sound');
  const sync = () => { const m = isMuted(storage); b.classList.toggle('sound-off', m); return m; };
  attachSoundMenu({
    button: b, storage,
    isMuted: () => isMuted(storage),
    setMuted: (m) => { setMuted(m, storage); onChange(sync()); },
    isMusicOn: () => musicIsOn(storage),
    setMusicOn: (on) => { musicSetOn(on, storage); onMusicOn(on); },
    onEffects, onMusic, repaint: sync,
  });
  onChange(sync());
  onEffects(level(storage, KEYS.effects));
  onMusicOn(musicIsOn(storage));
  onMusic(level(storage, KEYS.music));
  return b;
}
