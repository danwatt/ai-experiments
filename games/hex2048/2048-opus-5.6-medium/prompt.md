# Prompts

- **Model:** claude-opus-5-6
- **Effort:** medium
- **Session(s):** ab877c64fa2d4fcef
- **Tokens:** input 16, output 18814, cache read 494371, cache write 88888
- **Cost (tokscale estimate):** $0.92

## You

Build me a game of 2048, but on a hexagonal grid. Store this in /Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-medium.

Platform: Runnable as a browser-based game.

Do not look in this repository for prior art, work on this in isolation.

Ground rules: write only inside that directory (create it). Other agents are working in sibling directories; do not read or touch them. Do not edit demos.js, the landing page or .claude/launch.json, do not generate prompt.md, and do not commit. If you use a browser to test, use your own new tab and close it when done; stop any server you start. Do the work yourself, without spawning agents.

## Claude

Test with real input, plus a seeded late-game board.

![screenshot 1](prompt-assets/001.webp)

![screenshot 2](prompt-assets/002.webp)

![screenshot 3](prompt-assets/003.webp)

![screenshot 4](prompt-assets/004.webp)

![screenshot 5](prompt-assets/005.webp)

![screenshot 6](prompt-assets/006.webp)

Page is still loaded; take a screenshot, then continue.

![screenshot 7](prompt-assets/007.webp)

![screenshot 8](prompt-assets/008.webp)

The hexagonal 2048 is built and working in /Users/danwatt/git/ai-experiments/games/2048/2048-opus-5.6-medium. Open `index.html`; it is static, with no build step or dependencies.

**Files**
- `index.html`
- `style.css`
- `hex.js`: the rules, with no DOM code
- `game.js`: drawing, input and saving

**The game**
- **Board:** 19 flat-top hexagons with six slide directions. Standard 2048 merge rules apply: each tile merges at most once per move, and new tiles are 90% 2s and 10% 4s.
- **Controls:**
  - Q W E / A S D match the six directions on screen. The number pad and the up/down arrow keys also work.
  - You can also swipe or drag, which highlights the direction before you let go, or click the arrows around the board.
  - The left and right arrow keys show a hint, because hexagons have no straight left or right.
- **Board options:**
  - 19 cells with one new tile per move (default)
  - 19 cells with two new tiles per move, which is harder
  - 37 cells with three new tiles per move, which is long and easy
  - I chose these after simulating simple bots on seven size and new-tile combinations. On the default board the better bots typically reached 1024 and sometimes 2048.
- **Other features:** 30-step undo (button or Ctrl/Cmd+Z), a "keep going" option after 2048, and a game-over card. Each board option saves its own game and best score. Reduced-motion settings are respected.
- **Look:** the page background shifts from daylight to night as your highest tile grows.

**Testing**
- Rule checks passed in Node: merge order, no double merges, all six directions, and moves that change nothing.
- In the browser I checked keyboard, arrow clicks, mouse drag, undo, the win card, game over, switching boards and restoring a saved game after reload. I looked at it at 1200x800 and 375x667, with no console errors.
- Not tested on a real phone; the swipe check used simulated pointer events. The browser pane was hidden and slowed animations down, so I haven't watched the animation at full speed.

The browser tab is closed and the local server is stopped. I wrote nothing in the repo outside that directory. As instructed, there is no `prompt.md`, `demos.js` entry, landing-page screenshot or commit.
