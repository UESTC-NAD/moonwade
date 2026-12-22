# Moonwade

Wade a moonlit lake with a single lantern and hold until dawn. A survivors-like in one offline HTML file.

![Moonwade](screenshot.jpg)

**Play:** open `index.html` in desktop Chrome (the browser it was tested in). Everything (code, shaders, fonts) is inside that file, so no server or network is needed.

| | |
|---|---|
| Move | `WASD` / arrows, drag on a touch screen, or a gamepad stick |
| Choose an upgrade | `1` `2` `3`, arrows + `Enter`, or click. `R` draws again |
| Pause | `Esc` |

Weapons fire by themselves. Collect dewdrops to level up, touch dark stone lamps to light them for a reward, open the chests that large foes drop. A weapon at level 6 awakens if you also hold its matching charm.

- 8 animal keepers (fox, otter, bear, owl, hare, cat, mouse, ram), each starting with a different weapon and perk
- 8 weapons with 8 awakened forms, 8 charms
- 8 creatures, 2 of them bosses (5:00 and 8:50 into the night), 10 minutes from dusk to dawn

## Develop

```
npm install
npm run build              # bundles src/ into index.html
node tools/flow.mjs        # plays the real page with real input and checks the flow
node tools/balance.mjs 6   # bot runs of the simulation, 6 per keeper
```

| File | Role |
|---|---|
| `src/data.js` | All tuning: weapons, charms, foes, waves |
| `src/game.js` | Simulation, no rendering |
| `src/view.js` | Turns simulation state into pictures, camera, light |
| `src/world.js`, `src/glsl.js` | Water, ripples, mist, sky, scenery, post chain |
| `src/sculpt.js`, `src/models.js` | Every model is sculpted in code (distance fields + surface nets) |
| `src/audio.js` | Synthesised score and effects |

Uses three.js (MIT), Grenze Gotisch and Alegreya Sans (OFL).
