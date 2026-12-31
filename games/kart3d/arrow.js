// kart3d: the turn-round arrow (docs/kart3d/PROJECT-PLAN.md, "Stuck and wrong way"): a big U-turn sign at the top of
// the screen while the kart has faced the wrong way for 2 s (sim.js TUNING.wrongShow), until it turns or is set back.
// Drawn in code (inline SVG markup, parsed as HTML so it needs no namespace), no words.
const ART = '<svg viewBox="0 0 120 120" aria-hidden="true">'
  + '<path d="M36 92 V54 a24 24 0 0 1 48 0 V66" fill="none" stroke="#1b2a49" stroke-width="15" stroke-linecap="round"/>'
  + '<path d="M64 62 H104 L84 96 Z" fill="#1b2a49" stroke="#1b2a49" stroke-width="4" stroke-linejoin="round"/></svg>';

export function mountArrow(parent = document.body) {
  const box = document.createElement('div');
  box.className = 'wrong-way hidden'; box.id = 'wrong-way'; box.setAttribute('aria-label', 'Turn round');
  box.innerHTML = ART;
  parent.append(box);
  let shown = false;
  return {
    show(on) { if (on !== shown) { shown = on; box.classList.toggle('hidden', !on); } },
    get shown() { return shown; },
  };
}
