// Pebble Isle - a picture picker: a row of big picture buttons above the hand button, no words (the seed
// packets in the garden, the horse's coats on Stable Isle). Choose by tap or click, arrow keys (or A / D) +
// Space or Enter, number keys, or the pad's left/right + A (game.js polls the pad: padStep). Esc, the pad's B
// or a tap anywhere else closes it with nothing chosen.
//
// items: [{ id, tint, pic, html }]: pic = a picture as text (an emoji); html = a picture drawn in code (svg).
// dataKey: each button carries its id as data-<dataKey>. anchor(): the element the row sits above (beside(): true = next to); gap in px.
// onChoose(i) after a choice (the row is already closed); onMove(i) as the choice moves along the row;
// onClose(put) when it closes with nothing chosen (put: something else came up over it, close(true)); onInput() on every press (to
// unlock the sound). grace: for a row that comes up by itself, the ms in which a press meant for something else does nothing to it.
export function makePicker({ className, itemClass, dataKey, label, items, anchor, gap = 12, beside = () => false, grace = 0, onChoose, onMove, onClose, onInput }) {
  const el = document.createElement('div');
  el.className = className; el.hidden = true; el.setAttribute('aria-label', label);
  let open = false, idx = 0, since = 0;
  const early = () => performance.now() - since < grace;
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
  const shown = () => els.filter((b) => !b.hidden);          // a row can leave some of its pictures out this time (b.hidden, set before open)
  const mark = () => els.forEach((b, i) => b.classList.toggle('sel', i === idx));
  const api = {
    el, els,
    get isOpen() { return open; },
    get idx() { return idx; },
    open(at = 0) {
      idx = at; open = true; since = performance.now();
      const r = anchor().getBoundingClientRect();
      const by = beside();                                    // to the left of the anchor, not over it: what stands in the middle of a phone's screen stays in sight
      el.style.right = Math.max(8, window.innerWidth - (by ? r.left - gap : r.right)) + 'px';
      el.style.bottom = Math.max(8, window.innerHeight - (by ? r.bottom : r.top - gap)) + 'px';
      shown().forEach((b, i) => { b.querySelector('.num').textContent = String(i + 1); });
      mark();
      el.style.width = ''; el.hidden = false;
      const row = shown().filter((b, _, a) => b.offsetTop === a[0].offsetTop), last = row[row.length - 1];   // more than one row (a phone): the card is as wide as its packets, no wider
      if (row.length < shown().length) { const c = getComputedStyle(el); el.style.width = last.offsetLeft + last.offsetWidth - row[0].offsetLeft + 1 + (c.boxSizing === 'border-box' ? parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + parseFloat(c.borderLeftWidth) + parseFloat(c.borderRightWidth) : 0) + 'px'; }
    },
    close(put = false) { if (!open || (!put && early())) return; open = false; el.hidden = true; onClose?.(put); },
    move(d) { do idx = (idx + d + items.length) % items.length; while (els[idx].hidden); mark(); onMove?.(idx); },
    choose(i = idx) { if (!open || early()) return; open = false; el.hidden = true; onChoose(i); },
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
    else if (n && +n[1] <= shown().length) api.choose(els.indexOf(shown()[+n[1] - 1]));
    else used = e.code.startsWith('Arrow') || e.code.startsWith('Key');     // walking keys do nothing while the row is up
    if (used) { e.preventDefault(); e.stopPropagation(); }
  }, { capture: true });
  return api;
}
