# Agent Matthew: Save Christmas

A retro spy platformer for iPad. Two missions, four zones each, 5 minutes on the clock:

1. **Save Christmas:** beat Baron Humbug and free Santa.
2. **The Stolen Star:** use the grapple watch, crack the code locks, beat Dr. Blizzard and bring back the North Star.

- **Play:** open `index.html` in a browser, or host the folder on any static site. There is nothing to build or install.
- **iPad:** left/right on the left, Fire and Jump on the right. Landscape is best. In the air near a gold ring, tap Jump again to grapple, and tap once more to let go.
- **Best times** are saved on each device, not online.
- **Keyboard:** arrows or A/D to move, Up/W/Space to jump, X/F/Shift to fire, P or Esc to pause.

| File | What's in it |
| --- | --- |
| `js/levels.js` | The missions and levels. Add enemies, gifts, gaps, grapple rings and puzzles here. |
| `js/sprites.js` | Pixel art, colours and backgrounds |
| `js/audio.js` | Chiptune music and sound effects |
| `js/game.js` | Physics, enemies, drawing, touch controls. `TIME` sets the clock. |
| `tests/playthrough.js` | A bot that plays both missions (needs Playwright): `node tests/playthrough.js` |

After changing any `js` or `css` file, raise the `?v=` number in `index.html` so iPads fetch the new files together.

The font is Press Start 2P, under the SIL Open Font License (`fonts/LICENSE.txt`).
