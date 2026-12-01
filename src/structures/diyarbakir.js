// Diyarbakır yapıları: karataş (bazalt) evler, düz toprak damlar ve korkuluk duvarları, kireç taşından
// bantlar (siyah-beyaz "ablak" örgü), ahşap cumbalar, sivri kemerli kapılar ve kubbeli, çizgili minareli
// bir cami. Hepsi kodla, buildkit'in yazıcısıyla üretilir: ön yüz +Z, zemin y = 0, temel -1.1'e iner.
import { KIND } from './materials.js';
import { builtWriter, paint, wallFrame, panel, relief, window_, walls } from './buildkit.js';
import { wallOffset, WALL_STEP } from '../world/town.js';
import { hashFloat } from '../core/rng.js';

export const BASALT = 0x403c38;       // karataş
export const BASALT_DARK = 0x33302d;
export const LIME = 0xc9bd9f;         // kireç taşı
export const LIME_PALE = 0xd9cfb6;
const EARTH = 0x8f7c5e;               // toprak dam
const WOOD = 0x4a3524;
const WOOD_DARK = 0x2e2117;
const LEAD = 0x6f747b;                // kurşun kaplı kubbe ve külah
const GILT = 0xb38a36;

export const faces = (cx, cz, sx, sz) => ({
  front: wallFrame(cx, 0, cz + sz / 2, 0),
  back: wallFrame(cx, 0, cz - sz / 2, Math.PI),
  right: wallFrame(cx + sx / 2, 0, cz, Math.PI / 2),
  left: wallFrame(cx - sx / 2, 0, cz, -Math.PI / 2),
});
/** Half the length of each face, for bands that run round a block. */
export const halves = (sx, sz) => ({ front: sx / 2, back: sx / 2, right: sz / 2, left: sz / 2 });

export function plinth(w, cx, cz, sx, sz, top = 0.35, hex = BASALT_DARK) {
  paint(w, KIND.ASHLAR, hex);
  w.box(cx - sx / 2 - 0.06, -1.15, cz - sz / 2 - 0.06, cx + sx / 2 + 0.06, top, cz + sz / 2 + 0.06, { bottom: true });
}

/** A pale limestone course standing a little proud of the wall. */
export function band(w, F, half, y, h = 0.2, hex = LIME) {
  paint(w, KIND.COPING, hex);
  relief(w, F, -half - 0.04, y, half + 0.04, y + h, 0, 0.04);
}

/** Alternate black and white courses up a face: the ablak work of the city's great buildings. */
export function ablaq(w, F, half, y0, y1, course = 0.42) {
  for (let y = y0 + course; y + course <= y1; y += course * 2) band(w, F, half, y, course, LIME);
}

/**
 * Toprak dam: a flat earth roof inside a low parapet, the parapet capped with limestone, and timber
 * water spouts (çörten) through it. Returns the height of the coping.
 */
export function flatRoof(w, cx, cz, sx, sz, top, { kind = KIND.ASHLAR, hex = BASALT, mode = 2, parapet = 0.7, cope = LIME, spouts = true } = {}) {
  const x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
  const t = 0.32;
  paint(w, KIND.PLASTER, EARTH);
  w.box(x0 + 0.05, top - 0.25, z0 + 0.05, x1 - 0.05, top, z1 - 0.05, { bottom: true });
  paint(w, kind, hex, { mode });
  w.box(x0, top, z0, x1, top + parapet, z0 + t, { bottom: true });
  w.box(x0, top, z1 - t, x1, top + parapet, z1, { bottom: true });
  w.box(x0, top, z0 + t, x0 + t, top + parapet, z1 - t, { bottom: true });
  w.box(x1 - t, top, z0 + t, x1, top + parapet, z1 - t, { bottom: true });
  paint(w, KIND.COPING, cope);
  const y = top + parapet, c = 0.05;
  w.box(x0 - c, y, z0 - c, x1 + c, y + 0.12, z0 + t + c);
  w.box(x0 - c, y, z1 - t - c, x1 + c, y + 0.12, z1 + c);
  w.box(x0 - c, y, z0 + t + c, x0 + t + c, y + 0.12, z1 - t - c);
  w.box(x1 - t - c, y, z0 + t + c, x1 + c, y + 0.12, z1 - t - c);
  if (spouts) {
    paint(w, KIND.TIMBER, WOOD_DARK);
    for (const x of [x0 + sx * 0.22, x1 - sx * 0.22]) w.box(x - 0.08, top + 0.04, z1 - 0.1, x + 0.08, top + 0.18, z1 + 0.55);
  }
  return y + 0.12;
}

/** The outline of an equilateral pointed arch (sivri kemer) of the given span, from its sill v. */
export function pointedOutline(width, v, height, steps = 5) {
  const half = width / 2;
  const spring = v + height - width * 0.866;
  const pts = [[-half, v], [half, v], [half, spring]];
  for (let i = 1; i <= steps; i++) { const a = (i / steps) * (Math.PI / 3); pts.push([-half + width * Math.cos(a), spring + width * Math.sin(a)]); }
  for (let i = steps - 1; i >= 0; i--) { const a = (i / steps) * (Math.PI / 3); pts.push([half - width * Math.cos(a), spring + width * Math.sin(a)]); }
  return { pts, spring };
}

/** A ring of voussoirs round a pointed arch, alternately basalt and limestone. */
export function archRing(w, F, u, v, width, height, { n = 0.07, size = 0.2, depth = 0.14 } = {}) {
  const { pts } = pointedOutline(width + size, v, height + size * 0.5, 6);
  // walk from the right springing over the crown to the left one (skip the sill edge)
  const ring = pts.slice(1);
  for (let i = 0; i < ring.length - 1; i++) {
    const p = ring[i], q = ring[i + 1];
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01) continue;
    paint(w, KIND.COPING, i % 2 ? BASALT_DARK : LIME_PALE);
    w.beam(F(u + p[0], p[1], n), F(u + q[0], q[1], n), size, depth);
  }
}

