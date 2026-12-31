// kart3d: scored drifts (docs/kart3d/PROJECT-PLAN.md, "Drift is the game"): the better the drift,
// the stronger the boost it pays. Only on a track with
// `drift` (wake.js); every other track keeps the timed slide of K1b. A drift earns a score while it lasts: more for a tight
// line, more near the road's edge, more when it follows a drift the other way (a link). Letting go pays a boost whose length
// and strength both grow with the score; the best tier also spins the kart once, for show. A wall loses the score and the links.
// Pure: no three.js, no DOM. sim.js calls in here.
export const DRIFT = {
  rate: 100,                              // points a second for a tight drift at top speed
  loose: 0.4,                             // the share of that a drift held straight earns
  edge: { within: 2.6, times: 1.6 },      // a kart whose side is this near the road's edge (m) earns this many times as much
  link: { within: 1.3, step: 0.35, most: 4 }, // a drift the other way this soon after a paid one (s) adds this to the multiplier, up to `most` links
  tiers: [90, 200, 360],                  // points for blue, orange and purple sparks
  best: 600,                              // the score that pays the most; it stops counting there
  secs: [0.6, 2.4], share: [1.4, 1.75],   // the boost at the first tier and at `best`: seconds, and the share of top speed it pulls to
  help: 199,                              // steering help's own drifts stop counting here (blue at most, as they always have)
  spin: 0.6,                              // seconds the purple tier's spin lasts (looks only)
};
export const tierOf = (score, D = DRIFT) => D.tiers.filter((t) => score >= t).length;
export const times = (k, D = DRIFT) => 1 + D.link.step * k.links;

// What a score pays: { secs, share, tier }, nothing under the first tier.
export function payFor(score, D = DRIFT) {
  const tier = tierOf(score, D), u = Math.min(1, (score - D.tiers[0]) / (D.best - D.tiers[0]));
  return tier ? { tier, secs: D.secs[0] + (D.secs[1] - D.secs[0]) * u, share: D.share[0] + (D.share[1] - D.share[0]) * u } : { tier, secs: 0, share: 0 };
}

export const clearDrift = (k) => Object.assign(k, { links: 0, linkT: 0, linkDir: 0, spinT: 0, spinDir: 0, edgy: false, boostShare: 0 });

// A drift starts: the other way soon after a paid one, it is a link.
export function driftStart(k, D = DRIFT) {
  k.links = k.linkT > 0 && k.slide.dir === -k.linkDir ? Math.min(D.link.most, k.links + 1) : 0;
  k.linkT = 0;
}

// A step of a drift. room: metres between the kart's side and the road's edge. Returns the tier.
export function driftStep(k, steer, top, room, dt, D = DRIFT) {
  const s = k.slide, tight = Math.min(1, Math.max(0, 1 + steer * s.dir));
  k.edgy = room < D.edge.within;
  s.score = Math.min(s.auto ? D.help : D.best, s.score + D.rate * dt * Math.min(1.5, k.speed / top) * (D.loose + (1 - D.loose) * tight) * (k.edgy ? D.edge.times : 1) * times(k, D));
  return tierOf(s.score, D);
}

// A drift ends, paid or lost. Returns what it pays.
export function driftEnd(k, pay, D = DRIFT) {
  const p = payFor(pay ? k.slide.score : 0, D);
  k.edgy = false;
  if (!p.secs) { k.links = 0; k.linkT = 0; return p; }
  k.linkT = D.link.within; k.linkDir = k.slide.dir;
  k.boostShare = Math.max(k.boost > 0 ? k.boostShare : 0, p.share);
  if (p.tier === D.tiers.length) { k.spinT = D.spin; k.spinDir = k.slide.dir; }
  return p;
}
