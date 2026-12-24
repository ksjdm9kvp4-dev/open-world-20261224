// Rendering Lantern Vale: a painterly top-down valley drawn entirely with
// canvas shapes — biome ground, dirt roads, the lake and its bridge,
// villages, forests, ruins, beacon towers with light pillars, the hooded
// traveller with a glowing lantern, villagers, beasts, carts and boats —
// plus the quest HUD, title and festival screens.

import {
  WORLD, VIEW, LAKE, HARBOR_BAY, BRIDGE, LANDMARKS, BEACONS, ROAD_NODES,
  ROAD_EDGES, HOUSES, WINDMILL, SHRINE, biomeAt, distance,
} from './world.js';
import { currentObjective, objectiveRoute, litCount } from './quests.js';
import { drawMinimap, drawFullMap } from './minimap.js';

const BIOME_FILL = {
  meadow: '#84bb62', village: '#93c46e', lakeshore: '#a9c97e', pinewood: '#5d9a5c',
  snow: '#e9f0f2', desert: '#e7c98c', 'harbor-sand': '#e8d5a2', water: '#3d8fc4',
};

export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGround(ctx, state, cam) {
  ctx.fillStyle = BIOME_FILL.meadow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const patches = [
    ['#e9f0f2', 720, 520, 720, 560], ['#5d9a5c', 2250, 560, 1050, 620],
    ['#e7c98c', 3760, 620, 760, 700], ['#93c46e', 780, 2480, 620, 500],
    ['#e8d5a2', 3780, 2560, 700, 560], ['#a9c97e', 2200, 1500, 900, 620],
    ['#7ab35e', 2200, 2620, 1100, 520], ['#6fae63', 700, 1500, 560, 760],
  ];
  for (const [color, x, y, rx, ry] of patches) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x - cam.x, y - cam.y, rx, ry, 0, 0, 6.29);
    ctx.fill();
  }
  // Ground speckle texture, only where the camera can see it.
  for (const spot of state.decor.speckles) {
    const x = spot.x - cam.x;
    const y = spot.y - cam.y;
    if (x < -20 || y < -20 || x > VIEW.width + 20 || y > VIEW.height + 20) continue;
    ctx.fillStyle = `rgba(40,70,35,${spot.a})`;
    ctx.beginPath();
    ctx.ellipse(x, y, spot.r * 1.8, spot.r, 0.4, 0, 6.29);
    ctx.fill();
  }
  for (const flower of state.decor.flowers) {
    const x = flower.x - cam.x;
    const y = flower.y - cam.y;
    if (x < -10 || y < -10 || x > VIEW.width + 10 || y > VIEW.height + 10) continue;
    ctx.fillStyle = flower.c;
    ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(x, y, 1.3, 0, 6.29); ctx.fill();
  }
}

function drawWater(ctx, state, cam) {
  for (const body of [LAKE, HARBOR_BAY]) {
    const x = body.x - cam.x;
    const y = body.y - cam.y;
    const gradient = ctx.createRadialGradient(x - body.rx * 0.3, y - body.ry * 0.4, 60, x, y, body.rx);
    gradient.addColorStop(0, '#63b7dd');
    gradient.addColorStop(0.65, '#3d8fc4');
    gradient.addColorStop(1, '#2c6fa8');
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.ellipse(x, y, body.rx, body.ry, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#e8d9a8';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.ellipse(x, y, body.rx + 4, body.ry + 4, 0, 0, 6.29); ctx.stroke();
    // Drifting sparkle arcs.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + state.time * 0.12;
      const wx = x + Math.cos(a) * body.rx * (0.35 + (i % 5) * 0.13);
      const wy = y + Math.sin(a * 1.3) * body.ry * (0.3 + (i % 4) * 0.16);
      ctx.beginPath(); ctx.arc(wx, wy, 16 + (i % 3) * 8, 0.2, 2.2); ctx.stroke();
    }
  }
  for (const reed of state.decor.reeds) {
    const x = reed.x - cam.x;
    const y = reed.y - cam.y;
    if (x < -30 || y < -30 || x > VIEW.width + 30 || y > VIEW.height + 30) continue;
    ctx.strokeStyle = '#4a7d43';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 6, y);
      ctx.quadraticCurveTo(x + i * 9, y - 22 * reed.s, x + i * 13, y - 36 * reed.s);
      ctx.stroke();
    }
  }
}

function drawRoads(ctx, cam) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [[86, '#c8a869'], [68, '#dcbd82'], [52, '#e6cc96']]) {
    ctx.strokeStyle = pass[1];
    ctx.lineWidth = pass[0];
    for (const [a, b] of ROAD_EDGES) {
      if (a === 'bridgeWest' && b === 'bridgeEast') continue;
      ctx.beginPath();
      ctx.moveTo(ROAD_NODES[a].x - cam.x, ROAD_NODES[a].y - cam.y);
      ctx.lineTo(ROAD_NODES[b].x - cam.x, ROAD_NODES[b].y - cam.y);
      ctx.stroke();
    }
  }
  // Wheel ruts along each road.
  ctx.strokeStyle = 'rgba(150,115,70,0.45)';
  ctx.lineWidth = 5;
  ctx.setLineDash([26, 30]);
  for (const [a, b] of ROAD_EDGES) {
    if (a === 'bridgeWest' && b === 'bridgeEast') continue;
    ctx.beginPath();
    ctx.moveTo(ROAD_NODES[a].x - cam.x, ROAD_NODES[a].y - cam.y);
    ctx.lineTo(ROAD_NODES[b].x - cam.x, ROAD_NODES[b].y - cam.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawBridge(ctx, cam) {
  const x1 = BRIDGE.x1 - cam.x;
  const x2 = BRIDGE.x2 - cam.x;
  const y = BRIDGE.y - cam.y;
  ctx.fillStyle = 'rgba(30,60,80,0.35)';
  ctx.fillRect(x1, y - 44, x2 - x1, 104);
  ctx.fillStyle = '#9a6a3d';
  ctx.fillRect(x1, y - 52, x2 - x1, 104);
  ctx.fillStyle = '#b07f49';
  for (let x = x1; x < x2; x += 46) ctx.fillRect(x + 3, y - 48, 38, 96);
  ctx.fillStyle = '#7a5028';
  ctx.fillRect(x1, y - 62, x2 - x1, 13);
  ctx.fillRect(x1, y + 49, x2 - x1, 13);
  for (let x = x1 + 20; x < x2; x += 130) {
    ctx.fillRect(x, y - 76, 12, 30);
    ctx.fillRect(x, y + 46, 12, 30);
    // Lantern posts along the bridge.
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath(); ctx.arc(x + 6, y - 84, 9, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 6, y + 84, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7a5028';
  }
}

function drawGoldenRoute(ctx, state, cam) {
  const route = objectiveRoute(state.quest, state.player);
  if (route.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,190,40,0.95)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.setLineDash([4, 30]);
  ctx.lineDashOffset = -state.time * 46;
  ctx.beginPath();
  route.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x - cam.x, p.y - cam.y) : ctx.lineTo(p.x - cam.x, p.y - cam.y)));
  ctx.stroke();
  ctx.restore();
}

