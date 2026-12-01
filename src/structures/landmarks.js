// What each station is known for, so the ride is recognised stop by stop: On Gözlü Köprü over the Dicle at
// Diyarbakır, the Malabadi Köprüsü at Silvan, Kulp's Taşköprü and Kefrun Kalesi, the caves of Birkleyn at
// Lice, Ayn Dar's rock tombs at Hazro, Eğil's castle over the dam lake and its prophets' tombs, the shrine
// on Makam Dağı over Ergani, Haburman Köprüsü and the hot baths at Çermik, Çüngüş Kalesi and its ruined
// church, the black tents and basalt fields of Karacadağ, Zerzevan Kalesi at Çınar, and the tells of
// Ziyaret Tepe and Çayönü.
//
// All written into one merged writer: x and y are true world metres, z is relative to zRef.
import { KIND } from './materials.js';
import { paint, wallFrame, relief, panel } from './buildkit.js';
import {
  BASALT, BASALT_DARK, LIME, LIME_PALE, faces, band, pointedOutline, archRing, finial, minaret,
} from './diyarbakir.js';
import { wallOffset } from '../world/town.js';
import { hashFloat } from '../core/rng.js';
import { stationOf } from '../world/route.js';

const SAND = 0xb39c76;        // the warm cut stone of the Artuqid bridges
const ROCK = 0xa1978a;        // limestone crags and cliffs
const ROCK_DARK = 0x7a7065;
const CAVE = 0x0d0b0a;
const TENT = 0x1c1917;        // kıl çadır: black goat hair
const FLEECE = 0xd9d0bd;
const WHITEWASH = 0xe7e1d1;
const LEAD = 0x6f747b;
const EARTH = 0x5e4a35;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The neighbouring segment of a type, the one right before or after the town. */
function adjacent(layout, seg, type) {
  for (const i of [seg.index + 1, seg.index - 1]) {
    const s = layout.segments[i];
    if (s && s.type === type) return s;
  }
  return null;
}

/** A prism between two ground points a, b ([x, y, zTrue]): half-thickness, heights over each end's ground. */
function prism(c, a, b, half, y0, y1, skip) {
  const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len, nz = dx / len;
  const at = (p, s, y) => [p[0] + nx * s, p[1] + y, p[2] - c.zRef + nz * s];
  c.w.hexa([at(a, -half, y0), at(b, -half, y0), at(b, half, y0), at(a, half, y0)], [at(a, -half, y1), at(b, -half, y1), at(b, half, y1), at(a, half, y1)], skip);
}

/** Places a local frame at a true-world point. */
function at(c, x, y, z, yaw, write) {
  c.w.at(x, y, z - c.zRef, yaw);
  write();
  c.w.pop();
}

/** Yaw that turns a local +Z face toward the line from (x, z). */
const faceLine = (c, x, z) => (c.track.X(z) > x ? Math.PI / 2 : -Math.PI / 2);

/** The highest ground near a landform's centre. */
function summit(c, p) {
  let best = [p.x, c.G(p.x, p.z), p.z];
  const step = p.r * 0.12;
  for (let i = -4; i <= 4; i++) {
    for (let j = -4; j <= 4; j++) {
      const x = p.x + i * step, z = p.z + j * step, y = c.G(x, z);
      if (y > best[1]) best = [x, y, z];
    }
  }
  return best;
}

/** Clear of the town's houses, streets and station? (d lateral from the line, z true.) */
function free(c, d, z, r) {
  const p = c.plan;
  if (Math.abs(d) < 16 + r) return false;
  if (Math.abs(d - p.station.building.d) < 16 + r && Math.abs(z - p.station.building.z) < 26 + r) return false;
  for (const h of p.houses) if (Math.hypot(d - h.d, z - h.z) < h.radius + r + 1) return false;
  for (const s of p.streets) if (Math.abs(d - s.d) < s.width / 2 + r + 1 && z > s.z0 - r && z < s.z1 + r) return false;
  if (Math.hypot(d - p.church.d, z - p.church.z) < 22 + r) return false;
  return true;
}

// ------------------------------------------------------------------------------------------- bridges
/**
 * A stone bridge across a river segment, standing `offset` metres from the railway (+ is +x). arches:
 * [{ s: centre along the bridge from mid-stream, span, rise }], pointed (two-centred) arches springing
 * at `spring` over the water. The deck rises toward the middle by `hump`.
 */
