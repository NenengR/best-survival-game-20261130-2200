// Emberfall Vale: the look of the game. Terrain, trees, water, fire and
// wolves on the canvas, then the day-night light, then the HUD with
// health, hunger, inventory and the day clock.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, CAMPFIRE_LIGHT, TORCH_LIGHT } from './config.js';
import { litCampfires } from './world.js';

/** The night layer: darkness is painted here, holes punched, then composited over the world. */
const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW_W;
lightCanvas.height = VIEW_H;
const lightCtx = lightCanvas.getContext('2d');

/** How dark the world is, 0 for noon and 1 for deep night, from the day fraction. */
export function darknessAt(dayFrac) {
  // dayFrac 0 is dawn, 0.25 noon, 0.5 dusk, 0.75 midnight.
  const sun = Math.sin(dayFrac * Math.PI * 2);
  if (sun > 0.25) return 0;
  if (sun < -0.35) return 0.82;
  const t = (0.25 - sun) / 0.6;
  return t * 0.82;
}

export function isNight(dayFrac) {
  return darknessAt(dayFrac) > 0.45;
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(8, 12, 8, 0.72)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#20261f';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#f4efe2';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2);
  ctx.textAlign = 'left';
}

function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 0.9 + t.sway) * 2.5 * t.size;
  const h = 64 * t.size;
  const w = 30 * t.size;
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(t.x - 4 * t.size, t.y - 6, 8 * t.size, 14);
  ctx.fillStyle = t.hits <= 0 ? '#3d5a34' : '#2e6b34';
  ctx.beginPath();
  ctx.moveTo(t.x - w + sway, t.y - 4);
  ctx.lineTo(t.x + sway * 1.4, t.y - h);
  ctx.lineTo(t.x + w + sway, t.y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = t.hits <= 0 ? '#4a6b40' : '#3a7d40';
  ctx.beginPath();
  ctx.moveTo(t.x - w * 0.72 + sway * 0.7, t.y - 26 * t.size);
  ctx.lineTo(t.x + sway, t.y - h - 12 * t.size);
  ctx.lineTo(t.x + w * 0.72 + sway * 0.7, t.y - 26 * t.size);
  ctx.closePath();
  ctx.fill();
  if (t.hits > 0 && t.hits < t.maxHits) {
    ctx.fillStyle = '#f4efe2';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${t.hits}/${t.maxHits}`, t.x, t.y - h - 22 * t.size);
    ctx.textAlign = 'left';
  }
}

function drawRock(ctx, r) {
  ctx.fillStyle = '#8b8f96';
  ctx.beginPath();
  ctx.ellipse(r.x, r.y, 24 * r.size, 17 * r.size, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9adb4';
  ctx.beginPath();
  ctx.ellipse(r.x - 5 * r.size, r.y - 5 * r.size, 13 * r.size, 8 * r.size, -0.3, 0, Math.PI * 2);
  ctx.fill();
  if (r.hits > 0 && r.hits < r.maxHits) {
    ctx.fillStyle = '#f4efe2';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${r.hits}/${r.maxHits}`, r.x, r.y - 26 * r.size);
    ctx.textAlign = 'left';
  }
}

