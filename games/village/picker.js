// Pebble Isle - a picture picker: a row of big picture buttons above the hand button, no words (the seed
// packets in the garden, the horse's coats on Stable Isle). Choose by tap or click, arrow keys (or A / D) +
// Space or Enter, number keys, or the pad's left/right + A (game.js polls the pad: padStep). Esc, the pad's B
// or a tap anywhere else closes it with nothing chosen.
//
// items: [{ id, tint, pic, html }]: pic = a picture as text (an emoji); html = a picture drawn in code (svg).
// dataKey: each button carries its id as data-<dataKey>. anchor(): the element the row sits above; gap in px.
// onChoose(i) after a choice (the row is already closed); onMove(i) as the choice moves along the row;
// onClose() when it closes with nothing chosen; onInput() on every press (to unlock the sound).
export function makePicker({ className, itemClass, dataKey, label, items, anchor, gap = 12, onChoose, onMove, onClose, onInput }) {
  const el = document.createElement('div');
  el.className = className; el.hidden = true; el.setAttribute('aria-label', label);
  let open = false, idx = 0;
  const els = items.map((it, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = itemClass; b.tabIndex = -1; b.dataset[dataKey] = it.id;
    if (it.tint) b.style.setProperty('--tint', it.tint);
    b.innerHTML = '<span class="pic"></span><span class="num"></span>';
    if (it.html) b.querySelector('.pic').innerHTML = it.html; else b.querySelector('.pic').textContent = it.pic;
    b.querySelector('.num').textContent = String(i + 1);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); onInput?.(); api.choose(i); });
    el.appendChild(b);
    return b;
  });
  document.body.appendChild(el);
  const mark = () => els.forEach((b, i) => b.classList.toggle('sel', i === idx));
  const api = {
    el, els,
    get isOpen() { return open; },
    get idx() { return idx; },
    open(at = 0) {
      idx = at; open = true;
      const r = anchor().getBoundingClientRect();
      el.style.right = Math.max(8, window.innerWidth - r.right) + 'px';
      el.style.bottom = Math.max(8, window.innerHeight - r.top + gap) + 'px';
      mark();
      el.hidden = false;
    },
    close() { if (!open) return; open = false; el.hidden = true; onClose?.(); },
    move(d) { idx = (idx + d + items.length) % items.length; mark(); onMove?.(idx); },
    choose(i = idx) { if (!open) return; open = false; el.hidden = true; onChoose(i); },
    // The pad, once a frame while the row is up: left/right move, B closes, A (or a press of the action) chooses.
    padStep(pad, acted) {
      if (pad.pressed('left')) api.move(-1);
      if (pad.pressed('right')) api.move(1);
      if (pad.pressed('b')) api.close();
      else if (pad.pressed('a') || acted) api.choose();
    },
  };
  window.addEventListener('keydown', (e) => {
    if (!open) return;
    onInput?.();
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    let used = true;
    if (e.code === 'Escape') api.close();
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { if (!e.repeat) api.move(-1); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { if (!e.repeat) api.move(1); }
    else if (e.code === 'Space' || e.code === 'Enter') { if (!e.repeat) api.choose(); }
    else if (n && +n[1] <= items.length) api.choose(+n[1] - 1);
    else used = e.code.startsWith('Arrow') || e.code.startsWith('Key');     // walking keys do nothing while the row is up
    if (used) { e.preventDefault(); e.stopPropagation(); }
  }, { capture: true });
  return api;
}
