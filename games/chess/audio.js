// Chess sound effects, played on the page's shared sound engine (shared/sound/) from the takes in sounds.js.
// The export shape (unlock, setMuted, isMuted, sfx.<name>()) stays as it was: the home shell imports this module.
import * as sound from '../../shared/sound/index.js';
import { bank, NAMES } from './sounds.js';

// base resolves against this module, not the page: the home page imports it from another folder
sound.useBank({ ...bank, base: new URL(bank.base, import.meta.url).href });

export const unlock = () => sound.unlock();
export const setMuted = (m) => sound.setMuted(m);
export const isMuted = () => sound.isMuted();

export const sfx = Object.fromEntries(NAMES.map((n) => [n, () => { sound.play(`chess.${n}`); }]));
