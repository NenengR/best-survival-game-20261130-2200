// Emberfall Vale: the island itself. A seeded generator lays out trees,
// rocks, berry bushes and a pond, and this module owns everything the
// player can gather, chop, mine or build on.

import {
  WORLD_W, WORLD_H, TREE_HITS, ROCK_HITS, WOOD_PER_HIT, STONE_PER_HIT,
  BERRIES_PER_BUSH, BUSH_REGROW, CAMPFIRE_FUEL_MAX,
} from './config.js';

/** A small deterministic random generator, so a screenshot preset replays the same island. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scatter(rng, count, margin, avoid) {
  const pts = [];
  let guard = 0;
  while (pts.length < count && guard++ < count * 40) {
    const x = margin + rng() * (WORLD_W - margin * 2);
    const y = margin + rng() * (WORLD_H - margin * 2);
    if (avoid && avoid.some((c) => (x - c.x) ** 2 + (y - c.y) ** 2 < c.r * c.r)) continue;
    if (pts.some((p) => (x - p.x) ** 2 + (y - p.y) ** 2 < 46 * 46)) continue;
    pts.push({ x, y });
  }
  return pts;
}

/** Build a fresh island. `seed` fixes the layout; the same seed is the same island. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const pond = { x: WORLD_W * 0.72, y: WORLD_H * 0.62, r: 190 };
  const spawn = { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };
  const avoid = [{ x: pond.x, y: pond.y, r: pond.r + 40 }, { x: spawn.x, y: spawn.y, r: 120 }];
  const trees = scatter(rng, 90, 70, avoid).map((p) => ({
    ...p, kind: 'pine', hits: TREE_HITS, maxHits: TREE_HITS, sway: rng() * Math.PI * 2, size: 0.85 + rng() * 0.4,
  }));
  const rocks = scatter(rng, 42, 70, avoid).map((p) => ({
    ...p, kind: 'rock', hits: ROCK_HITS, maxHits: ROCK_HITS, size: 0.8 + rng() * 0.5,
  }));
  const bushes = scatter(rng, 34, 70, avoid).map((p) => ({
    ...p, kind: 'bush', berries: BERRIES_PER_BUSH, regrow: 0, size: 0.9 + rng() * 0.3,
  }));
  const grass = [];
  for (let i = 0; i < 900; i++) {
    grass.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, s: 0.6 + rng() * 1.1, hue: rng() });
  }
  const flowers = [];
  for (let i = 0; i < 70; i++) {
    flowers.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, c: ['#e8a2c0', '#f2d06b', '#c9b8f0'][i % 3] });
  }
  return { seed, pond, spawn, trees, rocks, bushes, grass, flowers, campfires: [] };
}

/** A campfire the player built. `fuel` burns down; an unlit fire gives no light. */
export function addCampfire(world, x, y) {
  const fire = { x, y, fuel: CAMPFIRE_FUEL_MAX, lit: true, flicker: 0 };
  world.campfires.push(fire);
  return fire;
}

export function litCampfires(world) {
  return world.campfires.filter((f) => f.lit && f.fuel > 0);
}

/** Distance from a point to the nearest lit campfire, or Infinity when none burns. */
export function nearestFireDistance(world, x, y) {
  let best = Infinity;
  for (const f of litCampfires(world)) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < best) best = d;
  }
  return best;
}

/** The nearest gatherable thing to a point, within `range`, for the HUD hint. */
export function nearestGatherable(world, x, y, range) {
  let best = null;
  let bestD = range;
  const consider = (obj, kind) => {
    const d = Math.hypot(obj.x - x, obj.y - y);
    if (d < bestD) { bestD = d; best = { obj, kind, d }; }
  };
  for (const t of world.trees) if (t.hits > 0) consider(t, 'tree');
  for (const r of world.rocks) if (r.hits > 0) consider(r, 'rock');
  for (const b of world.bushes) if (b.berries > 0) consider(b, 'bush');
  for (const f of world.campfires) if (f.lit && f.fuel < CAMPFIRE_FUEL_MAX) consider(f, 'fire');
  return best;
}

/**
 * An axe swing at (x, y) aimed at angle `aim`. Hits the closest tree, rock
 * or wolf inside the arc and range, and returns what it struck, if anything.
 * Gathering berries and feeding a fire use the E key instead (see player.js).
 */
export function axeHit(world, wolves, x, y, aim) {
  const inArc = (o) => {
    const d = Math.hypot(o.x - x, o.y - y);
    if (d > 78 + 14) return -1;
    let diff = Math.atan2(o.y - y, o.x - x) - aim;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) < 1.25 ? d : -1;
  };
  let target = null;
  let targetD = Infinity;
  for (const t of world.trees) {
    if (t.hits <= 0) continue;
    const d = inArc(t);
    if (d >= 0 && d < targetD) { targetD = d; target = { kind: 'tree', obj: t }; }
  }
  for (const r of world.rocks) {
    if (r.hits <= 0) continue;
    const d = inArc(r);
    if (d >= 0 && d < targetD) { targetD = d; target = { kind: 'rock', obj: r }; }
  }
  for (const w of wolves) {
    if (w.health <= 0) continue;
    const d = inArc(w);
    if (d >= 0 && d < targetD) { targetD = d; target = { kind: 'wolf', obj: w }; }
  }
  if (!target) return null;
  if (target.kind === 'tree') {
    target.obj.hits -= 1;
    return { kind: 'tree', gained: WOOD_PER_HIT, felled: target.obj.hits <= 0 };
  }
  if (target.kind === 'rock') {
    target.obj.hits -= 1;
    return { kind: 'rock', gained: STONE_PER_HIT, felled: target.obj.hits <= 0 };
  }
  target.obj.health -= 1;
  target.obj.flash = 0.18;
  return { kind: 'wolf', killed: target.obj.health <= 0 };
}

/** Tick regrowth and fire fuel. `dt` is seconds. */
export function updateWorld(world, dt) {
  for (const b of world.bushes) {
    if (b.berries <= 0) {
      b.regrow -= dt;
      if (b.regrow <= 0) b.berries = BERRIES_PER_BUSH;
    }
  }
  for (const f of world.campfires) {
    f.flicker += dt;
    if (f.lit && f.fuel > 0) {
      f.fuel -= (100 / 150) * dt;
      if (f.fuel <= 0) { f.fuel = 0; f.lit = false; }
    }
  }
}
