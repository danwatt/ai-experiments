# Prompts

- **Model:** claude-sonnet-5-6
- **Effort:** xhigh
- **Session(s):** aa432e7fc572cb50d
- **Tokens:** input 74, output 79132, cache read 4353993, cache write 171180
- **Cost (tokscale estimate):** $1.65

## You

Build me a game of 2048, but on a hexagonal grid. Store this in /Users/danwatt/git/ai-experiments/games/2048/2048-sonnet-5.6-extra.

Platform: Runnable as a browser-based game.

Do not look in this repository for prior art, work on this in isolation.

Ground rules: write only inside that directory (create it). Other agents are working in sibling directories; do not read or touch them. Do not edit demos.js, the landing page or .claude/launch.json, do not generate prompt.md, and do not commit. If you use a browser to test, use your own new tab and close it when done; stop any server you start. Do the work yourself, without spawning agents.

## Claude

The rules pass their tests. Before building the UI, I want to check that the two board sizes are actually playable, using simulated players.

Now the interface: an SVG board, keyboard, swipe and on-screen controls, undo, and a saved game.

Next I'll try it in a real browser. I'm loading the built-in browser guidance first.

![screenshot 1](prompt-assets/001.webp)

![screenshot 2](prompt-assets/002.webp)

![screenshot 3](prompt-assets/003.webp)

![screenshot 4](prompt-assets/004.webp)

![screenshot 5](prompt-assets/005.webp)

![screenshot 6](prompt-assets/006.webp)

![screenshot 7](prompt-assets/007.webp)

Win, keep going, game over, undo after "New game", the arrow diagonals and the animation timing all check out, with no console errors. Now phone sizes.

![screenshot 8](prompt-assets/008.webp)

Portrait looks right, and even five-digit tiles fit. Next are a short phone, a narrow phone, landscape and dark mode.

![screenshot 9](prompt-assets/009.webp)

![screenshot 10](prompt-assets/010.webp)

Two layout problems: at 320px wide the title wraps and pushes the page 18px too tall, and in landscape the arrow pad falls below the fold. I'll fix both.

![screenshot 11](prompt-assets/011.webp)

![screenshot 12](prompt-assets/012.webp)

![screenshot 13](prompt-assets/013.webp)

Landscape does overflow: the score boxes run to 704 px in a 667 px window. I'll let the header wrap and use smaller score boxes in tight layouts, then re-measure with the longest scores.

![screenshot 14](prompt-assets/014.webp)

![screenshot 15](prompt-assets/015.webp)

![screenshot 16](prompt-assets/016.webp)

![screenshot 17](prompt-assets/017.webp)

![screenshot 18](prompt-assets/018.webp)

The pane's file preview didn't run the page's local scripts, so it tells me nothing about opening from disk. I'll check that with the installed Chrome running headless, using a throwaway profile.

From disk, real Chrome renders all 19 cells and the two starting tiles. Now I'll clean up: clear my test save, close my two tabs and stop my server, leaving the other agents' tabs alone.

Hex 2048 is built and playable in `/Users/danwatt/git/ai-experiments/games/2048/2048-sonnet-5.6-extra/`. It is static HTML/CSS/JS with no build step: open `index.html`.

Files:
- `index.html`, `style.css`
- `game.js`: the rules, no DOM
- `ui.js`: drawing, input, saving
- `tests/game.test.js`: run `node --test tests/game.test.js` from that directory

**The game**
- **Board:** 19 hexagons with six move directions. Each move adds one tile (90% a 2, 10% a 4).
- **Features:** score and best score, one-step undo (it also recovers a game after "New game"), a 2048 screen with "Keep going", a game-over screen, saved progress, light and dark themes.
- **Keyboard:** W E A D Z X, the six keys around S, matching the directions. The numpad works too, as do ←/→, with ↑ or ↓ held for diagonals.
- **Mouse and touch:** swipe or drag the board, or use the on-screen arrows. A straight up or down swipe is ignored with a hint, because it falls exactly between two directions.

**Judgment call:** I first added a 37-cell mode, then removed it. In simulation, random input alone reached 4096 in all 20 games on that board, and with two new tiles per move 42 of 50 games reached 8192. On 19 cells, a simple greedy player reached 2048 in 30 of 100 games and random play never did.

**Checked**
- All 14 rules tests pass.
- In the browser: drag swipes, keys, arrow buttons, undo, the 2048 and game-over screens, and 2,500 rapid key presses with the screen matching the game state. No console errors.
- Layout fits without scrolling at 1280×800, 375×812, 375×548, 320×568 and 667×375 (landscape).
- It loads from disk (`file://`) in headless Chrome.

**Not checked**
- No real phone: swipes were tested as mouse drags.
- Safari and Firefox are untested.
- I never watched the animations, because the browser pane was hidden. I only confirmed they are created with the intended timing.
- The "← All demos" link points to `../../../` (the repo root), per the project convention. I didn't open the landing page to test it.

**Ground rules**
- I did not read other demos or sibling directories, edit `demos.js` or `launch.json`, write `prompt.md`, or commit. My only writes outside the directory were a temporary Chrome profile in the scratchpad, which I deleted.
- My two browser tabs are closed and my server is stopped.
- The browser pane is shared between the runs. When I first opened my page, the tool reported that `tab-1` had "moved from" `127.0.0.1:8765`, which was not my server. Another run may have been using that tab ID, so check there if one reports odd browser results.
