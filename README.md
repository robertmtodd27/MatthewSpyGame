# Agent Matthew: Save Christmas

A retro spy platformer for iPad. Agent Matthew has 5 minutes to cross four zones, beat Baron Humbug and free Santa.

- **Play:** open `index.html` in a browser, or host the folder on any static site. There is nothing to build or install.
- **iPad:** left/right on the left, Fire and Jump on the right. Landscape is best.
- **Keyboard:** arrows or A/D to move, Up/W/Space to jump, X/F/Shift to fire, P or Esc to pause.

| File | What's in it |
| --- | --- |
| `js/levels.js` | The four levels. Add enemies, gifts and gaps here. |
| `js/sprites.js` | Pixel art, colours and backgrounds |
| `js/audio.js` | Chiptune music and sound effects |
| `js/game.js` | Physics, enemies, drawing, touch controls. `TIME` sets the clock. |
| `tests/playthrough.js` | A bot that plays the whole game (needs Playwright): `node tests/playthrough.js` |

The font is Press Start 2P, under the SIL Open Font License (`fonts/LICENSE.txt`).
