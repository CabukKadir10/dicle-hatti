// Dicle Hattı's stations, in order round Diyarbakır, each with the country it stands in. The line is a
// fiction (no railway reaches Lice or Kulp), but every stop is meant to be recognised from the train:
// the shape of its mountains, its trees, its houses and the one landmark everybody knows it by.
//
// A station's profile holds the whole leg around it. Between two stations the country changes over the
// middle of the run, so leaving Silvan still looks like Silvan and arriving at Kulp already looks like Kulp.
//
//   relief  far mountains (×)          hills  hills within half a kilometre (×)
//   forest  tree cover (×)             trees  share of [oak, poplar, bush] (meşe, kavak, çalı)
//   rocks   basalt stones in the soil  dry    July-dry grass instead of green
//   ridge   painted skyline: scale, peaks (jaggedness), north (Taurus to the north, the sun side),
//           dome (Karacadağ's shield volcano to the south)
//   houses  weights of the six house types: karataş, sıvalı, ablak, avlulu, konak, kerpiç ambar
//   density share of the town's houses that are built
//   need    a set piece that must stand beside the town: { type, where }
//   peaks   landforms added to the ground: d (metres from the line, + is north), dz (from the station),
//           h (height), r (radius). `side: 'far'` puts it on the side away from the town.
import { smoothstep, lerp } from '../core/math.js';