/** A pointed window: glass in an ablak frame. */
export function pointedWindow(w, F, u, v, width, height, { id, bars = true }) {
  const { pts, spring } = pointedOutline(width, v, height);
  paint(w, KIND.GLASS, 0x2c3138, { id });
  w.poly(pts.map(([x, y]) => F(u + x, y, 0.04)), F.normal, pts.map(([x, y]) => [u + x, y]));
  if (bars) {
    paint(w, KIND.IRON, 0x1d1c1b);
    for (const f of [-0.25, 0.25]) relief(w, F, u + width * f - 0.02, v, u + width * f + 0.02, spring + 0.1, 0.04, 0.08);
    relief(w, F, u - width / 2, v + (spring - v) * 0.5, u + width / 2, v + (spring - v) * 0.5 + 0.04, 0.04, 0.08);
  }
  archRing(w, F, u, v, width, height, { size: 0.16, depth: 0.12 });
  paint(w, KIND.COPING, LIME);
  relief(w, F, u - width / 2 - 0.12, v - 0.12, u + width / 2 + 0.12, v, 0, 0.16);
}

/** A small barred ground-floor window in a limestone frame. */
export function barredWindow(w, F, u, v, width, height, { id }) {
  window_(w, F, u, v, width, height, { style: 'small', id, stone: LIME, frame: WOOD_DARK });
  paint(w, KIND.IRON, 0x1a1918);
  for (let k = 1; k < 4; k++) relief(w, F, u - width / 2 + (width * k) / 4 - 0.015, v, u - width / 2 + (width * k) / 4 + 0.015, v + height, 0.06, 0.1);
}

/** Taçkapı: a timber door under a pointed ablak arch. */
export function portal(w, F, u, width, height, { colour = WOOD, mode = 4, id = 40 } = {}) {
  const v = 0.12;
  const { pts, spring } = pointedOutline(width, v, height);
  paint(w, KIND.PAINT, colour, { mode, id });
  w.poly(pts.map(([x, y]) => F(u + x, y, 0.05)), F.normal, pts.map(([x, y]) => [u + x, y]));
  paint(w, KIND.TIMBER, WOOD_DARK);
  relief(w, F, u - 0.025, v, u + 0.025, spring + width * 0.4, 0.05, 0.09);                 // the meeting of the two leaves
  for (const y of [v + 0.5, v + (spring - v) * 0.55]) relief(w, F, u - width / 2, y, u + width / 2, y + 0.07, 0.05, 0.085);
  paint(w, KIND.IRON, 0x8a6a30);
  for (const s of [-1, 1]) relief(w, F, u + s * 0.14 - 0.03, v + 1.0, u + s * 0.14 + 0.03, v + 1.12, 0.08, 0.13);   // knockers
  archRing(w, F, u, v, width, height, { size: 0.22, depth: 0.16 });
  paint(w, KIND.COPING, LIME);
  for (const s of [-1, 1]) relief(w, F, u + s * (width / 2 + 0.11) - 0.11, v - 0.02, u + s * (width / 2 + 0.11) + 0.11, spring, 0, 0.16);
  relief(w, F, u - width / 2 - 0.3, v - 0.24, u + width / 2 + 0.3, v - 0.02, 0, 0.42);    // the step
}

/** Cumba: a timber bay window carried out over the street on raking struts. */
function cumba(w, F, u, v, width, height, depth, { id }) {
  const u0 = u - width / 2, u1 = u + width / 2;
  paint(w, KIND.TIMBER, WOOD);
  relief(w, F, u0 - 0.1, v - 0.2, u1 + 0.1, v, 0, depth + 0.08);                          // floor
  relief(w, F, u0 - 0.18, v + height, u1 + 0.18, v + height + 0.16, 0, depth + 0.2);       // its little roof
  relief(w, F, u0, v, u0 + 0.08, v + height, 0, depth);                                    // cheeks
  relief(w, F, u1 - 0.08, v, u1, v + height, 0, depth);
  relief(w, F, u0, v, u1, v + 0.75, depth - 0.07, depth);                                  // panelled apron
  paint(w, KIND.GLASS, 0x2a333c, { id });
  panel(w, F, u0 + 0.08, v + 0.75, u1 - 0.08, v + height - 0.06, depth - 0.05);
  paint(w, KIND.TIMBER, WOOD_DARK);
  const panes = Math.max(2, Math.round(width / 0.55));
  for (let k = 0; k <= panes; k++) {
    const x = u0 + 0.08 + ((width - 0.16) * k) / panes;
    relief(w, F, x - 0.03, v + 0.75, x + 0.03, v + height - 0.04, depth - 0.05, depth + 0.01);
  }
  relief(w, F, u0, v + 0.72, u1, v + 0.8, depth - 0.05, depth + 0.02);
  for (const x of [u0 + 0.15, u1 - 0.15]) w.beam(F(x, v - 1.0, 0.02), F(x, v - 0.2, depth - 0.1), 0.1);
}

/** Çardak: a timber frame on the roof where families sleep through the summer nights. */
function roofFrame(w, x0, z0, x1, z1, y) {
  paint(w, KIND.TIMBER, 0x5a4532);
  for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) w.box(x - 0.06, y, z - 0.06, x + 0.06, y + 2.1, z + 0.06);
  for (const z of [z0, z1]) w.box(x0 - 0.1, y + 2.1, z - 0.06, x1 + 0.1, y + 2.22, z + 0.06);
  for (let x = x0; x <= x1 + 1e-6; x += (x1 - x0) / 5) w.box(x - 0.04, y + 2.22, z0 - 0.15, x + 0.04, y + 2.3, z1 + 0.15);
}

