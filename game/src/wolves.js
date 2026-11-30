// Emberfall Vale: the threat. Shadow wolves come out at night, circle the
// warden, and bite; firelight keeps them back, and from day 4 they grow
// bold enough to test the edge of the flames.

import {
  WORLD_W, WORLD_H, WOLF_SPEED, WOLF_BRAVE_SPEED, WOLF_BITE,
  WOLF_BITE_COOLDOWN, WOLF_HEALTH, WOLF_AVOID_FIRE, CAMPFIRE_SAFE,
} from './config.js';
import { nearestFireDistance } from './world.js';

export function createWolves() {
  return { pack: [], spawnedTonight: false };
}

/** How many wolves the night brings: more as the days pass. */
export function wolvesForNight(day) {
  return Math.min(2 + Math.floor(day / 2), 6);
}

function spawnPoint(rng, player) {
  const angle = rng() * Math.PI * 2;
  const dist = 700 + rng() * 260;
  return {
    x: Math.max(50, Math.min(WORLD_W - 50, player.x + Math.cos(angle) * dist)),
    y: Math.max(50, Math.min(WORLD_H - 50, player.y + Math.sin(angle) * dist)),
  };
}

/** Call when night falls: the pack slips out of the dark. */
export function spawnNightPack(wolves, player, day, rng) {
  const n = wolvesForNight(day);
  for (let i = 0; i < n; i++) {
    const at = spawnPoint(rng, player);
    wolves.pack.push({
      ...at, health: WOLF_HEALTH, speed: WOLF_SPEED + rng() * 22,
      biteCooldown: 0, state: 'stalk', circle: rng() * Math.PI * 2,
      lunge: 0, flash: 0, growl: 0,
    });
  }
  wolves.spawnedTonight = true;
}

/** Dawn breaks: the pack melts back into the treeline. */
export function sendPackHome(wolves) {
  wolves.pack = [];
  wolves.spawnedTonight = false;
}

/**
 * One tick of the pack. Wolves stalk in a circle, lunge when close, and
 * bite; they will not cross a lit campfire's safe ring unless the night
 * is late in the run and they are bold. Returns bites landed this tick.
 */
export function updateWolves(wolves, player, world, day, dt) {
  const events = [];
  if (player.dead) return events;
  const bold = day >= 4;
  const speed = bold ? WOLF_BRAVE_SPEED : WOLF_SPEED;
  for (const w of wolves.pack) {
    if (w.health <= 0) continue;
    if (w.flash > 0) w.flash -= dt;
    if (w.biteCooldown > 0) w.biteCooldown -= dt;
    if (w.growl > 0) w.growl -= dt;
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const fireD = nearestFireDistance(world, w.x, w.y);
    const fireBlocked = fireD < (bold ? CAMPFIRE_SAFE - 60 : WOLF_AVOID_FIRE);
    if (d < 70) {
      w.state = 'lunge';
    } else if (d < 320) {
      w.state = 'stalk';
    } else {
      w.state = 'hunt';
    }
    if (w.state === 'lunge') {
      w.lunge += dt;
      const step = speed * 1.35 * dt;
      w.x += (dx / d) * step;
      w.y += (dy / d) * step;
      if (d < 34 && w.biteCooldown <= 0) {
        w.biteCooldown = WOLF_BITE_COOLDOWN;
        player.health = Math.max(0, player.health - WOLF_BITE);
        player.hurtFlash = 0.4;
        if (player.health <= 0) {
          player.dead = true;
          events.push('Torn down by the shadow pack...');
        } else {
          events.push(`A wolf bites! -${WOLF_BITE} health`);
        }
      }
    } else if (w.state === 'stalk') {
      w.circle += dt * 0.9;
      const tx = player.x + Math.cos(w.circle) * 190;
      const ty = player.y + Math.sin(w.circle) * 190;
      const tdx = tx - w.x;
      const tdy = ty - w.y;
      const td = Math.hypot(tdx, tdy) || 1;
      let nx = w.x + (tdx / td) * speed * 0.6 * dt;
      let ny = w.y + (tdy / td) * speed * 0.6 * dt;
      if (fireBlocked && nearestFireDistance(world, nx, ny) < WOLF_AVOID_FIRE) {
        nx = w.x; ny = w.y;
        if (w.growl <= 0) { w.growl = 3; events.push('A wolf growls at the firelight...'); }
      }
      w.x = nx; w.y = ny;
    } else {
      const step = speed * dt;
      let nx = w.x + (dx / d) * step;
      let ny = w.y + (dy / d) * step;
      if (fireBlocked && nearestFireDistance(world, nx, ny) < WOLF_AVOID_FIRE) {
        const px = -dy / d;
        const py = dx / d;
        nx = w.x + px * step;
        ny = w.y + py * step;
      }
      w.x = Math.max(30, Math.min(WORLD_W - 30, nx));
      w.y = Math.max(30, Math.min(WORLD_H - 30, ny));
    }
  }
  wolves.pack = wolves.pack.filter((w) => w.health > 0);
  return events;
}
