// Lantern Vale world data: one large hand-laid valley the player crosses
// on foot, by cart and by boat. Six named regions, a road network joining
// every landmark, three beacon towers to light, and the route-finding the
// quest marker and maps use to draw the golden route.

export const WORLD = { width: 4400, height: 3200 };
export const VIEW = { width: 1280, height: 800 };

export const LAKE = { x: 2200, y: 1500, rx: 700, ry: 430 };
export const HARBOR_BAY = { x: 4230, y: 2920, rx: 680, ry: 520 };
export const BRIDGE = { x1: 1430, x2: 2970, y: 1500, halfWidth: 58 };

export const LANDMARKS = [
  { id: 'village', name: 'EMBER VILLAGE', x: 780, y: 2480, labelY: 2840, icon: '⌂' },
  { id: 'frost', name: 'FROST PEAK', x: 720, y: 520, labelY: 300, icon: '▲' },
  { id: 'pinewood', name: 'PINEWOOD SHRINE', x: 1750, y: 650, labelY: 470, icon: '♣' },
  { id: 'lake', name: 'MIRROR LAKE', x: 2100, y: 1500, labelY: 1330, icon: '≈' },
  { id: 'ruins', name: 'SUNKEN RUINS', x: 3680, y: 620, labelY: 400, icon: '♜' },
  { id: 'harbor', name: 'LANTERN HARBOR', x: 3780, y: 2480, labelY: 2260, icon: '⚓' },
];

export const BEACONS = [
  { id: 'frost-beacon', name: 'Frost Peak Beacon', short: 'Frost Peak', x: 720, y: 560, node: 'frost' },
  { id: 'ruins-beacon', name: 'Sunken Ruins Beacon', short: 'Sunken Ruins', x: 3680, y: 660, node: 'ruins' },
  { id: 'harbor-beacon', name: 'Lantern Harbor Beacon', short: 'Lantern Harbor', x: 3860, y: 2400, node: 'harbor' },
];

// Road graph: named waypoints plus the roads between them. The same graph
// is drawn as dirt roads in the world, as lines on the maps, and searched
// for the golden quest route.
export const ROAD_NODES = {
  village: { x: 780, y: 2480 },
  westFork: { x: 660, y: 1700 },
  frostFoot: { x: 700, y: 950 },
  frost: { x: 720, y: 600 },
  southCross: { x: 1500, y: 2380 },
  bridgeWest: { x: 1500, y: 1500 },
  bridgeEast: { x: 2900, y: 1500 },
  shrine: { x: 1750, y: 700 },
  northCross: { x: 2650, y: 760 },
  ruins: { x: 3680, y: 700 },
  eastCross: { x: 3420, y: 2050 },
  harbor: { x: 3780, y: 2480 },
  southShore: { x: 2550, y: 2560 },
};

export const ROAD_EDGES = [
  ['village', 'westFork'], ['westFork', 'frostFoot'], ['frostFoot', 'frost'],
  ['frost', 'shrine'], ['shrine', 'bridgeWest'], ['shrine', 'northCross'],
  ['northCross', 'ruins'], ['bridgeWest', 'bridgeEast'],
  ['bridgeEast', 'ruins'], ['bridgeEast', 'eastCross'],
  ['eastCross', 'harbor'], ['village', 'southCross'],
  ['southCross', 'bridgeWest'], ['southCross', 'southShore'],
  ['southShore', 'harbor'],
];

export const HOUSES = [
  { x: 560, y: 2420, w: 150, h: 110, roof: '#b5502f', wall: '#f2dfba', name: 'Bakery' },
  { x: 820, y: 2360, w: 140, h: 105, roof: '#7a4a8c', wall: '#f6e8c8', name: 'Elder Mira' },
  { x: 1030, y: 2520, w: 150, h: 110, roof: '#2f6f8f', wall: '#efe0bd', name: 'Cartwright' },
  { x: 620, y: 2640, w: 135, h: 100, roof: '#3e7d4e', wall: '#f2dfba', name: 'Herbalist' },
  { x: 980, y: 2280, w: 125, h: 95, roof: '#c47b2a', wall: '#f8ecd0', name: 'Inn' },
  { x: 3520, y: 2380, w: 145, h: 105, roof: '#2f6f8f', wall: '#f2e3c2', name: 'Chandlery' },
  { x: 3520, y: 2620, w: 135, h: 100, roof: '#b5502f', wall: '#f6e8c8', name: 'Fish Market' },
  { x: 3980, y: 2240, w: 130, h: 98, roof: '#7a4a8c', wall: '#efe0bd', name: 'Sail Loft' },
];

