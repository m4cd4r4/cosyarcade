// Sculpture by the Sea (Cottesloe Beach, level 13): big shiny sculptures on the sand and
// in the shallows that the cat climbs over and stands on. Invented shapes, never copies of real artworks.
// Pure logic, no drawing: game.js makes their tiles solid or one-way, sculpture-draw.js draws each one whole,
// tests/skyhop-sculpture.test.mjs proves the shapes.
//  - '8' stacked cubes: solid; every 2x2 block of '8' is one cube, so cubes stack and stand side by side.
//  - '0' giant ring: half buried in the sand. Its band is one-way (a cloud tile): the cat walks through the hole at
//    sand level and jumps up through the band. Its tiles are the steps along the top of the band: the ring is drawn
//    from their bounding box (outer radius half its width, its top at the top row), so each step sits on its face.
//  - '~' mirror wave: solid steel swells rising to a crest with a curled lip, on two posts in the shallows.
//  - '*' big bright crab: solid; two claws held up, a shell between them, standing on its legs in the shallows.
//  Wave and crab end a tile above the water, so a cat that falls in swims under them with air to breathe.

export const SCULPT = { '8': 'cubes', '0': 'ring', '~': 'wave', '*': 'crab' };
export const isSculpt = (c) => SCULPT[c] !== undefined;
// tile kind for the collision map: 1 solid, 2 one-way (stand on it, jump up through it)
export const sculptTile = (c) => (c === '0' ? 2 : 1);

// Each connected run of one sculpture's char (4-neighbour, plus diagonal steps for the ring's band) is one sculpture:
// { kind, ch, x0, y0, x1, y1 } in tiles (inclusive), cells: [[tx, ty], ...]. Cubes also get cubes: [[tx, ty], ...],
// the top-left tile of each 2x2 block, found top to bottom, left to right.
export function sculpturesOf(rows) {
  const ny = rows.length, nx = rows[0].length, seen = new Uint8Array(nx * ny), out = [];
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const ch = rows[y][x];
      if (!isSculpt(ch) || seen[y * nx + x]) continue;
      const s = { kind: SCULPT[ch], ch, x0: x, y0: y, x1: x, y1: y, cells: [] };
      const stack = [[x, y]]; seen[y * nx + x] = 1;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        s.cells.push([cx, cy]);
        s.x0 = Math.min(s.x0, cx); s.x1 = Math.max(s.x1, cx); s.y0 = Math.min(s.y0, cy); s.y1 = Math.max(s.y1, cy);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          if (dx && dy && ch !== '0') continue; // only the ring's band joins corner to corner
          const ax = cx + dx, ay = cy + dy;
          if (ax < 0 || ay < 0 || ax >= nx || ay >= ny || seen[ay * nx + ax] || rows[ay][ax] !== ch) continue;
          seen[ay * nx + ax] = 1; stack.push([ax, ay]);
        }
      }
      if (s.kind === 'cubes') s.cubes = cubesOf(s.cells);
      // what it stands on, under its middle: bed = the first ground row below it (the sand, or the sea bed), sea = the
      // first water row below it (-1 on dry sand). Posts and legs reach down to the bed.
      const mx = Math.floor((s.x0 + s.x1 + 1) / 2);
      s.bed = ny; s.sea = -1;
      for (let r = s.y1 + 1; r < ny; r++) {
        const c = rows[r][mx];
        if (c === 'w' && s.sea < 0) s.sea = r;
        if (c === '#') { s.bed = r; break; }
      }
      out.push(s);
    }
  }
  return out;
}

function cubesOf(cells) {
  const key = (x, y) => x + ',' + y, has = new Set(cells.map(([x, y]) => key(x, y))), used = new Set(), out = [];
  const sorted = cells.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [x, y] of sorted) {
    if (used.has(key(x, y))) continue;
    const block = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];
    if (block.some(([bx, by]) => !has.has(key(bx, by)) || used.has(key(bx, by)))) continue; // not a whole cube: left plain
    for (const [bx, by] of block) used.add(key(bx, by));
    out.push([x, y]);
  }
  return out;
}

// The top of a sculpture over tile column tx: the top row of its highest cell there, or -1 if none.
export function topRow(s, tx) {
  let r = -1;
  for (const [x, y] of s.cells) if (x === tx && (r < 0 || y < r)) r = y;
  return r;
}