// ------------------------------------------------------------------------------ the six houses
/** Karataş ev: two storeys of basalt, a limestone floor band, a cumba over the door. */
function karatasEv(w) {
  const sx = 8, sz = 6, top = 6.0;
  paint(w, KIND.ASHLAR, BASALT, { mode: 2 });
  walls(w, 0, 0, sx, sz, 0, top);
  plinth(w, 0, 0, sx, sz);
  const F = faces(0, 0, sx, sz), H = halves(sx, sz);
  for (const [name, f] of Object.entries(F)) band(w, f, H[name], 2.95, 0.22);
  portal(w, F.front, -2.3, 1.25, 2.55, { id: 1 });
  let id = 3;
  for (const u of [0.9, 2.8]) barredWindow(w, F.front, u, 1.1, 0.75, 0.95, { id: id++ });
  cumba(w, F.front, 1.2, 3.55, 2.8, 1.75, 0.8, { id: id++ });
  window_(w, F.front, -2.6, 3.7, 0.85, 1.25, { style: 'small', id: id++, stone: LIME, frame: WOOD_DARK });
  for (const u of [-2.2, 2.2]) { pointedWindow(w, F.back, u, 3.5, 0.9, 1.7, { id: id++ }); barredWindow(w, F.back, u, 1.1, 0.7, 0.9, { id: id++ }); }
  barredWindow(w, F.right, 0.8, 1.1, 0.7, 0.9, { id: id++ });
  window_(w, F.left, -0.6, 3.7, 0.8, 1.1, { style: 'small', id: id++, stone: LIME, frame: WOOD_DARK });
  flatRoof(w, 0, 0, sx, sz, top);
}

/** Sıvalı ev: one storey, lime-plastered over a basalt socle, a summer frame on the roof. */
function sivaliEv(w) {
  const sx = 7.4, sz = 5.6, top = 3.5;
  paint(w, KIND.PLASTER, 0xd8ccb0, { mode: 1 });
  walls(w, 0, 0, sx, sz, 0, top);
  plinth(w, 0, 0, sx, sz, 0.75);
  const F = faces(0, 0, sx, sz);
  portal(w, F.front, -1.6, 1.1, 2.25, { id: 1 });
  let id = 3;
  for (const u of [0.6, 2.3]) window_(w, F.front, u, 1.05, 0.95, 1.15, { style: 'casement', id: id++, stone: LIME, frame: WOOD });
  for (const u of [-1.8, 1.6]) window_(w, F.back, u, 1.1, 0.85, 1.0, { style: 'small', id: id++, stone: LIME, frame: WOOD });
  window_(w, F.left, 0, 1.1, 0.8, 0.95, { style: 'small', id: id++, stone: LIME, frame: WOOD });
  const y = flatRoof(w, 0, 0, sx, sz, top, { kind: KIND.PLASTER, hex: 0xd8ccb0, mode: 1, parapet: 0.55, cope: BASALT });
  roofFrame(w, -2.9, -2.1, 0.6, 1.6, top);
  paint(w, KIND.TIMBER, 0x3a2a1c);   // a ladder up the end wall
  for (const s of [-1, 1]) w.box(sx / 2 + 0.05, 0, 0.6 + s * 0.24 - 0.03, sx / 2 + 0.12, y + 0.6, 0.6 + s * 0.24 + 0.03);
  for (let k = 0.35; k < y + 0.4; k += 0.32) w.box(sx / 2 + 0.06, k, 0.36, sx / 2 + 0.11, k + 0.04, 0.84);
}

/** Ablak ev: the street front laid in black and white courses, pointed windows above. */
function ablakEv(w) {
  const sx = 7.6, sz = 5.6, top = 5.8;
  paint(w, KIND.ASHLAR, BASALT, { mode: 2 });
  walls(w, 0, 0, sx, sz, 0, top);
  plinth(w, 0, 0, sx, sz);
  const F = faces(0, 0, sx, sz);
  ablaq(w, F.front, sx / 2, 0.35, top);
  for (const name of ['left', 'right', 'back']) band(w, F[name], name === 'back' ? sx / 2 : sz / 2, 2.85, 0.22);
  portal(w, F.front, 0, 1.3, 2.6, { id: 1 });
  let id = 3;
  for (const u of [-2.5, 2.5]) { barredWindow(w, F.front, u, 1.15, 0.75, 0.95, { id: id++ }); pointedWindow(w, F.front, u, 3.35, 0.95, 1.85, { id: id++ }); }
  pointedWindow(w, F.front, 0, 3.6, 0.7, 1.45, { id: id++ });
  for (const u of [-1.8, 1.8]) window_(w, F.back, u, 3.4, 0.85, 1.2, { style: 'small', id: id++, stone: LIME, frame: WOOD_DARK });
  barredWindow(w, F.right, 0, 1.15, 0.7, 0.9, { id: id++ });
  flatRoof(w, 0, 0, sx, sz, top);
}

