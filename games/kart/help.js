// The menu's controls line for grown-ups, for the controller in use: the keyboard, a touch screen or a game pad (the
// one touched last wins, game.js). Auto go changes what Up, the GO button and the pad's A do. Matches the Controls
// table in the public Block Kart reference doc.
export function helpFor(mode, autoGo) {
  if (mode === 'touch') return autoGo ? 'Arrow buttons steer, JUMP hops, SLOW brakes' : 'Arrow buttons steer, GO drives, JUMP hops';
  if (mode === 'pad') return autoGo ? 'Stick steers, X hops, RB boosts' : 'Stick steers, A drives, X hops';
  return autoGo ? 'Arrows steer, Space hops, Up boosts' : 'Arrows steer, Up drives, Space hops';
}
