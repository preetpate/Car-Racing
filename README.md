# Pre-Racing Track

A desktop-browser 3D arcade racing game built with HTML, CSS, JavaScript, and Three.js. The cars, road layouts, scenery, lighting, and synthesized audio are generated in code; there are no downloaded game assets or build step.

## Run locally

1. Install Node.js if it is not already installed.
2. Open a terminal in this folder and run:

   ```sh
   node server.mjs 8001
   ```

3. Open [http://localhost:8001](http://localhost:8001) in a recent desktop browser. Keep the terminal open while playing and press Ctrl+C there to stop the server.

Three.js is included locally under `node_modules/three`, so the game runs without an external CDN. The display fonts use system fallbacks and do not need a network connection.

## Controls

| Input | Action |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake |
| A / ←, D / → | Steer |
| Space | Handbrake / drift |
| Shift | Nitro (while accelerating) |
| C | Toggle chase / cockpit camera |
| V | Cycle chase camera distance |
| Esc | Pause / resume |

Choose a mode from the main menu, then select a car, route, and AI level in the garage. Quick Race and Career run three laps with five opponents. Time Trial is a one-lap solo event. Free Drive has no finish condition. Harbor District includes a procedural multi-story commercial skyline with instanced floor windows, facade bands, balconies and rooftop equipment; a stadium crowd; walking pedestrians; animated traffic signals, billboards, clouds and tree crowns; street lighting, moving traffic, crosswalks, shops, and checkpoint gates. All tracks use textured asphalt, stronger chase-camera speed response, wheel animation, drifting smoke, and tuned acceleration with a 300 km/h nitro cap. Press C for cockpit view and V to cycle chase-camera distance. Use the High, Medium, and Low quality menu on the main screen to trade shadows and pixel resolution for performance.

## Project files

- `index.html` — screen layout and Three.js module import map
- `styles.css` — responsive premium racing UI
- `game.js` — procedural 3D world, vehicle models, handling, race logic, AI, camera, and Web Audio effects
