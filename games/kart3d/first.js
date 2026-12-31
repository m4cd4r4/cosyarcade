// kart3d: what a child meets the first time, and which look Meadow Isle wears on this load. Pure, so Node tests it
// (tests/kart3d-first.test.mjs); game.js holds the page.

// Auto go and Help before a child has picked either: both on, so a first race needs no skill.
// Each switch is the child's own from the first press on: a saved off stays off.
export const switchOn = (saved, first) => (typeof saved === 'boolean' ? saved : !!first);

// Meadow Isle takes the looks in turn, a different one each time it is opened. The last one is
// kept on this machine, not in a child's profile: two children sharing a computer still see it change.
export const TURN_KEY = 'ltw.kart3d.lookTurn';
export function nextTurn(styles, last) {
  return styles[(styles.indexOf(last) + 1) % styles.length]; // none yet, or a look that has gone: the first
}