export const WINDMILL = { x: 430, y: 2240 };
export const SHRINE = { x: 1750, y: 650 };

export const NPC_DEFS = [
  { name: 'Elder Mira', x: 860, y: 2480, home: [780, 2480], color: '#7a4a8c', elder: true,
    line: 'Take my lantern, traveller. Light the three beacons and the Vale will glow again.' },
  { name: 'Bram the Baker', x: 640, y: 2540, home: [640, 2540], color: '#b5502f',
    line: 'The cart by the inn is yours. Roads are faster than feet, friend.' },
  { name: 'Wren', x: 1080, y: 2400, home: [1020, 2420], color: '#2f8f6f',
    line: 'Fireflies love the lake shore at dusk. I counted twenty-four!' },
  { name: 'Old Fenwick', x: 1750, y: 760, home: [1750, 740], color: '#4a6b3a',
    line: 'Wolves prowl Pinewood. Swing your staff with SPACE if they crowd you.' },
  { name: 'Captain Sella', x: 3680, y: 2560, home: [3680, 2540], color: '#2f6f8f',
    line: 'My boat rides the harbor swell. The lake boat waits on the south shore.' },
  { name: 'Dune Hermit', x: 3560, y: 820, home: [3560, 840], color: '#c47b2a',
    line: 'Ruins beacon first, say I. The desert road from the bridge is kind.' },
];

export const VEHICLE_DEFS = [
  { id: 'cart', kind: 'cart', name: 'Village Cart', x: 1120, y: 2430, speed: 445 },
  { id: 'lake-boat', kind: 'boat', name: 'Lake Boat', x: 2080, y: 1885, speed: 395 },
  { id: 'harbor-boat', kind: 'boat', name: 'Harbor Boat', x: 3880, y: 2760, speed: 395 },
];

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function insideEllipse(x, y, e, pad = 0) {
  const dx = (x - e.x) / (e.rx + pad);
  const dy = (y - e.y) / (e.ry + pad);
  return dx * dx + dy * dy < 1;
}

export function onBridge(x, y) {
  return x >= BRIDGE.x1 && x <= BRIDGE.x2 && Math.abs(y - BRIDGE.y) <= BRIDGE.halfWidth;
}

export function isWater(x, y) {
  return insideEllipse(x, y, LAKE) || insideEllipse(x, y, HARBOR_BAY);
}

export function biomeAt(x, y) {
  if (isWater(x, y)) return 'water';
  if (distance(x, y, 720, 520) < 680 || (y < 820 && x < 1450)) return 'snow';
  if (x > 3120 && y < 1280) return 'desert';
  if (y < 1150 && x >= 1300 && x <= 3200) return 'pinewood';
  if (x > 3180 && y > 2050) return 'harbor-sand';
  if (distance(x, y, 780, 2480) < 560) return 'village';
  if (insideEllipse(x, y, LAKE, 190)) return 'lakeshore';
  return 'meadow';
}

// Solid things the traveller walks around: houses, the windmill, shrine
// stones, beacon bases and ruin columns.
export const OBSTACLES = [
  ...HOUSES.map((h) => ({ x: h.x, y: h.y + 18, r: Math.max(h.w, h.h) * 0.46 })),
  { x: WINDMILL.x, y: WINDMILL.y, r: 62 },
  { x: SHRINE.x, y: SHRINE.y, r: 58 },
  ...BEACONS.map((b) => ({ x: b.x, y: b.y, r: 46 })),
];

