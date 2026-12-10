// Voice layer for Cosy Arcade (wave 4). Every spoken line is a clip id from
// audio/voice/lines.json (spec: docs/VOICE-SCRIPT.md). Until the clips are rendered
// (`"rendered": false` in the manifest) this layer plays NOTHING and makes no network request for
// clips: it only records what it would have said, so the hooks can be tested with silent bots.
//
// One channel. A new line cuts a line of lower priority and is dropped if a line of equal or
// higher priority is playing. `queue: true` waits its turn instead (used for the lines that follow
// a game's own line: stars, sticker, lock). In silent mode nothing ever "plays", so nothing is
// ever busy: every accepted line is logged in call order.
//
// Muted = nothing happens: not played, not logged, and it never holds the channel. A game's sound
// button calls setSfxMuted(); the grown-ups' panel "Voice" row sets the profile-independent
// setting (localStorage `ltw.voice`, 'off' or absent).
//
// Names: the voice never speaks a name a parent typed, and never a renamed
// character. Lines that name a child use the generic `.other` clip. The one exception is a private
// voice pack: a gitignored folder (audio/voice/private/) holding clips a family recorded for their own
// names. Its lines.json lists `names` (lowercase name -> variant) and is fetched only after the page
// was opened once as index.html?pack=private. Without the pack nothing is requested.
//
// Tests read `window.__voice` (only with ?test=1): { log, dropped, clear() }.

import { dayOf } from './clock.js';
import * as profiles from './profiles.js';
import { CAT_IDS, catFor } from './cats.js';
import { duck as soundDuck } from './sound/index.js';
import { volumeGain } from './sound/mix.js';

export const PRIORITY = { MENU: 1, EVENT: 2, COUNT: 3, TOP: 4 };
export const SETTING_KEY = 'ltw.voice';       // 'off' = voice off, anything else = on
export const DAYS_KEY = 'ltw.voice.days';     // { "<capKey>": "YYYY-MM-DD" } for daily lines
export const QUEUE_MAX = 6;
export const QUEUE_LIFE_MS = 10000;           // a queued line older than this is skipped

