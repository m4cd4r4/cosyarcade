// Pebble Isle - the words of the story on screen, and hearing them (docs/village/STORY-PLAN.md "Reading"). The lines are data
// (story/ch3.js `lines`), chosen for the child's level by storysim.js linesFor; storygame.js opens this at each moment of a show.
//   The words wait for the child: nothing here is timed, counted or marked. The hand button, Space or the pad's A goes on.
//   A tap on a word says it and lights it up; a second tap on it, or the ear button, reads the whole line. Left and right step along
//   the words, up or down reads the line (keys and pad). After a quiet while the line is read once by itself (SPEECH.help).
//   While the words are up nothing else on the screen can be tapped, but Home and the hand.
//   Without a voice on the device (or with sound off) a tap still lights the word, and the ear button is not there.
import { voiceOn } from '../../shared/voice.js';
import { isMuted, duck } from '../../shared/sound/index.js';
import { volumeGain } from '../../shared/sound/mix.js';
import { level as sliderAt, KEYS, ICONS } from '../../shared/volume.js';

export const SPEECH = {
  help: { listen: 300, sound: 10000, read: 8000, story: 15000 },   // ms before the line is read by itself
  guard: 500,                                                      // a press this soon after the words come was meant for what came before
  rate: { word: 0.75, line: 0.85 },
  lit: 700,                                                        // how long a word stays lit when there is no voice to end it
};
const strip = (w) => w.replace(/[^\p{L}\p{N}']/gu, '');

// The device's own voice, only one that works without the internet: nothing a child reads is sent anywhere. Australian first.
export function pickVoice(list) {
  const own = list.filter((v) => v.localService && /^en\b/i.test(v.lang.replace('_', '-')));
  return ['en-au', 'en-nz', 'en-gb', 'en-ie'].map((l) => own.find((v) => v.lang.replace('_', '-').toLowerCase() === l)).find(Boolean) || own[0] || null;
}
// quiet (tests): nothing sounds, and a line "ends" after about the time it would take.
export function makeTeller({ quiet = false } = {}) {
  const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis, said = [];
  let turn = 0, held = false, timer = 0;
  const voice = () => (synth ? pickVoice(synth.getVoices()) : null);
  voice();                                                          // the first call starts the list loading
  const hold = (on) => { if (on !== held) { held = on; duck(on); } };
  const able = () => (quiet || !!voice()) && voiceOn() && !isMuted();
  function stop() { turn++; clearTimeout(timer); if (held && !quiet) synth.cancel(); hold(false); }
  function tell(text, { rate = SPEECH.rate.line, onAt = null, onEnd = null } = {}) {
    stop(); if (!able()) return false;
    const mine = turn, end = () => { if (mine !== turn) return; turn++; hold(false); onEnd?.(); };
    said.push(text);
    if (quiet) { timer = setTimeout(end, 200 + text.length * 25); return true; }
    const u = new SpeechSynthesisUtterance(text), v = voice();
    Object.assign(u, { voice: v, lang: v.lang, rate, volume: volumeGain(sliderAt(localStorage, KEYS.effects)), onend: end, onerror: end });
    u.onboundary = (e) => { if (mine === turn && (!e.name || e.name === 'word')) onAt?.(e.charIndex); };
    hold(true); synth.speak(u); return true;
  }
  return { tell, stop, able, said };
}

// open({ lines, level, pic, who }) shows them; false = nothing is said here at this level. onRead: the whole line is being read out.
export function makeSpeech({ teller, unlock = () => {}, onRead = () => {} }) {
  const el = document.createElement('div'), face = document.createElement('i'), text = document.createElement('div'), ear = document.createElement('button');
  el.className = 'speech'; el.hidden = true; face.className = 'who'; text.className = 'lines';
  ear.type = 'button'; ear.className = 'ear'; ear.tabIndex = -1; ear.setAttribute('aria-label', 'Hear it'); ear.innerHTML = ICONS.speaker;
  el.append(face, text, ear); document.body.append(el);
  let words = [], at = -1, last = -1, up = 0, still = 0, helped = false, now = null, full = '', litFor = 0;
  const light = (i) => { litFor = 0; words.forEach((w, n) => w.b.classList.toggle('on', n === i)); };
  function read(own = false) {
    helped = true; last = -1; light(-1); if (!own) unlock();
    if (teller.tell(full, { onAt: (c) => light(words.findLastIndex((w) => w.from <= c)), onEnd: () => light(-1) })) onRead();
  }
  function tap(i) {
    unlock(); still = 0; at = i; words.forEach((w, n) => w.b.classList.toggle('at', n === i));
    if (i === last) { read(); return; }
    last = i; light(i);
    if (!teller.tell(strip(words[i].t), { rate: SPEECH.rate.word, onEnd: () => light(-1) })) litFor = SPEECH.lit;
  }
  function close() { if (el.hidden) return; teller.stop(); el.hidden = true; now = null; document.body.classList.remove('telling'); }
  function open({ lines, level, pic, who }) {
    close(); if (!lines.length) return false;
    full = lines.join(' '); words = []; let from = 0;
    text.replaceChildren(...lines.map((l) => {
      const p = document.createElement('p');
      l.split(' ').forEach((t, n) => {
        const b = document.createElement('button'), i = words.length;
        b.type = 'button'; b.className = 'w'; b.tabIndex = -1; b.textContent = t; b.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(i); });
        words.push({ b, t, from }); from += t.length + 1; if (n) p.append(' '); p.append(b);
      });
      return p;
    }));
    if (pic && pic[0] === '<') face.innerHTML = pic; else face.textContent = pic; face.hidden = !pic; el.dataset.level = level; el.dataset.who = who;
    at = last = -1; up = still = 0; helped = false; now = { lines, level };
    ear.hidden = !teller.able(); el.hidden = false; document.body.classList.add('telling');
    return true;
  }
  const api = {
    open, close, read: () => read(), tap,
    get isOpen() { return !el.hidden; },
    goOn() { if (el.hidden || up < SPEECH.guard) return false; close(); return true; },
    move(d) { const to = at < 0 ? (d > 0 ? 0 : words.length - 1) : at + d; if (words[to]) tap(to); },
    step(ms) {
      if (el.hidden) return;
      up += ms; still += ms; if (litFor > 0 && (litFor -= ms) <= 0) light(-1);
      if (!helped && still >= SPEECH.help[now.level]) read(true);
    },
    get test() { return el.hidden ? null : { ...now, at, lit: words.findIndex((w) => w.b.classList.contains('on')), ear: !ear.hidden }; },
  };
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); unlock(); });      // a tap that misses a word does not go on
  ear.addEventListener('pointerdown', (e) => { e.preventDefault(); read(); });
  const STEP = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: 0, KeyW: 0, ArrowDown: 0, KeyS: 0 };
  window.addEventListener('keydown', (e) => {
    const d = STEP[e.code]; if (el.hidden || d === undefined) return;
    e.preventDefault(); e.stopPropagation(); if (!e.repeat) { if (d) api.move(d); else read(); }
  }, { capture: true });
  return api;
}