/** Avlulu ev: a house set back behind its courtyard wall, entered by an arched gate. */
function avluluEv(w) {
  const sx = 8.4, sz = 4.6, cz = -1.5, top = 5.4;
  paint(w, KIND.ASHLAR, BASALT, { mode: 2 });
  walls(w, 0, cz, sx, sz, 0, top);
  plinth(w, 0, cz, sx, sz);
  const F = faces(0, cz, sx, sz), H = halves(sx, sz);
  for (const [name, f] of Object.entries(F)) band(w, f, H[name], 2.7, 0.2);
  // the courtyard face: an open eyvan arch, doors and windows
  archRing(w, F.front, -1.6, 0.0, 2.6, 2.7, { size: 0.24, depth: 0.16 });
  paint(w, KIND.TIMBER, WOOD_DARK);
  w.poly(pointedOutline(2.6, 0.0, 2.7).pts.map(([x, y]) => F.front(-1.6 + x, y, 0.02)), F.front.normal);
  let id = 3;
  for (const u of [1.6, 3.2]) window_(w, F.front, u, 1.0, 0.8, 1.1, { style: 'small', id: id++, stone: LIME, frame: WOOD_DARK });
  for (const u of [-2.6, 0.2, 2.6]) pointedWindow(w, F.front, u, 3.2, 0.8, 1.5, { id: id++ });
  window_(w, F.back, 0, 3.4, 0.8, 1.1, { style: 'small', id: id++, stone: LIME, frame: WOOD_DARK });
  flatRoof(w, 0, cz, sx, sz, top);
  // the courtyard wall, with its gate
  const zf = 3.05, wallTop = 2.9, t = 0.4;
  paint(w, KIND.ASHLAR, BASALT, { mode: 2 });
  w.box(-sx / 2, -0.8, zf - t, -0.95, wallTop, zf, { bottom: true });
  w.box(0.95, -0.8, zf - t, sx / 2, wallTop, zf, { bottom: true });
  w.box(-0.95, 2.45, zf - t, 0.95, wallTop + 0.35, zf, { bottom: true });
  for (const x of [-sx / 2, sx / 2 - t]) w.box(x, -0.8, cz + sz / 2, x + t, wallTop, zf - t, { bottom: true });
  paint(w, KIND.COPING, LIME);
  w.box(-sx / 2 - 0.05, wallTop, zf - t - 0.05, sx / 2 + 0.05, wallTop + 0.1, zf + 0.05);
  const G = wallFrame(0, 0, zf, 0);
  portal(w, G, 0, 1.6, 2.35, { id: 2 });
}

/** Konak: a three-storey mansion with an ablak eyvan, two cumbas and pointed windows. */
function konak(w) {
  const sx = 10.5, sz = 7.4, top = 8.2;
  paint(w, KIND.ASHLAR, BASALT, { mode: 2 });
  walls(w, 0, 0, sx, sz, 0, top);
  plinth(w, 0, 0, sx, sz, 0.45);
  const F = faces(0, 0, sx, sz), H = halves(sx, sz);
  for (const [name, f] of Object.entries(F)) { band(w, f, H[name], 2.9, 0.24); band(w, f, H[name], 5.6, 0.24); }
  archRing(w, F.front, 0, 0.1, 3.0, 2.75, { size: 0.26, depth: 0.18 });
  paint(w, KIND.TIMBER, WOOD_DARK);
  w.poly(pointedOutline(3.0, 0.1, 2.75).pts.map(([x, y]) => F.front(x, y, 0.02)), F.front.normal);
  portal(w, F.front, 0, 1.2, 2.2, { id: 1 });
  let id = 3;
  for (const u of [-3.6, 3.6]) barredWindow(w, F.front, u, 1.15, 0.8, 1.0, { id: id++ });
  for (const u of [-2.6, 2.6]) cumba(w, F.front, u, 3.55, 2.4, 1.75, 0.75, { id: id++ });
  for (const u of [-3.9, -1.3, 1.3, 3.9]) pointedWindow(w, F.front, u, 6.2, 0.8, 1.55, { id: id++ });
  for (const u of [-3, 0, 3]) { pointedWindow(w, F.back, u, 3.5, 0.85, 1.6, { id: id++ }); window_(w, F.back, u, 6.3, 0.8, 1.1, { style: 'small', id: id++, stone: LIME, frame: WOOD_DARK }); }
  for (const f of [F.left, F.right]) { barredWindow(w, f, -1.4, 1.15, 0.7, 0.9, { id: id++ }); pointedWindow(w, f, 1.4, 3.5, 0.8, 1.5, { id: id++ }); }
  flatRoof(w, 0, 0, sx, sz, top, { parapet: 0.85 });
}

/** Kerpiç ambar: a mud-plastered store with beam ends under the eaves and straw stacked on the roof. */
function kerpicAmbar(w) {
  const sx = 10.4, sz = 6.0, top = 3.7;
  paint(w, KIND.PLASTER, 0xa58c68);
  walls(w, 0, 0, sx, sz, 0.8, top);
  plinth(w, 0, 0, sx, sz, 0.85);
  const F = faces(0, 0, sx, sz);
  paint(w, KIND.TIMBER, 0x3b2b1d);
  panel(w, F.front, -1.0, 0.12, 1.6, 2.7, 0.08);
  paint(w, KIND.TIMBER, 0x2a1f15);
  for (const [a, b, c, d] of [[-1.1, 2.7, 1.7, 2.86], [-1.1, 0.12, -0.98, 2.7], [1.48, 0.12, 1.6, 2.7], [0.27, 0.12, 0.33, 2.7]]) relief(w, F.front, a, b, c, d, 0.06, 0.14);
  window_(w, F.front, -3.6, 1.8, 0.6, 0.5, { style: 'small', id: 2, surround: false, frame: WOOD_DARK });
  window_(w, F.front, 3.6, 1.8, 0.6, 0.5, { style: 'small', id: 3, surround: false, frame: WOOD_DARK });
  paint(w, KIND.TIMBER, 0x4a3827);
  for (let u = -sx / 2 + 0.5; u < sx / 2 - 0.3; u += 0.7) for (const f of [F.front, F.back]) relief(w, f, u - 0.08, top - 0.42, u + 0.08, top - 0.26, 0, 0.32);
  flatRoof(w, 0, 0, sx, sz, top, { kind: KIND.PLASTER, hex: 0xa58c68, mode: 0, parapet: 0.45, cope: 0x8f7a5a });
  // straw for the winter, stacked on the roof
  const straw = [0xbf9d52, 0xb2904a, 0xa88940];
  for (let i = 0; i < 9; i++) {
    const x = -3.6 + (i % 3) * 1.25, z = -1.6 + Math.floor(i / 3) * 0.6;
    paint(w, KIND.STRAW, straw[i % 3]);
    w.box(x - 0.55, top, z - 0.27, x + 0.55, top + 0.45, z + 0.27);
  }
  for (let i = 0; i < 4; i++) {
    const x = -3.0 + (i % 2) * 1.25, z = -1.3 + Math.floor(i / 2) * 0.6;
    paint(w, KIND.STRAW, straw[(i + 1) % 3]);
    w.box(x - 0.55, top + 0.45, z - 0.27, x + 0.55, top + 0.9, z + 0.27);
  }
}

