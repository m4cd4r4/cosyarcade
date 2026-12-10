// The shared cast: one spec per character, every game draws from it. Plan: docs/cast/PROJECT-PLAN.md.
// Wave 1 holds Sky Hop's critters (spec + draw2D). The cats keep their own file and API; they are
// re-exported here so one import reaches the whole cast.
import * as caneToad from './cane-toad.js';
import * as quokka from './quokka.js';
import * as kookaburra from './kookaburra.js';
import * as magpie from './magpie.js';
import * as emu from './emu.js';
import * as goanna from './goanna.js';
import * as kangaroo from './kangaroo.js';
import * as shark from './shark.js';
import * as dolphin from './dolphin.js';
import * as bee from './bee.js';
import * as swan from './swan.js';

export * from '../cats.js';
export { caneToad, quokka, kookaburra, magpie, emu, goanna, kangaroo, shark, dolphin, bee, swan };

// Every critter module, by id: { spec, draw2D }.
export const MODULES = {
  'cane-toad': caneToad, quokka, kookaburra, magpie, emu, goanna, kangaroo, shark, dolphin, bee, swan,
};
// Every critter spec, by id.
export const CAST = Object.fromEntries(Object.entries(MODULES).map(([id, m]) => [id, m.spec]));
export const cast = (id) => CAST[id] || null;
