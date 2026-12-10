// Sky Hop Slow / Fast (polish round; the kart's wording, Fast = the game as it was, the default).
// Slow runs the whole game at TUNING.slowK by scaling the simulation step: the cat, its jump arcs, every critter,
// platform, log, rope, ferry, shark, magpie and timer move through the same game time, only slower in real time.
// So every timing window keeps its game-time size and grows by 1 / slowK in real time, and nothing gets impossible.
import { TUNING } from './hero.js';

export const SPEEDS = ['slow', 'fast'];
export const normSpeed = (s) => (s === 'slow' ? 'slow' : 'fast');
export const simK = (speed, tu = TUNING) => (normSpeed(speed) === 'slow' ? tu.slowK : 1);
// game seconds for realDt seconds of play
export const simDt = (realDt, speed, tu = TUNING) => realDt * simK(speed, tu);
// real seconds a game-time window of gameS seconds lasts
export const realS = (gameS, speed, tu = TUNING) => gameS / simK(speed, tu);
