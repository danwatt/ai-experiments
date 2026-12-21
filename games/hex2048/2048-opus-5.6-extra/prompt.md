# Prompts

- **Model:** claude-opus-5-6
- **Effort:** xhigh
- **Session(s):** a9e8a697b75a31ec9
- **Tokens:** input 54, output 86401, cache read 3323504, cache write 195460
- **Cost (tokscale estimate):** $3.37

## You

Build me a game of 2048, but on a hexagonal grid. Store this in /Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-extra.

Platform: Runnable as a browser-based game.

Do not look in this repository for prior art, work on this in isolation.

Ground rules: write only inside that directory (create it). Other agents are working in sibling directories; do not read or touch them. Do not edit demos.js, the landing page or .claude/launch.json, do not generate prompt.md, and do not commit. If you use a browser to test, use your own new tab and close it when done; stop any server you start. Do the work yourself, without spawning agents.

## Claude

I'll check which runtimes are available, then simulate the rules on a hex board before fixing the size and spawn rates.

Rules hold up. The 19-cell board looks gentler than classic 4×4, so I'll compare it against the original and a two-tiles-per-move variant.

![screenshot 1](prompt-assets/001.webp)

Those edits were my own. Now the game script itself.

![screenshot 2](prompt-assets/002.webp)

Strong start. Now I'll play it for real: keys, arrow clicks, swipes, blocked moves, undo.

![screenshot 3](prompt-assets/003.webp)

All inputs land. Next, a crafted late-game board so I can freeze the join animation, the swipe lean, and the win and lose panels.

![screenshot 4](prompt-assets/004.webp)

![screenshot 5](prompt-assets/005.webp)

The swipe lean, lit arrow and dimmed blocked directions all read well. Now the join turn, win panel, and lose panel.

![screenshot 6](prompt-assets/006.webp)

![screenshot 7](prompt-assets/007.webp)

The 60° turn on joining looks right. Adding an outline to the panel so it separates from busy tiles, then the lose state, phone sizes and dark mode.

![screenshot 8](prompt-assets/008.webp)

![screenshot 9](prompt-assets/009.webp)

![screenshot 10](prompt-assets/010.webp)

![screenshot 11](prompt-assets/011.webp)

Much better. Checking the other shapes: dark mode, small phone, landscape phone, tablet, and wide desktop.

![screenshot 12](prompt-assets/012.webp)

![screenshot 13](prompt-assets/013.webp)

![screenshot 14](prompt-assets/014.webp)

![screenshot 15](prompt-assets/015.webp)

![screenshot 16](prompt-assets/016.webp)

![screenshot 17](prompt-assets/017.webp)

![screenshot 18](prompt-assets/018.webp)

![screenshot 19](prompt-assets/019.webp)

![screenshot 20](prompt-assets/020.webp)

Two bugs surfaced: undoing a new game after a win replays the "You made 2048" panel, and on phones the "+4" gain prints over the "Score" label. Fixing both.

![screenshot 21](prompt-assets/021.webp)

![screenshot 22](prompt-assets/022.webp)

![screenshot 23](prompt-assets/023.webp)

![screenshot 24](prompt-assets/024.webp)

![screenshot 25](prompt-assets/025.webp)

![screenshot 26](prompt-assets/026.webp)

Five rapid inputs, five moves. Closing my tab, stopping the server, and clearing scratch files.

The hexagonal 2048 is finished and playable at `/Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-extra/index.html`. It is plain HTML/CSS/JS with no build step or network requests, and it also opens straight from disk by double-clicking.

**The game**
- **Board:** 19 cells, six slide directions, standard 2048 joining rules and scoring. You can keep going past 2048.
- **Controls:**
  - Q W E / A S D form a ring around the board, and the numpad works too.
  - The up and down arrow keys work alone; holding left or right with them gives the diagonals.
  - You can swipe or drag. The tiles lean and the matching arrow lights up before release, so a swipe can be corrected or cancelled.
  - There are six clickable arrows around the board. They dim when that direction is blocked.
- **Look:** each value is its own patterned cement floor tile on a mortar bed, with hand-drawn numerals. Joined tiles turn 60° and land on their own pattern. A side strip shows which tiles you have made so far. It follows the system light or dark setting.
- **Undo and saving:** up to 60 undo steps. Replaying an undone move brings the same new tile. New Game can be undone, so there is no confirmation prompt. Progress is saved in the browser under a key unique to this variant.

**One addition you didn't ask for:** a "New tiles each move: 1 / 2" switch. The default is 1, the classic rule. In simulation, 19 cells with one new tile was much easier than the 4×4 game: a mindless fixed key order reached 1024 or higher in about 69% of games, against 0% on 4×4. Two new tiles per move came closer to classic difficulty. Each setting keeps its own game and best score.

**Testing**
- The rules passed fixed cases plus 400 random games.
- I drove about 1,260 moves through the page's key handler in both settings, with no errors and the tiles on screen always matching the saved game.
- I checked win, lose, keep going, undo, and swipes in all six directions.
- I looked at layouts from 320 px phones to 1920 px desktop, including tablet and landscape phone.
- Not tested: a physical phone (touch was simulated), Safari, Firefox, or the reduced-motion setting.

**Left for you:** `prompt.md`, the `demos.js` entry, the landing-page screenshot and the commit, as instructed. I wrote only inside that directory, did not look at other demos, and closed my browser tab and local server.

**Files:**
- `/Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-extra/index.html`
- `/Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-extra/style.css`
- `/Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-extra/engine.js` (rules)
- `/Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-extra/tiles.js` (tile patterns and numerals)
- `/Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-extra/main.js` (display and input)