/** Variants 4 and 5 are the large ones (the town plan gives them a wider berth). */
export function createDiyarbakirHouses() {
  return [karatasEv, sivaliEv, ablakEv, avluluEv, konak, kerpicAmbar].map((make) => {
    const w = builtWriter();
    make(w);
    return w.geometry();
  });
}

// ------------------------------------------------------------------------------ the mosque
/** The neighbourhood mosque, in place of the parish church: same plot, door toward +Z. Yields once. */
export function* writeMosque(w) {
  const cx = 3, sx = 13, sz = 12.4, top = 7.6;
  // prayer hall: basalt in black and white courses
  paint(w, KIND.ASHLAR, BASALT);
  walls(w, cx, 0, sx, sz, 0, top);
  plinth(w, cx, 0, sx, sz, 0.45);
  const F = faces(cx, 0, sx, sz), H = halves(sx, sz);
  for (const [name, f] of Object.entries(F)) ablaq(w, f, H[name], 0.45, top - 0.3);
  let id = 2;
  for (const [name, f] of Object.entries(F)) {
    const us = name === 'front' ? [-4.6, 4.6] : [-4.2, -1.4, 1.4, 4.2];
    for (const u of us) {
      window_(w, f, u, 1.2, 1.1, 1.5, { style: 'small', id: id++, stone: LIME_PALE, frame: WOOD_DARK });
      pointedWindow(w, f, u, 4.0, 1.1, 2.2, { id: id++ });
    }
  }
  portal(w, F.front, 0, 1.8, 3.4, { colour: WOOD, mode: 0, id: 1 });
  // cornice and roof round the dome
  paint(w, KIND.COPING, LIME);
  w.box(cx - sx / 2 - 0.25, top, -sz / 2 - 0.25, cx + sx / 2 + 0.25, top + 0.35, sz / 2 + 0.25, {});
  paint(w, KIND.LEAD, LEAD);
  w.box(cx - sx / 2 - 0.1, top + 0.35, -sz / 2 - 0.1, cx + sx / 2 + 0.1, top + 0.55, sz / 2 + 0.1, { bottom: true });

  yield;
  // drum with windows, then the lead dome and its finial
  const R = 5.0, drum0 = top + 0.55, drum1 = drum0 + 1.6;
  paint(w, KIND.ASHLAR, BASALT);
  w.cylinder(cx, drum0, 0, R + 0.25, R + 0.25, drum1 - drum0, 16, { smooth: false, cap: false });
  paint(w, KIND.COPING, LIME);
  w.cylinder(cx, drum1 - 0.3, 0, R + 0.35, R + 0.35, 0.3, 16, { smooth: false, cap: true });
  for (let k = 0; k < 16; k += 2) {
    const a = ((k + 0.5) / 16) * Math.PI * 2;
    const r = (R + 0.25) * Math.cos(Math.PI / 16) + 0.01;
    const D = wallFrame(cx + Math.cos(a) * r, 0, Math.sin(a) * r, Math.atan2(Math.cos(a), Math.sin(a)));
    pointedWindow(w, D, 0, drum0 + 0.25, 0.6, 1.0, { id: id++, bars: false });
  }
  paint(w, KIND.LEAD, LEAD);
  const N = 10;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * (Math.PI / 2), a1 = ((i + 1) / N) * (Math.PI / 2);
    w.cylinder(cx, drum1 + R * Math.sin(a0), 0, R * Math.cos(a0), R * Math.cos(a1), R * (Math.sin(a1) - Math.sin(a0)), 28, { cap: i === N - 1 });
  }
  finial(w, cx, drum1 + R - 0.05, 0, 1.4);

  // son cemaat yeri: an arcade before the door, roofed with three small domes
  const z0 = sz / 2, z1 = sz / 2 + 3.6, xa = cx - 5.6, xb = cx + 5.6, colTop = 3.0, beamTop = 4.75;
  const cols = [xa, cx - 1.9, cx + 1.9, xb];
  paint(w, KIND.COPING, LIME_PALE);
  for (const x of cols) {
    w.box(x - 0.36, -0.3, z1 - 0.66, x + 0.36, 0.35, z1 - 0.06, { bottom: true });
    w.cylinder(x, 0.35, z1 - 0.36, 0.26, 0.24, colTop - 0.6, 12);
    w.box(x - 0.36, colTop - 0.25, z1 - 0.66, x + 0.36, colTop, z1 - 0.06);
  }
  const A = wallFrame(cx, 0, z1 - 0.36, 0);
  for (let i = 0; i < cols.length - 1; i++) {
    const span = cols[i + 1] - cols[i] - 0.72;
    archRing(w, A, (cols[i] + cols[i + 1]) / 2 - cx, colTop, span, beamTop - colTop - 0.25, { n: 0, size: 0.24, depth: 0.5 });
  }
  paint(w, KIND.ASHLAR, BASALT);
  w.box(xa - 0.4, beamTop - 0.1, z0, xb + 0.4, beamTop + 0.45, z1, { bottom: false });
  for (const x of [xa - 0.4, xb]) w.box(x, 0, z0, x + 0.4, beamTop, z1 - 0.7, { bottom: true });
  paint(w, KIND.COPING, LIME);
  w.box(xa - 0.5, beamTop + 0.45, z0, xb + 0.5, beamTop + 0.6, z1 + 0.1);
  paint(w, KIND.PAVING, 0x8c8578);
  w.box(xa - 0.4, -0.3, z0, xb + 0.4, 0.2, z1 + 0.2, { bottom: true });
  paint(w, KIND.LEAD, LEAD);
  for (const x of [cx - 3.7, cx, cx + 3.7]) {
    const r = 1.45, y0 = beamTop + 0.6, n = 6;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * (Math.PI / 2), a1 = ((i + 1) / n) * (Math.PI / 2);
      w.cylinder(x, y0 + r * Math.sin(a0), (z0 + z1) / 2, r * Math.cos(a0), r * Math.cos(a1), r * (Math.sin(a1) - Math.sin(a0)), 16, { cap: i === n - 1 });
    }
    finial(w, x, y0 + r - 0.04, (z0 + z1) / 2, 0.6);
  }

  minaret(w, cx - sx / 2 - 2.2, sz / 2 - 1.6, id);
}