function drawBush(ctx, b, time) {
  const bob = Math.sin(time * 1.4 + b.x) * 1.5;
  ctx.fillStyle = '#27602c';
  ctx.beginPath();
  ctx.arc(b.x - 10 * b.size, b.y + bob, 13 * b.size, 0, Math.PI * 2);
  ctx.arc(b.x + 10 * b.size, b.y + bob, 13 * b.size, 0, Math.PI * 2);
  ctx.arc(b.x, b.y - 8 * b.size + bob, 14 * b.size, 0, Math.PI * 2);
  ctx.fill();
  if (b.berries > 0) {
    ctx.fillStyle = '#d94f5c';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + b.x;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 11 * b.size, b.y - 4 * b.size + Math.sin(a) * 7 * b.size + bob, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFire(ctx, f, time) {
  const flick = Math.sin(time * 9 + f.flicker * 3) * 3 + Math.sin(time * 23 + f.x) * 2;
  ctx.fillStyle = '#6e6a63';
  ctx.beginPath();
  ctx.ellipse(f.x, f.y + 4, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a4038';
  ctx.fillRect(f.x - 18, f.y - 2, 36, 6);
  ctx.fillRect(f.x - 18, f.y + 2, 36, 5);
  if (f.lit && f.fuel > 0) {
    const h = 34 + flick;
    const grad = ctx.createRadialGradient(f.x, f.y - 12, 2, f.x, f.y - 12, 30);
    grad.addColorStop(0, 'rgba(255, 214, 110, 0.9)');
    grad.addColorStop(0.6, 'rgba(255, 130, 40, 0.55)');
    grad.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(f.x, f.y - 12, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.moveTo(f.x - 11, f.y + 2);
    ctx.quadraticCurveTo(f.x - 13, f.y - h * 0.7, f.x + flick * 0.4, f.y - h);
    ctx.quadraticCurveTo(f.x + 13, f.y - h * 0.7, f.x + 11, f.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd66e';
    ctx.beginPath();
    ctx.moveTo(f.x - 6, f.y + 2);
    ctx.quadraticCurveTo(f.x - 7, f.y - h * 0.45, f.x, f.y - h * 0.62);
    ctx.quadraticCurveTo(f.x + 7, f.y - h * 0.45, f.x + 6, f.y + 2);
    ctx.closePath();
    ctx.fill();
    if (Math.random() < 0.06) {
      ctx.fillStyle = 'rgba(255, 200, 100, 0.8)';
      ctx.fillRect(f.x + (Math.random() - 0.5) * 16, f.y - 40 - Math.random() * 20, 2, 2);
    }
  } else {
    ctx.fillStyle = '#9a938a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('cold ashes: E feeds wood', f.x, f.y - 14);
    ctx.textAlign = 'left';
  }
}

function drawWolf(ctx, w, time) {
  const bob = w.state === 'lunge' ? 0 : Math.sin(time * 6 + w.x * 0.05) * 2;
  const flash = w.flash > 0;
  ctx.save();
  ctx.translate(w.x, w.y + bob);
  ctx.fillStyle = flash ? '#e8e8e8' : '#2b2b33';
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  const ang = Math.atan2(w.y - 0, w.x - 0);
  void ang;
  ctx.beginPath();
  ctx.arc(20, -4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -12);
  ctx.lineTo(18, -22);
  ctx.lineTo(23, -11);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(24, -12);
  ctx.lineTo(29, -21);
  ctx.lineTo(32, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.arc(23, -6, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = flash ? '#e8e8e8' : '#2b2b33';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-20, 2);
  ctx.lineTo(-32, -6 + Math.sin(time * 5 + w.y) * 4);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx, p, time) {
  const bob = p.moving ? Math.sin(time * 11) * 2 : Math.sin(time * 2) * 1;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  if (p.hurtFlash > 0) {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 30);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f5a34';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath();
  ctx.arc(0, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.arc(0, -14, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f4efe2';
  ctx.beginPath();
  ctx.arc(3, -13, 2, 0, Math.PI * 2);
  ctx.arc(7, -11, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(3, -13, 1, 0, Math.PI * 2);
  ctx.arc(7, -11, 1, 0, Math.PI * 2);
  ctx.fill();
  // The axe, swung toward the aim.
  ctx.save();
  ctx.rotate(p.angle);
  const swing = p.swing > 0 ? Math.sin((p.swing / 0.34) * Math.PI) * 1.6 : 0;
  ctx.rotate(swing);
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, 6);
  ctx.lineTo(30, 6);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(40, 6);
  ctx.lineTo(30, 13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawPond(ctx, pond, time) {
  const grad = ctx.createRadialGradient(pond.x, pond.y, 20, pond.x, pond.y, pond.r);
  grad.addColorStop(0, '#3f7d8c');
  grad.addColorStop(1, '#2a5a68');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.r, pond.r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = time * 0.25 + i * 2.1;
    ctx.beginPath();
    ctx.ellipse(pond.x + Math.cos(a) * 90, pond.y + Math.sin(a) * 50, 34 + i * 14, 10 + i * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** The whole frame: world, creatures, light, then HUD. `state` is the game state from main.js. */
export function drawGame(ctx, state, time) {
  const { world, player, wolves, day, dayFrac, messages, phase } = state;
  const camX = Math.max(0, Math.min(WORLD_W - VIEW_W, player.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(WORLD_H - VIEW_H, player.y - VIEW_H / 2));
  ctx.save();
  ctx.translate(-camX, -camY);
  // Ground.
  const ground = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  ground.addColorStop(0, '#5d7f43');
  ground.addColorStop(0.5, '#55763e');
  ground.addColorStop(1, '#4a6b38');
  ctx.fillStyle = ground;
  ctx.fillRect(camX - 10, camY - 10, VIEW_W + 20, VIEW_H + 20);
  // Grass tufts and flowers.
  for (const g of world.grass) {
    if (g.x < camX - 20 || g.x > camX + VIEW_W + 20 || g.y < camY - 20 || g.y > camY + VIEW_H + 20) continue;
    ctx.strokeStyle = g.hue > 0.5 ? '#6d9049' : '#4f7038';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x - 2, g.y - 7 * g.s);
    ctx.moveTo(g.x + 3, g.y);
    ctx.lineTo(g.x + 5, g.y - 6 * g.s);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    if (f.x < camX - 10 || f.x > camX + VIEW_W + 10 || f.y < camY - 10 || f.y > camY + VIEW_H + 10) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  drawPond(ctx, world.pond, time);
  const sorted = [];
  for (const t of world.trees) sorted.push({ y: t.y, draw: () => drawTree(ctx, t, time) });
  for (const r of world.rocks) sorted.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const b of world.bushes) sorted.push({ y: b.y, draw: () => drawBush(ctx, b, time) });
  for (const f of world.campfires) sorted.push({ y: f.y, draw: () => drawFire(ctx, f, time) });
  for (const w of wolves.pack) sorted.push({ y: w.y, draw: () => drawWolf(ctx, w, time) });
  sorted.push({ y: player.y, draw: () => drawPlayer(ctx, player, time) });
  sorted.sort((a, b) => a.y - b.y);
  for (const s of sorted) s.draw();
  // Aim indicator when the mouse is down over the world.
  if (state.input && state.input.mouse.down && phase === 'play') {
    const wx = state.input.mouse.x + camX;
    const wy = state.input.mouse.y + camY;
    ctx.strokeStyle = 'rgba(244, 239, 226, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(wx, wy, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Night light: darkness on its own layer, holes punched for firelight,
  // then laid over the world. (Punching holes on the main canvas would
  // erase the world itself, since destination-out clears everything.)
  const dark = darknessAt(dayFrac);
  if (dark > 0.02) {
    lightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
    lightCtx.fillStyle = `rgba(6, 10, 26, ${dark})`;
    lightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
    lightCtx.globalCompositeOperation = 'destination-out';
    const cut = (x, y, r) => {
      const g = lightCtx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(x, y, r, 0, Math.PI * 2);
      lightCtx.fill();
    };
    for (const f of litCampfires(world)) {
      cut(f.x - camX, f.y - camY, CAMPFIRE_LIGHT);
    }
    if (player.torchTime > 0) cut(player.x - camX, player.y - camY, TORCH_LIGHT);
    cut(player.x - camX, player.y - camY, 90);
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
  }

  drawHud(ctx, state, time);
}

function drawHud(ctx, state, time) {
  const { player, day, dayFrac, messages, phase } = state;
  ctx.save();
  // Top-left vitals.
  bar(ctx, 18, 16, 230, 18, player.health / 100, player.health < 30 ? '#d94f4f' : '#5fae5f', 'HEALTH', `${Math.ceil(player.health)}`);
  bar(ctx, 18, 40, 230, 18, player.hunger / 100, player.hunger < 30 ? '#e08a3c' : '#e0b13c', 'HUNGER', `${Math.ceil(player.hunger)}`);
  bar(ctx, 18, 64, 230, 14, player.stamina / 100, '#6fa8d8', 'STAMINA', `${Math.ceil(player.stamina)}`);
  // Top-centre day clock.
  const cx = VIEW_W / 2;
  ctx.fillStyle = 'rgba(8, 12, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(cx - 110, 12, 220, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#f4efe2';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${day}`, cx, 30);
  ctx.font = '12px system-ui, sans-serif';
  const phaseName = isNight(dayFrac) ? 'Night' : dayFrac < 0.08 ? 'Dawn' : dayFrac > 0.42 && dayFrac < 0.58 ? 'Dusk' : 'Day';
  ctx.fillText(`${phaseName}  ·  ${wolvesAlive(state)} wolves out`, cx, 48);
  // Sun/moon dial.
  const dialX = cx + 92;
  const dialY = 34;
  ctx.strokeStyle = 'rgba(244,239,226,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 13, Math.PI, 0);
  ctx.stroke();
  const a = Math.PI + dayFrac * Math.PI;
  const ox = dialX + Math.cos(a) * 13;
  const oy = dialY - Math.sin(a) * 13;
  ctx.fillStyle = isNight(dayFrac) ? '#e8e4c8' : '#ffd66e';
  ctx.beginPath();
  ctx.arc(ox, oy, 6, 0, Math.PI * 2);
  ctx.fill();
  // Top-right inventory.
  const inv = [
    ['WOOD', player.wood, '#a9803e'],
    ['STONE', player.stone, '#9aa0a8'],
    ['BERRY', player.berries, '#d94f5c'],
    ['TORCH', player.torches, '#ff9c2e'],
    ['FIRE', player.campfiresBuilt, '#ff6b2e'],
  ];
  let ix = VIEW_W - 18;
  ctx.font = 'bold 13px system-ui, sans-serif';
  for (const [name, count, color] of inv) {
    const label = `${name} ${count}`;
    const w = ctx.measureText(label).width + 18;
    ix -= w + 6;
    ctx.fillStyle = 'rgba(8, 12, 8, 0.72)';
    ctx.beginPath();
    ctx.roundRect(ix, 14, w, 26, 6);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ix + 11, 27, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4efe2';
    ctx.textAlign = 'left';
    ctx.fillText(label, ix + 19, 27);
  }
  // Bottom hint.
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const hint = state.hint || '';
  if (hint && phase === 'play') {
    ctx.fillStyle = 'rgba(8, 12, 8, 0.6)';
    const hw = ctx.measureText(hint).width + 24;
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - hw / 2, VIEW_H - 34, hw, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#f4efe2';
    ctx.fillText(hint, VIEW_W / 2, VIEW_H - 22);
  }
  // Message log, bottom-left.
  ctx.textAlign = 'left';
  ctx.font = '13px system-ui, sans-serif';
  const shown = messages.slice(-3);
  shown.forEach((m, i) => {
    ctx.fillStyle = `rgba(244, 239, 226, ${0.95 - i * 0.25})`;
    ctx.fillText(m, 18, VIEW_H - 52 - (shown.length - 1 - i) * 18);
  });
  // Hurt vignette.
  if (player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200, 40, 30, ${player.hurtFlash * 0.35})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Title, win and game-over screens.
  if (phase === 'title') {
    ctx.fillStyle = 'rgba(6, 10, 8, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBERFALL VALE', VIEW_W / 2, 210);
    ctx.fillStyle = '#f4efe2';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('A survival game of wood, stone, fire and wolves', VIEW_W / 2, 252);
    ctx.font = '16px system-ui, sans-serif';
    const lines = [
      'WASD or arrows: move   ·   Shift: sprint',
      'Click: chop trees, mine stone, fight wolves',
      'E: gather berries, feed the fire   ·   Q: build campfire (5 wood, 3 stone)',
      'T: craft a torch (2 wood)   ·   F: eat a berry   ·   M: mute',
      'Gather by day. At night the shadow wolves hunt. Stay near firelight.',
      'Survive until the dawn of Day 6 and the beacon is lit.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 310 + i * 28));
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(255, 214, 110, ${pulse})`;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('CLICK TO BEGIN', VIEW_W / 2, 520);
  }
  if (phase === 'won') {
    ctx.fillStyle = 'rgba(10, 16, 8, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffd66e';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE BEACON IS LIT', VIEW_W / 2, 280);
    ctx.fillStyle = '#f4efe2';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`You survived ${state.day - 1} nights in Emberfall Vale.`, VIEW_W / 2, 330);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Campfires built: ${player.campfiresBuilt}  ·  Wolves slain: ${player.wolvesSlain}  ·  Berries eaten: ${player.berriesEaten}`, VIEW_W / 2, 372);
    ctx.fillText('Press R to play again', VIEW_W / 2, 420);
  }
  if (phase === 'over') {
    ctx.fillStyle = 'rgba(16, 6, 6, 0.8)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#e06a5a';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE VALE CLAIMS YOU', VIEW_W / 2, 280);
    ctx.fillStyle = '#f4efe2';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`You survived ${state.day - 1} ${state.day - 1 === 1 ? 'night' : 'nights'} before the dark took you.`, VIEW_W / 2, 330);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Campfires built: ${player.campfiresBuilt}  ·  Wolves slain: ${player.wolvesSlain}  ·  Wood chopped: ${player.woodChopped}`, VIEW_W / 2, 372);
    ctx.fillText('Press R to try again', VIEW_W / 2, 420);
  }
  ctx.restore();
}

function wolvesAlive(state) {
  return state.wolves.pack.filter((w) => w.health > 0).length;
}
