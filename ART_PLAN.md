# MonsterJob art plan

## Status

Rules are in `CLAUDE.md`. All art is drawn by code in `art-src/`; `node art-src/build.js` validates it and writes it to `monsterjob-frontend/public/assets/`, plus review contact sheets in `art-src/contact/` and a no-server preview, `art-src/preview.html`.

- **Phase 0, pipeline:** done.
- **Phase 1, creatures:** done, all 24. No species falls back to the old polygon any more (it remains only as a safety net if a sheet fails to load). Species without a sheet keep the old polygon.
- **Phase 2, tycoon rooms:** done (all seven batches).
- **Phase 3, canvas UI:** done, in four batches: pixel font, frames, icons, and the title screen (office backdrop, the logo on a gold-trimmed sign, six creatures idling and taking turns to hop, a wooden Start button).
- **Phase 4, React icons:** done. Six 8×8 icons (coin, trophy, lock, clock, tick, XP gem) replace every emoji in the panels (`components/PixelIcon.jsx`), and each of the 15 equipment items has a 16×16 icon (`art-src/equipment/items.js`) in the shop and equipped slots (`components/EquipmentIcon.jsx`). The equipment seed now sets each item's `icon`; re-run `node seed/seedEquipment.js` to store it, though the panel works out the same path from the item's name until then.

**Pixel font** (`art-src/ui/font.js`): 59 glyphs, capitals only, 4×5 pixels (M, V, W 5 wide), with a dark outline baked in so it reads on any floor. Labels use it at 1x so long names still fit their 70px column; titles at 2x match the art's pixels. Every canvas label goes through `src/game/pixelText.js`, which falls back to plain monospace text if the font fails to load. **Frames** (`art-src/ui/frames.js`): nine-slice panel, plate, gold plate, button and hover button, drawn at 2x via `src/game/uiFrames.js`; without WebGL or the image, the old rectangles are used. **Icons** (`art-src/ui/icons.js`, via `src/game/uiIcons.js`): helmet, shirt and gem slot icons under a creature's feet (1x), earned and empty trophy stars (2x), a two-frame ticking gear for the working badge, and a four-point sparkle for Rare+ particles, which now appear round a creature rather than on its face.

## Creature spec (Phase 1)

32×32 frames shown at 2x; a 192×64 sheet with 6 idle frames (6 fps) and 6 work frames (8 fps, one shared hop). Big head, 3×4 eyes with a highlight pixel, small round body, stubby limbs, smile and blush, warm dark outline, readable as a silhouette. At most 10 colours (12 for Rare and above); Uncommons add one glowing accent, Rares more detail and a visible glow (light spilling round a lantern, freckles, flowers, a bolt or sparkles). The master palette cap is 40. Shared parts and timing are in `art-src/lib/rig.js`. In the game, rarity is the ground ring under a creature and gear shows as pips under its feet.

## What Phase 2 built

- **Job rooms** (`art-src/rooms/labor|craft|service|creative|combat.js`): each is 960×320 and pans sideways (drag or arrow buttons; the pan position survives scene restarts). Below a 64px wall, a 3×2 grid of 320×128 cells holds one station prop on the left and up to 3 workers beside it, with "+N" for more. Working creatures stand at the station of their actual job and play the work animation.
- **Stations:** `src/game/stations.js` maps all 53 seeded jobs onto 29 stations by job name. An unknown job gets an "Open floor" cell, widening the room if needed; a cell no station uses gets a `decor` prop (Combat's weapon rack).
- **Main Office hub** (`art-src/rooms/office.js`, laid out by `src/game/officeLayout.js`): five building entrances (40×40 inside 48×48 frames, so five fit with gaps), each labelled "Category · N"; up to 12 idle creatures, then "+N"; plants and the trophy shelf along the bottom. Tier extras: rug (5), wall lamps (10), glass trophy cabinet (15), gold trim (20).
- **Data:** no backend change; `OfficePage` passes each working creature's job name to the rooms.
- **Spec:** 16×16 tiles and 48×32 or 48×48 props, all at 2x; three-quarter top-down, top-left light, the creatures' warm outline. A separate muted room palette (31 of 32 colours used), at most 8 per prop. Floor labels have a dark outline so they read on any floor.
- **Fallbacks:** a room without art keeps grey stations; the hub falls back to the old procedural office.

## Risks

- **Palettes full:** creatures use 39 of 40 colours and rooms all 32 (the UI gold was the last); new art must reuse existing colours.
- **Originality:** Rares onward include Phoenixreborn-style names that pull toward known designs; each batch needs your look.
- **Job names as keys:** renaming a seeded job drops it to the open-floor cell.
- **Main Office space:** 12 idle creatures show out of a capacity of up to 50; the rest are only counted.
- **Verification:** no tests and no local MongoDB, so in-game checks use a mocked API.