/** Alem: the gilt finial with its crescent, on domes and minaret caps. */
export function finial(w, x, y, z, s) {
  paint(w, KIND.RUST, GILT);
  w.cylinder(x, y, z, 0.14 * s, 0.1 * s, 0.5 * s, 8);
  w.cylinder(x, y + 0.5 * s, z, 0.22 * s, 0.22 * s, 0.32 * s, 10);
  w.cylinder(x, y + 0.82 * s, z, 0.06 * s, 0.05 * s, 0.6 * s, 6);
  // the crescent (hilal): an open arc of short bars
  const cy = y + 1.55 * s, r = 0.32 * s;
  for (let k = 0; k < 7; k++) {
    const a = -0.45 * Math.PI + (k / 7) * 1.9 * Math.PI * 0.5, b = -0.45 * Math.PI + ((k + 1) / 7) * 1.9 * Math.PI * 0.5;
    w.beam([x + Math.cos(a) * r, cy + Math.sin(a) * r, z], [x + Math.cos(b) * r, cy + Math.sin(b) * r, z], 0.07 * s, 0.05 * s);
  }
}

/** A round minaret in black and white rings, with its şerefe and lamps; local (mx, mz) at ground level. */
export function minaret(w, mx, mz, id = 90) {
  // the minaret: square basalt foot, a shaft in black and white rings, the şerefe with its lamps, a lead cap
  const base = 3.0;
  paint(w, KIND.ASHLAR, BASALT);
  w.box(mx - base / 2, -1.0, mz - base / 2, mx + base / 2, 7.4, mz + base / 2, { bottom: true });
  const M = faces(mx, mz, base, base);
  for (const f of Object.values(M)) ablaq(w, f, base / 2, 0.4, 7.2);
  paint(w, KIND.COPING, LIME);
  w.frustum(mx, 7.4, mz, base + 0.2, base + 0.2, 2.5, 2.5, 0.9);
  const shaft0 = 8.3, shaft1 = 24.4, rs = 1.1;
  paint(w, KIND.ASHLAR, BASALT);
  w.cylinder(mx, shaft0, mz, rs, rs, shaft1 - shaft0, 16, { cap: false });
  paint(w, KIND.COPING, LIME_PALE);
  for (let y = shaft0 + 0.6; y < shaft1 - 0.8; y += 1.2) w.cylinder(mx, y, mz, rs + 0.012, rs + 0.012, 0.6, 16, { cap: false });
  paint(w, KIND.COPING, LIME);
  w.cylinder(mx, shaft1 - 0.7, mz, rs, 1.72, 0.7, 16, { cap: false, capBottom: false });      // corbelling under the balcony
  w.cylinder(mx, shaft1, mz, 1.78, 1.78, 0.22, 16, { cap: true, capBottom: true });
  w.cylinder(mx, shaft1 + 0.22, mz, 1.7, 1.7, 0.85, 16, { cap: false });                     // the balustrade
  w.cylinder(mx, shaft1 + 1.07, mz, 1.76, 1.76, 0.08, 16, { cap: true });
  paint(w, KIND.LAMP, 0xfff1d0);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    w.cube(mx + Math.cos(a) * 1.76, shaft1 + 1.22, mz + Math.sin(a) * 1.76, 0.12, 0.16, 0.12);
  }
  const up0 = shaft1 + 0.22, up1 = up0 + 4.3, ru = 0.88;
  paint(w, KIND.ASHLAR, BASALT);
  w.cylinder(mx, up0, mz, ru, ru, up1 - up0, 16, { cap: false });
  paint(w, KIND.GLASS, 0x2c3138, { id: id++ });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const D = wallFrame(mx + Math.cos(a) * (ru + 0.005), 0, mz + Math.sin(a) * (ru + 0.005), Math.atan2(Math.cos(a), Math.sin(a)));
    panel(w, D, -0.16, up0 + 1.7, 0.16, up0 + 2.6, 0.005);
  }
  paint(w, KIND.COPING, LIME);
  w.cylinder(mx, up1, mz, 1.05, 1.05, 0.22, 16, { cap: true, capBottom: true });
  paint(w, KIND.LEAD, LEAD);
  w.cylinder(mx, up1 + 0.22, mz, 1.0, 0.03, 5.2, 16, { cap: false });
  finial(w, mx, up1 + 5.3, mz, 0.9);
}