function drawTree(ctx, tree, cam) {
  const x = tree.x - cam.x;
  const y = tree.y - cam.y;
  const s = tree.s;
  ctx.fillStyle = 'rgba(35,60,35,0.28)';
  ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 6 * s, 30 * s, 11 * s, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(x - 4 * s, y - 16 * s, 8 * s, 20 * s);
  if (tree.pine) {
    const greens = tree.snow ? ['#2e6b57', '#357a63', '#3f8a70'] : ['#2f6b3e', '#387a48', '#439155'];
    greens.forEach((color, i) => {
      const w = (44 - i * 11) * s;
      const top = y - (34 + i * 30) * s;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - w, top + 34 * s);
      ctx.lineTo(x, top - 22 * s);
      ctx.lineTo(x + w, top + 34 * s);
      ctx.closePath();
      ctx.fill();
    });
    if (tree.snow) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(x - 13 * s, y - 96 * s);
      ctx.lineTo(x, y - 118 * s);
      ctx.lineTo(x + 13 * s, y - 96 * s);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const blobs = [[0, -52, 34], [-26, -36, 26], [26, -36, 26], [0, -30, 30]];
    for (const [dx, dy, r] of blobs) {
      ctx.fillStyle = tree.hue > 0.72 ? '#7fae4a' : '#4d8f45';
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,220,0.35)';
    ctx.beginPath(); ctx.arc(x - 12 * s, y - 62 * s, 13 * s, 0, 6.29); ctx.fill();
  }
}

function drawHouse(ctx, house, cam, time) {
  const x = house.x - cam.x;
  const y = house.y - cam.y;
  const { w, h } = house;
  ctx.fillStyle = 'rgba(50,45,30,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 10, y + h * 0.52, w * 0.58, 18, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = house.wall;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.strokeStyle = 'rgba(110,80,50,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  // Roof with ridge and shingle lines.
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 16, y - h / 2 + 6);
  ctx.lineTo(x, y - h / 2 - 52);
  ctx.lineTo(x + w / 2 + 16, y - h / 2 + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    ctx.beginPath();
    ctx.moveTo(x - (w / 2 + 16) * (1 - t), y - h / 2 + 6 - 58 * t);
    ctx.lineTo(x + (w / 2 + 16) * (1 - t), y - h / 2 + 6 - 58 * t);
    ctx.stroke();
  }
  // Door, glowing windows, chimney smoke.
  ctx.fillStyle = '#6b4630';
  roundedRect(ctx, x - 15, y + h / 2 - 52, 30, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd873';
  ctx.fillRect(x - w / 2 + 18, y - 6, 26, 26);
  ctx.fillRect(x + w / 2 - 44, y - 6, 26, 26);
  ctx.strokeStyle = '#6b4630';
  ctx.lineWidth = 3;
  ctx.strokeRect(x - w / 2 + 18, y - 6, 26, 26);
  ctx.strokeRect(x + w / 2 - 44, y - 6, 26, 26);
  ctx.fillStyle = '#8a8f96';
  ctx.fillRect(x + w * 0.24, y - h / 2 - 44, 20, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 3; i++) {
    const rise = ((time * 14 + i * 22) % 64);
    ctx.beginPath();
    ctx.arc(x + w * 0.24 + 10 + Math.sin(time + i) * 6, y - h / 2 - 52 - rise, 7 + rise * 0.16, 0, 6.29);
    ctx.fill();
  }
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,246,221,0.95)';
  ctx.strokeStyle = 'rgba(60,40,20,0.8)';
  ctx.lineWidth = 3;
  ctx.strokeText(house.name, x, y + h / 2 + 22);
  ctx.fillText(house.name, x, y + h / 2 + 22);
}

function drawWindmill(ctx, cam, time) {
  const x = WINDMILL.x - cam.x;
  const y = WINDMILL.y - cam.y;
  ctx.fillStyle = 'rgba(50,45,30,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 12, y + 66, 76, 18, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(x - 48, y + 66); ctx.lineTo(x - 26, y - 92); ctx.lineTo(x + 26, y - 92); ctx.lineTo(x + 48, y + 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b5502f';
  ctx.beginPath();
  ctx.moveTo(x - 38, y - 88); ctx.lineTo(x, y - 136); ctx.lineTo(x + 38, y - 88);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4630';
  roundedRect(ctx, x - 14, y + 14, 28, 52, 12); ctx.fill();
  ctx.fillStyle = '#ffd873';
  ctx.fillRect(x - 12, y - 58, 24, 24);
  // Turning sails.
  ctx.save();
  ctx.translate(x, y - 104);
  ctx.rotate(time * 0.45);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f6ecd2';
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(16, -26); ctx.lineTo(22, -118); ctx.lineTo(2, -118);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#6b4630';
  ctx.beginPath(); ctx.arc(x, y - 104, 10, 0, 6.29); ctx.fill();
}

