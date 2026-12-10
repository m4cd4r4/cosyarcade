// Dolphin (the turquoise dolphin coin in Sky Hop's Cottesloe levels): a leaping dolphin on a coin that turns
// slowly. Moved verbatim from games/platformer/game.js drawDolphinItem. Friendly, never hurt.
export const spec = {
  id: 'dolphin',
  name: 'Dolphin',
  size: { w: 36, h: 36 },
  palette: {
    coin: '#39c6d6', rim: '#11606e', ring: '#c9fbff', dolphin: '#2f5d7a', wave: '#ffffff',
  },
  stompable: false, friendly: true, avoidOnly: false,
};

// d = { x, y, t }: coin centre and the turning clock.
export function draw2D(ctx, d) {
  const P = spec.palette;
  const x = d.x, y = d.y, t = d.t;
  const sq = 0.55 + 0.45 * Math.abs(Math.cos(t * 1.6));
  ctx.save(); ctx.translate(x, y); ctx.scale(sq, 1);
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fillStyle = P.coin; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.rim; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, 7); ctx.lineWidth = 1.5; ctx.strokeStyle = P.ring; ctx.stroke();
  ctx.fillStyle = P.dolphin; ctx.beginPath(); // a dolphin arching over a wave
  ctx.moveTo(-10, 5); ctx.quadraticCurveTo(-4, -10, 8, -5); ctx.lineTo(11, -4); ctx.lineTo(8, -2); ctx.quadraticCurveTo(-2, -5, -7, 6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-1, -6); ctx.lineTo(-3, -11); ctx.lineTo(2, -6.5); ctx.fill(); // dorsal fin
  ctx.beginPath(); ctx.moveTo(-10, 5); ctx.lineTo(-14, 3); ctx.lineTo(-11, 8); ctx.closePath(); ctx.fill(); // tail
  ctx.strokeStyle = P.wave; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-12, 10); ctx.quadraticCurveTo(-6, 7, 0, 10); ctx.quadraticCurveTo(6, 13, 12, 9); ctx.stroke();
  ctx.restore();
}
