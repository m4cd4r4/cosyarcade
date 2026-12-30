// Pebble Isle - the dock and its boat, drawn in code (no CC0 dock exists: docs/village/PROJECT-PLAN.md, "Art").
// Built along +z from the prop's spot on the beach (both docks are on a south beach), so the planks run
// out over the water and the boat floats beside their far end. The cat stands on the sand at the foot.
// Its visual numbers live here (DOCK_VIS), not in game.js VIS: game.js is long enough.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { cartoon } from '../../shared/toon.js';
import { BOAT_VIS } from './boatui.js';
import { pictureDisc } from './villageprops.js';

export const DOCK_VIS = {
  planks: { w: 2.6, from: 1.9, len: 6.2, n: 7, gap: 0.08, h: 0.2, lift: 0.34, wood: 0xd9a05b, dark: 0xb9803f },   // the walkway: width, where it starts past the prop's spot, length, planks, the slit between them, thickness, height over the sand
  posts: { r: 0.17, h: 2.4, top: 0.5, colour: 0x8a5a32, every: 3 },                                             // legs down into the water, one pair every so many planks, standing this far above the planks
  boat: {
    x: 3.9, z: 5.4, water: -0.92,                    // where it floats: beside the walkway, just off the beach, at the water (below the sand the dock stands on)
    yaw: Math.PI / 2,                                // moored side-on to the viewer, bow away from the dock: the sail is seen whole, not edge-on
    len: 3.8, w: 1.8, h: 0.85, hull: 0xff6b5a, trim: 0xffffff, deck: 0xf2c078,
    mastH: 3.3, mast: 0x8a5a32, sail: 0xfffbf0, flag: 0xffd400,
    bob: 0.09, roll: 0.06, speed: 1.6,               // it rides the waves a little
    tapAt: 0.3,                                      // a tap is measured from this far up the mast (the middle of the whole boat)
  },
  sign: { x: -2.1, z: 1.1, h: 1.8, r: 0.75, pole: 0x8a5a32, board: 0xfffbf0 },   // phase 5: a round sign on a post at the dock's foot, west of the walkway, showing where its boat goes (BOAT_VIS.places)
  // phase 7 slice 3: a reader's word plank under the sign ("village"). The sign goes up by `lift` so the plank hangs over the
  // cat's head; the plank is `h` tall and as wide as its word, its right end kept `clear` west of the walkway's edge. The word
  // is painted `font` px on a canvas `canvasH` px tall (so on screen it is font/canvasH of the plank's height: 18px or more).
  word: { lift: 0.7, h: 1.0, gap: 0.06, depth: 0.12, canvasH: 160, font: 120, pad: 34, clear: 1.05, wood: 0xd9a05b, ink: '#1b2a49', face: '#fffbf0' },
};

const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
// A geometry painted one colour, so many of them merge into one vertex-coloured mesh (one draw call, as the garden beds).
function painted(geo, colour) {
  const c = new THREE.Color(colour), n = geo.attributes.position.count;
  geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return geo;
}

// The boat alone: a pointed hull, a pale deck, a mast with a sail and a little flag. Its bow points along -z.
export function buildBoat() {
  const B = DOCK_VIS.boat, g = new THREE.Group();
  const outline = (w, len) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, -len / 2); s.lineTo(w / 2, -len / 2); s.lineTo(w / 2, len * 0.12);
    s.quadraticCurveTo(w * 0.42, len * 0.4, 0, len / 2);
    s.quadraticCurveTo(-w * 0.42, len * 0.4, -w / 2, len * 0.12);
    s.closePath();
    return s;
  };
  // a flat boat-shaped slab, `h` thick, its top at y = top (shape y becomes world z)
  const slab = (w, len, h, top, colour) => {
    const geo = new THREE.ExtrudeGeometry(outline(w, len), { depth: h, bevelEnabled: false, curveSegments: 6 });
    geo.rotateX(-Math.PI / 2); geo.translate(0, top - h, 0);   // turned, never mirrored: a mirrored slab is lit from the wrong side
    const m = new THREE.Mesh(geo, mat(colour)); g.add(m); return m;
  };
  g.userData.hull = slab(B.w, B.len, B.h, B.h, B.hull);          // the hull alone: a boat-paint present recolours it (presentgame.js)
  slab(B.w + 0.16, B.len + 0.16, 0.14, B.h + 0.06, B.trim);
  slab(B.w - 0.3, B.len - 0.4, 0.08, B.h + 0.1, B.deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, B.mastH, 8), mat(B.mast));
  mast.position.set(0, B.h + B.mastH / 2, 0.2); g.add(mast);
  const tri = new THREE.Shape();
  tri.moveTo(0, 0); tri.lineTo(0, B.mastH * 0.74); tri.lineTo(-B.len * 0.4, 0); tri.closePath();
  const sail = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.06, bevelEnabled: false }), mat(B.sail));
  sail.material.side = THREE.DoubleSide;
  sail.rotation.y = -Math.PI / 2; sail.position.set(0.03, B.h + B.mastH * 0.16, 0.08); g.add(sail);
  g.userData.sail = sail;                                       // up and flying its flag when the boat can sail, down when it cannot (opengame.js)
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.5), mat(B.flag));
  flag.position.set(0, B.h + B.mastH - 0.2, -0.08); g.add(flag); g.userData.flag = flag;
  return cartoon(g);
}