export const ROUTE = [
  {
    key: 'diyarbakir', name: 'Diyarbakır', note: 'Surlar · On Gözlü Köprü · Hevsel Bahçeleri',
    relief: 0.45, hills: 0.5, forest: 0.32, trees: [0.2, 0.65, 0.15], rocks: 0.12, dry: 0.55,
    ridge: { scale: 0.8, peaks: 0.3, north: 0.7, dome: 0.35 },
    houses: [3, 1, 3, 2, 2, 0.3], density: 1, need: { type: 'river', where: 'after' }, bridge: { offset: 230, half: 85 },
  },
  {
    key: 'bismil', name: 'Bismil', note: 'Dicle ovası · Ziyaret Tepe höyüğü',
    relief: 0.18, hills: 0.3, forest: 0.14, trees: [0.1, 0.7, 0.2], rocks: 0.04, dry: 0.72,
    ridge: { scale: 0.5, peaks: 0.15, north: 0.6, dome: 0.15 },
    houses: [1, 4, 0.2, 2, 0.3, 3], density: 0.75, need: { type: 'river', where: 'before' },
    peaks: [{ d: 230, dz: 360, h: 16, r: 85, side: 'far', mound: true }],
  },
  {
    key: 'silvan', name: 'Silvan', note: 'Malabadi Köprüsü · Selahaddin Eyyubi Camii',
    relief: 0.75, hills: 0.85, forest: 0.45, trees: [0.55, 0.3, 0.15], rocks: 0.1, dry: 0.45,
    ridge: { scale: 1.0, peaks: 0.5, north: 1.0, dome: 0 },
    houses: [3, 2, 1, 2, 1, 1], density: 0.9, need: { type: 'river', where: 'after' }, bigDome: true, bridge: { offset: 210, half: 55 },
  },
  {
    key: 'hazro', name: 'Hazro', note: 'Ayn Dar Kalesi · kaya mezarları',
    relief: 0.85, hills: 0.95, forest: 0.5, trees: [0.6, 0.15, 0.25], rocks: 0.25, dry: 0.42,
    ridge: { scale: 1.1, peaks: 0.55, north: 1.1, dome: 0 },
    houses: [3, 2, 0.5, 2, 0.5, 1], density: 0.7,
    peaks: [{ d: 270, dz: 400, h: 46, r: 130, side: 'far', cliff: true }],
  },
  {
    key: 'kulp', name: 'Kulp', note: 'Taşköprü · Kefrun Kalesi · Godernê Vadisi',
    relief: 1.75, hills: 1.4, forest: 1.0, trees: [0.78, 0.14, 0.08], rocks: 0.1, dry: 0.12,
    ridge: { scale: 1.75, peaks: 0.95, north: 1.7, dome: 0 },
    houses: [4, 2, 0.3, 2, 0.3, 1], density: 0.65, need: { type: 'river', where: 'after' }, bridge: { offset: 190, half: 38 },
    peaks: [{ d: 420, dz: 360, h: 95, r: 125, side: 'far', crag: true }],
  },
  {
    key: 'lice', name: 'Lice', note: 'Birkleyn Mağaraları · meşe ormanları',
    relief: 1.55, hills: 1.3, forest: 0.95, trees: [0.82, 0.1, 0.08], rocks: 0.1, dry: 0.18,
    ridge: { scale: 1.55, peaks: 0.85, north: 1.5, dome: 0 },
    houses: [4, 2, 0.5, 2, 0.5, 0.8], density: 0.7,
    peaks: [{ d: 300, dz: 420, h: 72, r: 160, side: 'far', cliff: true }],
  },
  {
    key: 'hani', name: 'Hani', note: 'Dağ köyleri · meyve bahçeleri',
    relief: 1.25, hills: 1.15, forest: 0.8, trees: [0.6, 0.22, 0.18], rocks: 0.15, dry: 0.28,
    ridge: { scale: 1.3, peaks: 0.7, north: 1.3, dome: 0 },
    houses: [4, 2, 0.5, 2, 0.3, 1], density: 0.75,
  },
  {
    key: 'dicle', name: 'Dicle', note: 'Dicle Baraj Gölü',
    relief: 1.15, hills: 1.0, forest: 0.6, trees: [0.55, 0.25, 0.2], rocks: 0.15, dry: 0.38,
    ridge: { scale: 1.2, peaks: 0.6, north: 1.2, dome: 0 },
    houses: [3, 2, 0.5, 2, 0.5, 1], density: 0.7, need: { type: 'lake', where: 'before' }, bigLake: true,
  },
  {
    key: 'egil', name: 'Eğil', note: 'Eğil Kalesi · Peygamber Türbeleri',
    relief: 0.95, hills: 1.0, forest: 0.38, trees: [0.45, 0.3, 0.25], rocks: 0.3, dry: 0.5,
    ridge: { scale: 1.0, peaks: 0.5, north: 1.0, dome: 0 },
    houses: [3, 2, 1, 2, 0.5, 1], density: 0.8, need: { type: 'lake', where: 'before' }, bigLake: true,
    peaks: [{ d: 250, dz: -400, h: 34, r: 110, side: 'far', tombs: true }],
  },
  {
    key: 'ergani', name: 'Ergani', note: 'Zülküf (Makam) Dağı · Çayönü',
    relief: 0.9, hills: 0.8, forest: 0.38, trees: [0.5, 0.3, 0.2], rocks: 0.15, dry: 0.5,
    ridge: { scale: 1.1, peaks: 0.6, north: 1.2, dome: 0 },
    houses: [3, 2, 1, 2, 1, 1], density: 0.9,
    peaks: [
      { d: 1250, dz: 260, h: 470, r: 640, north: true, shrine: true },
      { d: 210, dz: -380, h: 9, r: 70, side: 'far', mound: true },
    ],
  },
  {
    key: 'cermik', name: 'Çermik', note: 'Haburman Köprüsü · kaplıca',
    relief: 0.9, hills: 0.95, forest: 0.45, trees: [0.5, 0.35, 0.15], rocks: 0.2, dry: 0.48,
    ridge: { scale: 1.0, peaks: 0.5, north: 1.0, dome: 0 },
    houses: [3, 2, 1, 2, 0.5, 1], density: 0.85, need: { type: 'river', where: 'after' }, bridge: { offset: 200, half: 45 },
  },
  {
    key: 'cungus', name: 'Çüngüş', note: 'Çüngüş Kalesi · Surp Garabed Kilisesi',
    relief: 1.35, hills: 1.2, forest: 0.5, trees: [0.6, 0.1, 0.3], rocks: 0.35, dry: 0.45,
    ridge: { scale: 1.4, peaks: 0.8, north: 1.2, dome: 0 },
    houses: [4, 2, 0.3, 2, 0.3, 1], density: 0.6,
    peaks: [{ d: 350, dz: -380, h: 70, r: 160, side: 'far', crag: true }],
  },
  {
    key: 'karacadag', name: 'Karacadağ', note: 'Bazalt yayla · kıl çadırlar',
    relief: 0.25, hills: 0.45, forest: 0.03, trees: [0.25, 0, 0.75], rocks: 1, dry: 0.75,
    ridge: { scale: 0.5, peaks: 0.1, north: 0.3, dome: 1 },
    houses: [3, 1, 0, 1, 0, 2], density: 0.22,
  },
  {
    key: 'cinar', name: 'Çınar', note: 'Zerzevan Kalesi',
    relief: 0.35, hills: 0.5, forest: 0.1, trees: [0.3, 0.3, 0.4], rocks: 0.6, dry: 0.7,
    ridge: { scale: 0.6, peaks: 0.2, north: 0.4, dome: 0.7 },
    houses: [2, 3, 0, 2, 0, 2], density: 0.7,
    peaks: [{ d: 300, dz: 430, h: 48, r: 150, side: 'far', fort: true }],
  },
];