const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const unit = (seed, k) => hashFloat(seed, k);

/**
 * The four-legged minaret (Dört Ayaklı Minare): a square basalt tower in limestone bands, standing on
 * four columns, with a pointed cap. Local (x, z) at ground level.
 */
export function legMinaret(w, x, z) {
  const half = 2.1, legs = 2.9;
  paint(w, KIND.COPING, LIME_PALE);
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    w.box(x + i * (half - 0.35) - 0.42, -0.6, z + j * (half - 0.35) - 0.42, x + i * (half - 0.35) + 0.42, 0.3, z + j * (half - 0.35) + 0.42, { bottom: true });
    w.cylinder(x + i * (half - 0.35), 0.3, z + j * (half - 0.35), 0.3, 0.27, legs - 0.55, 10);
    w.box(x + i * (half - 0.35) - 0.4, legs - 0.25, z + j * (half - 0.35) - 0.4, x + i * (half - 0.35) + 0.4, legs, z + j * (half - 0.35) + 0.4);
  }
  paint(w, KIND.ASHLAR, BASALT);
  w.box(x - half, legs, z - half, x + half, 24, z + half, {});
  const F = faces(x, z, half * 2, half * 2);
  for (const f of Object.values(F)) {
    for (const y of [legs + 0.1, 9.5, 15.5, 21.5]) band(w, f, half, y, 0.36);
    pointedWindow(w, f, 0, 19.6, 0.75, 1.5, { id: 70, bars: false });
  }
  paint(w, KIND.COPING, LIME);
  w.box(x - half - 0.25, 24, z - half - 0.25, x + half + 0.25, 24.35, z + half + 0.25);
  paint(w, KIND.LEAD, LEAD);
  w.frustum(x, 24.35, z, half * 2 + 0.2, half * 2 + 0.2, 0.05, 0.05, 4.4);
  finial(w, x, 28.7, z, 0.8);
}

/** A house of the old city seen over the wall: a flat-roofed block, basalt or limewashed. */
function oldCityHouse(w, x, z, yaw, seed) {
  const sx = 6 + unit(seed, 1) * 5, sz = 5 + unit(seed, 2) * 4, top = 4 + Math.floor(unit(seed, 3) * 3) * 2.4;
  const plaster = unit(seed, 4) < 0.35;
  w.at(x, 0, z, yaw);
  paint(w, plaster ? KIND.PLASTER : KIND.ASHLAR, plaster ? 0xd2c4a4 : BASALT);
  walls(w, 0, 0, sx, sz, -1.5, top);
  const F = faces(0, 0, sx, sz), H = halves(sx, sz);
  if (!plaster) for (const [name, f] of Object.entries(F)) band(w, f, H[name], top * 0.48, 0.2);
  let id = 100 + Math.floor(unit(seed, 5) * 30);
  for (const f of [F.front, F.back]) for (const u of [-sx / 4, sx / 4]) window_(w, f, u, top - 1.9, 0.7, 1.0, { style: 'small', id: id++, stone: LIME, frame: WOOD_DARK });
  flatRoof(w, 0, 0, sx, sz, top, plaster ? { kind: KIND.PLASTER, hex: 0xd2c4a4, mode: 0, parapet: 0.5, cope: BASALT, spouts: false } : { mode: 0, spouts: false });
  w.pop();
}

/**
 * Diyarbakır surları beyond the town: a curtain of black basalt with merlons, round towers (burç) proud of
 * it every sixty-odd metres, a pointed gate between two towers, and the old city's roofs, domes and
 * minarets over the top. Coordinates are written true-world x and y, z relative to zRef.
 */
