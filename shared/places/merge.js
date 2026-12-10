// A small geometry merger for code-drawn 3D places: many coloured primitives become one mesh (one draw call).
// Every primitive is baked into world space with a per-vertex colour, so a whole landmark costs one geometry.
// Usage: const m = new Merge(THREE); m.box(x, y, z, sx, sy, sz, '#hex', rotY); ... ; const mesh = m.mesh(material).
export class Merge {
  constructor(THREE) {
    this.T = THREE; this.pos = []; this.nor = []; this.col = [];
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._c = new THREE.Color();
    this._v = new THREE.Vector3(); this._s = new THREE.Vector3(); this._n = new THREE.Matrix3();
    this.cache = new Map();
  }
  // a unit primitive, cached: box, cyl<segments>, cone<segments>, sphere<segments>
  unit(kind) {
    let g = this.cache.get(kind);
    if (g) return g;
    const T = this.T, seg = parseInt(kind.replace(/\D+/g, ''), 10) || 8;
    if (kind === 'box') g = new T.BoxGeometry(1, 1, 1);
    else if (kind.startsWith('cyl')) g = new T.CylinderGeometry(0.5, 0.5, 1, seg);
    else if (kind.startsWith('cone')) g = new T.ConeGeometry(0.5, 1, seg);
    else if (kind.startsWith('sphere')) g = new T.SphereGeometry(0.5, seg, Math.max(4, seg >> 1));
    else if (kind.startsWith('dome')) g = new T.SphereGeometry(0.5, seg, Math.max(3, seg >> 2), 0, Math.PI * 2, 0, Math.PI / 2);
    g = g.index ? g.toNonIndexed() : g;
    this.cache.set(kind, g);
    return g;
  }
  // add a geometry with a transform: position, scale, rotation (x, y, z radians), colour
  add(kind, x, y, z, sx, sy, sz, color, ry = 0, rx = 0, rz = 0) {
    const g = typeof kind === 'string' ? this.unit(kind) : kind;
    this._e.set(rx, ry, rz); this._q.setFromEuler(this._e);
    this._m.compose(this._v.set(x, y, z), this._q, this._s.set(sx, sy, sz));
    this._n.getNormalMatrix(this._m);
    const P = g.attributes.position, Nn = g.attributes.normal, c = this._c.set(color);
    const v = new this.T.Vector3(), n = new this.T.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(this._m); n.fromBufferAttribute(Nn, i).applyMatrix3(this._n).normalize();
      this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z); this.col.push(c.r, c.g, c.b);
    }
    return this;
  }
  box(x, y, z, sx, sy, sz, color, ry = 0, rx = 0, rz = 0) { return this.add('box', x, y, z, sx, sy, sz, color, ry, rx, rz); }
  // a flat or sloped quad from four corners (a, b, c, d anticlockwise seen from the side it faces)
  quad(a, b, c, d, color) {
    const T = this.T, A = new T.Vector3(...a), B = new T.Vector3(...b), C = new T.Vector3(...c);
    const n = new T.Vector3().subVectors(B, A).cross(new T.Vector3().subVectors(C, A)).normalize();
    const k = this._c.set(color);
    for (const p of [a, b, c, a, c, d]) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n.x, n.y, n.z); this.col.push(k.r, k.g, k.b); }
    return this;
  }
  tri(a, b, c, color) {
    const T = this.T, A = new T.Vector3(...a), B = new T.Vector3(...b), C = new T.Vector3(...c);
    const n = new T.Vector3().subVectors(B, A).cross(new T.Vector3().subVectors(C, A)).normalize();
    const k = this._c.set(color);
    for (const p of [a, b, c]) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n.x, n.y, n.z); this.col.push(k.r, k.g, k.b); }
    return this;
  }
  get empty() { return this.pos.length === 0; }
  geometry() {
    const T = this.T, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
  mesh(material) { const m = new this.T.Mesh(this.geometry(), material); m.castShadow = true; m.receiveShadow = true; return m; }
  // the cached unit primitives are only used while merging
  dispose() { for (const g of this.cache.values()) g.dispose(); this.cache.clear(); }
}
