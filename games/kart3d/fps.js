// kart3d: the frames-a-second readout (?fps=1), for the laptop run.
// Small, bottom left: the average over the last few seconds and the slowest frame in them, as frames a second.
// game.js imports this only with the flag.
export const FPS = { frames: 180, every: 0.5 }; // how many recent frames it looks at, and how often the text changes (s)

// Pure: { avg, low } in frames a second from a list of frame times in seconds.
export function summary(dts) {
  if (!dts.length) return { avg: 0, low: 0 };
  const sum = dts.reduce((a, b) => a + b, 0), worst = Math.max(...dts);
  return { avg: dts.length / sum, low: 1 / worst };
}

export function mountFps() {
  const el = document.createElement('div');
  el.id = 'fps'; el.className = 'fps'; el.textContent = 'fps';
  document.body.appendChild(el);
  const dts = [];
  let since = 0;
  // call once a frame with the frame's time in seconds, and a short note to show after the numbers (the graphics level)
  return (dt, note) => {
    if (!(dt > 0)) return;
    dts.push(dt); if (dts.length > FPS.frames) dts.shift();
    since += dt;
    if (since < FPS.every) return;
    since = 0;
    const s = summary(dts);
    el.textContent = `${s.avg.toFixed(0)} fps · low ${s.low.toFixed(0)}` + (note ? ' · ' + note : '');
    el.dataset.avg = s.avg.toFixed(1); el.dataset.low = s.low.toFixed(1);
  };
}
