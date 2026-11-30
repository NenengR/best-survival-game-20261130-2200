// Emberfall Vale: tuning constants for the whole game.
// One place for every number the other modules share, so a balance
// change never means hunting through the game logic.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 2600;
export const WORLD_H = 1800;

export const DAY_LENGTH = 120; // seconds per full day/night cycle
export const WIN_DAY = 6; // survive until the dawn of day 6 to win

export const PLAYER_SPEED = 215;
export const PLAYER_SPRINT = 310;
export const PLAYER_RADIUS = 16;

export const AXE_RANGE = 78;
export const AXE_ARC = 1.25; // radians either side of the aim
export const AXE_COOLDOWN = 0.34;

export const TREE_HITS = 3;
export const ROCK_HITS = 3;
export const WOOD_PER_HIT = 1;
export const STONE_PER_HIT = 1;
export const BERRIES_PER_BUSH = 3;
export const BUSH_REGROW = 60; // seconds before a picked bush fruits again

export const CAMPFIRE_WOOD = 5;
export const CAMPFIRE_STONE = 3;
export const CAMPFIRE_LIGHT = 270;
export const CAMPFIRE_SAFE = 235; // wolves will not enter this radius
export const CAMPFIRE_FUEL_MAX = 100;
export const CAMPFIRE_FUEL_BURN = 100 / 150; // fuel per second, about 150 s a fire
export const CAMPFIRE_REFUEL = 25; // fuel added per wood fed

export const TORCH_WOOD = 2;
export const TORCH_LIGHT = 150;
export const TORCH_TIME = 75; // seconds a torch burns

export const HUNGER_DRAIN_DAY = 100 / 240; // about 4 minutes a full belly by day
export const HUNGER_DRAIN_NIGHT = 100 / 170;
export const HUNGER_STARVE = 4; // health lost per second at 0 hunger
export const EAT_BERRY_HUNGER = 26;
export const FIRE_HEAL = 2.2; // health per second near a lit campfire
export const FIRE_HUNGER_FACTOR = 0.45; // hunger drains slower near a fire

export const STAMINA_DRAIN = 34; // per second while sprinting
export const STAMINA_REGEN = 20;

export const WOLF_SPEED = 148;
export const WOLF_BRAVE_SPEED = 178; // from day 4, wolves push closer to fire
export const WOLF_BITE = 8;
export const WOLF_BITE_COOLDOWN = 1.1;
export const WOLF_HEALTH = 3; // axe hits to kill one
export const WOLF_AVOID_FIRE = 235;

export const START_HEALTH = 100;
export const START_HUNGER = 100;
export const START_STAMINA = 100;
