# Nimwitz

An original low-poly survival FPS on the island of Westreach. The test build includes one 1,024 × 1,024 metre world, five land biomes, 16 named landmarks and 20 NPC survivors in solo mode.

## Play solo

Open **Nimwitz.html** in a desktop browser with WebGL and hardware acceleration enabled. The HTML contains the runtime, fonts, art, sounds and map generator. It makes no requests for game assets. Click the game to capture the mouse. If the browser disallows capture, drag to look and click to use the selected item.

- Aim at a tree and a rock near the spawn point. Hold the left mouse button to gather. A flag costs 8 wood and 3 stone.
- Press **F** to name your faction, then **B** to select its flag. Aim at flat ground. A cyan preview means you can place it with a click.
- Invite unaffiliated survivors through the faction menu. Officers and leaders can issue orders. A gatherer brings supplies to the flag. Defenders patrol it. Set a rival faction to war to give attackers a raid target.
- Build inside your claim. A workbench can also go on unclaimed ground. Press **U** while aiming at it to advance. Upgrade walls to stone with a tier 1 bench and metal with tier 2.
- Loot landmark caches, craft armor and weapons, or build a mini-copter. Craft fuel before boarding. To capture territory, destroy a rival flag as a member of your faction.
- For a quick equipment test, press **H** and select **Get test kit**. This changes your local save. The kit is unavailable in multiplayer.

The local simulation pauses when you release the mouse or open a menu. Progress saves to browser storage during play and on exit. File storage depends on browser settings and can change if you move or rename the file. Use the same browser and location for the next session. To start over, use **H → Reset world** and confirm. If local file execution is restricted, serve the directory locally with `python3 -m http.server 3000 --bind 127.0.0.1` and open `http://127.0.0.1:3000/Nimwitz.html`.

## Controls

| Input | Action |
| --- | --- |
| WASD, Shift, Space, Ctrl | Move, sprint, jump, crouch |
| Mouse, right button | Look, aim down sights |
| Left button | Gather, attack or place a structure |
| 1–5, mouse wheel | Hatchet, pistol, rifle, SMG, bolt-action |
| E | Gather, use storage, loot, open doors, climb towers or pilot |
| R | Reload or rotate a building preview |
| Q | Heal or cancel placement |
| U | Upgrade the targeted structure |
| Tab, C, B or 6 | Inventory, craft, build |
| F, Enter | Factions, faction chat |
| M | View the island and click to mark a waypoint |
| H, Escape | Field guide and settings, release mouse or close menu |
| Space, Ctrl during flight | Ascend, descend |

## Multiplayer and development

See [SERVER.md](SERVER.md) for the optional shared server. Use Node.js 20 or later. Run `npm ci`, then `npm start` from the source directory. The server simulates one saved world for up to 20 concurrent players. The LAN build uses browser session keys and plain HTTP. Keep it on a trusted network. This build has no public Cloudflare deployment.

Run `python3 build.py` after editing client code to regenerate the standalone file. Run `npm test` to check map generation, simulation and networking. The client and server share `world.js`, `sim.js` and `bots.js`. Rendering and input live in `main.js`. Browser multiplayer uses `net.js` when the page is served by `server.cjs`.

NPC navigation uses local steering and can stall in tight spaces. The multiplayer tests cover two simultaneous clients. The 20-player limit has not been load-tested.

Three.js r160 is distributed under the MIT license. Barlow and Barlow Condensed are distributed under the SIL Open Font License. License text is included in `vendor/` and the HTML.