export const COLOUR_NAMES = ['pink', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple'];
// Clips that have a singular twin ("1 minute", "1 coin"): the suffix id + '.1'.
export const SINGULAR = new Set(['hub.time.post', 'k.coins.post', 'r.coins.post']);

// id -> { prio, cap }. cap: milliseconds between repeats, 'once' (per page), 'daily' (per child per
// calendar day, stored), or 0. First matching rule wins.
const RULES = [
  [/^(clock\.warn|clock\.last)$/, { prio: 4, cap: 'once' }],
  [/^(clock|lock)\./, { prio: 4, cap: 0 }],
  [/^pause\.on$/, { prio: 4, cap: 10000 }],
  [/^count\./, { prio: 3, cap: 0 }],
  [/^hub\.time/, { prio: 2, cap: 'daily', group: 'hub.time' }],
  [/^hub\.pick$/, { prio: 2, cap: 60000 }],
  [/^game\./, { prio: 1, cap: 3000 }],
  [/^btn\.key$/, { prio: 1, cap: 10000 }],
  [/^btn\./, { prio: 1, cap: 3000 }],
  [/^cat\./, { prio: 2, cap: 2000 }],
  [/^shelf\.notyet$/, { prio: 2, cap: 5000 }],
  [/^sticker\.new$/, { prio: 2, cap: 0 }],
  [/^sticker\./, { prio: 2, cap: 2000 }],
  [/^sh\.(hero|lvl)\./, { prio: 1, cap: 3000 }],
  [/^sh\.hurt$/, { prio: 2, cap: 5000 }],
  [/^sh\.fall$/, { prio: 2, cap: 3000 }],
  [/^k\.track\./, { prio: 1, cap: 3000 }],
  [/^k\.ready$/, { prio: 1, cap: 5000 }],
  [/^k\.fall$/, { prio: 2, cap: 4000 }],
  [/^r\.ramp\./, { prio: 1, cap: 3000 }],
  [/^r\.whoops$/, { prio: 2, cap: 3000 }],
  [/^v\.full$/, { prio: 2, cap: 30000 }],
  [/^v\.(hello|tree)$/, { prio: 2, cap: 'once' }],
  [/^v\.(plant|water|grown)\.\d$/, { prio: 2, cap: 'once', byBase: true }],
  [/^v\.harvest\.\d$/, { prio: 2, cap: 5000, byBase: true }],
  [/^v\.horse\.(meet|hi)$/, { prio: 2, cap: 'once' }],
  [/^v\.(sail|horse\.(feed|water|brush|wash|muck|ride))$/, { prio: 2, cap: 5000 }],
  [/^v\.critter\.hello$/, { prio: 2, cap: 'once' }],                   // Critter Village (phase 5): a resident's request, once a visit
  [/^v\.critter\.thanks$/, { prio: 2, cap: 5000 }],                    // an errand handed in
  [/^v\.critter\.movein$/, { prio: 2, cap: 5000 }],                    // a full friendship meter: the next critter moves in
  [/^v\.stall$/, { prio: 2, cap: 'once' }],
  [/^v\.games\.(pairs|sort|pattern)$/, { prio: 2, cap: 'once' }],                 // Games Isle (phase 6): a game's board opens, once a visit
  [/^v\.fish$/, { prio: 2, cap: 'once' }],                                       // Games Isle (phase 6): the first cast on the pier, once a visit
  [/^v\.place$/, { prio: 2, cap: 5000 }],                             // a piece of furniture placed in the house for the first time (phase 5)                           // the swap stall opens (Critter Village, phase 5): once a visit
  [/^v\.(boat|room)\.hearts$/, { prio: 2, cap: 10000 }],
  [/^v\.(house\.hi|cook\.pick)$/, { prio: 2, cap: 'once' }],
  [/^v\.(bed\.made|toys\.tidy|cook\.done|wash\.done|pj|story|lamp|bath|teeth|paws|sweep|laundry\.(wash|hang|fold))$/, { prio: 2, cap: 5000 }],
  [/^v\.(nap|jigsaw)$/, { prio: 2, cap: 5000 }],
];
// byBase: the wordings of one line (v.plant.1, .2, .3) share one cap, keyed on the id without its number.
export function metaFor(id) {
  for (const [re, m] of RULES) if (re.test(id)) { const { byBase, ...rest } = m; return { group: byBase ? id.replace(/\.\d+$/, '') : id, ...rest }; }
  return { prio: 2, cap: 0, group: id };
}

// Which voice speaks a clip: F is the World's guide, M the race announcer (Block Kart, Ramp Crash).
// Number clips carry their voice in the id ("f/num.7").
export function voiceOf(id) {
  const m = /^([fm])\//.exec(id);
  if (m) return m[1];
  return /^(k|r|count)\./.test(id) ? 'm' : 'f';
}
export const PRIVATE_DIR = 'audio/voice/private';
// privateIds: the ids the private pack holds; those clips live in its folder.
export const clipPath = (id, privateIds = null) => `${privateIds && privateIds.has(id) ? PRIVATE_DIR + '/' : 'audio/voice/'}${voiceOf(id)}/${id.replace(/^[fm]\//, '')}.mp3`;

// Which clip variant names this child: always the generic `.other`, unless a private voice pack
// (`names`: lowercase name -> variant) recorded a clip for exactly this name.
export function nameVariant(name, names = null) {
  const v = names && names[String(name || '').trim().toLowerCase()];
  return typeof v === 'string' && /^[a-z0-9-]+$/.test(v) ? v : 'other';
}

// Lines that speak a cat's own name ("Batman!", "Roxy knows the way"): id ends in a cat id.
const CAT_LINE = new RegExp('^(cat|room\\.chosen|sh\\.hero|sh\\.buddy)\\.(' + CAT_IDS.join('|') + ')$');

// 0-20 are single clips; 21-99 = tens (20, 30 ... 90) + units. Anything else has no clips.
export function numberClips(n, voice = 'f') {
  n = Math.floor(Number(n));
  if (!Number.isFinite(n) || n < 0 || n > 99) return null;
  if (n <= 20) return [`${voice}/num.${n}`];
  const tens = Math.floor(n / 10) * 10, units = n % 10;
  return units ? [`${voice}/num.${tens}`, `${voice}/num.${units}`] : [`${voice}/num.${tens}`];
}

// names(): the private pack's name map ({} without a pack). renamed(): cast ids whose name the
// current child changed; their name clips stay silent.
export function createVoice({ player = null, now = () => Date.now(), storage = null, names = () => null, renamed = () => [] } = {}) {
  const log = [], dropped = [];
  const lastAt = new Map(), onceSeen = new Set(), queue = [];
  let sfxMuted = false, current = null;

  const setting = () => { try { return !storage || storage.getItem(SETTING_KEY) !== 'off'; } catch (_) { return true; } };
  const enabled = () => !sfxMuted && setting();

  function readDays() { try { return JSON.parse(storage.getItem(DAYS_KEY) || '{}') || {}; } catch (_) { return {}; } }

  function capBlocks(meta, key) {
    if (!meta.cap) return false;
    if (meta.cap === 'once') return onceSeen.has(key);
    if (meta.cap === 'daily') return !!storage && readDays()[key] === dayOf();
    return lastAt.has(key) && now() - lastAt.get(key) < meta.cap;
  }
  function capMark(meta, key) {
    if (!meta.cap) return;
    if (meta.cap === 'once') onceSeen.add(key);
    else if (meta.cap === 'daily') { if (storage) { const d = readDays(); d[key] = dayOf(); try { storage.setItem(DAYS_KEY, JSON.stringify(d)); } catch (_) { /* ignore */ } } }
    else lastAt.set(key, now());
  }

  function start(item) {
    const me = { id: item.id, prio: item.prio, handle: null };
    current = me;
    log.push({ id: item.id, t: Math.round(now()), ...item.extra, clips: item.clips });
    const done = () => { if (current === me) { current = null; pump(); } };
    const handle = player ? player(item.clips, done) : null;
    if (!handle) { if (current === me) current = null; return; } // silent: never holds the channel
    me.handle = handle;
  }
  function pump() {
    while (!current && queue.length) {
      const it = queue.shift();
      if (now() - it.at <= QUEUE_LIFE_MS) start(it);
    }
  }
  function stopCurrent() {
    const c = current; current = null;
    try { c && c.handle && c.handle.stop && c.handle.stop(); } catch (_) { /* ignore */ }
  }

  // clips: the clip ids to play in order. Returns true when the line was accepted.
  function submit(id, clips, opts = {}, extra = {}) {
    if (!enabled()) return false;
    const cat = CAT_LINE.exec(id);
    if (cat && renamed().includes(cat[2])) { dropped.push({ id, why: 'renamed' }); return false; }
    const meta = metaFor(id);
    const key = meta.group + (opts.capKey ? ':' + opts.capKey : '');
    if (capBlocks(meta, key)) { dropped.push({ id, why: 'cap' }); return false; }
    const item = { id, clips, prio: opts.prio || meta.prio, extra, at: now() };
    if (!current) { capMark(meta, key); start(item); return true; }
    if (opts.queue) {
      if (queue.length >= QUEUE_MAX) { dropped.push({ id, why: 'queue-full' }); return false; }
      capMark(meta, key); queue.push(item); return true;
    }
    if (item.prio > current.prio) {
      stopCurrent();
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].prio < item.prio) queue.splice(i, 1);
      capMark(meta, key); start(item); pump(); return true;
    }
    dropped.push({ id, why: 'priority' });
    return false;
  }

  const api = {
    log, dropped,
    say: (id, opts) => submit(id, [id], opts),
    // "You've got" + 45 + "minutes to play.": prefixId 'x.pre', suffixId 'x.post' (singular twin 'x.post.1').
    sayNumberLine(prefixId, n, suffixId, opts) {
      const v = voiceOf(prefixId), nums = numberClips(n, v);
      if (!nums) return false;
      const suffix = Math.floor(Number(n)) === 1 && SINGULAR.has(suffixId) ? suffixId + '.1' : suffixId;
      return submit(prefixId.replace(/\.pre$/, ''), [prefixId, ...nums, suffix], opts, { n: Math.floor(Number(n)) });
    },
    // The hub's time line: n minutes, or the "lots of time" clip above 60.
    sayMinutes(n, opts) {
      if (!(n >= 1)) return false;
      return n > 60 ? api.say('hub.time.lots', opts) : api.sayNumberLine('hub.time.pre', n, 'hub.time.post', opts);
    },
    // Lines that name a child: base + '.other' (the typed name is never spoken), or the private
    // pack's variant for a name it recorded.
    sayNamed: (base, name, opts) => api.say(base + '.' + nameVariant(name, names()), opts),
    setSfxMuted(m) { sfxMuted = !!m; if (sfxMuted) { stopCurrent(); queue.length = 0; } },
    get sfxMuted() { return sfxMuted; },
    voiceOn: setting,
    setVoiceOn(on) { try { storage && (on ? storage.removeItem(SETTING_KEY) : storage.setItem(SETTING_KEY, 'off')); } catch (_) { /* ignore */ } if (!on) { stopCurrent(); queue.length = 0; } },
    stop() { stopCurrent(); queue.length = 0; },
    clear() { log.length = 0; dropped.length = 0; },
    // Menu focus: the pad focuses an element, or the mouse hovers it. Touch hover is ignored.
    bindFocus(el, id, opts) {
      el.addEventListener('focus', () => api.say(id, opts));
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') api.say(id, opts); });
    },
  };
  return api;
}

