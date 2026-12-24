// The lantern quest chain: meet Elder Mira, carry her lantern across the
// valley, light the Frost Peak, Sunken Ruins and Lantern Harbor beacons
// in any order, then return to the village for the lighting festival.

import { BEACONS, NPC_DEFS, routeToNode } from './world.js';

export const ELDER = NPC_DEFS.find((npc) => npc.elder);

export function createQuest() {
  return { stage: 'meet-elder', lit: new Set(), hasLantern: false };
}

export function litCount(quest) {
  return quest.lit.size;
}

export function nearestUnlitBeacon(quest, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const beacon of BEACONS) {
    if (quest.lit.has(beacon.id)) continue;
    const d = Math.hypot(beacon.x - x, beacon.y - y);
    if (d < bestD) { bestD = d; best = beacon; }
  }
  return best;
}

// What the HUD quest panel says right now, plus where the golden route leads.
export function currentObjective(quest, player) {
  if (quest.stage === 'meet-elder') {
    return {
      title: 'QUEST — The Three Beacons',
      text: 'Speak with Elder Mira in Ember Village',
      target: { x: ELDER.x, y: ELDER.y, node: 'village', label: 'Elder Mira' },
    };
  }
  if (quest.stage === 'light-beacons') {
    const beacon = nearestUnlitBeacon(quest, player.x, player.y);
    return {
      title: `QUEST — Light the beacons  ${litCount(quest)} / 3`,
      text: beacon ? `Nearest: ${beacon.name} — press E beside it` : 'All beacons lit!',
      target: beacon ? { x: beacon.x, y: beacon.y, node: beacon.node, label: beacon.short } : null,
    };
  }
  if (quest.stage === 'return') {
    return {
      title: 'QUEST — The Vale Glows',
      text: 'Return to Elder Mira in Ember Village',
      target: { x: ELDER.x, y: ELDER.y, node: 'village', label: 'Elder Mira' },
    };
  }
  return { title: 'QUEST COMPLETE', text: 'Lantern Vale glows again. Free roam!', target: null };
}

export function objectiveRoute(quest, player) {
  const objective = currentObjective(quest, player);
  if (!objective.target) return [];
  const road = routeToNode(player.x, player.y, objective.target.node);
  return [...road, { x: objective.target.x, y: objective.target.y }];
}

export function talkToElder(quest) {
  if (quest.stage === 'meet-elder') {
    quest.stage = 'light-beacons';
    quest.hasLantern = true;
    return 'lantern-received';
  }
  if (quest.stage === 'return') {
    quest.stage = 'complete';
    return 'festival';
  }
  return 'chat';
}

export function lightBeacon(quest, beacon) {
  if (!quest.hasLantern) return 'need-lantern';
  if (quest.lit.has(beacon.id)) return 'already-lit';
  quest.lit.add(beacon.id);
  if (quest.lit.size >= BEACONS.length) quest.stage = 'return';
  return 'lit';
}