function drawMountains(ctx, cam) {
  const peaks = [
    [430, 430, 300, 330], [720, 380, 380, 430], [1020, 450, 290, 320],
    [240, 640, 240, 260], [1220, 620, 230, 250],
  ];
  for (const [px, py, w, h] of peaks) {
    const x = px - cam.x;
    const y = py - cam.y;
    if (x < -420 || x > VIEW.width + 420 || y < -520 || y > VIEW.height + 200) continue;
    ctx.fillStyle = '#7d8fa3';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + h / 2);
    ctx.lineTo(x, y - h / 2);
    ctx.lineTo(x + w / 2, y + h / 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#93a7ba';
    ctx.beginPath();
    ctx.moveTo(x, y - h / 2);
    ctx.lineTo(x + w / 2, y + h / 2);
    ctx.lineTo(x + w * 0.08, y + h / 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.19, y - h * 0.24);
    ctx.lineTo(x, y - h / 2);
    ctx.lineTo(x + w * 0.19, y - h * 0.24);
    ctx.lineTo(x + w * 0.07, y - h * 0.3);
    ctx.lineTo(x, y - h * 0.2);
    ctx.lineTo(x - w * 0.08, y - h * 0.31);
    ctx.closePath(); ctx.fill();
  }
}

function drawBeacon(ctx, state, beacon, cam) {
  const x = beacon.x - cam.x;
  const y = beacon.y - cam.y;
  const lit = state.quest.lit.has(beacon.id);
  if (lit) {
    // Pillar of light so a lit beacon reads from across the valley.
    const beam = ctx.createLinearGradient(x, y - 430, x, y);
    beam.addColorStop(0, 'rgba(255,214,90,0)');
    beam.addColorStop(1, 'rgba(255,214,90,0.5)');
    ctx.fillStyle = beam;
    ctx.fillRect(x - 30, y - 430, 60, 430);
    const glow = ctx.createRadialGradient(x, y - 128, 6, x, y - 128, 190);
    glow.addColorStop(0, 'rgba(255,226,130,0.95)');
    glow.addColorStop(1, 'rgba(255,226,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - 128, 190, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(40,45,50,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 10, y + 26, 72, 17, 0, 0, 6.29); ctx.fill();
  // Tapered stone tower with banding and a door.
  ctx.fillStyle = '#9aa5ae';
  ctx.beginPath();
  ctx.moveTo(x - 44, y + 28); ctx.lineTo(x - 27, y - 118); ctx.lineTo(x + 27, y - 118); ctx.lineTo(x + 44, y + 28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7e8a94';
  ctx.beginPath();
  ctx.moveTo(x, y - 118); ctx.lineTo(x + 27, y - 118); ctx.lineTo(x + 44, y + 28); ctx.lineTo(x, y + 28);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,80,90,0.6)';
  ctx.lineWidth = 3;
  for (const yy of [-82, -46, -10]) {
    ctx.beginPath(); ctx.moveTo(x - 36, y + yy); ctx.lineTo(x + 36, y + yy); ctx.stroke();
  }
  ctx.fillStyle = '#4a3a28';
  roundedRect(ctx, x - 13, y - 22, 26, 50, 11); ctx.fill();
  // Brazier bowl and flame.
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.moveTo(x - 36, y - 118); ctx.lineTo(x + 36, y - 118); ctx.lineTo(x + 22, y - 96); ctx.lineTo(x - 22, y - 96);
  ctx.closePath(); ctx.fill();
  if (lit) {
    const flicker = Math.sin(state.time * 9 + beacon.x) * 5;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 118);
    ctx.quadraticCurveTo(x - 8, y - 168 + flicker, x, y - 196 + flicker);
    ctx.quadraticCurveTo(x + 10, y - 166 - flicker, x + 20, y - 118);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 118);
    ctx.quadraticCurveTo(x, y - 160 + flicker, x + 10, y - 118);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#3c3630';
    ctx.beginPath(); ctx.ellipse(x, y - 118, 24, 8, 0, 0, 6.29); ctx.fill();
  }
  // Name plate under every beacon.
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  const label = `${beacon.short} Beacon ${lit ? '✦ LIT' : ''}`;
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = lit ? 'rgba(122,84,10,0.88)' : 'rgba(30,38,44,0.82)';
  roundedRect(ctx, x - tw / 2 - 10, y + 38, tw + 20, 27, 9);
  ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.fillText(label, x, y + 57);
}