// ---------------------------------------------------------------- the page's instance
// Plays only when the manifest says the clips are rendered; until then (and in any non-browser
// context) it is silent and request-free. A line ducks the sound engine's mix while it plays.
export function browserPlayer(state, duck = soundDuck) {
  return (clips, done) => {
    if (!state.rendered || typeof Audio === 'undefined') return null;
    let i = 0, stopped = false, audio = null, ducked = true;
    const release = () => { if (ducked) { ducked = false; duck(false); } };
    duck(true);
    const next = () => {
      if (stopped) return;
      if (i >= clips.length) { release(); done(); return; }
      try {
        audio = new Audio(new URL('../' + clipPath(clips[i++], state.privateIds), import.meta.url).href);
        audio.volume = state.volume === undefined ? 1 : state.volume;   // the sound slider (setVolume below)
        state.audio = audio;
        audio.onended = next; audio.onerror = next;
        const p = audio.play();
        if (p && p.catch) p.catch(next); // autoplay blocked before the first tap: skip quietly
      } catch (_) { next(); }
    };
    next();
    return { stop() { release(); stopped = true; try { audio && audio.pause(); } catch (_) { /* ignore */ } } };
  };
}

const inBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
const state = { rendered: false, pack: false, names: null, privateIds: null, volume: 1, audio: null };
// The sound slider (shared/volume.js): the clips play through <audio>, not the sound engine, so the slider reaches them
// here, as the engine's master does for everything else. p is 0..1; it sets the playing clip and every later one.
export function setVolume(p) {
  state.volume = volumeGain(p);
  try { if (state.audio) state.audio.volume = state.volume; } catch (_) { /* ignore */ }
}
// Voice exists on this device once the clips are rendered or a private pack has loaded. Until then the grown-ups'
// panel hides its Voice switch (there is nothing to switch); `onVoiceChange` lets it redraw when one arrives.
const voiceWatchers = [];
const voiceChanged = () => voiceWatchers.forEach((fn) => { try { fn(); } catch (_) { /* ignore */ } });
export const hasVoice = () => state.rendered || state.pack;
export const onVoiceChange = (fn) => { voiceWatchers.push(fn); };
const store = (() => { try { return inBrowser ? window.localStorage : null; } catch (_) { return null; } })();
const PACK_KEY = 'ltw.voice.pack'; // 'private' once the page was opened as ?pack=private
const voice = createVoice({
  player: inBrowser ? browserPlayer(state) : null,
  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  storage: store,
  names: () => state.names,
  renamed: () => {
    const p = store ? profiles.current(store) : null;
    return p && typeof p.characterName === 'string' && p.characterName.trim() ? [catFor(p)] : [];
  },
});

