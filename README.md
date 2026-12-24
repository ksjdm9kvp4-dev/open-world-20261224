# Lantern Vale — an open-world lantern quest

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ksjdm9kvp4-dev/open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ksjdm9kvp4-dev/open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard)

A complete 2D open-world game in plain canvas JavaScript — no build step,
no network, no libraries. Cross one large hand-laid valley on foot, by
cart and by boat, and light its three beacon towers before the festival.

## The world

Six named regions joined by a road network: **Ember Village** with its
windmill and cartwright, snowbound **Frost Peak**, the **Pinewood Shrine**
in the wolf-haunted forest, **Mirror Lake** crossed by a lantern bridge,
the desert **Sunken Ruins**, and **Lantern Harbor** with docks and boats.
A corner minimap and a full valley map (M) draw the same biomes, roads and
landmarks you walk, and a golden dotted route leads to your quest target.

## The quest

1. Speak with **Elder Mira** in Ember Village and take the Vale Lantern.
2. Light the beacons of Frost Peak, the Sunken Ruins and Lantern Harbor,
   in any order — each throws a pillar of light across the valley.
3. Return to Mira to open the Lighting Festival.

Along the way: gather 24 fireflies around Mirror Lake, eat valeberries to
heal, chat with six villagers, fend off wolves and slimes with your staff,
ride the village cart down the roads, sail the lake and harbor boats, and
watch the day cycle turn lanterns on at dusk.

## Controls

- **WASD / arrow keys** — travel · **SHIFT** — sprint (stamina)
- **E** — talk / ride / step ashore / light a beacon
- **SPACE** — swing staff · **M** — full map · **N** — sound on/off
- **Mouse click** — walk to that spot

## Run it

Serve `game/` with any static server and open `index.html` in desktop
Chrome, for example `python3 -m http.server -d game 8080`.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## Source layout

- `game/src/world.js` — valley data: regions, roads, landmarks, scenery
- `game/src/render.js` — painterly canvas rendering and the HUD
- `game/src/player.js` — movement, vehicles, villagers and beasts
- `game/src/quests.js` — the three-beacon quest chain and golden route
- `game/src/minimap.js` — corner minimap and full valley map
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/main.js` — game loop and screenshot staging

MIT licensed. All art is drawn in code; all names and places are original.
