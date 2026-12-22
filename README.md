# Moonwade

Wade five drowned places with a single lantern and hold until dawn. A survivors-like in one offline HTML file.

![Moonwade](screenshot.jpg)
![The other maps](maps.jpg)

**Play online:** https://uestc-nad.github.io/moonwade/

**Play offline:** download `index.html` and open it in desktop Chrome (the browser it was tested in). Everything (code, shaders, fonts) is inside that file, so no server or network is needed.

| | |
|---|---|
| Move | `WASD` / arrows, drag on a touch screen, or a gamepad stick |
| Choose an upgrade | `1` `2` `3`, arrows + `Enter`, or click. `R` draws again |
| Pause | `Esc` |

Weapons fire by themselves. Collect dewdrops to level up, touch dark stone lamps to light them for a reward, open the chests that large foes drop. A weapon at level 6 awakens if you also hold its matching charm.

- 8 animal keepers (fox, otter, bear, owl, hare, cat, mouse, ram), each starting with a different weapon and perk
- 8 weapons with 8 awakened forms, 8 charms
- 5 maps, each with its own foes, scenery, music key and rule. Pick with the up and down arrows or a click
- 17 kinds of foe and 6 bosses. A boss arrives 5:00 and 8:50 into the night; dawn comes at 10:00
- 10 omens, random events that arrive through the night (a ferryman who trades, falling stars, a golden carp, a whirlpool...)

| Map | Rule |
|---|---|
| Mirror Lake | None |
| Blossom Court | Drifting lanterns explode when touched |
| Whitehush | Ice: everyone slides |
| Cinder Fen | Vents erupt under foes and you alike |
| Glowcap Mire | Puffballs burst when touched |

## Develop

```
npm install
npm run build              # bundles src/ into index.html
node tools/flow.mjs        # plays the real page with real input and checks the flow
node tools/balance.mjs 8   # bot runs of the simulation, 8 per map
```

| File | Role |
|---|---|
| `src/data.js` | All tuning: weapons, charms, foes, waves |
| `src/maps.js` | The five maps: waves, bosses, rules, palettes |
| `src/events.js` | Omens and the ferryman's deals |
| `src/game.js` | Simulation, no rendering |
| `src/view.js` | Turns simulation state into pictures, camera, light |
| `src/world.js`, `src/glsl.js` | Water, ripples, mist, sky, scenery, post chain |
| `src/sculpt.js`, `src/models.js`, `src/models2.js` | Every model is sculpted in code (distance fields + surface nets) |
| `src/audio.js` | Synthesised score and effects |

Uses three.js (MIT), Grenze Gotisch and Alegreya Sans (OFL).