function* stoneBridge(c, river, { offset, deck, spring = 1.2, arches, width = 6.4, stone = SAND, rings = [LIME_PALE, BASALT_DARK], hump = 0, extend = 22, cutwaters = true }) {
  const { w, terrain, track, G } = c;
  const f = terrain.features(river);
  const x0 = track.X(f.zr) + offset;
  const z0 = terrain.riverZ(river, f, x0);
  const slope = terrain.riverSlope(river, f, x0);
  const n = Math.hypot(slope, 1);
  const dir = [-slope / n, 1 / n];        // along the bridge, across the stream
  const lat = [dir[1], -dir[0]];          // across the bridge
  const water = f.level;
  const reach = Math.max(...arches.map((a) => Math.abs(a.s) + a.span / 2));
  const half = reach + extend;
  const P = (s, u, y) => [x0 + dir[0] * s + lat[0] * u, y, z0 + dir[1] * s + lat[1] * u - c.zRef];
  const ground = (s) => G(x0 + dir[0] * s, z0 + dir[1] * s);
  const deckAt = (s) => {
    const level = water + deck - hump * (s / reach) * (s / reach);
    const ramp = smooth(reach + 2, half, Math.abs(s));
    return Math.max(ground(s) + 0.35, level + (ground(s) + 0.35 - level) * ramp);
  };
  const openAt = (s) => {
    for (const a of arches) {
      const t = Math.abs(s - a.s), h = a.span / 2;
      if (t >= h) continue;
      const cc = (a.rise * a.rise - h * h) / (2 * h);
      const rho = h + cc;
      return water + spring + Math.sqrt(Math.max(0, rho * rho - (t + cc) * (t + cc)));
    }
    return null;
  };
  const bedAt = (s) => Math.min(ground(s), water - 0.6) - 1.4;

  // the body, sliced along its length: arch soffits where it is open, solid down to the bed elsewhere
  const ds = 0.6;
  paint(w, KIND.ASHLAR, stone);
  for (let s = -half; s < half - 1e-6; s += ds) {
    const s1 = Math.min(half, s + ds);
    const o0 = openAt(s), o1 = openAt(s1);
    const open = o0 !== null && o1 !== null;
    const b0 = open ? o0 : bedAt(s), b1 = open ? o1 : bedAt(s1);
    const t0 = deckAt(s), t1 = deckAt(s1);
    w.hexa(
      [P(s, -width / 2, b0), P(s1, -width / 2, b1), P(s1, width / 2, b1), P(s, width / 2, b0)],
      [P(s, -width / 2, t0), P(s1, -width / 2, t1), P(s1, width / 2, t1), P(s, width / 2, t0)],
      { side1: s1 < half - 1e-6, side3: s > -half + 1e-6, bottom: !open },
    );
  }
  yield;
  // parapets and their coping
  for (let s = -half; s < half - 1e-6; s += ds * 2) {
    const s1 = Math.min(half, s + ds * 2);
    const t0 = deckAt(s), t1 = deckAt(s1);
    for (const side of [-1, 1]) {
      const u0 = side * (width / 2 - 0.38), u1 = side * width / 2;
      paint(w, KIND.ASHLAR, stone);
      w.hexa([P(s, u0, t0), P(s1, u0, t1), P(s1, u1, t1), P(s, u1, t0)], [P(s, u0, t0 + 0.85), P(s1, u0, t1 + 0.85), P(s1, u1, t1 + 0.85), P(s, u1, t0 + 0.85)], { bottom: true, side1: true, side3: true });
      paint(w, KIND.COPING, LIME);
      w.hexa([P(s, u0 - 0.05, t0 + 0.85), P(s1, u0 - 0.05, t1 + 0.85), P(s1, u1 + 0.05, t1 + 0.85), P(s, u1 + 0.05, t0 + 0.85)],
        [P(s, u0 - 0.05, t0 + 0.97), P(s1, u0 - 0.05, t1 + 0.97), P(s1, u1 + 0.05, t1 + 0.97), P(s, u1 + 0.05, t0 + 0.97)], { bottom: true, side1: true, side3: true });
    }
  }
  // voussoirs round every arch on both faces, alternately pale and dark
  for (const a of arches) {
    const N = Math.max(10, Math.round(a.span * 1.1));
    const ring = (k) => {
      const s = a.s - a.span / 2 + (a.span * k) / N;
      const y = openAt(Math.min(a.s + a.span / 2 - 0.01, Math.max(a.s - a.span / 2 + 0.01, s))) ?? water + spring;
      return [s, y + 0.3];
    };
    for (const side of [-1, 1]) {
      for (let k = 0; k < N; k++) {
        const [sa, ya] = ring(k), [sb, yb] = ring(k + 1);
        paint(w, KIND.COPING, rings[k % rings.length]);
        w.beam(P(sa, side * (width / 2 + 0.04), ya), P(sb, side * (width / 2 + 0.04), yb), 0.62, 0.22);
      }
    }
  }
  // cutwaters before and behind every pier in the stream
  if (cutwaters) {
    const piers = [];
    const sorted = arches.slice().sort((p, q) => p.s - q.s);
    for (let i = 0; i < sorted.length - 1; i++) piers.push([(sorted[i].s + sorted[i].span / 2 + sorted[i + 1].s - sorted[i + 1].span / 2) / 2, (sorted[i + 1].s - sorted[i + 1].span / 2) - (sorted[i].s + sorted[i].span / 2)]);
    paint(w, KIND.ASHLAR, stone);
    for (const [s, thick] of piers) {
      const ph = Math.max(0.6, thick / 2 - 0.1);
      const top = water + spring + 0.8, bot = bedAt(s);
      for (const side of [-1, 1]) {
        const e = side * width / 2, tip = side * (width / 2 + ph * 1.6);
        w.hexa([P(s - ph, e, bot), P(s + ph, e, bot), P(s + 0.06, tip, bot), P(s - 0.06, tip, bot)], [P(s - ph, e, top), P(s + ph, e, top), P(s + 0.06, tip, top - 0.6), P(s - 0.06, tip, top - 0.6)]);
      }
    }
  }
  yield;
}

