// Lantern Vale main loop: builds the valley state, runs travel, quest
// interactions and the day cycle, and stages deterministic scenes for the
// entry screenshots (?shot=1..4) so each render shows the game itself.

import { WORLD, VIEW, BEACONS, NPC_DEFS, VEHICLE_DEFS, generateDecor, fireflySpots, berrySpots, distance } from './world.js';
import { createInput } from './input.js';
import { createPlayer, createEnemies, movePlayer, nearestVehicle, boardVehicle, leaveVehicle, swingStaff, updateEnemies, updateNpcs, nearestNpc } from './player.js';
import { createQuest, talkToElder, lightBeacon, litCount } from './quests.js';
import { drawFrame } from './render.js';
import { ensureAudio, toggleMute, playPickup, playBeaconLit, playSwing, playHurt, playBoard, playWinFanfare } from './audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

function freshState() {
  return {
    decor: generateDecor(),
    player: createPlayer(),
    enemies: createEnemies(),
    npcs: NPC_DEFS.map((def, i) => ({ ...def, phase: i * 1.7, seed: i * 2.39 })),
    vehicles: VEHICLE_DEFS.map((def) => ({ ...def, angle: def.kind === 'cart' ? -0.4 : 0.6 })),
    fireflies: fireflySpots(),
    berries: berrySpots(),
    quest: createQuest(),
    camera: { x: 0, y: 0 },
    health: 100,
    stamina: 100,
    fireflyCount: 0,
    time: 0,
    elapsed: 0,
    dayT: 0.34,
    screen: 'title',
    mapOpen: false,
    prompt: '',
    message: '',
    messageTimer: 0,
    dialogue: null,
    dialogueTimer: 0,
    shot: false,
  };
}

let state = freshState();

function showMessage(text, seconds = 3.4) {
  state.message = text;
  state.messageTimer = seconds;
}

