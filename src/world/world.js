// One call builds the whole deterministic world description. Used by the main thread and workers.
import { createNoise } from '../core/noise.js';
import { createLayout } from './layout.js';
import { createTrack } from './track.js';
import { createTerrain } from './terrain.js';
import { createRegions } from './route.js';
import { SEED } from './config.js';

export function createWorld(seed = SEED) {
  const noise = createNoise(seed);
  const layout = createLayout(seed);
  const track = createTrack(layout, noise);
  const regions = createRegions(layout, track);
  const terrain = createTerrain(layout, track, noise, regions);
  regions.attach(terrain);
  return { seed, noise, layout, track, terrain, regions };
}
