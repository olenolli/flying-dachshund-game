# Lentävä Mäyräkoira — The Flying Dachshund

A browser-based 3D flying exploration game built with Three.js.

## The Story

The hero is a dachshund with a glittery pink-magenta body, smooth teal-green coloring on top, blue legs, silver eyes, and a pearlescent horn. She used to have wings, but she lost them. She liked flying so much that she learned to fly without wings.

## Gameplay

Explore a world of floating islands by flying freely. Discover quests by following glowing trails and light pillars scattered across the world. Fly close to activate a quest and complete the challenge. All quests are replayable — after completing one, fly away and the cue reappears with a silvery tint. If you fly too far from an active quest, you'll be prompted to abandon or fly back.

- Camera: tracking shot, always facing the direction of movement
- Start transition: title fades away and scene brightens on first keypress

### Quests

- **Sky Slalom** — Fly through glowing rings winding through a crystal canyon
- **Danger Dash** — Navigate through an obstacle field of flying balls and stationary spikes to reach the goal ring
- **Star Collector** — Collect floating stars scattered around the forest island
- **Cloud Race** — Fly through checkpoint arches high among the clouds (any order)
- **Waterfall Plunge** — Dive through a spiral of rings descending from the waterfall island

## Controls

| Input | Action |
| ------- | -------- |
| Arrow keys: up | Move fwd |
| Arrow keys: down | Move backwards |
| Arrow keys: <- | Turn left |
| Arrow keys: -> | Turn right |
| A | Ascend |
| Z | Descend |
| Enter | Abandon active quest (when prompted) |

## Running

Start a local server from the project root:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open `http://localhost:3000` (or `:8000`) in your browser.

## Tech

- Three.js (ES modules via CDN)
- Procedural geometry — no external 3D models
- PBR materials with custom glitter shader
- Post-processing: bloom + SMAA anti-aliasing
- Reinhard tone mapping with environment-based PBR illumination
- Multi-source lighting: sun, hemisphere, ambient, and dual fill lights

## Authors

- Lumi & Olli Vistbacka — concept & game design
- Claude — implementation