// ------------------------------------------------------------------------------------------- castles
/** A ring of curtain wall with towers round a hilltop, ruined in places, with a keep. */
function* fortress(c, cx, cz, { r = 24, height = 7, stone = ROCK, towers = 5, keep = true, ruin = 0.3, seed = 1, watchtower = 0 }) {
  const { w, G } = c;
  const N = 20;
  const pts = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    const rr = r * (0.82 + 0.32 * hashFloat(seed, k, 3));
    const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
    pts.push([x, G(x, z), z]);
  }
  for (let k = 0; k < N; k++) {
    const a = pts[k], b = pts[(k + 1) % N];
    if (hashFloat(seed, k, 5) < ruin * 0.35) continue;          // a breach
    const h = height * (1 - ruin * 0.7 * hashFloat(seed, k, 6));
    paint(c.w, KIND.ASHLAR, hashFloat(seed, k, 8) < 0.2 ? ROCK_DARK : stone);
    prism(c, a, b, 0.85, -2.2, h);
    if (hashFloat(seed, k, 7) > ruin) {
      for (const t of [0.15, 0.5, 0.85]) {
        const p = [a[0] + (b[0] - a[0]) * (t - 0.08), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * (t - 0.08)];
        const q = [a[0] + (b[0] - a[0]) * (t + 0.08), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * (t + 0.08)];
        prism(c, p, q, 0.85, h, h + 1.1);
      }
    }
  }
  for (let k = 0; k < N; k += Math.round(N / towers)) {
    const [x, y, z] = pts[k];
    const th = height + 2.5 - ruin * 3 * hashFloat(seed, k, 9);
    paint(w, KIND.ASHLAR, stone);
    w.cylinder(x, y - 2.5, z - c.zRef, 3.0, 2.8, th + 2.5, 14, { cap: true });
    paint(w, KIND.IRON, CAVE);
    w.cube(x, y + th - 2.4, z - c.zRef, 0.3, 1.2, 6.0);
    w.cube(x, y + th - 2.4, z - c.zRef, 6.0, 1.2, 0.3);
  }
  yield;
  if (keep) {
    const y = G(cx, cz);
    paint(w, KIND.ASHLAR, stone);
    w.box(cx - 5, y - 2.5, cz - 5 - c.zRef, cx + 5, y + height + 6 - ruin * 3, cz + 5 - c.zRef, { bottom: true });
    paint(w, KIND.IRON, CAVE);
    for (const [dx, dz, sx, sz] of [[5.02, 0, 0.1, 0.8], [-5.02, 0, 0.1, 0.8], [0, 5.02, 0.8, 0.1], [0, -5.02, 0.8, 0.1]]) {
      w.cube(cx + dx, y + height + 2, cz + dz - c.zRef, sx, 1.6, sz);
      w.cube(cx + dx, y + 4, cz + dz - c.zRef, sx, 1.4, sz);
    }
  }
  if (watchtower) {
    // Zerzevan's watchtower: a tall square tower of dressed stone that stands over the whole plain
    const tx = cx + r * 0.35, tz = cz - r * 0.2, y = G(tx, tz);
    paint(w, KIND.ASHLAR, stone);
    w.box(tx - 3.6, y - 2.5, tz - 3.6 - c.zRef, tx + 3.6, y + watchtower, tz + 3.6 - c.zRef, { bottom: true });
    paint(w, KIND.COPING, LIME_PALE);
    for (const yy of [y + watchtower * 0.33, y + watchtower * 0.66]) w.box(tx - 3.7, yy, tz - 3.7 - c.zRef, tx + 3.7, yy + 0.3, tz + 3.7 - c.zRef);
    paint(w, KIND.IRON, CAVE);
    for (const yy of [0.25, 0.5, 0.8]) for (const [dx, dz, sx, sz] of [[3.62, 0, 0.1, 0.55], [-3.62, 0, 0.1, 0.55], [0, 3.62, 0.55, 0.1], [0, -3.62, 0.55, 0.1]]) {
      w.cube(tx + dx, y + watchtower * yy, tz + dz - c.zRef, sx, 1.5, sz);
    }
  }
  yield;
}

/** A roofless church: nave walls, a rounded apse and an arched west door. */
function ruinedChurch(c, x, z, yaw, { stone = ROCK, seed = 3 } = {}) {
  const y = c.G(x, z);
  at(c, x, y, z, yaw, () => {
    const { w } = c;
    const L = 17, W = 10;
    paint(w, KIND.ASHLAR, stone);
    for (let i = 0; i < 8; i++) {
      for (const sx of [-W / 2, W / 2 - 0.9]) {
        const h = 5.5 + 2.5 * hashFloat(seed, i, sx > 0 ? 1 : 2) - (i > 5 ? 2 : 0);
        w.box(sx, -1.5, -L / 2 + (i * L) / 8, sx + 0.9, h, -L / 2 + ((i + 1) * L) / 8 - 0.05, { bottom: true });
      }
    }
    // west front with the door, east apse
    w.box(-W / 2, -1.5, L / 2 - 0.9, -1.2, 8.2, L / 2, { bottom: true });
    w.box(1.2, -1.5, L / 2 - 0.9, W / 2, 8.6, L / 2, { bottom: true });
    w.box(-1.2, 3.4, L / 2 - 0.9, 1.2, 8.4, L / 2, { bottom: true });
    for (let k = 0; k < 7; k++) {
      const a0 = Math.PI + (k / 7) * Math.PI, a1 = Math.PI + ((k + 1) / 7) * Math.PI;
      const p = [Math.cos(a0) * 4.2, Math.sin(a0) * 4.2 - L / 2], q = [Math.cos(a1) * 4.2, Math.sin(a1) * 4.2 - L / 2];
      const h = 4.5 + 2 * hashFloat(seed, k, 4);
      w.hexa([[p[0], -1.5, p[1]], [q[0], -1.5, q[1]], [q[0] * 0.8, -1.5, q[1] * 0.8 + 0.2 * (-L / 2)], [p[0] * 0.8, -1.5, p[1] * 0.8 + 0.2 * (-L / 2)]],
        [[p[0], h, p[1]], [q[0], h, q[1]], [q[0] * 0.8, h, q[1] * 0.8 + 0.2 * (-L / 2)], [p[0] * 0.8, h, p[1] * 0.8 + 0.2 * (-L / 2)]]);
    }
    archRing(w, wallFrame(0, 0, L / 2, 0), 0, 0, 2.2, 3.4, { size: 0.3, depth: 0.2 });
  });
}

