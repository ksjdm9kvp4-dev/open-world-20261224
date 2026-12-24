// Maps of Lantern Vale: the always-on corner minimap and the full-screen
// valley map (M). Both draw the same truth — biomes, Mirror Lake, the road
// network, named landmarks, beacon states, the traveller and the golden
// quest route — so the map always matches the world you walk.

import { WORLD, LAKE, HARBOR_BAY, LANDMARKS, BEACONS, ROAD_NODES, ROAD_EDGES } from './world.js';
import { objectiveRoute, currentObjective } from './quests.js';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawValleyMap(ctx, state, x, y, w, h, detailed) {
  const sx = (wx) => x + (wx / WORLD.width) * w;
  const sy = (wy) => y + (wy / WORLD.height) * h;
  ctx.save();
  roundedRect(ctx, x, y, w, h, detailed ? 18 : 12);
  ctx.clip();

  // Biome washes.
  ctx.fillStyle = '#8fbf6f';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#eef3f6';
  ctx.beginPath(); ctx.ellipse(sx(720), sy(520), w * 0.16, h * 0.2, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3f7a4d';
  ctx.beginPath(); ctx.ellipse(sx(2250), sy(560), w * 0.24, h * 0.2, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8c98a';
  ctx.beginPath(); ctx.ellipse(sx(3780), sy(620), w * 0.17, h * 0.22, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ecd9a8';
  ctx.beginPath(); ctx.ellipse(sx(3780), sy(2560), w * 0.16, h * 0.18, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#a8d08a';
  ctx.beginPath(); ctx.ellipse(sx(780), sy(2480), w * 0.13, h * 0.16, 0, 0, 6.29); ctx.fill();

  // Water.
  ctx.fillStyle = '#3d8fc4';
  ctx.beginPath(); ctx.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.width) * w, (LAKE.ry / WORLD.height) * h, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(sx(HARBOR_BAY.x), sy(HARBOR_BAY.y), (HARBOR_BAY.rx / WORLD.width) * w, (HARBOR_BAY.ry / WORLD.height) * h, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(sx(LAKE.x - 180), sy(LAKE.y - 110), w * 0.07, h * 0.045, -0.4, 0, 6.29); ctx.fill();

  // Roads.
  ctx.strokeStyle = '#d9b878';
  ctx.lineWidth = detailed ? 7 : 3.5;
  ctx.lineCap = 'round';
  for (const [a, b] of ROAD_EDGES) {
    ctx.beginPath();
    ctx.moveTo(sx(ROAD_NODES[a].x), sy(ROAD_NODES[a].y));
    ctx.lineTo(sx(ROAD_NODES[b].x), sy(ROAD_NODES[b].y));
    ctx.stroke();
  }
  // The bridge deck across Mirror Lake.
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = detailed ? 9 : 5;
  ctx.beginPath();
  ctx.moveTo(sx(1430), sy(1500));
  ctx.lineTo(sx(2970), sy(1500));
  ctx.stroke();

  // Golden quest route.
  const route = objectiveRoute(state.quest, state.player);
  if (route.length > 1) {
    ctx.strokeStyle = '#ffcf3f';
    ctx.lineWidth = detailed ? 6 : 3.5;
    ctx.setLineDash(detailed ? [14, 10] : [7, 6]);
    ctx.beginPath();
    route.forEach((p, i) => (i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Landmark names.
  ctx.textAlign = 'center';
  for (const mark of LANDMARKS) {
    ctx.font = `700 ${detailed ? 19 : 10.5}px Georgia, serif`;
    const label = detailed ? mark.name : mark.name.replace(' SHRINE', '').replace('LANTERN ', '').replace('SUNKEN ', '');
    const tw = ctx.measureText(label).width;
    const labelX = sx(mark.x) + (mark.id === 'harbor' ? (detailed ? -78 : -26) : 0);
    ctx.fillStyle = 'rgba(24,32,24,0.72)';
    roundedRect(ctx, labelX - tw / 2 - 6, sy(mark.y) - (detailed ? 34 : 24), tw + 12, detailed ? 25 : 16, 7);
    ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.fillText(label, labelX, sy(mark.y) - (detailed ? 16 : 12));
  }

  // Beacons: grey tower unlit, glowing gold once lit.
  for (const beacon of BEACONS) {
    const lit = state.quest.lit.has(beacon.id);
    const bx = sx(beacon.x);
    const by = sy(beacon.y);
    if (lit) {
      const glow = ctx.createRadialGradient(bx, by, 2, bx, by, detailed ? 42 : 22);
      glow.addColorStop(0, 'rgba(255,214,90,0.95)');
      glow.addColorStop(1, 'rgba(255,214,90,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(bx, by, detailed ? 42 : 22, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffcf3f' : '#5a6570';
    ctx.strokeStyle = '#26313a';
    ctx.lineWidth = 1.6;
    const s = detailed ? 11 : 7;
    ctx.beginPath();
    ctx.moveTo(bx, by - s * 1.5);
    ctx.lineTo(bx + s * 0.8, by + s);
    ctx.lineTo(bx - s * 0.8, by + s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Quest target pulse.
  const objective = currentObjective(state.quest, state.player);
  if (objective.target) {
    const tx = sx(objective.target.x);
    const ty = sy(objective.target.y);
    const pulse = 1 + Math.sin(state.time * 4) * 0.25;
    ctx.strokeStyle = '#ffcf3f';
    ctx.lineWidth = detailed ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(tx, ty, (detailed ? 20 : 12) * pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffcf3f';
    ctx.font = `700 ${detailed ? 26 : 16}px Georgia, serif`;
    ctx.fillText('!', tx, ty - (detailed ? 26 : 16));
  }

  // The traveller.
  const px = sx(state.player.x);
  const py = sy(state.player.y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#26313a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, detailed ? 9 : 6, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d94f30';
  ctx.beginPath(); ctx.arc(px, py, detailed ? 5 : 3.4, 0, 6.29); ctx.fill();

  ctx.restore();
  ctx.strokeStyle = 'rgba(38,49,58,0.9)';
  ctx.lineWidth = detailed ? 4 : 3;
  roundedRect(ctx, x, y, w, h, detailed ? 18 : 12);
  ctx.stroke();
}

export function drawMinimap(ctx, state) {
  const w = 308;
  const h = 224;
  const x = 1280 - w - 18;
  const y = 18;
  ctx.fillStyle = 'rgba(20,28,24,0.82)';
  roundedRect(ctx, x - 8, y - 8, w + 16, h + 42, 16);
  ctx.fill();
  drawValleyMap(ctx, state, x, y, w, h, false);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('LANTERN VALE — MAP (M)', x + 2, y + h + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffcf3f';
  ctx.fillText('N ↑', x + w - 2, y + h + 24);
}

export function drawFullMap(ctx, state) {
  ctx.fillStyle = 'rgba(12,18,22,0.9)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Map of Lantern Vale', 640, 62);
  ctx.font = '600 19px Georgia, serif';
  ctx.fillStyle = '#ffdf8a';
  const objective = currentObjective(state.quest, state.player);
  ctx.fillText(`${objective.title} — follow the golden route`, 640, 94);
  drawValleyMap(ctx, state, 150, 116, 980, 612, true);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('▲ beacon   ● you   ! quest target   - - golden route        Press M to close', 640, 766);
}
