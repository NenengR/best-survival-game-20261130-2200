// Emberfall Vale: the boot and the loop. Owns the game state, runs one
// tick at a time (input, player, wolves, world, day and night), and hands
// each frame to the renderer.

import { VIEW_W, VIEW_H, DAY_LENGTH, WIN_DAY, AXE_COOLDOWN } from './config.js';
import { createWorld, axeHit, updateWorld } from './world.js';
import { createPlayer, updatePlayer, gatherAction, eatBerry, buildCampfire, craftTorch, hintFor } from './player.js';
import { createWolves, spawnNightPack, sendPackHome, updateWolves } from './wolves.js';
import { drawGame, isNight, darknessAt } from './render.js';
import { createInput, endTick, wasPressed } from './input.js';
import { sfx, unlockAudio, toggleMute } from './audio.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = 20261130;

const world = createWorld(seed);
const player = createPlayer(world.spawn);
const wolves = createWolves();
const input = createInput(canvas);

const state = {
  world, player, wolves, input,
  time: 0, day: 1, dayFrac: 0.06,
  phase: 'title',
  messages: ['Welcome to Emberfall Vale.'],
  hint: '',
  nightAnnounced: false,
  won: false,
};

if (shot) applyShotPreset(state, shot);

function log(msg) {
  state.messages.push(msg);
  if (state.messages.length > 40) state.messages.shift();
}

function dayFracOf(t) {
  return (t % DAY_LENGTH) / DAY_LENGTH;
}

function startGame() {
  if (state.phase !== 'title') return;
  state.phase = 'play';
  state.time = 0.06 * DAY_LENGTH;
  state.day = 1;
  state.dayFrac = 0.06;
  log('Day 1: gather wood and stone before dark.');
  sfx.dawn();
}

function resetGame() {
  const fresh = createWorld(seed + state.day);
  world.trees = fresh.trees;
  world.rocks = fresh.rocks;
  world.bushes = fresh.bushes;
  world.grass = fresh.grass;
  world.flowers = fresh.flowers;
  world.campfires = [];
  const p = createPlayer(world.spawn);
  Object.assign(player, p);
  wolves.pack = [];
  wolves.spawnedTonight = false;
  state.time = 0.06 * DAY_LENGTH;
  state.day = 1;
  state.dayFrac = 0.06;
  state.phase = 'play';
  state.messages = ['Day 1: gather wood and stone before dark.'];
  state.nightAnnounced = false;
  state.won = false;
}

function aimAngle() {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  const wx = (input.mouse.x * scaleX) - VIEW_W / 2 + player.x;
  const wy = (input.mouse.y * scaleY) - VIEW_H / 2 + player.y;
  return Math.atan2(wy - player.y, wx - player.x);
}

function swingAxe() {
  if (player.axeCooldown > 0 || player.dead) return;
  player.axeCooldown = AXE_COOLDOWN;
  player.swing = AXE_COOLDOWN;
  const aim = aimAngle();
  player.angle = aim;
  const hit = axeHit(world, wolves.pack, player.x, player.y, aim);
  if (!hit) {
    sfx.chop();
    return;
  }
  if (hit.kind === 'tree') {
    player.wood += hit.gained;
    player.woodChopped += hit.gained;
    sfx.chop();
    log(hit.felled ? `Pine felled. +${hit.gained} wood.` : `Chopped pine. +${hit.gained} wood.`);
  } else if (hit.kind === 'rock') {
    player.stone += hit.gained;
    player.stoneMined += hit.gained;
    sfx.mine();
    log(hit.felled ? `Boulder broken. +${hit.gained} stone.` : `Mined stone. +${hit.gained} stone.`);
  } else if (hit.kind === 'wolf') {
    sfx.hit();
    if (hit.killed) {
      player.wolvesSlain += 1;
      sfx.wolfDie();
      log('Wolf driven off for good.');
    } else {
      log('The axe bites the wolf.');
    }
  }
}

function tick(dt) {
  if (state.phase === 'title') {
    if (input.mouse.clicked) {
      unlockAudio();
      startGame();
    }
    return;
  }
  if (state.phase === 'won' || state.phase === 'over') {
    if (wasPressed(input, 'KeyR')) resetGame();
    return;
  }
  if (wasPressed(input, 'KeyM')) {
    const muted = toggleMute();
    log(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (input.mouse.clicked || input.keys.has('Space')) swingAxe();
  if (wasPressed(input, 'KeyE')) {
    const got = gatherAction(player, world);
    if (got && got.kind === 'berries') {
      sfx.pickup();
      log(`Gathered ${got.gained} berries.`);
    } else if (got && got.kind === 'fire') {
      if (got.needWood) log('No wood to feed the fire.');
      else {
        sfx.fire();
        log('Fed the fire. It burns brighter.');
      }
    }
  }
  if (wasPressed(input, 'KeyF')) {
    if (eatBerry(player)) {
      sfx.eat();
      log('Ate a berry. +26 hunger.');
    } else if (player.berries <= 0) log('No berries to eat.');
    else log('Already full.');
  }
  if (wasPressed(input, 'KeyQ')) {
    const built = buildCampfire(player, world);
    if (built.ok) {
      sfx.fire();
      log('Campfire built. The dark keeps its distance.');
    } else {
      log(`Need ${built.needWood} wood and ${built.needStone} stone for a campfire.`);
    }
  }
  if (wasPressed(input, 'KeyT')) {
    const made = craftTorch(player);
    if (made.ok) {
      sfx.craft();
      log('Torch lit. It burns for 75 seconds.');
    } else {
      log(`Need ${made.needWood} wood for a torch.`);
    }
  }

  state.time += dt;
  const prevDay = state.day;
  state.day = Math.floor(state.time / DAY_LENGTH) + 1;
  state.dayFrac = dayFracOf(state.time);
  const night = isNight(state.dayFrac);
  if (state.day !== prevDay) {
    if (state.day >= WIN_DAY) {
      state.phase = 'won';
      state.won = true;
      sfx.win();
      log('Dawn of day 6: the beacon is lit. You survived.');
      return;
    }
    sendPackHome(wolves);
    log(`Day ${state.day} dawns. The wolves are gone, for now.`);
    sfx.dawn();
    state.nightAnnounced = false;
  }
  if (night && !wolves.spawnedTonight) {
    spawnNightPack(wolves, player, state.day, Math.random);
    if (!state.nightAnnounced) {
      log('Night falls. The shadow wolves are hunting.');
      state.nightAnnounced = true;
    }
  }
  if (!night) state.nightAnnounced = false;

  const events = updatePlayer(player, world, input, dt, night);
  for (const e of events) log(e);
  const bites = updateWolves(wolves, player, world, state.day, dt);
  for (const e of bites) {
    log(e);
    if (e.includes('bites')) sfx.hurt();
  }
  updateWorld(world, dt);
  state.hint = hintFor(player, world, night);
  if (player.dead) {
    state.phase = 'over';
    sfx.lose();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tick(dt);
  drawGame(ctx, state, now / 1000);
  endTick(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
