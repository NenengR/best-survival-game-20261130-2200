// Emberfall Vale: the warden. Movement, health, hunger and stamina, the
// inventory, and every action the player takes with the keyboard.

import {
  PLAYER_SPEED, PLAYER_SPRINT, PLAYER_RADIUS, WORLD_W, WORLD_H,
  START_HEALTH, START_HUNGER, START_STAMINA, HUNGER_DRAIN_DAY,
  HUNGER_DRAIN_NIGHT, HUNGER_STARVE, EAT_BERRY_HUNGER, FIRE_HEAL,
  FIRE_HUNGER_FACTOR, STAMINA_DRAIN, STAMINA_REGEN, CAMPFIRE_WOOD,
  CAMPFIRE_STONE, CAMPFIRE_REFUEL, TORCH_WOOD, TORCH_TIME, BUSH_REGROW,
  BERRIES_PER_BUSH,
} from './config.js';
import { addCampfire, nearestFireDistance, nearestGatherable } from './world.js';

export function createPlayer(spawn) {
  return {
    x: spawn.x, y: spawn.y, vx: 0, vy: 0,
    angle: -Math.PI / 2, moving: false, sprinting: false,
    health: START_HEALTH, hunger: START_HUNGER, stamina: START_STAMINA,
    wood: 0, stone: 0, berries: 2, torches: 0, torchTime: 0,
    campfiresBuilt: 0, woodChopped: 0, stoneMined: 0, berriesEaten: 0,
    wolvesSlain: 0, axeCooldown: 0, swing: 0, hurtFlash: 0, dead: false,
  };
}

function clampToWorld(p) {
  p.x = Math.max(30, Math.min(WORLD_W - 30, p.x));
  p.y = Math.max(30, Math.min(WORLD_H - 30, p.y));
}

/** Walk into trees and rocks is blocked; the pond slows wading. */
function collide(p, world) {
  for (const t of world.trees) {
    if (t.hits <= 0) continue;
    const d = Math.hypot(p.x - t.x, p.y - t.y);
    const min = 20 * t.size + PLAYER_RADIUS;
    if (d < min && d > 0.01) {
      const push = (min - d) / d;
      p.x += (p.x - t.x) * push;
      p.y += (p.y - t.y) * push;
    }
  }
  for (const r of world.rocks) {
    if (r.hits <= 0) continue;
    const d = Math.hypot(p.x - r.x, p.y - r.y);
    const min = 22 * r.size + PLAYER_RADIUS;
    if (d < min && d > 0.01) {
      const push = (min - d) / d;
      p.x += (p.x - r.x) * push;
      p.y += (p.y - r.y) * push;
    }
  }
  for (const f of world.campfires) {
    const d = Math.hypot(p.x - f.x, p.y - f.y);
    const min = 26 + PLAYER_RADIUS;
    if (d < min && d > 0.01) {
      const push = (min - d) / d;
      p.x += (p.x - f.x) * push;
      p.y += (p.y - f.y) * push;
    }
  }
}

/**
 * One tick of the player. `input` carries the held keys; `isNight` changes
 * how fast hunger drains. Returns event strings for the message log.
 */
