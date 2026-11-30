// Emberfall Vale: crafting. Two recipes, both answered by gathering
// first: a campfire that holds the night back, and a torch that lets the
// warden carry a little light of their own.

import { CAMPFIRE_WOOD, CAMPFIRE_STONE, TORCH_WOOD } from './config.js';

export const RECIPES = [
  { key: 'Q', name: 'Campfire', wood: CAMPFIRE_WOOD, stone: CAMPFIRE_STONE, berries: 0, text: 'Q Campfire: 5 wood, 3 stone. Light, warmth, safety.' },
  { key: 'T', name: 'Torch', wood: TORCH_WOOD, stone: 0, berries: 0, text: 'T Torch: 2 wood. Carry light for 75 seconds.' },
  { key: 'F', name: 'Eat berry', wood: 0, stone: 0, berries: 1, text: 'F Eat berry: +26 hunger.' },
];

/** Whether the player can afford a recipe right now. */
export function canCraft(player, recipe) {
  return player.wood >= recipe.wood
    && player.stone >= recipe.stone
    && player.berries >= recipe.berries;
}

/** A one-line summary of what the player can and cannot make, for the HUD. */
export function craftSummary(player) {
  return RECIPES.map((r) => {
    const ok = canCraft(player, r);
    const cost = [r.wood ? `${r.wood} wood` : '', r.stone ? `${r.stone} stone` : '', r.berries ? `${r.berries} berry` : ''].filter(Boolean).join(', ');
    return `${ok ? '+' : '-'} ${r.key} ${r.name} (${cost})`;
  });
}