// The whole dock for one 'dock' prop. Returns the group; group.userData.boat is the part that bobs.
// p.to = the island its boat sails to: the sign at the foot shows that island's picture (Home Isle has two docks).
export function buildDock(p = {}) {
  const D = DOCK_VIS, P = D.planks, K = D.posts, g = new THREE.Group(), parts = [];
  const pitch = P.len / P.n;
  for (let i = 0; i < P.n; i++) {
    const z = P.from + pitch * (i + 0.5);
    parts.push(painted(new THREE.BoxGeometry(P.w, P.h, pitch - P.gap).translate(0, P.lift, z), i % 2 ? P.wood : P.dark));
    if (i % K.every === 0 || i === P.n - 1) {
      for (const sx of [-1, 1]) parts.push(painted(new THREE.CylinderGeometry(K.r, K.r, K.h, 8).translate(sx * (P.w / 2 - K.r * 0.4), P.lift + K.top - K.h / 2, z), K.colour));
    }
  }
  const merged = mergeGeometries(parts);
  parts.forEach((geo) => geo.dispose());
  const walk = new THREE.Group();
  walk.add(new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })));
  g.add(cartoon(walk));
  const boat = buildBoat();
  boat.position.set(D.boat.x, D.boat.water, D.boat.z);
  boat.rotation.y = D.boat.yaw;
  g.add(boat);
  g.userData.boat = boat;
  const S = D.sign, pic = BOAT_VIS.places[p.to];
  if (pic) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, S.h, 6), new THREE.MeshLambertMaterial({ color: S.pole }));
    pole.userData.pole = true;
    pole.position.set(S.x, S.h / 2, S.z);
    const disc = pictureDisc(pic, S.r, S.board);
    disc.position.set(S.x, S.h + S.r * 0.75, S.z + 0.08);
    const sign = new THREE.Group(); sign.add(pole, disc);
    g.add(cartoon(sign));
    g.userData.sign = sign; g.userData.signDisc = disc;           // the disc: today's job pointer floats over it (presentgame.js)
  }
  return g;
}

// A reader's word plank under the dock's sign (phase 7, slice 3; words.js "dock.<to>"): the sign goes up, a wooden plank with
// the word painted on its face hangs under it. Built only for a child who reads; a younger child's dock has no plank at all.
// dock.userData.word = { plank, face, w, h, frac } (frac: the word's em size as a share of the plank's height, for the bots).
export function addSignWord(dock, text) {
  const S = DOCK_VIS.sign, W = DOCK_VIS.word, sign = dock.userData.sign, disc = dock.userData.signDisc;
  if (!sign || !disc || !text || dock.userData.word) return null;
  disc.position.y += W.lift;
  sign.traverse((o) => { if (o.userData.pole) { o.scale.y = (S.h + W.lift) / S.h; o.position.y = (S.h + W.lift) / 2; } });
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = `bold ${W.font}px "Trebuchet MS", "Arial Rounded MT Bold", Arial, sans-serif`;
  x.font = font;
  const tw = x.measureText(text).width;                    // measured before the canvas is sized (sizing it resets the font)
  c.height = W.canvasH; c.width = Math.ceil(tw + 2 * W.pad);
  x.fillStyle = W.face; x.fillRect(0, 0, c.width, c.height);
  x.font = font; x.fillStyle = W.ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, c.height * 0.52);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.userData.once = true;
  const h = W.h, w = h * c.width / c.height;
  const discBottom = disc.position.y - S.r, cy = discBottom - W.gap - h / 2;
  const cx = Math.min(S.x, -W.clear - w / 2);              // its right end `clear` west of the dock's middle line (the walkway's foot)
  const plank = cartoon(new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, W.depth), mat(W.wood)));
  plank.position.set(cx, cy, S.z + 0.02);
  const out = W.depth / 2 + 0.01, both = [new THREE.PlaneGeometry(w, h).translate(0, 0, out), new THREE.PlaneGeometry(w, h).translate(0, 0, out).rotateY(Math.PI)];   // the word on both sides: the view turns
  const face = new THREE.Mesh(mergeGeometries(both), new THREE.MeshBasicMaterial({ map: tex })); both.forEach((geo) => geo.dispose());
  face.position.set(cx, cy, S.z + 0.02); face.userData.noToon = true; face.userData.noOutline = true;
  sign.add(plank, face);
  dock.userData.word = { plank, face, w, h, frac: W.font / W.canvasH, text };
  return dock.userData.word;
}

// Where the boat and the middle of the walkway are for a dock prop at (p.x, p.z), with a height over the dock's
// foot: a tap on either is a tap on the dock, and the hearts-needed bubble hangs over the first (the boat).
// The boat's tap point is the middle of it (low on the sail), so a tap on the hull or the sail both count;
// `top` is the tip of its mast, where the bubble hangs.
export function dockPoints(p) {
  const B = DOCK_VIS.boat, P = DOCK_VIS.planks;
  return [{ x: p.x + B.x, z: p.z + B.z, h: B.water + B.h + B.mastH * B.tapAt, top: B.water + B.h + B.mastH }, { x: p.x, z: p.z + P.from + P.len / 2, h: P.lift }];
}

// The moored boat rides the waves: t in seconds.
export function animateDock(dock, t) {
  const B = DOCK_VIS.boat, boat = dock.userData.boat;
  if (!boat) return;
  boat.position.y = B.water + Math.sin(t * B.speed) * B.bob;
  boat.rotation.z = Math.sin(t * B.speed * 0.7 + 1) * B.roll;
}
