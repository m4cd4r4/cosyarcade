// The arcade machine of Games Isle in painted wood (wood.js is its island): two sides sawn from plywood, a stick with a red bead,
// peg buttons, and pictures made of little cubes. Its measures and its screen are arcadeprops.js's.
import * as THREE from '../../../vendor/three.module.js';
import { join } from '../../../shared/looks/stuff.js';
import { P, RAINBOW, shapeOf, plate, starOf, sawn, block, turn, bead, dowel } from '../../../shared/looks/wood.js';
import { ARCADE_VIS as V, SPRITE, newScreen } from '../arcadeprops.js';
import { mesh } from './wood.js';

const at = (g, x, y, z) => g.translate(x, y, z), W = V.wide - V.board * 2;
// A picture of cubes glued to a board that faces the viewer: x, y is its middle.
function cubes(rows, s, hues, x, y, z) {
  const w = Math.max(...rows.map((r) => r.length)), out = [];
  rows.forEach((row, j) => [...row].forEach((k, i) => { if (hues[k]) out.push(at(block(s * 0.94, s * 0.94, 0.09, hues[k], 0.012), x + (i - (w - 1) / 2) * s, y - (j - (rows.length - 1) / 2) * s, z)); }));
  return out;
}
function cabinet() {
  const parts = [], D = V.deck, S = V.screen, N = V.sign;
  for (const s of [-1, 1]) {
    parts.push(at(sawn(shapeOf(V.side), V.board, P.blue, { layers: 5, soft: 0.03 }).rotateY(-Math.PI / 2), s * (V.wide - V.board) / 2, 0, 0));
    parts.push(at(sawn(starOf(5, 0.46, 0.5), 0.06, P.yellow).rotateY(-Math.PI / 2), s * (V.wide / 2 + 0.02), 2.35, -0.38), at(sawn(plate(1.3, 0.2, 0.1), 0.06, P.red).rotateY(-Math.PI / 2), s * (V.wide / 2 + 0.02), 0.42, -0.05), at(sawn(plate(1.3, 0.2, 0.1), 0.06, P.orange).rotateY(-Math.PI / 2), s * (V.wide / 2 + 0.02), 0.72, -0.05));
  }
  parts.push(at(block(W, 1.12, 0.12, P.yellow), 0, 0.6, 0.74), at(block(W, 0.24, 0.12, P.red), 0, 1.38, 1.06), at(block(W, 0.16, 0.14, P.walnut), 0, 0.1, 0.78), at(block(W, 3.8, 0.1, P.navy), 0, 1.95, -0.84), at(block(W, 0.12, 1.3, P.navy).rotateX(0.1), 0, 3.99, 0));
  parts.push(...cubes(SPRITE.heart, 0.135, { h: P.red }, 0, 0.66, 0.83));
  // the board with the stick and the buttons, its things standing square to it
  const deck = [block(W, 0.12, D.deep, P.birch), at(turn([[0.24, 0], [0.24, 0.02], [0.2, 0.04], [0, 0.04]], P.walnut, 24), -0.5, 0.06, 0), dowel([-0.5, 0.06, 0], [-0.44, 0.44, 0.03], 0.055, P.beech, 12), at(bead(0.17, P.red, { flat: 1 }), -0.43, 0.54, 0.03)];
  [P.yellow, P.green, P.red, P.sky].forEach((hex, i) => deck.push(at(turn([[0.14, 0], [0.14, 0.08], [0.11, 0.12], [0, 0.13]], hex, 20), 0.16 + (i % 2) * 0.36, 0.06, i < 2 ? -0.15 : 0.15)));
  parts.push(...deck.map((g) => at(g.rotateX(D.tilt), 0, D.y, D.z)));
  // round the screen: a frame of four boards
  const f = 0.13, frame = [[0, S.h / 2 + f / 2, W, f], [0, -S.h / 2 - f / 2, W, f], [-(W + S.w) / 4, 0, (W - S.w) / 2, S.h], [(W + S.w) / 4, 0, (W - S.w) / 2, S.h]].map(([x, y, w, h]) => at(block(w, h, 0.16, P.navy, 0.03), x, y, 0.02));
  parts.push(...[...frame, at(block(W, S.h, 0.06, P.ink), 0, 0, -0.07)].map((g) => at(g.rotateX(S.tilt), 0, S.y, S.z)));
  // the sign: a cat's face between two hearts, and a row of painted beads over it
  parts.push(at(block(W, N.h, 0.12, P.cream), 0, N.y, N.z - 0.02), ...cubes(SPRITE.face, 0.075, { a: P.orange, e: P.ink, n: P.pink }, 0, N.y, N.z + 0.07), ...[-1, 1].flatMap((s) => cubes(SPRITE.heart, 0.07, { h: P.red }, s * 0.62, N.y, N.z + 0.07)));
  for (let i = 0; i < 8; i++) parts.push(at(bead(0.12, RAINBOW[i % 7], { n: 14, m: 8 }), (i - 3.5) * 0.26, 4.12, 0.5));
  return join(parts);
}
export const arcade = () => { const g = new THREE.Group(), screen = newScreen(); g.add(mesh('arcade', cabinet), screen); g.userData.arcade = { screen }; return g; };
