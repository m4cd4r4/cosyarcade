// What a finger on the island means. A child taps the picture of a thing, not the one point it is measured from: the roof of the
// stall, the hull of the boat, the bubble over a head. So a tap is tried in this order (28 December 2026, the playtest):
//   1. a bubble on the screen: what it points to (the bubbles let the finger through, so their boxes are tested here);
//   2. the shape under the finger: a thing, or the building a door belongs to;
//   3. the nearest thing's point within VIS.pickPx, as before (sim.js pickTap): small things need the room;
//   4. solid scenery: the cat walks up to it, on the side the child can see;
//   5. the ground.
// The choice between 2, 3 and 4 is sim.js pickTouch; where the cat stops is sim.js stopBeside.
import { hitPost, pickTouch } from './sim.js';

const DOORS = ['door', 'critter'];   // a tap on a building goes to its door; on a hut, to whoever stands at it
const PAD = 6;                       // a finger this far outside a bubble still means the bubble, px

export const onBox = (el, x, y) => {
  if (!el || el.hidden || el.style.visibility === 'hidden') return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && x >= r.left - PAD && x <= r.right + PAD && y >= r.top - PAD && y <= r.bottom + PAD;
};

// The nearest part of `o` that shows, along the ray: its distance, or Infinity. (three's own search also finds hidden parts.)
function hitShape(ray, o) {
  const list = [];
  const walk = (n) => {
    if (!n.visible) return;
    if (n.isMesh && !n.userData.outline && !(n.material && n.material.visible === false)) n.raycast(ray, list);
    for (const c of n.children) walk(c);
  };
  walk(o);
  return list.reduce((d, h) => Math.min(d, h.distance), Infinity);
}

// props: the island's props; things: what the cat can use now; extra: [{ o, t }] shapes that stand for a thing (a hat on the
// stall); near: what pickTap found. -> { t } a thing, { wall } a solid prop, or null (the ground).
export function touched(ray, { props, things, extra = [], near, groundY }) {
  const byProp = new Map(things.map((t) => [t.q, t])), hits = [], add = (d, h) => { if (d < Infinity) hits.push({ d, ...h }); };
  for (const q of props) {
    const t = byProp.get(q) || (q.p.solid && !q.p.act && q.p.group ? things.find((x) => DOORS.includes(x.act) && x.q.p.group === q.p.group) : null);
    if (t || q.p.solid) add(hitShape(ray, q.pivot), t ? { t } : { wall: q.p });
    byProp.delete(q);
  }
  for (const t of byProp.values()) {                          // things that are no prop: the horse, the Queen, the letterbox, a coral, a piece
    if (t.low) continue;
    if (t.q.pivot) add(hitShape(ray, t.q.pivot), { t });
    else if (t.solid || t.q.p.solid) { const y = groundY(t.x, t.z); add(hitPost(ray.ray.origin, ray.ray.direction, { x: t.x, z: t.z, r: t.r, y0: y, y1: y + t.q.top }), { t }); }
  }
  for (const { o, t } of extra) add(hitShape(ray, o), { t });
  return pickTouch(hits, near);
}