export function updatePlayer(p, world, input, dt, isNight) {
  const events = [];
  if (p.dead) return events;
  let mx = (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0)
    - (input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? 1 : 0);
  let my = (input.keys.has('KeyS') || input.keys.has('ArrowDown') ? 1 : 0)
    - (input.keys.has('KeyW') || input.keys.has('ArrowUp') ? 1 : 0);
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  const wantSprint = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
  p.sprinting = wantSprint && p.moving && p.stamina > 1;
  const speed = p.sprinting ? PLAYER_SPRINT : PLAYER_SPEED;
  if (len > 0) {
    mx /= len; my /= len;
    p.x += mx * speed * dt;
    p.y += my * speed * dt;
    p.angle = Math.atan2(my, mx);
  }
  collide(p, world);
  clampToWorld(p);
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
  else p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt);

  const nearFire = nearestFireDistance(world, p.x, p.y) < 150;
  const drain = (isNight ? HUNGER_DRAIN_NIGHT : HUNGER_DRAIN_DAY) * (nearFire ? FIRE_HUNGER_FACTOR : 1);
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) p.health -= HUNGER_STARVE * dt;
  if (nearFire && p.health < 100) p.health = Math.min(100, p.health + FIRE_HEAL * dt);
  if (p.torchTime > 0) p.torchTime -= dt;
  if (p.axeCooldown > 0) p.axeCooldown -= dt;
  if (p.swing > 0) p.swing -= dt;
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  if (p.health <= 0) {
    p.health = 0;
    p.dead = true;
    events.push('The Vale claims another warden...');
  }
  return events;
}

/** E key: gather berries from a bush, or feed a dying fire with wood. */
export function gatherAction(p, world) {
  const near = nearestGatherable(world, p.x, p.y, 90);
  if (!near) return null;
  if (near.kind === 'bush') {
    const n = near.obj.berries;
    near.obj.berries = 0;
    near.obj.regrow = BUSH_REGROW;
    p.berries += n;
    return { kind: 'berries', gained: n };
  }
  if (near.kind === 'fire') {
    if (p.wood < 1) return { kind: 'fire', gained: 0, needWood: true };
    p.wood -= 1;
    near.obj.fuel = Math.min(100, near.obj.fuel + CAMPFIRE_REFUEL);
    if (!near.obj.lit && near.obj.fuel > 0) near.obj.lit = true;
    return { kind: 'fire', gained: CAMPFIRE_REFUEL };
  }
  return null;
}

/** F key: eat one berry. */
export function eatBerry(p) {
  if (p.berries <= 0) return false;
  if (p.hunger >= 99.5) return false;
  p.berries -= 1;
  p.hunger = Math.min(100, p.hunger + EAT_BERRY_HUNGER);
  p.berriesEaten += 1;
  return true;
}

/** Q key: raise a campfire from wood and stone. */
export function buildCampfire(p, world) {
  if (p.wood < CAMPFIRE_WOOD || p.stone < CAMPFIRE_STONE) {
    return { ok: false, needWood: CAMPFIRE_WOOD, needStone: CAMPFIRE_STONE };
  }
  p.wood -= CAMPFIRE_WOOD;
  p.stone -= CAMPFIRE_STONE;
  addCampfire(world, p.x + Math.cos(p.angle) * 44, p.y + Math.sin(p.angle) * 44);
  p.campfiresBuilt += 1;
  return { ok: true };
}

/** T key: bind a torch from wood; it burns for a while and lights the dark. */
export function craftTorch(p) {
  if (p.wood < TORCH_WOOD) return { ok: false, needWood: TORCH_WOOD };
  p.wood -= TORCH_WOOD;
  p.torches += 1;
  p.torchTime = TORCH_TIME;
  return { ok: true };
}

/** What the HUD hint should tell the player right now. */
export function hintFor(p, world, isNight) {
  const near = nearestGatherable(world, p.x, p.y, 90);
  if (near && near.kind === 'bush') return 'E: gather berries';
  if (near && near.kind === 'fire') return 'E: feed the fire (1 wood)';
  if (near && near.kind === 'tree') return 'Click: chop the pine';
  if (near && near.kind === 'rock') return 'Click: mine the stone';
  if (p.wood >= CAMPFIRE_WOOD && p.stone >= CAMPFIRE_STONE) return 'Q: build a campfire';
  if (p.berries > 0 && p.hunger < 70) return 'F: eat a berry';
  if (isNight) return 'Night: stay near firelight, the wolves hunt';
  return 'WASD: move, Click: chop and fight, E: gather';
}

export { BERRIES_PER_BUSH };
