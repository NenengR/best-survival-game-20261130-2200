# Emberfall Vale

A complete, original 2D survival game that plays offline in a desktop browser from its own files. No library, no network, no build step.

## The game

You are the last warden of Emberfall Vale, a pine island with one pond, berry bushes, and wolves that only come out at night. Gather by day, build fire, and survive until the dawn of Day 6, when the beacon is lit.

- **Move**: WASD or arrow keys. **Shift**: sprint (drains stamina).
- **Click**: swing the axe. Chop pines for wood, mine boulders for stone, fight wolves.
- **E**: gather berries from a bush, or feed a dying campfire with wood.
- **Q**: build a campfire (5 wood, 3 stone). Firelight keeps wolves back, heals you, and slows hunger.
- **T**: craft a torch (2 wood) to carry light for 75 seconds.
- **F**: eat a berry (+26 hunger). **M**: mute. **R**: restart after winning or losing.

## The systems

- **Day and night**: a 120-second cycle. Days are for gathering; at night the shadow wolves hunt. From Day 4 they grow bold and test the edge of the firelight.
- **Health, hunger, stamina**: hunger drains faster at night and while sprinting costs stamina. At zero hunger your health drains. Standing near a lit campfire heals you and slows hunger.
- **Inventory**: wood, stone, berries, torches, and campfires built, all shown top-right.
- **Crafting**: campfires and torches, both answered by gathering first. A fire burns about 150 seconds unless fed.
- **Win and lose**: survive to the dawn of Day 6 to win. Fall to wolves or starvation and the Vale claims you.

## Screenshots

Four real renders of the game's own code, staged with `?shot=day|night|dusk|dawn` presets that set time of day, inventory, campfires and wolves, then let the live game run:

1. `1-day.jpg`: daytime gathering, pine half chopped, berries on the bush.
2. `2-night.jpg`: night, two campfires lit, three wolves circling the firelight.
3. `3-dusk.jpg`: dusk, torch lit, campfire built, wolves closing in.
4. `4-dawn.jpg`: dawn of Day 4, two campfires, a wounded wolf fleeing.

## Files

- `game/index.html`: the page, a 1280x720 canvas.
- `game/src/main.js`: boot and the game loop.
- `game/src/config.js`: every tuning number in one place.
- `game/src/world.js`: the seeded island, gathering, campfires.
- `game/src/player.js`: movement, vitals, inventory, actions.
- `game/src/wolves.js`: the night pack and its hunting.
- `game/src/crafting.js`: the recipes.
- `game/src/render.js`: terrain, creatures, night light, HUD.
- `game/src/input.js`: keyboard and mouse.
- `game/src/audio.js`: synthesized WebAudio sounds, no audio files.
- `game/src/shots.js`: the deterministic screenshot presets.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome. Click once to begin.