// ------------------------------------------------------------------------------------------- shrines
/** Türbe: a small square tomb with a drum and dome, limewashed so it shines from far off. */
function turbe(c, x, z, yaw, s = 1, { dome = WHITEWASH } = {}) {
  const y = c.G(x, z);
  at(c, x, y, z, yaw, () => {
    const { w } = c;
    paint(w, KIND.PLASTER, WHITEWASH);
    w.box(-2.6 * s, -1.2, -2.6 * s, 2.6 * s, 4.2 * s, 2.6 * s, { bottom: true });
    w.cylinder(0, 4.2 * s, 0, 2.25 * s, 2.25 * s, 0.9 * s, 8, { smooth: false, cap: false });
    paint(w, dome === LEAD ? KIND.LEAD : KIND.PLASTER, dome);
    const R = 2.25 * s, N = 7;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * (Math.PI / 2), a1 = ((i + 1) / N) * (Math.PI / 2);
      w.cylinder(0, 5.1 * s + R * Math.sin(a0), 0, R * Math.cos(a0), R * Math.cos(a1), R * (Math.sin(a1) - Math.sin(a0)), 16, { cap: i === N - 1 });
    }
    finial(w, 0, 5.1 * s + R - 0.05, 0, 0.55 * s);
    const F = faces(0, 0, 5.2 * s, 5.2 * s);
    paint(w, KIND.TIMBER, 0x2a2018);
    w.poly(pointedOutline(1.0 * s, 0, 2.2 * s).pts.map(([u, v]) => F.front(u, v, 0.03)), F.front.normal);
    paint(w, KIND.PAINT, 0x2f5a3a);   // the green of a saint's tomb on the window grilles
    for (const f of [F.left, F.right, F.back]) w.poly(pointedOutline(0.7 * s, 1.4 * s, 1.4 * s).pts.map(([u, v]) => f(u, v, 0.03)), f.normal);
  });
}

// ------------------------------------------------------------------------------------------- tells
/** An excavated tell: dark trenches cut into its top and a sheet roof on posts over the main trench. */
function excavation(c, p, { roof = true } = {}) {
  const { w, G } = c;
  const [sx, sy, sz] = summit(c, p);
  paint(w, KIND.PLASTER, EARTH);
  for (let i = -1; i <= 1; i++) {
    for (let j = 0; j <= 1; j++) {
      const x = sx + i * 7.5, z = sz + (j - 0.5) * 7.5, y = G(x, z);
      w.box(x - 3, y - 0.6, z - 3 - c.zRef, x + 3, y + 0.06, z + 3 - c.zRef, { bottom: true });
    }
  }
  if (!roof) return;
  paint(w, KIND.IRON, 0x4a4a46);
  for (const i of [-1, 1]) for (const j of [-1, 0, 1]) {
    const x = sx + i * 11, z = sz + j * 7, y = G(x, z);
    w.box(x - 0.1, y - 0.5, z - 0.1 - c.zRef, x + 0.1, sy + 5.2, z + 0.1 - c.zRef);
  }
  paint(w, KIND.RUST, 0x9a958a);
  w.box(sx - 12, sy + 5.2, sz - 8.5 - c.zRef, sx + 12, sy + 5.35, sz + 8.5 - c.zRef, {});
}

// ------------------------------------------------------------------------------------------- rock faces
/**
 * A cliff on the line side of a hill, with openings cut or worn into it: caves (Birkleyn), rows of rock
 * tombs (Ayn Dar, Eğil's kings) and, for Birkleyn, the Assyrian king carved beside the cave mouth.
 */
function cliff(c, p, { width = 48, rock = ROCK, caves = [], tombs = 0, assyrian = false, seed = 7, at = 0.66 }) {
  const { w, G, track } = c;
  const toLine = Math.sign(track.X(p.z) - p.x) || 1;
  // The face is cut into the line side of the hill: each column runs from the foot of the face up to the
  // ground a few metres behind it, so the top melts into the hillside and the hill seems sliced open.
  const fx = p.x + toLine * p.r * at, fz = p.z;
  const y = G(fx, fz);
  const F = wallFrame(fx, y, fz - c.zRef, toLine > 0 ? Math.PI / 2 : -Math.PI / 2);
  const ground = (u, n) => { const q = F(u, 0, n); return G(q[0], q[2] + c.zRef) - y; };
  const foot = (u) => ground(u, 1.5) - 1.8;
  // warm, broken rock in the colours the ground itself gives a steep face, so the cut and the hill are one
  const tones = [0x8a7562, 0x7a6655, 0x957f69, 0x6e5d4f];
  for (let u = -width / 2; u < width / 2; u += 2.4) {
    const k = Math.floor((u + width) * 10);
    const lean = 0.15 + 0.6 * hashFloat(seed, k, 3);
    const bottom = Math.min(foot(u), foot(u + 2.5));
    const taper = 1 - 0.55 * Math.pow(Math.abs(u + 1.2) / (width / 2), 2);
    // the top stays just under the slope behind, so no edge of it shows against the hill
    const behind = ground(u + 1.2, -6) - 0.9 + 1.4 * hashFloat(seed, k, 1);
    const top = bottom + (behind - bottom) * taper;
    if (top - bottom < 2) continue;
    paint(w, KIND.STONE, tones[Math.floor(hashFloat(seed, k, 2) * 4)]);
    relief(w, F, u, bottom, u + 2.55, top, -16, lean);
    // beds of harder rock standing out as ledges
    paint(w, KIND.STONE, ROCK_DARK);
    for (const f of [0.35, 0.7]) if (hashFloat(seed, k, 4 + f * 10) < 0.6) relief(w, F, u - 0.05, bottom + (top - bottom) * f, u + 2.6, bottom + (top - bottom) * f + 0.45, -1, lean + 0.35);
  }
  paint(w, KIND.IRON, CAVE);
  for (const cv of caves) {
    const base = Math.max(foot(cv.u - cv.w / 2), foot(cv.u + cv.w / 2)) + 1.2;
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      pts.push([cv.u + Math.cos(a) * cv.w / 2, base + Math.sin(a) * cv.h]);
    }
    w.poly(pts.map(([u, v]) => F(u, v, 0.95)), F.normal);
  }
  for (let i = 0; i < tombs; i++) {
    const u = -width * 0.38 + (i % 6) * (width * 0.76 / 5);
    const v = foot(u) + 3.5 + Math.floor(i / 6) * 4.2 + hashFloat(seed, i, 6) * 0.6;
    paint(w, KIND.STONE, 0xb3a891);
    relief(w, F, u - 0.95, v - 0.25, u + 0.95, v + 2.35, 0.75, 0.9);
    paint(w, KIND.IRON, CAVE);
    w.poly(pointedOutline(1.15, v, 1.85).pts.map(([a, b]) => F(u + a, b, 0.92)), F.normal);
  }
  if (assyrian) {
    // the king with his staff, in a smoothed panel, and lines of cuneiform beside him
    const cv = caves[0] ?? { u: 0, w: 6 };
    const u0 = cv.u + cv.w / 2 + 2.5, v0 = foot(u0) + 3.4;
    paint(w, KIND.COPING, 0xcdc2a6);
    relief(w, F, u0, v0, u0 + 3.4, v0 + 4.2, 0.7, 0.95);
    paint(w, KIND.STONE, 0x6b5f50);
    relief(w, F, u0 + 0.7, v0 + 0.4, u0 + 1.5, v0 + 2.9, 0.95, 1.03);                 // the robe
    const head = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; head.push([u0 + 1.1 + Math.cos(a) * 0.32, v0 + 3.25 + Math.sin(a) * 0.36]); }
    w.poly(head.map(([a, b]) => F(a, b, 1.03)), F.normal);
    relief(w, F, u0 + 1.8, v0 + 0.4, u0 + 1.88, v0 + 3.6, 0.95, 1.03);                // the staff
    relief(w, F, u0 + 1.4, v0 + 2.5, u0 + 1.85, v0 + 2.62, 0.95, 1.03);               // the raised arm
    for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) {
      const a = u0 + 2.2 + k * 0.26, b = v0 + 0.6 + r * 0.55;
      relief(w, F, a, b, a + 0.16 + 0.06 * hashFloat(seed, r, k), b + 0.07, 0.95, 1.0);
    }
  }
}