// Deterministic scenery: the same valley on every visit, scattered by biome.
export function generateDecor() {
  const rand = seededRandom(20261224);
  const trees = [];
  const rocks = [];
  const flowers = [];
  const cacti = [];
  const columns = [];
  const reeds = [];
  const speckles = [];
  let guard = 0;
  while (trees.length < 520 && guard++ < 9000) {
    const x = 60 + rand() * (WORLD.width - 120);
    const y = 60 + rand() * (WORLD.height - 120);
    const biome = biomeAt(x, y);
    const density = { pinewood: 0.96, snow: 0.55, meadow: 0.34, village: 0.3, lakeshore: 0.42, desert: 0.02, 'harbor-sand': 0.08, water: 0 }[biome];
    if (rand() > density) continue;
    if (distanceToRoad(x, y) < 85) continue;
    if (LANDMARKS.some((l) => distance(x, y, l.x, l.y) < 150)) continue;
    trees.push({ x, y, s: 0.75 + rand() * 0.75, pine: biome === 'pinewood' || biome === 'snow' || rand() < 0.35, snow: biome === 'snow', hue: rand() });
  }
  for (let i = 0; i < 260; i++) {
    const x = 50 + rand() * (WORLD.width - 100);
    const y = 50 + rand() * (WORLD.height - 100);
    const biome = biomeAt(x, y);
    if (biome === 'water') continue;
    if (biome === 'desert' && rand() < 0.55) cacti.push({ x, y, s: 0.7 + rand() * 0.7 });
    else if (rand() < 0.4) rocks.push({ x, y, s: 0.5 + rand() * 1.1, snow: biome === 'snow' });
    else if (biome !== 'desert' && biome !== 'snow') flowers.push({ x, y, c: ['#ffd166', '#ef6f9c', '#ffffff', '#b388ff'][Math.floor(rand() * 4)] });
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    columns.push({ x: 3680 + Math.cos(a) * (210 + (i % 3) * 70), y: 660 + Math.sin(a) * (150 + (i % 2) * 60), h: 55 + rand() * 95, broken: rand() < 0.45 });
  }
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2;
    reeds.push({ x: LAKE.x + Math.cos(a) * LAKE.rx * (0.97 + rand() * 0.05), y: LAKE.y + Math.sin(a) * LAKE.ry * (0.97 + rand() * 0.05), s: 0.7 + rand() * 0.6 });
  }
  for (let i = 0; i < 1500; i++) {
    speckles.push({ x: rand() * WORLD.width, y: rand() * WORLD.height, r: 2 + rand() * 7, a: 0.05 + rand() * 0.1 });
  }
  return { trees, rocks, flowers, cacti, columns, reeds, speckles };
}

export function distanceToRoad(x, y) {
  let best = Infinity;
  for (const [a, b] of ROAD_EDGES) {
    const p = ROAD_NODES[a];
    const q = ROAD_NODES[b];
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, distance(x, y, p.x + dx * t, p.y + dy * t));
  }
  return best;
}

function nearestNode(x, y) {
  let best = null;
  let bestD = Infinity;
  for (const [id, node] of Object.entries(ROAD_NODES)) {
    const d = distance(x, y, node.x, node.y);
    if (d < bestD) { bestD = d; best = id; }
  }
  return best;
}

// Shortest road route from a world point to a named node, as world points.
// This is the golden dotted route drawn in the world and on both maps.
export function routeToNode(fromX, fromY, targetNodeId) {
  const start = nearestNode(fromX, fromY);
  const prev = new Map([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    if (cur === targetNodeId) break;
    for (const [a, b] of ROAD_EDGES) {
      const next = a === cur ? b : b === cur ? a : null;
      if (next && !prev.has(next)) { prev.set(next, cur); queue.push(next); }
    }
  }
  if (!prev.has(targetNodeId)) return [{ x: fromX, y: fromY }];
  const ids = [];
  let cur = targetNodeId;
  while (cur) { ids.unshift(cur); cur = prev.get(cur); }
  return [{ x: fromX, y: fromY }, ...ids.map((id) => ({ ...ROAD_NODES[id] }))];
}

export function fireflySpots() {
  const rand = seededRandom(777);
  const spots = [];
  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2;
    const ring = 1.04 + rand() * 0.22;
    spots.push({ x: LAKE.x + Math.cos(a) * LAKE.rx * ring, y: LAKE.y + Math.sin(a) * LAKE.ry * ring, taken: false, phase: rand() * 6.28 });
  }
  return spots;
}

export function berrySpots() {
  const rand = seededRandom(4242);
  const spots = [];
  while (spots.length < 12) {
    const x = 200 + rand() * (WORLD.width - 400);
    const y = 200 + rand() * (WORLD.height - 400);
    const biome = biomeAt(x, y);
    if (biome === 'water' || biome === 'desert' || biome === 'snow') continue;
    spots.push({ x, y, taken: false });
  }
  return spots;
}