function drawPerson(ctx, x, y, options) {
  const { cloak, hood, facing = 1, walkPhase = 0, scale = 1, lantern = false, time = 0 } = options;
  const bob = Math.abs(Math.sin(walkPhase)) * 4 * scale;
  ctx.fillStyle = 'rgba(35,50,35,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 24 * scale, 21 * scale, 7 * scale, 0, 0, 6.29); ctx.fill();
  // Boots stepping.
  ctx.fillStyle = '#4a3524';
  const step = Math.sin(walkPhase) * 10 * scale;
  ctx.beginPath(); ctx.ellipse(x - 8 * scale + step, y + 22 * scale, 7 * scale, 5 * scale, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 8 * scale - step, y + 22 * scale, 7 * scale, 5 * scale, 0, 0, 6.29); ctx.fill();
  // Cloak body.
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 19 * scale, y + 20 * scale - bob);
  ctx.quadraticCurveTo(x - 22 * scale, y - 22 * scale - bob, x, y - 30 * scale - bob);
  ctx.quadraticCurveTo(x + 22 * scale, y - 22 * scale - bob, x + 19 * scale, y + 20 * scale - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x - 19 * scale, y + 20 * scale - bob);
  ctx.quadraticCurveTo(x - 22 * scale, y - 22 * scale - bob, x - 4 * scale, y - 29 * scale - bob);
  ctx.lineTo(x - 4 * scale, y + 20 * scale - bob);
  ctx.closePath(); ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(x - 17 * scale, y + 2 * scale - bob, 34 * scale, 6 * scale);
  ctx.fillStyle = '#8a5a33';
  roundedRect(ctx, x + facing * 12 * scale - 8 * scale, y + 6 * scale - bob, 16 * scale, 15 * scale, 4 * scale);
  ctx.fill();
  // Hooded head with a friendly face.
  ctx.fillStyle = hood;
  ctx.beginPath(); ctx.arc(x, y - 40 * scale - bob, 17 * scale, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f4c99b';
  ctx.beginPath(); ctx.arc(x + facing * 3 * scale, y - 37 * scale - bob, 12 * scale, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#33302c';
  ctx.beginPath(); ctx.arc(x + facing * 8 * scale, y - 39 * scale - bob, 2 * scale, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + facing * 1 * scale, y - 39 * scale - bob, 2 * scale, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a5a45';
  ctx.lineWidth = 2 * scale;
  ctx.beginPath(); ctx.arc(x + facing * 4.5 * scale, y - 33 * scale - bob, 4.5 * scale, 0.25, 2.6); ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,120,0.55)';
  ctx.beginPath(); ctx.arc(x + facing * 11 * scale, y - 33 * scale - bob, 3.4 * scale, 0, 6.29); ctx.fill();
  if (lantern) {
    const lx = x + facing * 27 * scale;
    const ly = y - 6 * scale - bob + Math.sin(time * 3.2) * 3;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66 * scale);
    glow.addColorStop(0, 'rgba(255,220,120,0.85)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 66 * scale, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#4a3524';
    ctx.lineWidth = 3 * scale;
    ctx.beginPath(); ctx.moveTo(x + facing * 15 * scale, y - 18 * scale - bob); ctx.lineTo(lx, ly - 14 * scale); ctx.stroke();
    ctx.fillStyle = '#3c3630';
    roundedRect(ctx, lx - 8 * scale, ly - 14 * scale, 16 * scale, 24 * scale, 4 * scale);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    roundedRect(ctx, lx - 5 * scale, ly - 10 * scale, 10 * scale, 16 * scale, 3 * scale);
    ctx.fill();
  }
}

function drawPlayer(ctx, state, cam) {
  const player = state.player;
  const x = player.x - cam.x;
  const y = player.y - cam.y;
  if (player.hurtTimer > 0 && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  drawPerson(ctx, x, y, {
    cloak: '#14707f', hood: '#c93a22', facing: player.facing,
    walkPhase: player.walkPhase, scale: 1.18,
    lantern: state.quest.hasLantern || state.shot, time: state.time,
  });
  ctx.globalAlpha = 1;
  // Staff swing arc.
  if (player.swingTimer > 0) {
    const progress = 1 - player.swingTimer / 0.32;
    ctx.strokeStyle = 'rgba(255,240,190,0.9)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y - 14, 74, -1.4 + progress * 2.4, -0.5 + progress * 2.4);
    ctx.stroke();
  }
  // Name tag so the hero is unmistakable in any screenshot.
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  const label = 'YOU — Lantern Keeper';
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(20,40,48,0.82)';
  roundedRect(ctx, x - tw / 2 - 9, y - 104, tw + 18, 25, 9);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(label, x, y - 87);
}

function drawNpc(ctx, state, npc, cam) {
  const x = npc.x - cam.x;
  const y = npc.y - cam.y;
  drawPerson(ctx, x, y, {
    cloak: npc.color, hood: npc.color, facing: Math.sin(npc.phase * 0.32 + npc.seed) > 0 ? 1 : -1,
    walkPhase: npc.phase * 2.2, scale: 1.02, time: state.time,
  });
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'center';
  const tw = ctx.measureText(npc.name).width;
  ctx.fillStyle = npc.elder ? 'rgba(90,50,120,0.88)' : 'rgba(30,38,34,0.75)';
  roundedRect(ctx, x - tw / 2 - 8, y - 92, tw + 16, 23, 8);
  ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.fillText(npc.elder ? `${npc.name} !` : npc.name, x, y - 76);
}

function drawEnemy(ctx, state, enemy, cam) {
  const x = enemy.x - cam.x;
  const y = enemy.y - cam.y;
  ctx.fillStyle = 'rgba(35,50,35,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 18, 30, 9, 0, 0, 6.29); ctx.fill();
  if (enemy.kind === 'wolf') {
    const run = Math.sin(enemy.phase * 3.4) * 6;
    ctx.fillStyle = '#5d6874';
    ctx.beginPath(); ctx.ellipse(x, y - 8, 36, 19, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#4a545f';
    for (const [dx, dy] of [[-24, 8], [-8, 12], [14, 12], [28, 8]]) {
      ctx.fillRect(x + dx - 4, y + dy - 4 + (dx % 3 === 0 ? run * 0.4 : -run * 0.4), 8, 18);
    }
    ctx.beginPath(); ctx.arc(x + 38, y - 20, 16, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 28, y - 32); ctx.lineTo(x + 34, y - 48); ctx.lineTo(x + 40, y - 32);
    ctx.moveTo(x + 42, y - 32); ctx.lineTo(x + 50, y - 46); ctx.lineTo(x + 54, y - 30);
    ctx.fill();
    ctx.fillStyle = '#39424b';
    ctx.beginPath(); ctx.ellipse(x + 54, y - 14, 12, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x + 42, y - 23, 3, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#5d6874';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 34, y - 14); ctx.quadraticCurveTo(x - 58, y - 26, x - 62, y - 4); ctx.stroke();
  } else {
    const squash = 1 + Math.sin(enemy.phase * 4.2) * 0.13;
    ctx.fillStyle = 'rgba(94,200,140,0.92)';
    ctx.beginPath(); ctx.ellipse(x, y - 8, 30 * squash, 26 / squash, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(x - 10, y - 24, 10, 6, -0.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#23402e';
    ctx.beginPath(); ctx.arc(x - 9, y - 12, 3.4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 9, y - 12, 3.4, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#23402e';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y - 4, 7, 0.3, 2.8); ctx.stroke();
  }
}

function drawVehicle(ctx, state, vehicle, cam) {
  const x = vehicle.x - cam.x;
  const y = vehicle.y - cam.y;
  const occupied = state.player.vehicle === vehicle;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(vehicle.angle || 0);
  if (vehicle.kind === 'cart') {
    ctx.fillStyle = 'rgba(50,45,30,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 30, 76, 16, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8a5a33';
    roundedRect(ctx, -62, -30, 124, 60, 12); ctx.fill();
    ctx.fillStyle = '#a06a3a';
    for (let i = -2; i <= 2; i++) ctx.fillRect(-58, i * 12 - 3, 116, 6);
    // Hay bales and lanterns in the cart bed.
    ctx.fillStyle = '#e8c95e';
    ctx.beginPath(); ctx.arc(-34, -8, 21, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(-6, 10, 18, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#c4a23e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-34, -8, 12, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(38, -14, 10, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(50, 12, 10, 0, 6.29); ctx.fill();
    // Big spoked wheels.
    for (const wy of [-38, 38]) {
      ctx.fillStyle = '#5a4028';
      ctx.beginPath(); ctx.arc(-6, wy, 24, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#d9b878';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI + state.time * (occupied ? 2.2 : 0);
        ctx.beginPath();
        ctx.moveTo(-6 - Math.cos(a) * 20, wy - Math.sin(a) * 20);
        ctx.lineTo(-6 + Math.cos(a) * 20, wy + Math.sin(a) * 20);
        ctx.stroke();
      }
    }
    // Shafts toward the road ahead.
    ctx.strokeStyle = '#6b4630';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(58, -18); ctx.lineTo(104, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(58, 18); ctx.lineTo(104, 8); ctx.stroke();
  } else {
    // Wake while sailing.
    if (occupied) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 4;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(-52 - i * 22, 0, 18 + i * 10, -0.8, 0.8);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(20,50,70,0.35)';
    ctx.beginPath(); ctx.ellipse(4, 22, 82, 20, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7a4a2a';
    ctx.beginPath();
    ctx.moveTo(-72, -26);
    ctx.quadraticCurveTo(30, -40, 88, 0);
    ctx.quadraticCurveTo(30, 40, -72, 26);
    ctx.quadraticCurveTo(-86, 0, -72, -26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a6a3d';
    ctx.beginPath();
    ctx.moveTo(-58, -18);
    ctx.quadraticCurveTo(26, -29, 70, 0);
    ctx.quadraticCurveTo(26, 29, -58, 18);
    ctx.quadraticCurveTo(-68, 0, -58, -18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c49a63';
    ctx.fillRect(-42, -20, 14, 40);
    ctx.fillRect(6, -22, 14, 44);
    // Mast, striped sail and lantern stern light.
    ctx.strokeStyle = '#5a4028';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(14, -96); ctx.stroke();
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath();
    ctx.moveTo(18, -92); ctx.lineTo(18, -12); ctx.lineTo(66, -14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d94f30';
    ctx.beginPath();
    ctx.moveTo(18, -70); ctx.lineTo(18, -46); ctx.lineTo(48, -47);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(-70, 0, 9, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  const label = occupied ? `${vehicle.name} — E to leave` : `${vehicle.name} — E to ride`;
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(30,44,52,0.85)';
  roundedRect(ctx, x - tw / 2 - 9, y + 52, tw + 18, 25, 9);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(label, x, y + 69);
}

function drawShrineAndRuins(ctx, state, cam) {
  // Pinewood shrine: stone circle, arch and offering lanterns.
  const sx = SHRINE.x - cam.x;
  const sy = SHRINE.y - cam.y;
  if (sx > -260 && sx < VIEW.width + 260 && sy > -300 && sy < VIEW.height + 260) {
    ctx.fillStyle = '#cfd8c8';
    ctx.beginPath(); ctx.ellipse(sx, sy + 26, 118, 42, 0, 0, 6.29); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = sx + Math.cos(a) * 92;
      const py = sy + 22 + Math.sin(a) * 34;
      ctx.fillStyle = '#8d99a2';
      roundedRect(ctx, px - 11, py - 44, 22, 48, 7);
      ctx.fill();
      ctx.fillStyle = '#a9b6be';
      roundedRect(ctx, px - 11, py - 44, 9, 48, 7);
      ctx.fill();
    }
    ctx.fillStyle = '#7e8a94';
    ctx.fillRect(sx - 52, sy - 96, 20, 96);
    ctx.fillRect(sx + 32, sy - 96, 20, 96);
    ctx.fillRect(sx - 66, sy - 118, 132, 24);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(sx, sy - 66, 13, 0, 6.29); ctx.fill();
    const glow = ctx.createRadialGradient(sx, sy - 66, 2, sx, sy - 66, 80);
    glow.addColorStop(0, 'rgba(255,226,130,0.8)');
    glow.addColorStop(1, 'rgba(255,226,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy - 66, 80, 0, 6.29); ctx.fill();
  }
  // Sunken Ruins columns and fallen statue.
  for (const column of state.decor.columns) {
    const x = column.x - cam.x;
    const y = column.y - cam.y;
    if (x < -80 || x > VIEW.width + 80 || y < -180 || y > VIEW.height + 80) continue;
    ctx.fillStyle = 'rgba(120,95,60,0.3)';
    ctx.beginPath(); ctx.ellipse(x + 8, y + 8, 34, 10, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d8c9a4';
    ctx.fillRect(x - 17, y - column.h, 34, column.h);
    ctx.fillStyle = '#c4b28c';
    ctx.fillRect(x + 4, y - column.h, 13, column.h);
    ctx.fillStyle = '#e6d9b8';
    ctx.fillRect(x - 23, y - column.h - 12, 46, 14);
    ctx.fillRect(x - 23, y - 4, 46, 12);
    if (column.broken) {
      ctx.fillStyle = '#d8c9a4';
      ctx.save();
      ctx.translate(x + 44, y + 16);
      ctx.rotate(0.5);
      ctx.fillRect(-30, -13, 60, 26);
      ctx.restore();
    }
  }
}

function drawHarbor(ctx, cam, time) {
  // Docks reaching into the bay, moored rowboats and crates.
  const docks = [[3860, 2700, 0.5], [4040, 2580, 0.9], [3680, 2820, 0.2]];
  for (const [dx, dy, angle] of docks) {
    const x = dx - cam.x;
    const y = dy - cam.y;
    if (x < -320 || x > VIEW.width + 320 || y < -320 || y > VIEW.height + 320) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(-16, -10, 250, 44);
    ctx.fillStyle = '#a06a3a';
    for (let i = 0; i < 6; i++) ctx.fillRect(-8 + i * 42, -6, 34, 36);
    ctx.fillStyle = '#6b4630';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(10 + i * 72, 40, 8, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }
  const crates = [[3600, 2520], [3646, 2562], [3960, 2380], [3440, 2480]];
  for (const [cx, cy] of crates) {
    const x = cx - cam.x;
    const y = cy - cam.y;
    if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) continue;
    ctx.fillStyle = '#b07f49';
    ctx.fillRect(x - 22, y - 22, 44, 44);
    ctx.strokeStyle = '#7a5028';
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 22, y - 22, 44, 44);
    ctx.beginPath(); ctx.moveTo(x - 22, y - 22); ctx.lineTo(x + 22, y + 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 22, y - 22); ctx.lineTo(x - 22, y + 22); ctx.stroke();
  }
  void time;
}

function drawPickups(ctx, state, cam) {
  for (const spot of state.fireflies) {
    if (spot.taken) continue;
    const x = spot.x - cam.x;
    const y = spot.y - cam.y + Math.sin(state.time * 2.6 + spot.phase) * 7;
    if (x < -50 || x > VIEW.width + 50 || y < -50 || y > VIEW.height + 50) continue;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 30);
    glow.addColorStop(0, 'rgba(255,240,150,0.95)');
    glow.addColorStop(1, 'rgba(255,240,150,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3a0';
    ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.29); ctx.fill();
  }
  for (const spot of state.berries) {
    if (spot.taken) continue;
    const x = spot.x - cam.x;
    const y = spot.y - cam.y;
    if (x < -50 || x > VIEW.width + 50 || y < -50 || y > VIEW.height + 50) continue;
    ctx.fillStyle = '#3e7d4e';
    ctx.beginPath(); ctx.arc(x, y, 24, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e84a6f';
    for (const [dx, dy] of [[-10, -6], [8, -10], [0, 6], [13, 5], [-13, 8]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 5.5, 0, 6.29); ctx.fill();
    }
  }
}

function drawLandmarkLabels(ctx, state, cam) {
  ctx.textAlign = 'center';
  for (const mark of LANDMARKS) {
    const x = mark.x - cam.x;
    const y = mark.labelY - cam.y;
    if (x < -190 || x > VIEW.width + 190 || y < -60 || y > VIEW.height + 60) continue;
    ctx.font = '700 25px Georgia, serif';
    const label = `${mark.icon}  ${mark.name}`;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(22,34,30,0.78)';
    roundedRect(ctx, x - tw / 2 - 16, y - 31, tw + 32, 42, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,223,138,0.75)';
    ctx.lineWidth = 2;
    roundedRect(ctx, x - tw / 2 - 16, y - 31, tw + 32, 42, 13);
    ctx.stroke();
    ctx.fillStyle = '#fff6dd';
    ctx.fillText(label, x, y - 2);
  }
  void state;
}

function drawObjectiveArrow(ctx, state, cam) {
  const objective = currentObjective(state.quest, state.player);
  if (!objective.target) return;
  const tx = objective.target.x - cam.x;
  const ty = objective.target.y - cam.y;
  if (tx > 70 && tx < VIEW.width - 70 && ty > 90 && ty < VIEW.height - 70) return;
  const cx = VIEW.width / 2;
  const cy = VIEW.height / 2;
  const angle = Math.atan2(ty - cy, tx - cx);
  const ax = cx + Math.cos(angle) * 400;
  const ay = cy + Math.sin(angle) * 252;
  const metres = Math.round(distance(state.player.x, state.player.y, objective.target.x, objective.target.y) / 10);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffcf3f';
  ctx.strokeStyle = '#7a540a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.lineTo(-14, -18); ctx.lineTo(-4, 0); ctx.lineTo(-14, 18);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  const label = `${objective.target.label} · ${metres} m`;
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(60,42,6,0.88)';
  roundedRect(ctx, ax - tw / 2 - 10, ay + 26, tw + 20, 28, 9);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(label, ax, ay + 46);
}

function dayTint(state) {
  // dayT 0..1 across a full cycle; returns overlay colour and darkness.
  const t = state.dayT;
  const sun = Math.sin((t - 0.25) * Math.PI * 2);
  if (sun > 0.45) return { color: '255,244,200', alpha: 0.05, phase: 'Day' };
  if (sun > 0.08) return { color: '255,170,90', alpha: 0.1, phase: t < 0.5 ? 'Morning' : 'Golden dusk' };
  if (sun > -0.25) return { color: '70,60,130', alpha: 0.2, phase: 'Twilight' };
  return { color: '16,24,64', alpha: 0.32, phase: 'Night' };
}

export function clockLabel(state) {
  const hours = Math.floor(state.dayT * 24);
  const minutes = Math.floor((state.dayT * 24 - hours) * 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function drawHud(ctx, state) {
  const objective = currentObjective(state.quest, state.player);
  // Quest panel, top-left.
  ctx.fillStyle = 'rgba(18,28,26,0.88)';
  roundedRect(ctx, 18, 18, 452, 118, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,63,0.8)';
  ctx.lineWidth = 2.5;
  roundedRect(ctx, 18, 18, 452, 118, 16);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf3f';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(objective.title, 38, 52);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText(objective.text, 38, 80);
  // Beacon pips.
  BEACONS.forEach((beacon, i) => {
    const lit = state.quest.lit.has(beacon.id);
    const x = 52 + i * 128;
    ctx.fillStyle = lit ? '#ffcf3f' : '#5a6570';
    ctx.beginPath();
    ctx.moveTo(x, 94); ctx.lineTo(x + 11, 120); ctx.lineTo(x - 11, 120);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = lit ? '#ffe9a8' : '#aeb9c2';
    ctx.font = '700 13.5px Georgia, serif';
    ctx.fillText(beacon.short, x + 17, 116);
  });

  // Health, stamina, clock and satchel, under the quest panel.
  ctx.fillStyle = 'rgba(18,28,26,0.82)';
  roundedRect(ctx, 18, 148, 308, 104, 14);
  ctx.fill();
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = '#ffb3a0';
  ctx.fillText('♥ Health', 36, 176);
  ctx.fillStyle = '#3a4442';
  roundedRect(ctx, 122, 162, 184, 15, 7); ctx.fill();
  ctx.fillStyle = state.health > 30 ? '#e84a5f' : '#ff7a3c';
  roundedRect(ctx, 122, 162, 184 * (state.health / 100), 15, 7); ctx.fill();
  ctx.fillStyle = '#bfe3ff';
  ctx.fillText('⚡ Stamina', 36, 204);
  ctx.fillStyle = '#3a4442';
  roundedRect(ctx, 122, 190, 184, 15, 7); ctx.fill();
  ctx.fillStyle = '#57b6e8';
  roundedRect(ctx, 122, 190, 184 * (state.stamina / 100), 15, 7); ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 16px Georgia, serif';
  const tint = dayTint(state);
  ctx.fillText(`☀ ${clockLabel(state)} ${tint.phase}    ✦ Fireflies ${state.fireflyCount}/24`, 36, 236);

  // Controls strip along the bottom.
  ctx.fillStyle = 'rgba(18,28,26,0.85)';
  roundedRect(ctx, 188, VIEW.height - 52, 904, 38, 12);
  ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.font = '600 16.5px Georgia, serif';
  ctx.textAlign = 'center';
  const modeText = state.player.mode === 'foot' ? 'on foot' : state.player.mode === 'cart' ? 'driving the cart' : 'sailing the boat';
  ctx.fillText(`WASD / arrows travel (${modeText}) · SHIFT sprint · E talk / ride / light · SPACE staff · M map · click to walk there`, 640, VIEW.height - 27);

  // Context prompt above the controls.
  if (state.prompt) {
    ctx.font = '700 20px Georgia, serif';
    const tw = ctx.measureText(state.prompt).width;
    ctx.fillStyle = 'rgba(122,84,10,0.94)';
    roundedRect(ctx, 640 - tw / 2 - 18, VIEW.height - 106, tw + 36, 40, 12);
    ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.fillText(state.prompt, 640, VIEW.height - 79);
  }
  // Message toast.
  if (state.message && state.messageTimer > 0) {
    ctx.font = '700 21px Georgia, serif';
    const tw = ctx.measureText(state.message).width;
    ctx.fillStyle = 'rgba(20,44,40,0.94)';
    roundedRect(ctx, 640 - tw / 2 - 20, 150, tw + 40, 44, 13);
    ctx.fill();
    ctx.strokeStyle = '#ffcf3f';
    ctx.lineWidth = 2;
    roundedRect(ctx, 640 - tw / 2 - 20, 150, tw + 40, 44, 13);
    ctx.stroke();
    ctx.fillStyle = '#fff6dd';
    ctx.fillText(state.message, 640, 179);
  }
  // Dialogue bubble.
  if (state.dialogue && state.dialogueTimer > 0) {
    ctx.fillStyle = 'rgba(255,248,228,0.97)';
    roundedRect(ctx, 290, VIEW.height - 196, 700, 78, 16);
    ctx.fill();
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 3;
    roundedRect(ctx, 290, VIEW.height - 196, 700, 78, 16);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7a4a8c';
    ctx.font = '700 18px Georgia, serif';
    ctx.fillText(state.dialogue.name, 318, VIEW.height - 166);
    ctx.fillStyle = '#3c3630';
    ctx.font = '600 17.5px Georgia, serif';
    wrapText(ctx, state.dialogue.line, 318, VIEW.height - 140, 648, 22);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(14,24,30,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf3f';
  ctx.font = '700 84px Georgia, serif';
  ctx.strokeStyle = 'rgba(60,38,4,0.9)';
  ctx.lineWidth = 8;
  ctx.strokeText('LANTERN VALE', 640, 238);
  ctx.fillText('LANTERN VALE', 640, 238);
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'italic 600 27px Georgia, serif';
  ctx.fillText('An open-world lantern quest — cross the valley on foot, by cart and by boat', 640, 288);
  ctx.font = '600 21px Georgia, serif';
  const lines = [
    'Light the beacons of Frost Peak, the Sunken Ruins and Lantern Harbor.',
    'Follow the golden route, read the map, and mind the wolves of Pinewood.',
    '',
    'WASD travel · SHIFT sprint · E talk / ride / light · SPACE staff · M map',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 356 + i * 34));
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,207,63,${pulse})`;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('Press ENTER or click to begin', 640, 580);
}

export function drawWinScreen(ctx, state) {
  ctx.fillStyle = 'rgba(20,26,48,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Festival lanterns strung across the screen.
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 11; i++) {
      const x = 90 + i * 110;
      const y = 84 + row * 92 + Math.sin(i * 1.3 + state.time * 1.6) * 10;
      const colors = ['#ff9d2e', '#ef6f9c', '#57b6e8', '#ffcf3f', '#7ed491'];
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 44);
      glow.addColorStop(0, 'rgba(255,230,160,0.9)');
      glow.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y, 44, 0, 6.29); ctx.fill();
      ctx.fillStyle = colors[(i + row * 2) % colors.length];
      ctx.beginPath(); ctx.ellipse(x, y, 17, 22, 0, 0, 6.29); ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf3f';
  ctx.font = '700 62px Georgia, serif';
  ctx.strokeStyle = 'rgba(60,38,4,0.9)';
  ctx.lineWidth = 7;
  ctx.strokeText('THE VALE GLOWS AGAIN', 640, 356);
  ctx.fillText('THE VALE GLOWS AGAIN', 640, 356);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '600 24px Georgia, serif';
  ctx.fillText(`All 3 beacons lit · ${state.fireflyCount} fireflies gathered · ${Math.floor(state.elapsed / 60)}m ${Math.floor(state.elapsed % 60)}s on the road`, 640, 410);
  ctx.font = '600 21px Georgia, serif';
  ctx.fillText('Elder Mira declares the Lighting Festival open. The valley is yours to roam.', 640, 452);
  ctx.fillStyle = '#ffdf8a';
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText('Press R to play again · ENTER to keep roaming', 640, 536);
}

export function drawFrame(ctx, state) {
  const cam = state.camera;
  drawGround(ctx, state, cam);
  drawWater(ctx, state, cam);
  drawRoads(ctx, cam);
  drawBridge(ctx, cam);
  drawGoldenRoute(ctx, state, cam);
  drawShrineAndRuins(ctx, state, cam);
  drawHarbor(ctx, cam, state.time);
  drawMountains(ctx, cam);
  drawPickups(ctx, state, cam);

  // Depth-sorted actors and scenery so the traveller passes behind trees
  // and in front of houses naturally.
  const drawables = [];
  for (const tree of state.decor.trees) {
    const x = tree.x - cam.x;
    const y = tree.y - cam.y;
    if (x < -90 || x > VIEW.width + 90 || y < -170 || y > VIEW.height + 90) continue;
    drawables.push({ y: tree.y, draw: () => drawTree(ctx, tree, cam) });
  }
  for (const rock of state.decor.rocks) {
    const x = rock.x - cam.x;
    const y = rock.y - cam.y;
    if (x < -70 || x > VIEW.width + 70 || y < -70 || y > VIEW.height + 70) continue;
    drawables.push({
      y: rock.y,
      draw: () => {
        ctx.fillStyle = rock.snow ? '#c9d4da' : '#98a0a0';
        ctx.beginPath(); ctx.ellipse(x, y, 26 * rock.s, 17 * rock.s, 0.2, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath(); ctx.ellipse(x - 7 * rock.s, y - 6 * rock.s, 11 * rock.s, 6 * rock.s, 0.2, 0, 6.29); ctx.fill();
      },
    });
  }
  for (const cactus of state.decor.cacti) {
    const x = cactus.x - cam.x;
    const y = cactus.y - cam.y;
    if (x < -60 || x > VIEW.width + 60 || y < -110 || y > VIEW.height + 60) continue;
    drawables.push({
      y: cactus.y,
      draw: () => {
        ctx.strokeStyle = '#3e8a52';
        ctx.lineCap = 'round';
        ctx.lineWidth = 17 * cactus.s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 62 * cactus.s); ctx.stroke();
        ctx.lineWidth = 12 * cactus.s;
        ctx.beginPath(); ctx.moveTo(x, y - 34 * cactus.s); ctx.quadraticCurveTo(x - 26 * cactus.s, y - 36 * cactus.s, x - 26 * cactus.s, y - 56 * cactus.s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y - 44 * cactus.s); ctx.quadraticCurveTo(x + 26 * cactus.s, y - 46 * cactus.s, x + 26 * cactus.s, y - 66 * cactus.s); ctx.stroke();
        ctx.fillStyle = '#ef6f9c';
        ctx.beginPath(); ctx.arc(x, y - 68 * cactus.s, 6 * cactus.s, 0, 6.29); ctx.fill();
      },
    });
  }
  for (const house of HOUSES) drawables.push({ y: house.y + 40, draw: () => drawHouse(ctx, house, cam, state.time) });
  drawables.push({ y: WINDMILL.y + 60, draw: () => drawWindmill(ctx, cam, state.time) });
  for (const beacon of BEACONS) drawables.push({ y: beacon.y + 30, draw: () => drawBeacon(ctx, state, beacon, cam) });
  for (const vehicle of state.vehicles) drawables.push({ y: vehicle.y + 18, draw: () => drawVehicle(ctx, state, vehicle, cam) });
  for (const npc of state.npcs) drawables.push({ y: npc.y, draw: () => drawNpc(ctx, state, npc, cam) });
  for (const enemy of state.enemies) {
    if (enemy.alive) drawables.push({ y: enemy.y, draw: () => drawEnemy(ctx, state, enemy, cam) });
  }
  drawables.push({ y: state.player.y + 6, draw: () => drawPlayer(ctx, state, cam) });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();

  drawLandmarkLabels(ctx, state, cam);

  // Drifting cloud shadows.
  ctx.fillStyle = 'rgba(40,60,70,0.13)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 1730 + state.time * 26) % (WORLD.width + 700)) - 350 - cam.x;
    const cy = ((i * 977) % WORLD.height) - cam.y;
    ctx.beginPath(); ctx.ellipse(cx, cy, 300, 105, 0.25, 0, 6.29); ctx.fill();
  }

  // Day-cycle tint; lanterns and beacons glow through it.
  const tint = dayTint(state);
  ctx.fillStyle = `rgba(${tint.color},${tint.alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (tint.alpha > 0.14) {
    const px = state.player.x - cam.x;
    const py = state.player.y - cam.y;
    const glow = ctx.createRadialGradient(px, py - 10, 20, px, py - 10, 330);
    glow.addColorStop(0, 'rgba(255,214,120,0.34)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(px, py - 10, 330, 0, 6.29); ctx.fill();
  }

  if (state.mapOpen) {
    drawFullMap(ctx, state);
  } else {
    drawObjectiveArrow(ctx, state, cam);
    drawMinimap(ctx, state);
    drawHud(ctx, state);
  }
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  if (state.screen === 'won') drawWinScreen(ctx, state);
  void litCount;
  void biomeAt;
}
