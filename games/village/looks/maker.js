// Runs in a worker: makes everything an island's look needs (paintings, moulds, planting) while the child plays on, so the boat
// never stops to wait for the next island. It runs the look's own code, so what it sends is what the game would have made itself.
//   in: { id }    out: { id, isle: the island's own things, store: things shared by all visits, only the ones not sent before }
import * as THREE from '../../../vendor/three.module.js';
import { ISLANDS, tuningFor, edgeR } from '../sim.js';
import { pack } from './kit.js';
import * as clay from './clay.js';
import * as pressed from './pressed.js';
import * as felt from './felt.js';
import * as feltHome from './felthome.js';
import * as wood from './wood.js';
import * as reef from './reef.js';

const LOOKS = { home: clay, stable: pressed, village: felt, games: wood, 'home@felt': feltHome, reef }, sent = new Set();
self.onmessage = async ({ data: { id } }) => {
  try {
    const look = LOOKS[id], data = ISLANDS[id.split('@')[0]], T = tuningFor(data), made = new Map(), move = [];
    const keep = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
    const isle = look.makeIsle({ data, edge: (a) => edgeR(a, T), beach: T.BEACH, keep });
    isle.terrain(); isle.planting(new THREE.Group());
    for (const p of data.layout) if (look.kinds[p.kind] && !look.HERE.includes(p.kind)) look.kinds[p.kind](p);
    look.parts();
    const fresh = [...look.store].filter(([k]) => !sent.has(id + k)); for (const [k] of fresh) sent.add(id + k);
    self.postMessage({ id, isle: await pack(made, move), store: await pack(fresh, move) }, move);
  } catch (e) { self.postMessage({ id, error: String(e && e.stack || e) }); }
};
