// Emberfall Vale: screenshot presets. Each preset stages a real game state
// (time of day, inventory, campfires, wolves) so the screenshots the
// maker takes show the game at its most complete: day and night, health
// and hunger, inventory, something gathered, something built, a threat.
// The game keeps running from the staged state, so every shot is a live
// render of the game's own code, never a still image.

import { addCampfire } from './world.js';

/**
 * Stage `state` for a screenshot. `name` is one of day, night, dusk, dawn.
 * The world is re-seeded deterministically so every run stages the same island.
 */
export function applyShotPreset(state, name) {
  const { world, player, wolves } = state;
  wolves.pack = [];
  wolves.spawnedTonight = false;
  world.campfires = [];
  player.dead = false;
  player.health = 100;
  player.stamina = 100;
  if (name === 'day') {
    state.day = 1;
    state.dayFrac = 0.22;
    state.time = 0.22 * 120;
    player.x = world.spawn.x + 120;
    player.y = world.spawn.y + 40;
    player.wood = 7;
    player.stone = 4;
    player.berries = 5;
    player.hunger = 92;
    player.torches = 1;
    player.torchTime = 0;
    // A pine right beside the player, already half chopped: gathering shown.
    const tree = world.trees[0];
    tree.x = player.x + 70;
    tree.y = player.y - 30;
    tree.hits = 2;
    const bush = world.bushes[0];
    bush.x = player.x - 90;
    bush.y = player.y + 60;
    bush.berries = 3;
  }
  if (name === 'night') {
    state.day = 2;
    state.dayFrac = 0.78;
    state.time = (1 + 0.78) * 120;
    player.x = world.spawn.x;
    player.y = world.spawn.y;
    player.wood = 3;
    player.stone = 1;
    player.berries = 2;
    player.hunger = 61;
    player.health = 74;
    player.torches = 0;
    player.torchTime = 0;
    addCampfire(world, player.x + 60, player.y + 40);
    addCampfire(world, player.x - 130, player.y - 90);
    player.campfiresBuilt = 2;
    wolves.pack = [
      { x: player.x + 330, y: player.y - 160, health: 3, speed: 150, biteCooldown: 0, state: 'stalk', circle: 0.4, lunge: 0, flash: 0, growl: 0 },
      { x: player.x - 300, y: player.y + 200, health: 3, speed: 150, biteCooldown: 0, state: 'stalk', circle: 2.6, lunge: 0, flash: 0, growl: 0 },
      { x: player.x + 220, y: player.y + 260, health: 3, speed: 150, biteCooldown: 0, state: 'hunt', circle: 4.2, lunge: 0, flash: 0, growl: 0 },
    ];
    wolves.spawnedTonight = true;
  }
  if (name === 'dusk') {
    state.day = 3;
    state.dayFrac = 0.52;
    state.time = (2 + 0.52) * 120;
    player.x = world.spawn.x - 80;
    player.y = world.spawn.y + 100;
    player.wood = 9;
    player.stone = 6;
    player.berries = 8;
    player.hunger = 78;
    player.health = 88;
    player.torches = 1;
    player.torchTime = 40;
    addCampfire(world, player.x + 90, player.y - 50);
    player.campfiresBuilt = 1;
    const rock = world.rocks[0];
    rock.x = player.x + 110;
    rock.y = player.y + 90;
    rock.hits = 2;
    wolves.pack = [
      { x: player.x + 380, y: player.y - 120, health: 3, speed: 150, biteCooldown: 0, state: 'hunt', circle: 1.1, lunge: 0, flash: 0, growl: 0 },
      { x: player.x - 340, y: player.y + 60, health: 3, speed: 150, biteCooldown: 0, state: 'stalk', circle: 3.4, lunge: 0, flash: 0, growl: 0 },
    ];
    wolves.spawnedTonight = true;
  }
  if (name === 'dawn') {
    state.day = 4;
    state.dayFrac = 0.02;
    state.time = (3 + 0.02) * 120;
    player.x = world.spawn.x + 40;
    player.y = world.spawn.y - 60;
    player.wood = 12;
    player.stone = 8;
    player.berries = 4;
    player.hunger = 84;
    player.health = 96;
    player.torches = 2;
    player.torchTime = 0;
    addCampfire(world, player.x + 70, player.y + 60);
    addCampfire(world, player.x - 140, player.y + 30);
    player.campfiresBuilt = 2;
    const tree = world.trees[1];
    tree.x = player.x - 100;
    tree.y = player.y - 110;
    tree.hits = 1;
    wolves.pack = [
      { x: player.x + 420, y: player.y + 180, health: 1, speed: 150, biteCooldown: 0, state: 'hunt', circle: 5.1, lunge: 0, flash: 0.15, growl: 0 },
    ];
    wolves.spawnedTonight = true;
  }
  state.phase = 'play';
  state.messages = [`Day ${state.day}: the Vale wakes.`];
}