if (inBrowser && typeof fetch === 'function') {
  try {
    fetch(new URL('../audio/voice/lines.json', import.meta.url))
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => { state.rendered = !!(m && m.rendered === true); if (state.rendered) voiceChanged(); })
      .catch(() => { /* no manifest: stay silent */ });
    // The private pack: only asked for after a deliberate ?pack=private, so a copy without it logs no 404.
    let wantPack = false;
    try {
      if (new URLSearchParams(location.search).get('pack') === 'private') store && store.setItem(PACK_KEY, 'private');
      wantPack = !!store && store.getItem(PACK_KEY) === 'private';
    } catch (_) { wantPack = false; }
    if (wantPack) {
      fetch(new URL('../' + PRIVATE_DIR + '/lines.json', import.meta.url))
        .then((r) => (r.ok ? r.json() : null))
        .then((m) => {
          if (!m) return;
          state.pack = true; voiceChanged();
          // The old per-child heroes apply even before any clip is rendered.
          if (store) profiles.applyCharacterDefaults(m.characterDefaults, store);
          if (m.rendered !== true || !m.names || typeof m.names !== 'object') return;
          state.names = m.names;
          state.privateIds = new Set((m.lines || []).map((l) => l.id));
        })
        .catch(() => { /* no pack: generic lines only */ });
    }
  } catch (_) { /* stay silent */ }
}

if (inBrowser && new URLSearchParams(location.search).has('test')) {
  // defineProperties, not Object.assign: assign would copy the log getters once as snapshots.
  window.__voice = Object.defineProperties({}, {
    log: { get: () => voice.log },
    dropped: { get: () => voice.dropped },
    clear: { value: () => voice.clear() },
  });
}

export const { say, sayNumberLine, sayMinutes, sayNamed, setSfxMuted, voiceOn, setVoiceOn, bindFocus, stop } = voice;