function snapCamera() {
  state.camera.x = clamp(state.player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width);
  state.camera.y = clamp(state.player.y - VIEW.height / 2, 0, WORLD.height - VIEW.height);
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

function interact() {
  const player = state.player;
  if (player.mode !== 'foot') {
    if (leaveVehicle(state)) showMessage('You step down and stretch your legs.');
    return;
  }
  const beacon = BEACONS.find((b) => distance(player.x, player.y, b.x, b.y) < 132);
  if (beacon) {
    const result = lightBeacon(state.quest, beacon);
    if (result === 'lit') {
      playBeaconLit();
      showMessage(`✦ ${beacon.name} is lit!  ${litCount(state.quest)} / 3 beacons glow.`, 4.2);
    } else if (result === 'need-lantern') {
      showMessage('The brazier is cold. Elder Mira in Ember Village holds the lantern.');
    } else {
      showMessage(`${beacon.name} already burns bright.`);
    }
    return;
  }
  const npc = nearestNpc(state);
  if (npc) {
    state.dialogue = { name: npc.name, line: npc.line };
    state.dialogueTimer = 5.5;
    if (npc.elder) {
      const result = talkToElder(state.quest);
      if (result === 'lantern-received') {
        playPickup();
        showMessage('You received the Vale Lantern! Follow the golden route.', 4.2);
      } else if (result === 'festival') {
        state.screen = 'won';
        playWinFanfare();
      }
    }
    return;
  }
  const vehicle = nearestVehicle(state);
  if (vehicle) {
    boardVehicle(state, vehicle);
    playBoard();
    showMessage(vehicle.kind === 'cart'
      ? 'You climb onto the Village Cart — roads fly by now. E to hop off.'
      : `You cast off in the ${vehicle.name} — sail the water. E to step ashore.`);
  }
}

function updatePrompt() {
  const player = state.player;
  state.prompt = '';
  if (state.screen !== 'playing' || state.mapOpen) return;
  if (player.mode !== 'foot') {
    state.prompt = player.mode === 'cart' ? 'E — hop off the cart' : 'E — step ashore';
    return;
  }
  const beacon = BEACONS.find((b) => distance(player.x, player.y, b.x, b.y) < 132);
  if (beacon && !state.quest.lit.has(beacon.id)) {
    state.prompt = `E — light the ${beacon.name}`;
    return;
  }
  const npc = nearestNpc(state);
  if (npc) {
    state.prompt = `E — talk to ${npc.name}`;
    return;
  }
  const vehicle = nearestVehicle(state);
  if (vehicle) state.prompt = `E — ride the ${vehicle.name}`;
}

function collectPickups() {
  const player = state.player;
  for (const spot of state.fireflies) {
    if (!spot.taken && distance(player.x, player.y, spot.x, spot.y) < 52) {
      spot.taken = true;
      state.fireflyCount += 1;
      playPickup();
      showMessage(`✦ Firefly gathered — ${state.fireflyCount} / 24 around Mirror Lake.`, 2.4);
    }
  }
  for (const spot of state.berries) {
    if (!spot.taken && distance(player.x, player.y, spot.x, spot.y) < 52) {
      spot.taken = true;
      state.health = Math.min(100, state.health + 30);
      playPickup();
      showMessage('Sweet valeberries restore your health. ♥', 2.4);
    }
  }
}

function update(dt) {
  state.time += dt;
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  state.dialogueTimer = Math.max(0, state.dialogueTimer - dt);

  if (input.consume('n')) showMessage(toggleMute() ? 'Sound off.' : 'Sound on.', 1.6);
  if (input.consume('m') && state.screen === 'playing') state.mapOpen = !state.mapOpen;

  if (state.screen === 'title') {
    if (input.consume('enter') || input.walkTarget) {
      ensureAudio();
      input.walkTarget = null;
      state.screen = 'playing';
      showMessage('Ember Village — Elder Mira waits by the purple-roofed house.', 4);
    }
    updateNpcs(state, dt);
    snapCamera();
    return;
  }
  if (state.screen === 'won') {
    if (input.consume('r')) {
      const keepShot = state.shot;
      state = freshState();
      state.shot = keepShot;
      state.screen = 'playing';
      snapCamera();
    } else if (input.consume('enter')) {
      state.screen = 'playing';
    }
    updateNpcs(state, dt);
    return;
  }

  state.elapsed += dt;
  state.dayT = (state.dayT + dt / 300) % 1;

  if (input.walkTarget && input.walkTarget.worldX === undefined) {
    input.walkTarget.worldX = input.walkTarget.screenX + state.camera.x;
    input.walkTarget.worldY = input.walkTarget.screenY + state.camera.y;
    ensureAudio();
  }
  if (input.consume('e')) { ensureAudio(); interact(); }
  if (input.consume('space') && state.player.mode === 'foot') {
    ensureAudio();
    playSwing();
    const hits = swingStaff(state);
    if (hits.some((enemy) => !enemy.alive)) showMessage('The beast scampers off into the wilds!', 2.2);
  }

  if (!state.mapOpen) {
    movePlayer(state, input, dt);
    if (updateEnemies(state, dt)) {
      playHurt();
      showMessage('Ouch! Swing with SPACE, or sprint away with SHIFT.', 2.4);
      if (state.health <= 0) {
        state.health = 65;
        state.player.x = 900;
        state.player.y = 2560;
        state.player.mode = 'foot';
        state.player.vehicle = null;
        showMessage('You wake in Ember Village, patched up by Elder Mira.', 4);
      }
    }
    updateNpcs(state, dt);
    collectPickups();
  }
  updatePrompt();

  // Camera glides after the traveller, looking a little way ahead.
  // Screenshot scenes keep their staged framing exactly.
  if (state.shot) return;
  const lookX = state.player.x + state.player.vx * 0.32 - VIEW.width / 2;
  const lookY = state.player.y + state.player.vy * 0.32 - VIEW.height / 2;
  const ease = 1 - Math.pow(0.001, dt);
  state.camera.x += (clamp(lookX, 0, WORLD.width - VIEW.width) - state.camera.x) * ease;
  state.camera.y += (clamp(lookY, 0, WORLD.height - VIEW.height) - state.camera.y) * ease;
}

// Deterministic screenshot scenes: real gameplay states, staged so each
// render shows the map, character, route, landmarks and task at a glance.
function stageShot(which) {
  state.shot = true;
  state.screen = 'playing';
  state.quest.stage = 'light-beacons';
  state.quest.hasLantern = true;
  state.fireflyCount = 7;
  state.health = 88;
  state.stamina = 76;
  if (which === '1') {
    // Cover: Ember Village at golden dusk, cart road leading away, elder
    // and villagers about, quest panel and minimap up.
    state.player.x = 760;
    state.player.y = 2580;
    state.player.facing = 1;
    const cart = state.vehicles.find((v) => v.id === 'cart');
    cart.x = 1080;
    cart.y = 2720;
    cart.angle = 0.15;
    state.dayT = 0.72;
    state.message = 'You received the Vale Lantern! Follow the golden route.';
    state.messageTimer = 99;
  } else if (which === '2') {
    // Sailing Mirror Lake beside the lantern bridge at midday.
    const boat = state.vehicles.find((v) => v.id === 'lake-boat');
    boat.x = 2000;
    boat.y = 1680;
    boat.angle = -0.5;
    boardVehicle(state, boat);
    state.player.facing = 1;
    state.quest.lit.add('harbor-beacon');
    state.dayT = 0.42;
    state.message = 'Sailing Mirror Lake — the bridge road crosses to the Sunken Ruins.';
    state.messageTimer = 99;
  } else if (which === '3') {
    // Frost Peak beacon just lit at twilight, snow pines and peaks behind.
    state.player.x = 950;
    state.player.y = 645;
    state.player.facing = -1;
    state.quest.lit.add('frost-beacon');
    state.quest.lit.add('harbor-beacon');
    state.dayT = 0.74;
    state.camera.x = 120;
    state.camera.y = 180;
  } else if (which === '4') {
    // The full valley map: every region, road and the golden route.
    state.player.x = 1500;
    state.player.y = 1500;
    state.quest.lit.add('frost-beacon');
    state.dayT = 0.45;
    state.mapOpen = true;
  }
  state.elapsed = 754;
  if (which !== '3') snapCamera();
  updatePrompt();
}

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) stageShot(shotParam);
else snapCamera();

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  update(dt);
  drawFrame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