// ------------------------------------------------------------------------------------------- Karacadağ
/** Kıl çadır: a long low tent of black goat hair on its poles, open along one side. */
function tent(c, x, z, yaw) {
  const y = c.G(x, z);
  at(c, x, y, z, yaw, () => {
    const { w } = c;
    const L = 4.6, D = 2.3, R = 2.25, E = 1.05;
    paint(w, KIND.PLASTER, TENT);
    for (const k of [-1, 1]) {
      const a = [-L, R, 0], b = [L, R, 0], cc = [L, E, k * D], d = [-L, E, k * D];
      const n = [0, 0.9, k * 0.44];
      w.quad(a, b, cc, d, n);
      w.quad(a, d, cc, b, [0, -0.9, -k * 0.44]);
    }
    // the back wall of cloth, and the ends
    w.quad([-L, 0, -D], [L, 0, -D], [L, E, -D], [-L, E, -D], [0, 0, -1]);
    w.quad([-L, 0, -D], [-L, E, -D], [L, E, -D], [L, 0, -D], [0, 0, 1]);
    for (const e of [-L, L]) {
      w.poly([[e, 0, -D], [e, E, -D], [e, R, 0], [e, 0, 0]], [Math.sign(e), 0, 0]);
      w.poly([[e, 0, 0], [e, R, 0], [e, E, -D], [e, 0, -D]], [-Math.sign(e), 0, 0]);
    }
    paint(w, KIND.TIMBER, 0x5a4532);
    for (let px = -L + 0.4; px <= L - 0.3; px += 2.2) w.beam([px, -0.2, 0], [px, R + 0.05, 0], 0.08);
    for (const px of [-L, -L / 2, 0, L / 2, L]) w.beam([px, 0, D], [px, E, D], 0.05);
    // bedding rolled at the back, a carpet out front
    paint(w, KIND.PAINT, 0x7a2a22);
    w.box(-L + 0.6, 0, -D + 0.1, L - 0.6, 0.45, -D + 0.6);
    paint(w, KIND.PAINT, 0x8c3a26);
    w.box(-1.6, 0, D + 0.3, 1.6, 0.03, D + 2.2);
  });
}

function sheep(c, x, z, yaw, k) {
  const y = c.G(x, z);
  at(c, x, y, z, yaw, () => {
    const { w } = c;
    const tone = [FLEECE, 0xcfc4ae, 0xe2dbca, 0x3a3430][k % 4 === 3 && hashFloat(k, 3) < 0.4 ? 3 : k % 3];
    paint(w, KIND.PLASTER, tone);
    w.box(-0.42, 0.32, -0.24, 0.42, 0.78, 0.24);
    paint(w, KIND.PLASTER, 0x2a2420);
    w.box(0.42, 0.5, -0.1, 0.66, 0.78, 0.1);
    for (const lx of [-0.3, 0.3]) for (const lz of [-0.15, 0.15]) w.box(lx - 0.04, 0, lz - 0.04, lx + 0.04, 0.34, lz + 0.04);
  });
}