export const ROUTE_INDEX = Object.fromEntries(ROUTE.map((s, i) => [s.key, i]));
export const stationOf = (seg) => ROUTE[seg.town.route % ROUTE.length];

const NUMERIC = ['relief', 'hills', 'forest', 'rocks', 'dry'];

function blend(a, b, k) {
  if (k <= 0) return a.profile;
  if (k >= 1) return b.profile;
  const out = {};
  for (const n of NUMERIC) out[n] = lerp(a.profile[n], b.profile[n], k);
  out.trees = a.profile.trees.map((v, i) => lerp(v, b.profile.trees[i], k));
  out.ridge = {};
  for (const n of Object.keys(a.profile.ridge)) out.ridge[n] = lerp(a.profile.ridge[n], b.profile.ridge[n], k);
  return out;
}
for (const s of ROUTE) {
  s.profile = { relief: s.relief, hills: s.hills, forest: s.forest, rocks: s.rocks, dry: s.dry, trees: s.trees, ridge: s.ridge };
}

/**
 * The country at any depth z down the line, and the landforms each station brings with it.
 * Deterministic from the layout alone, so the workers and the main thread agree.
 */
export function createRegions(layout, track) {
  const cache = new Map();
  const peakCache = new Map();

  /** The station towns either side of z: [previous or null, next]. */
  function bracket(z) {
    const next = layout.nextOfType('town', z);
    const prev = layout.prevTown(next);
    return [prev, next];
  }

  function at(z) {
    const bin = Math.floor(z / 8);
    let p = cache.get(bin);
    if (p) return p;
    const [a, b] = bracket(bin * 8 + 4);
    if (!a) p = stationOf(b).profile;
    else {
      const t = (bin * 8 + 4 - a.town.z) / Math.max(1, b.town.z - a.town.z);
      p = blend(stationOf(a), stationOf(b), smoothstep(0.32, 0.72, t));
    }
    if (cache.size > 40000) cache.clear();
    cache.set(bin, p);
    return p;
  }

  /** World-space landforms of one station town: [{ x, z, h, r, ...flags }]. */
  function peaksOf(seg) {
    let list = peakCache.get(seg.index);
    if (list) return list;
    const st = stationOf(seg);
    list = (st.peaks || []).map((p) => {
      const z = seg.town.z + p.dz;
      const d = p.north ? p.d : (p.side === 'far' ? -seg.side : seg.side) * p.d;
      return { ...p, z, d, x: track.X(z) + d };
    });
    if (st.key === 'egil') {
      const lake = layout.segments[seg.index - 1];
      if (lake && lake.type === 'lake') {
        const L = lake.lake;
        const x = track.X(L.z) + lake.side * (L.offset + L.rx * 2.0);
        list.push({ x, z: L.z, d: x - track.X(L.z), h: 78, r: 115, crag: true, lakeCrag: true });
      }
    }
    peakCache.set(seg.index, list);
    return list;
  }

  /** Landforms near z (from the stations either side). */
  const nearCache = new Map();
  function peaksNear(z) {
    const bin = Math.floor(z / 16);
    let list = nearCache.get(bin);
    if (list) return list;
    const [a, b] = bracket(bin * 16 + 8);
    list = a ? peaksOf(a).concat(peaksOf(b)) : peaksOf(b);
    // a landform reaches 1.6 radii: keep only those that can touch this stretch
    list = list.filter((p) => Math.abs(p.z - (bin * 16 + 8)) < p.r * 1.6 + 16);
    if (nearCache.size > 40000) nearCache.clear();
    nearCache.set(bin, list);
    return list;
  }

  /**
   * Ground kept clear of trees round a station's landmarks: its bridge, and the hilltops and cliffs that
   * carry its castle, shrine or caves. Needs the terrain (for the river's course): see attach().
   */
  const clearCache = new Map();
  let terrain = null;
  function clearingsOf(seg) {
    let list = clearCache.get(seg.index);
    if (list) return list;
    const st = stationOf(seg);
    list = [];
    for (const p of peaksOf(seg)) {
      if (p.mound) list.push({ x: p.x, z: p.z, r: p.r * 0.75 });
      else if (p.cliff) {
        const toLine = Math.sign(track.X(p.z) - p.x) || 1;
        list.push({ x: p.x + toLine * p.r * 0.6, z: p.z, r: 50 }, { x: p.x + toLine * p.r * 0.95, z: p.z, r: 50 });
      } else list.push({ x: p.x, z: p.z, r: Math.min(70, p.r * 0.45) });
    }
    if (st.bridge && terrain) {
      for (const i of [seg.index + 1, seg.index - 1]) {
        const river = layout.segments[i];
        if (!river || river.type !== 'river') continue;
        const f = terrain.features(river);
        const x = track.X(f.zr) - seg.side * st.bridge.offset;
        const zb = terrain.riverZ(river, f, x);
        list.push({ x, z: zb, r: st.bridge.half + 22 });
        // and a sightline from the train to it, square on and from the approach
        for (const back of [0, 140]) list.push({ ax: x, az: zb, bx: track.X(zb - back), bz: zb - back, r: 34 });
        break;
      }
    }
    clearCache.set(seg.index, list);
    return list;
  }
  const clearNear = new Map();
  function clearingsNear(z) {
    const bin = Math.floor(z / 32);
    let list = clearNear.get(bin);
    if (list) return list;
    const [a, b] = bracket(bin * 32 + 16);
    const zm = bin * 32 + 16;
    list = (a ? clearingsOf(a).concat(clearingsOf(b)) : clearingsOf(b))
      .filter((q) => (q.ax === undefined ? Math.abs(q.z - zm) < q.r + 40 : zm > Math.min(q.az, q.bz) - q.r - 40 && zm < Math.max(q.az, q.bz) + q.r + 40));
    if (clearNear.size > 20000) clearNear.clear();
    clearNear.set(bin, list);
    return list;
  }

  /** Is (x, z) inside any clearing near it? */
  function cleared(x, z) {
    const list = clearingsNear(z);
    for (let i = 0; i < list.length; i++) {
      const q = list[i];
      if (q.ax === undefined) { if (Math.hypot(x - q.x, z - q.z) < q.r) return true; continue; }
      const vx = q.bx - q.ax, vz = q.bz - q.az, l2 = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(1, ((x - q.ax) * vx + (z - q.az) * vz) / l2));
      if (Math.hypot(x - q.ax - vx * t, z - q.az - vz * t) < q.r) return true;
    }
    return false;
  }

  return {
    at, bracket, peaksOf, peaksNear, clearingsNear, cleared,
    attach(t) { terrain = t; },
  };
}
