// Pebble Isle - the book's chapters, in the order they come (data only, so sim.js can check a save against them).
import { CH3 } from './ch3.js';

export const CHAPTERS = [CH3];
export const chapterOf = (id) => CHAPTERS.find((c) => c.id === id) || null;