/** A loose basalt boulder: a box with every corner pushed about. */
function boulder(c, x, z, s, k) {
  const y = c.G(x, z) - s * 0.3;
  const j = (i) => (hashFloat(k, i) - 0.5) * s * 0.55;
  const zz = z - c.zRef;
  paint(c.w, KIND.STONE, hashFloat(k, 40) < 0.5 ? 0x34302c : 0x403a34);
  c.w.hexa(
    [[x - s + j(1), y, zz - s + j(2)], [x + s + j(3), y, zz - s + j(4)], [x + s + j(5), y, zz + s + j(6)], [x - s + j(7), y, zz + s + j(8)]],
    [[x - s * 0.6 + j(9), y + s * (1.1 + 0.4 * hashFloat(k, 20)), zz - s * 0.6 + j(10)], [x + s * 0.6 + j(11), y + s * (0.9 + 0.5 * hashFloat(k, 21)), zz - s * 0.6 + j(12)],
      [x + s * 0.6 + j(13), y + s * (1.0 + 0.3 * hashFloat(k, 22)), zz + s * 0.6 + j(14)], [x - s * 0.6 + j(15), y + s * (0.8 + 0.4 * hashFloat(k, 23)), zz + s * 0.6 + j(16)]],
  );
}

/** Ağıl: a ring of dry-stone wall where the flock is penned at night. */
function sheepfold(c, x, z, r) {
  const pts = [];
  for (let k = 0; k <= 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    pts.push([px, c.G(px, pz), pz]);
  }
  paint(c.w, KIND.STONE, 0x3c3732);
  for (let k = 0; k < 14; k++) if (k !== 3) prism(c, pts[k], pts[k + 1], 0.35, -0.4, 1.3);
}

// ------------------------------------------------------------------------------------------- Çermik
/** Kaplıca: the domed bathhouse over the hot spring, its domes pierced with glass bulbs. */
function bathhouse(c, x, z, yaw) {
  const y = c.G(x, z);
  at(c, x, y, z, yaw, () => {
    const { w } = c;
    paint(w, KIND.ASHLAR, 0xb4a685);
    w.box(-8, -1.5, -5, 8, 4.6, 5, { bottom: true });
    const F = faces(0, 0, 16, 10);
    for (const [name, f] of Object.entries(F)) band(w, f, name === 'front' || name === 'back' ? 8 : 5, 3.3, 0.25, BASALT);
    paint(w, KIND.TIMBER, 0x2a2018);
    w.poly(pointedOutline(1.6, 0, 2.6).pts.map(([u, v]) => F.front(u - 4, v, 0.03)), F.front.normal);
    archRing(w, F.front, -4, 0, 1.6, 2.6, { size: 0.24 });
    paint(w, KIND.PLASTER, 0xd9d1bd);
    w.box(-8, 4.6, -5, 8, 4.9, 5, {});
    for (const [dx, R] of [[-4.2, 3.2], [1.6, 2.4], [5.6, 1.9]]) {
      paint(w, KIND.PLASTER, 0xd9d1bd);
      const N = 6;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * (Math.PI / 2), a1 = ((i + 1) / N) * (Math.PI / 2);
        w.cylinder(dx, 4.9 + R * Math.sin(a0), 0, R * Math.cos(a0), R * Math.cos(a1), R * (Math.sin(a1) - Math.sin(a0)), 16, { cap: i === N - 1 });
      }
      paint(w, KIND.GLASS, 0x6a7c80, { id: 120 });
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2, rr = R * 0.55;
        const yy = 4.9 + Math.sqrt(Math.max(0, R * R - rr * rr));
        w.cylinder(dx + Math.cos(a) * rr, yy - 0.05, Math.sin(a) * rr, 0.13, 0.08, 0.22, 6);
      }
    }
  });
}

// ------------------------------------------------------------------------------------------- Diyarbakır
/** The old city's own towers over the wall: Ulu Cami's square minaret and the bell tower of St. Giragos. */
function oldCityTowers(c) {
  const { plan, track, G } = c;
  const W = plan.wall;
  if (!W) return;
  const behind = (z, extra) => { const x = track.X(z) + wallOffset(plan, z) + plan.side * extra; return [x, G(x, z), z]; };
  {
    // Ulu Cami: a square minaret, its shaft in plain courses with pale bands, a small lead cap
    const [x, y, z] = behind(W.gate - 45, 30);
    at(c, x, y, z, 0, () => {
      const { w } = c;
      paint(w, KIND.ASHLAR, BASALT);
      w.box(-2.4, -1.5, -2.4, 2.4, 25, 2.4, { bottom: true });
      const F = faces(0, 0, 4.8, 4.8);
      for (const f of Object.values(F)) {
        for (const yy of [6, 12.5, 19, 24.2]) band(w, f, 2.4, yy, 0.35, LIME);
        paint(w, KIND.IRON, CAVE);
        w.poly(pointedOutline(0.8, 20.2, 2.4).pts.map(([u, v]) => f(u, v, 0.03)), f.normal);
      }
      paint(w, KIND.COPING, LIME);
      w.box(-2.75, 25, -2.75, 2.75, 25.35, 2.75, {});
      paint(w, KIND.LEAD, LEAD);
      w.frustum(0, 25.35, 0, 4.2, 4.2, 0.05, 0.05, 3.4);
      finial(w, 0, 28.7, 0, 0.8);
      // the long low prayer hall beside it, its roof flat and its courtyard face arcaded
      paint(w, KIND.ASHLAR, BASALT);
      w.box(3, -1.5, -6, 34, 9, 6, { bottom: true });
      paint(w, KIND.LEAD, LEAD);
      w.box(3, 9, -6, 34, 9.25, 6, {});
      paint(w, KIND.ASHLAR, BASALT);
      w.box(16, 9, -4, 21, 13, 4, {});
      w.frustum(18.5, 13, 0, 5.4, 8.4, 2.6, 2.6, 2.6);
    });
  }
  {
    // St. Giragos: a square bell tower with an open belfry under a pyramid, and its cross
    const [x, y, z] = behind(W.gate + 120, 55);
    at(c, x, y, z, 0, () => {
      const { w } = c;
      paint(w, KIND.ASHLAR, BASALT);
      w.box(-2.3, -1.5, -2.3, 2.3, 18, 2.3, { bottom: true });
      paint(w, KIND.COPING, LIME);
      w.box(-2.5, 18, -2.5, 2.5, 18.35, 2.5, {});
      for (const i of [-1, 1]) for (const j of [-1, 1]) w.box(i * 2.2 - 0.3, 18.35, j * 2.2 - 0.3, i * 2.2 + 0.3, 21.6, j * 2.2 + 0.3, {});
      w.box(-2.5, 21.6, -2.5, 2.5, 21.95, 2.5, {});
      paint(w, KIND.IRON, 0x3a3226);
      w.cylinder(0, 19.2, 0, 0.55, 0.75, 1.1, 10);
      paint(w, KIND.LEAD, LEAD);
      w.frustum(0, 21.95, 0, 5.0, 5.0, 0.05, 0.05, 3.2);
      paint(w, KIND.IRON, 0x2a2622);
      w.beam([0, 25.1, 0], [0, 26.7, 0], 0.09);
      w.beam([-0.45, 26.15, 0], [0.45, 26.15, 0], 0.08);
      // the church roof beside it
      paint(w, KIND.ASHLAR, BASALT);
      w.box(3, -1.5, -7, 26, 8.5, 7, { bottom: true });
      paint(w, KIND.RUST, 0x8a8478);
      w.hexa([[2.6, 8.5, -7.4], [26.4, 8.5, -7.4], [26.4, 8.5, 7.4], [2.6, 8.5, 7.4]], [[2.6, 8.5, -7.4], [26.4, 8.5, -7.4], [26.4, 11.6, 0], [2.6, 11.6, 0]], { bottom: true });
      w.hexa([[2.6, 8.5, 7.4], [26.4, 8.5, 7.4], [26.4, 8.5, -7.4], [2.6, 8.5, -7.4]], [[2.6, 8.5, 7.4], [26.4, 8.5, 7.4], [26.4, 11.6, 0], [2.6, 11.6, 0]], { bottom: true });
    });
  }
}

