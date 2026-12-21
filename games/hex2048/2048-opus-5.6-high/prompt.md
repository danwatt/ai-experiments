# Prompts

- **Model:** claude-opus-5-6
- **Effort:** high
- **Session(s):** a28eae6431e9c91e8
- **Tokens:** input 26, output 43114, cache read 1132574, cache write 89338
- **Cost (tokscale estimate):** $1.54

## You

Build me a game of 2048, but on a hexagonal grid. Store this in /Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-high.

Platform: Runnable as a browser-based game.

Do not look in this repository for prior art, work on this in isolation.

Ground rules: write only inside that directory (create it). Other agents are working in sibling directories; do not read or touch them. Do not edit demos.js, the landing page or .claude/launch.json, do not generate prompt.md, and do not commit. If you use a browser to test, use your own new tab and close it when done; stop any server you start. Do the work yourself, without spawning agents.

## Claude

I'll start with the rules engine and simulate it, so board size and spawn rate are tuned from results instead of guesses.

![screenshot 1](prompt-assets/001.webp)

![screenshot 2](prompt-assets/002.webp)

Colours and arrows now read well, but the longer numbers collide with the inlaid rings. I'll fix that, then test real input.

![screenshot 3](prompt-assets/003.webp)

![screenshot 4](prompt-assets/004.webp)

![screenshot 5](prompt-assets/005.webp)

Keyboard and drag both work. Next: a rapid-input stress test comparing the on-screen tiles with the saved grid, then the win, game-over and undo flows.

![screenshot 6](prompt-assets/006.webp)

![screenshot 7](prompt-assets/007.webp)

![screenshot 8](prompt-assets/008.webp)

![screenshot 9](prompt-assets/009.webp)

The half-drag preview works as intended. Swipes should also register in the empty space around the board on phones, so I'll widen the catch area, then check the remaining sizes and dark mode.

![screenshot 10](prompt-assets/010.webp)

![screenshot 11](prompt-assets/011.webp)

![screenshot 12](prompt-assets/012.webp)

![screenshot 13](prompt-assets/013.webp)

![screenshot 14](prompt-assets/014.webp)

![screenshot 15](prompt-assets/015.webp)

![screenshot 16](prompt-assets/016.webp)

Last step: check sound for errors, then clean up my tab, test data and server.

Hex 2048 is finished and playable at `/Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-high/index.html`. It is plain HTML/CSS/JS with no build step, dependencies or network requests. I tested it over a local HTTP server, not by opening the file directly.

**The game**
- **Board:** 19 hexagonal cells (radius 2), with slides in six directions. Merging follows normal 2048 rules: pairs merge, nearest the wall first, and each tile merges once per move.
- **Difficulty:** two new tiles appear per move by default. I simulated this before building. With one tile per move, random play usually reaches 512, against 64–128 on the original 4×4 board. Two per move is closer to the original, though still a bit easier. One per move is offered as "easier", and each setting keeps its own saved game and best score.
- **Controls:**
  - Drag or swipe: tiles follow your finger, and dragging back cancels the move.
  - Keyboard: Q W E / A S D, the numpad or the arrow keys. Left and right arrows slide along the upward diagonals; with Shift, the downward ones.
  - Six on-screen pointers around the board, which dim when that direction does nothing.
- **Undo:** goes back up to 40 moves (U or Cmd/Ctrl+Z). Undoing can't re-roll the new tiles, and New game can itself be undone, so it doesn't ask for confirmation.
- **Also included:** a row showing progress from 2 to 2048, continuing past 2048, a game-over card, saving in the browser, optional sound (off by default), light and dark themes, reduced-motion support and screen-reader announcements.

**Testing**
- Rule checks pass, including 300 random games run to the end.
- In the browser I tested keys, drags, flicks, cancelled drags, winning, continuing, game over, undo and switching difficulty. There were no console errors.
- On-screen tiles matched the saved game under rapid input. A few checks lagged because the hidden browser pane drew only about 2 frames per second, and all matched once it caught up.
- Layouts were checked from 320×568 up to 1440×900, including landscape phones and iPad mini size.

**Not checked:** animation smoothness at full frame rate, how the sound actually sounds, and a real touch device (touch was simulated).

**For you to do:** I left `demos.js`, `prompt.md`, the landing-page screenshot and the commit alone, as instructed. The page has an "All demos" link to `../../../`. I wrote only inside the target directory (test scripts went to the scratchpad), looked at no other demos, stopped my server and closed my browser tab.
