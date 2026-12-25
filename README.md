# Agent Matthew: Save Christmas

A retro spy platformer for iPad. Three missions, four zones each, against the clock (5, 5 and 8 minutes):

1. **Save Christmas:** beat Baron Humbug and free Santa.
2. **The Stolen Star:** use the grapple watch, crack the code locks, beat Dr. Blizzard and bring back the North Star.
3. **Midnight Zero:** mines, trap doors, snow bombs, two mini bosses and Agent Zero.

- **Play:** open `index.html` in a browser, or host the folder on any static site. There is nothing to build or install.
- **iPad:** left/right on the left, Fire and Jump on the right. Landscape is best. Mission 3 adds a Bomb button. In the air near a gold ring, tap Jump again to grapple, and tap once more to let go.
- **Best times** are saved on each device. Set the address in `js/config.js` to share them on a family board (see below).
- **Keyboard:** arrows or A/D to move, Up/W/Space to jump, X/F/Shift to fire, C/B/E to throw a bomb, P or Esc to pause.

| File | What's in it |
| --- | --- |
| `js/levels.js` | The missions and levels. Add enemies, gifts, gaps, grapple rings and puzzles here. `MISSIONS` sets each clock. |
| `js/sprites.js` | Pixel art, colours and backgrounds |
| `js/audio.js` | Chiptune music and sound effects |
| `js/scores.js`, `js/config.js` | The family leaderboard and its address |
| `js/game.js` | Physics, enemies, drawing, touch controls. |
| `tests/playthrough.js` | A bot that plays every mission (needs Playwright): `node tests/playthrough.js` |

## Family leaderboard

It uses a free Firebase Realtime Database. Paste `firebase/rules.json` into the database's **Rules** tab, then put the database address in `js/config.js`. The rules let anyone read scores and add one (three initials and a time), but never change or delete one. To remove a score, delete it in the Firebase console.

After changing any `js` or `css` file, raise the `?v=` number in `index.html` so iPads fetch the new files together.

The font is Press Start 2P, under the SIL Open Font License (`fonts/LICENSE.txt`).