// ------------------------------------------------------------------------------------------- dispatch
export function* writeLandmarks(w, seg, plan, helpers, zRef) {
  const { track, terrain, world } = helpers;
  const { layout, regions } = world;
  const c = { w, zRef, track, terrain, plan, G: (x, z) => terrain.height(x, z) };
  const peaks = regions.peaksOf(seg);
  const river = adjacent(layout, seg, 'river');
  const lake = adjacent(layout, seg, 'lake');
  const far = -plan.side;             // the side of the line away from the town
  const rand = (i, k = 0) => hashFloat(seg.seed & 0xffff, i, k);

  switch (plan.key) {
    case 'diyarbakir': {
      oldCityTowers(c);
      yield;
      // On Gözlü Köprü: ten low pointed arches of black basalt over the wide Dicle
      if (river) {
        const arches = [];
        for (let i = 0; i < 10; i++) arches.push({ s: (i - 4.5) * 11.8, span: 8.6, rise: 5.2 });
        yield* stoneBridge(c, river, { offset: far * stationOf(seg).bridge.offset, deck: 9.2, spring: 0.9, arches, width: 6.0, stone: BASALT, rings: [BASALT_DARK, BASALT], hump: 0.8, extend: 26 });
      }
      break;
    }
    case 'bismil':
    case 'ergani': {
      for (const p of peaks) if (p.mound) excavation(c, p, { roof: true });
      if (plan.key === 'ergani') {
        // Makam Dağı: the prophet Zülküf's shrine on the summit, its little mosque and the old fortress
        const p = peaks.find((q) => q.shrine);
        if (p) {
          const [x, , z] = summit(c, p);
          turbe(c, x, z, faceLine(c, x, z), 2.2);
          turbe(c, x + 14, z + 6, faceLine(c, x, z), 1.3, { dome: LEAD });
          at(c, x - 12, c.G(x - 12, z + 4), z + 4, 0, () => minaret(w, 0, 0, 93));
          yield* fortress(c, x - 6, z - 4, { r: 30, height: 5, stone: ROCK, towers: 4, keep: false, ruin: 0.65, seed: seg.seed });
        }
      }
      break;
    }
    case 'silvan': {
      // Malabadi Köprüsü: one great pointed arch leaping the Batman Çayı, the deck humped over it
      if (river) {
        yield* stoneBridge(c, river, {
          offset: far * stationOf(seg).bridge.offset, deck: 15, spring: 1.2, width: 7.2, stone: SAND, rings: [LIME_PALE, 0x9a8460], hump: 6.5, extend: 24,
          arches: [{ s: 0, span: 34, rise: 20 }, { s: -24.5, span: 5, rise: 4 }, { s: 24.5, span: 5, rise: 4 }],
        });
      }
      break;
    }
    case 'hazro': {
      const p = peaks.find((q) => q.cliff);
      if (p) cliff(c, p, { width: 58, rock: 0x9a8e7d, tombs: 12, seed: seg.seed });
      break;
    }
    case 'kulp': {
      // Taşköprü over the Sarım Çayı in its gorge, and Kefrun Kalesi on its crag
      if (river) {
        yield* stoneBridge(c, river, {
          offset: far * stationOf(seg).bridge.offset, deck: 13, spring: 1.0, width: 5.2, stone: 0x9d968a, rings: [0xb8afa0, 0x857d72], hump: 2.2, extend: 20,
          arches: [{ s: 0, span: 22, rise: 12.5 }],
        });
      }
      const p = peaks.find((q) => q.crag);
      if (p) { const [x, , z] = summit(c, p); yield* fortress(c, x, z, { r: 20, height: 7, stone: 0x958d80, towers: 4, ruin: 0.45, seed: seg.seed }); }
      break;
    }
    case 'lice': {
      const p = peaks.find((q) => q.cliff);
      if (p) {
        cliff(c, p, {
          width: 70, rock: 0xa09585, assyrian: true, seed: seg.seed,
          caves: [{ u: -14, w: 9, h: 8 }, { u: 4, w: 6.5, h: 6 }, { u: 19, w: 4.5, h: 4 }],
        });
      }
      break;
    }
    case 'egil': {
      // Eğil Kalesi on the rock over the dam lake, the Assyrian kings' tombs cut in its face
      const crag = peaks.find((q) => q.lakeCrag);
      if (crag) {
        const [sx, , sz] = summit(c, crag);
        yield* fortress(c, sx, sz, { r: 26, height: 8, stone: 0x9a8f7e, towers: 6, ruin: 0.3, seed: seg.seed + 1 });
        cliff(c, { x: sx, z: sz, r: 60 }, { width: 40, rock: 0x948977, tombs: 6, seed: seg.seed + 2, at: 0.7 });
      }
      // the prophets' tombs (Elyesa and Zülkifl) on Nebi Harun Tepesi, with their mosque's minaret
      const p = peaks.find((q) => q.tombs);
      if (p) {
        const [x, y, z] = summit(c, p);
        const yaw = faceLine(c, x, z);
        turbe(c, x - 4, z - 5, yaw, 1.1);
        turbe(c, x - 4, z + 5, yaw, 1.1);
        at(c, x + 7, y, z, 0, () => minaret(w, 0, 0, 92));
      }
      break;
    }
    case 'cermik': {
      // Haburman Köprüsü: a high Artuqid arch with two small ones, over the Sinek Çayı
      if (river) {
        yield* stoneBridge(c, river, {
          offset: far * stationOf(seg).bridge.offset, deck: 12, spring: 1.0, width: 6.0, stone: SAND, rings: [LIME_PALE, BASALT_DARK], hump: 3.5, extend: 22,
          arches: [{ s: 0, span: 22, rise: 13 }, { s: -17, span: 6, rise: 4.5 }, { s: 17, span: 6, rise: 4.5 }],
        });
      }
      // the bathhouse over the hot spring
      for (let i = 0; i < 12; i++) {
        const d = far * (52 + i * 6), z = plan.zc - 150 + i * 8;
        if (free(c, d, z, 11)) { const x = track.X(z) + d; bathhouse(c, x, z, faceLine(c, x, z)); break; }
      }
      break;
    }
    case 'cungus': {
      const p = peaks.find((q) => q.crag);
      if (p) { const [x, , z] = summit(c, p); yield* fortress(c, x, z, { r: 22, height: 8, stone: 0x9d927f, towers: 5, ruin: 0.4, seed: seg.seed }); }
      for (let i = 0; i < 10; i++) {
        const d = plan.side * (150 + i * 12), z = plan.zc + 240 - i * 10;
        if (free(c, d, z, 14)) { const x = track.X(z) + d; ruinedChurch(c, x, z, faceLine(c, x, z), { stone: 0xa49884, seed: seg.seed }); break; }
      }
      break;
    }
    case 'karacadag': {
      // the semi-nomads' camp: black tents, the flock, a stone fold, and basalt everywhere
      const campD = far * 95, campZ = plan.zc + 120;
      let placed = 0;
      for (let i = 0; i < 9 && placed < 5; i++) {
        const d = campD + far * (rand(i, 1) - 0.5) * 60, z = campZ + (rand(i, 2) - 0.5) * 130;
        if (!free(c, d, z, 7)) continue;
        const x = track.X(z) + d;
        tent(c, x, z, faceLine(c, x, z) + (rand(i, 3) - 0.5) * 0.6);
        placed++;
      }
      { const z = campZ - 90, d = campD + far * 30; if (free(c, d, z, 10)) sheepfold(c, track.X(z) + d, z, 9); }
      for (let i = 0; i < 70; i++) {
        const z = campZ + 60 + (rand(i, 4) - 0.5) * 90, d = campD + far * (40 + rand(i, 5) * 70);
        if (!free(c, d, z, 1)) continue;
        sheep(c, track.X(z) + d, z, rand(i, 6) * 6.28, i);
      }
      yield;
      for (let i = 0; i < 700; i++) {
        const z = plan.zc + (rand(i, 7) - 0.5) * 1100;
        const d = (rand(i, 8) < 0.5 ? -1 : 1) * (9 + Math.pow(rand(i, 9), 1.4) * 300);
        const s = 0.35 + Math.pow(rand(i, 10), 1.8) * 1.6;
        if (!free(c, d, z, s + 1)) continue;
        boulder(c, track.X(z) + d, z, s, (seg.seed & 0xffff) + i * 7);
        if (i % 120 === 119) yield;
      }
      break;
    }
    case 'cinar': {
      // Zerzevan Kalesi: the Roman frontier fort on its hill, the watchtower over the plain
      const p = peaks.find((q) => q.fort);
      if (p) {
        const [x, , z] = summit(c, p);
        yield* fortress(c, x, z, { r: 34, height: 8, stone: 0xb3a487, towers: 6, keep: false, ruin: 0.35, seed: seg.seed, watchtower: 19 });
        ruinedChurch(c, x - 10, z + 8, 0.4, { stone: 0xb3a487, seed: seg.seed + 5 });
      }
      for (let i = 0; i < 160; i++) {
        const z = plan.zc + (rand(i, 7) - 0.5) * 900;
        const d = (rand(i, 8) < 0.5 ? -1 : 1) * (10 + Math.pow(rand(i, 9), 1.5) * 220);
        const s = 0.3 + Math.pow(rand(i, 10), 2.4) * 1.1;
        if (free(c, d, z, s + 1)) boulder(c, track.X(z) + d, z, s, (seg.seed & 0xffff) + i * 13);
      }
      break;
    }
    default:
      break;
  }
}