export function* writeCityWall(w, plan, { track, terrain }, zRef) {
  const W = plan.wall, side = plan.side;
  const H = 11.5, T = 3.4, STEP = WALL_STEP;
  const ground = (d, z) => { const x = track.X(z) + d; return [x, terrain.height(x, z), z]; };
  const point = (z) => ground(wallOffset(plan, z), z);
  /** Unit normal across the wall at z, pointing toward the line. */
  const across = (z) => {
    const a = point(z - 1), b = point(z + 1);
    const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz);
    let nx = -dz / len, nz = dx / len;
    if (nx * -side < 0) { nx = -nx; nz = -nz; }
    return [nx, nz];
  };
  /** A solid between ground points A and B: offsets o0..o1 across the wall, heights over each end's ground. */
  const solid = (A, B, o0, o1, y0, y1) => {
    const [nx, nz] = across((A[2] + B[2]) / 2);
    const at = (P, o, y) => [P[0] + nx * o, P[1] + y, P[2] - zRef + nz * o];
    w.hexa([at(A, o0, y0), at(B, o0, y0), at(B, o1, y0), at(A, o1, y0)], [at(A, o0, y1), at(B, o0, y1), at(B, o1, y1), at(A, o1, y1)]);
  };

  // the curtain wall, its wall walk and merlons
  let k = 0;
  for (let z = W.z0; z < W.z1 - 1e-6; z += STEP, k++) {
    const A = point(z), B = point(z + STEP);
    const gate = Math.abs(z + STEP / 2 - W.gate) < 0.5;
    paint(w, KIND.ASHLAR, unit(k, 7) < 0.14 ? BASALT_DARK : BASALT);
    solid(A, B, -T / 2, T / 2, gate ? 7.4 : -2.5, H);
    for (const f of [0.25, 0.75]) solid(lerp3(A, B, f - 0.16), lerp3(A, B, f + 0.16), T / 2 - 0.8, T / 2, H, H + 1.7);
    solid(A, B, -T / 2, -T / 2 + 0.45, H, H + 0.7);
    // here and there a pale inscription stone set into the black
    if (unit(k, 8) < 0.06) { paint(w, KIND.COPING, LIME_PALE); solid(lerp3(A, B, 0.3), lerp3(A, B, 0.7), T / 2, T / 2 + 0.06, 5.2, 6.1); }
    if (k % 10 === 9) yield;
  }

  // the gate: a pointed arch in an ablak ring, the passage dark behind it
  {
    const P = point(W.gate);
    const [nx, nz] = across(W.gate);
    const yaw = Math.atan2(nx, nz);
    const G = wallFrame(P[0] + nx * (T / 2), P[1], P[2] - zRef + nz * (T / 2), yaw);
    const { pts, spring } = pointedOutline(4.0, 0, 7.4);
    paint(w, KIND.ASHLAR, BASALT);
    for (const s of [-1, 1]) {
      const arc = pts.filter(([u, v]) => v >= spring - 1e-6 && u * s <= 0 && Math.abs(u) <= 2.0001);
      arc.sort((a, b) => a[1] - b[1]);
      const corner = [s * -2, 7.4];
      const poly = [corner, [s * -2, spring], ...arc.filter(([u]) => Math.abs(u) < 1.999), [0, 7.4]];
      w.poly(poly.map(([u, v]) => G(u, v, 0.01)), G.normal);
    }
    archRing(w, G, 0, 0, 4.0, 7.4, { n: 0.12, size: 0.42, depth: 0.3 });
    paint(w, KIND.COPING, LIME_PALE);
    relief(w, G, -1.6, 8.3, 1.6, 9.4, 0, 0.12);           // the inscription over the gate
  }
  yield;

  // round towers, a pair of them flanking the gate
  const towerAt = (z, r) => {
    const P = point(z);
    const [nx, nz] = across(z);
    const off = T / 2 + r * 0.35;
    const cx = P[0] + nx * off, cz = P[2] + nz * off;
    const g = terrain.height(cx, cz);
    const top = Math.max(g, P[1]) + H + 2.2;
    paint(w, KIND.ASHLAR, BASALT);
    w.cylinder(cx, Math.min(g, P[1]) - 2.5, cz - zRef, r, r * 0.96, top - Math.min(g, P[1]) + 2.5, 24, { cap: true });
    paint(w, KIND.COPING, LIME_PALE);
    w.cylinder(cx, top - 4.2, cz - zRef, r * 0.965, r * 0.965, 0.55, 24, { cap: false });
    paint(w, KIND.ASHLAR, BASALT);
    for (let i = 0; i < 16; i++) {
      if (i % 2) continue;
      const a = (i / 16) * Math.PI * 2;
      w.cube(cx + Math.cos(a) * (r * 0.96 - 0.4), top + 0.8, cz - zRef + Math.sin(a) * (r * 0.96 - 0.4), 1.3, 1.6, 1.3);
    }
    paint(w, KIND.IRON, 0x141312);   // arrow slits facing out
    const face = Math.atan2(nz, nx);
    for (const a of [-0.7, 0, 0.7]) {
      const ang = face + a;
      w.cube(cx + Math.cos(ang) * (r * 0.97 + 0.02), top - 6.5, cz - zRef + Math.sin(ang) * (r * 0.97 + 0.02), 0.22, 1.5, 0.22);
    }
  };
  for (let z = W.z0 + 18; z < W.z1 - 10; z += 64) if (Math.abs(z - W.gate) > 30) towerAt(z, 6.4);
  for (const s of [-1, 1]) towerAt(W.gate + s * 9.5, 5.6);
  yield;

  // the old city behind: flat roofs, a dome or two, and minarets over the wall
  const seed = Math.round(plan.zc);
  const behind = (z, extra) => ground(wallOffset(plan, z) + side * (T / 2 + extra), z);
  for (let i = 0; i < 30; i++) {
    const z = W.z0 + 12 + unit(seed, 10 + i) * (W.z1 - W.z0 - 24);
    const P = behind(z, 9 + unit(seed, 60 + i) * 75);
    w.at(0, P[1], 0, 0);
    oldCityHouse(w, P[0], P[2] - zRef, (unit(seed, 90 + i) - 0.5) * 0.3 + (side > 0 ? 0 : Math.PI), seed * 31 + i);
    w.pop();
    if (i % 10 === 9) yield;
  }
  {
    const z = W.gate + 70 * (unit(seed, 5) < 0.5 ? 1 : -1);
    const P = behind(z, 36);
    w.at(P[0], P[1], P[2] - zRef, 0);
    legMinaret(w, 0, 0);
    w.pop();
  }
  {
    const z = W.gate - 95 * (unit(seed, 5) < 0.5 ? 1 : -1);
    const P = behind(z, 52);
    w.at(P[0], P[1], P[2] - zRef, 0);
    minaret(w, 0, 0, 95);
    paint(w, KIND.LEAD, LEAD);       // the mosque's dome beside it
    const r = 6.5, y0 = 8.5, n = 8;
    paint(w, KIND.ASHLAR, BASALT);
    w.box(4, -1.5, -7, 18, y0, 7, {});
    paint(w, KIND.LEAD, LEAD);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * (Math.PI / 2), a1 = ((i + 1) / n) * (Math.PI / 2);
      w.cylinder(11, y0 + r * Math.sin(a0), 0, r * Math.cos(a0), r * Math.cos(a1), r * (Math.sin(a1) - Math.sin(a0)), 24, { cap: i === n - 1 });
    }
    finial(w, 11, y0 + r - 0.05, 0, 1.0);
    w.pop();
  }
}
