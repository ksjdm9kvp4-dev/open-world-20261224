// Traveller movement and the living valley: walking and sprinting with
// stamina, boarding the cart and boats, water and obstacle collision,
// wandering villagers, and the wolves and slimes that guard the wilds.

import { WORLD, OBSTACLES, isWater, onBridge, distance, seededRandom } from './world.js';

export function createPlayer() {
  return {
    x: 900, y: 2560, vx: 0, vy: 0, facing: 1, walkPhase: 0,
    mode: 'foot', vehicle: null, swingTimer: 0, hurtTimer: 0,
  };
}

export function createEnemies() {
  const rand = seededRandom(1357);
  const dens = [
    ['wolf', 1500, 620], ['wolf', 2050, 520], ['wolf', 950, 1050], ['wolf', 2600, 900],
    ['slime', 1900, 2550], ['slime', 2750, 2250], ['slime', 3400, 1300], ['slime', 1250, 1950],
    ['wolf', 3300, 950], ['slime', 3000, 2750],
  ];
  return dens.map(([kind, x, y]) => ({
    kind, x: x + rand() * 120 - 60, y: y + rand() * 120 - 60,
    homeX: x, homeY: y, hp: kind === 'wolf' ? 3 : 2,
    phase: rand() * 6.28, vx: 0, vy: 0, stun: 0, alive: true,
  }));
}

function blockedAt(state, x, y) {
  if (x < 46 || y < 46 || x > WORLD.width - 46 || y > WORLD.height - 46) return true;
  const water = isWater(x, y) && !onBridge(x, y);
  if (state.player.mode === 'boat') return !water && !onBridge(x, y);
  if (water) return true;
  return OBSTACLES.some((o) => distance(x, y, o.x, o.y) < o.r + 16);
}

export function movePlayer(state, input, dt) {
  const player = state.player;
  let { x: ax, y: ay } = input.axis();
  if (ax === 0 && ay === 0 && input.walkTarget && input.walkTarget.worldX !== undefined) {
    const dx = input.walkTarget.worldX - player.x;
    const dy = input.walkTarget.worldY - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) input.walkTarget = null;
    else { ax = dx / d; ay = dy / d; }
  }

  let speed = 238;
  if (player.mode === 'cart') speed = 445;
  if (player.mode === 'boat') speed = 395;
  const wantsSprint = input.sprinting() && (ax || ay) && state.stamina > 1;
  if (wantsSprint && player.mode === 'foot') {
    speed = 372;
    state.stamina = Math.max(0, state.stamina - 26 * dt);
  } else {
    state.stamina = Math.min(100, state.stamina + 17 * dt);
  }

  const ease = 1 - Math.pow(0.0001, dt);
  player.vx += (ax * speed - player.vx) * ease;
  player.vy += (ay * speed - player.vy) * ease;
  const nextX = player.x + player.vx * dt;
  const nextY = player.y + player.vy * dt;
  if (!blockedAt(state, nextX, player.y)) player.x = nextX; else player.vx = 0;
  if (!blockedAt(state, player.x, nextY)) player.y = nextY; else player.vy = 0;

  const moving = Math.hypot(player.vx, player.vy);
  if (moving > 12) {
    player.walkPhase += dt * moving * 0.045;
    if (Math.abs(player.vx) > 8) player.facing = player.vx > 0 ? 1 : -1;
  }
  if (player.vehicle) {
    player.vehicle.x = player.x;
    player.vehicle.y = player.y;
    player.vehicle.angle = moving > 12 ? Math.atan2(player.vy, player.vx) : player.vehicle.angle;
  }
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  return moving;
}

export function nearestVehicle(state, maxDist = 105) {
  let best = null;
  let bestD = maxDist;
  for (const vehicle of state.vehicles) {
    if (vehicle === state.player.vehicle) continue;
    const d = distance(state.player.x, state.player.y, vehicle.x, vehicle.y);
    if (d < bestD) { bestD = d; best = vehicle; }
  }
  return best;
}

export function boardVehicle(state, vehicle) {
  const player = state.player;
  player.mode = vehicle.kind;
  player.vehicle = vehicle;
  player.x = vehicle.x;
  player.y = vehicle.y;
  player.vx = 0;
  player.vy = 0;
}

export function leaveVehicle(state) {
  const player = state.player;
  const vehicle = player.vehicle;
  player.mode = 'foot';
  player.vehicle = null;
  // Step ashore / off the cart toward the nearest dry, open spot.
  for (let ring = 46; ring < 220; ring += 22) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const x = vehicle.x + Math.cos(a) * ring;
      const y = vehicle.y + Math.sin(a) * ring;
      if (!isWater(x, y) || onBridge(x, y)) {
        if (!OBSTACLES.some((o) => distance(x, y, o.x, o.y) < o.r + 16)) {
          player.x = x;
          player.y = y;
          return true;
        }
      }
    }
  }
  return false;
}

export function swingStaff(state) {
  const player = state.player;
  player.swingTimer = 0.32;
  const hits = [];
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    if (distance(player.x, player.y, enemy.x, enemy.y) < 108) {
      enemy.hp -= 1;
      enemy.stun = 0.55;
      const a = Math.atan2(enemy.y - player.y, enemy.x - player.x);
      enemy.x += Math.cos(a) * 54;
      enemy.y += Math.sin(a) * 54;
      if (enemy.hp <= 0) enemy.alive = false;
      hits.push(enemy);
    }
  }
  return hits;
}

export function updateEnemies(state, dt) {
  const player = state.player;
  let hurt = false;
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    enemy.phase += dt * 3;
    if (enemy.stun > 0) { enemy.stun -= dt; continue; }
    const d = distance(player.x, player.y, enemy.x, enemy.y);
    let tx = enemy.homeX + Math.cos(enemy.phase * 0.35) * 130;
    let ty = enemy.homeY + Math.sin(enemy.phase * 0.27) * 100;
    let speed = enemy.kind === 'wolf' ? 62 : 44;
    if (d < 300 && player.mode === 'foot') {
      tx = player.x;
      ty = player.y;
      speed = enemy.kind === 'wolf' ? 168 : 112;
    }
    const a = Math.atan2(ty - enemy.y, tx - enemy.x);
    enemy.x += Math.cos(a) * speed * dt;
    enemy.y += Math.sin(a) * speed * dt;
    if (d < 44 && player.mode === 'foot' && player.hurtTimer <= 0) {
      player.hurtTimer = 1.1;
      state.health = Math.max(0, state.health - (enemy.kind === 'wolf' ? 14 : 9));
      hurt = true;
    }
  }
  return hurt;
}

export function updateNpcs(state, dt) {
  for (const npc of state.npcs) {
    npc.phase += dt;
    const wander = Math.sin(npc.phase * 0.32 + npc.seed) * 74;
    const drift = Math.cos(npc.phase * 0.23 + npc.seed * 2) * 48;
    npc.x += ((npc.home[0] + wander) - npc.x) * Math.min(1, dt * 0.7);
    npc.y += ((npc.home[1] + drift) - npc.y) * Math.min(1, dt * 0.7);
  }
}

export function nearestNpc(state, maxDist = 118) {
  let best = null;
  let bestD = maxDist;
  for (const npc of state.npcs) {
    const d = distance(state.player.x, state.player.y, npc.x, npc.y);
    if (d < bestD) { bestD = d; best = npc; }
  }
  return best;
}
