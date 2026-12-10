// Small builder kit for the cast's build3D functions (round, primitive shapes in the buildCatRound style).
// Every colour comes from the critter's spec.palette, so a 2D and a 3D drawing can never drift apart:
// tests/cast3d.test.mjs fails when a built model holds a colour the spec does not name.
// Materials are plain MeshLambertMaterial; the game wraps the group in cartoon() from shared/toon.js
// (toon bands, rim light, outline), exactly as it does for buildCatRound.

// A palette entry is '#rgb', '#rrggbb' or 'rgba(r,g,b,a)'. Three.js wants a colour, so rgba keeps its rgb.
export function paletteHex(v) {
  if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + v.slice(1).split('').map((c) => c + c).join('').toLowerCase();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(v);
  if (m) return '#' + [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, '0')).join('');
  throw new Error('not a colour: ' + v);
}

// kit(THREE, spec, name) -> { g, body, put, ball, P } where P maps palette names to hex strings.
// put(parent, geometry, paletteName, x, y, z, sx, sy, sz, tag) adds one mesh; tag 'noOutline' marks small details.
// paletteAlpha('rgba(r,g,b,.6)') -> 0.6; anything without an alpha is 1.
export function paletteAlpha(v) {
  const m = /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/i.exec(v);
  return m ? parseFloat(m[1]) : 1;
}

export function kit(THREE, spec, name) {
  const P = {};
  for (const [k, v] of Object.entries(spec.palette)) P[k] = paletteHex(v);
  const mats = {};
  const mat = (key) => {
    if (!P[key]) throw new Error(spec.id + ' has no palette colour "' + key + '"');
    if (mats[key]) return mats[key];
    const a = paletteAlpha(spec.palette[key]);
    const m = new THREE.MeshLambertMaterial({ color: new THREE.Color(P[key]) });
    if (a < 1) { m.transparent = true; m.opacity = a; m.depthWrite = false; }
    return (mats[key] = m);
  };
  const ball = new THREE.SphereGeometry(0.5, 20, 14);
  const g = new THREE.Group();
  g.name = name;
  const body = new THREE.Group(); g.add(body); // squash and stretch scale this
  const put = (parent, geo, key, x, y, z, sx = 1, sy = 1, sz = 1, tag) => {
    const m = new THREE.Mesh(geo, mat(key));
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true;
    if (tag) m.userData[tag] = true;
    parent.add(m); return m;
  };
  const group = (parent, x = 0, y = 0, z = 0) => { const n = new THREE.Group(); n.position.set(x, y, z); parent.add(n); return n; };
  // A big shiny cartoon eye looking out along +z from (x, y, z), turned yaw radians: sclera, iris, glint.
  // whiteKey / irisKey are palette names; the glint reuses the sclera colour.
  const eye = (parent, x, y, z, r, whiteKey, irisKey, yaw = 0) => {
    const e = group(parent, x, y, z); e.rotation.y = yaw;
    put(e, ball, whiteKey, 0, 0, 0, r * 1.7, r * 2, r);
    put(e, ball, irisKey, 0, -r * 0.08, r * 0.42, r, r * 1.25, r * 0.4, 'noOutline');
    put(e, ball, whiteKey, r * 0.25, r * 0.3, r * 0.62, r * 0.38, r * 0.38, r * 0.15, 'noOutline');
    return e;
  };
  return { g, body, put, ball, group, eye, P };
}
