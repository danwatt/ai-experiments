# Prompts

- **Model:** claude-sonnet-5-6
- **Effort:** high
- **Session(s):** a91f9ef09a38d74fe
- **Tokens:** input 52, output 39461, cache read 2242785, cache write 118242
- **Cost (tokscale estimate):** $0.91

## You

Build me a game of 2048, but on a hexagonal grid. Store this in /Users/danwatt/git/ai-experiments/games/2048/2048-sonnet-5.6-high.

Platform: Runnable as a browser-based game.

Do not look in this repository for prior art, work on this in isolation.

Ground rules: write only inside that directory (create it). Other agents are working in sibling directories; do not read or touch them. Do not edit demos.js, the landing page or .claude/launch.json, do not generate prompt.md, and do not commit. If you use a browser to test, use your own new tab and close it when done; stop any server you start. Do the work yourself, without spawning agents.

## Claude

![screenshot 1](prompt-assets/001.webp)

![screenshot 2](prompt-assets/002.webp)

![screenshot 3](prompt-assets/003.webp)

![screenshot 4](prompt-assets/004.webp)

![screenshot 5](prompt-assets/005.webp)

![screenshot 6](prompt-assets/006.webp)

![screenshot 7](prompt-assets/007.webp)

![screenshot 8](prompt-assets/008.webp)

![screenshot 9](prompt-assets/009.webp)

![screenshot 10](prompt-assets/010.webp)

![screenshot 11](prompt-assets/011.webp)

![screenshot 12](prompt-assets/012.webp)

![screenshot 13](prompt-assets/013.webp)

![screenshot 14](prompt-assets/014.webp)

Hex 2048 is built and playable in `/Users/danwatt/git/ai-experiments/games/2048/2048-sonnet-5.6-high/`. Open `index.html` directly in a browser; there's no build step or dependencies.

**Files**
- `index.html`, `style.css`
- `game.js`: rules only, no DOM
- `app.js`: drawing, animation, input, saving
- `test.js`: 12 rules tests (`node --test test.js`)
- `README.md`

**What it does**
- **Board:** 19 flat-topped hexes (rows of 3-4-5-4-3), moving in six directions. It uses the usual 2048 rules, with one new tile per move.
- **Controls:** Q W E / A S D (laid out like the directions), numpad 7 8 9 / 1 2 3, up/down arrows, swipe or mouse drag, and a six-button pad. A drag lights the matching pad button before you release.
- **Extras:**
  - Up to 3 undos
  - Win panel at 2048 with "Keep going", and a game-over panel
  - Two-click confirm before discarding a game
  - Saved game and best score, under storage keys specific to this variant
  - Light and dark themes, plus a phone-landscape layout

**Design choice:** I considered a 37-cell board option and left it out. In simulation even random moves usually reached 4096 or more on it, with two or more new tiles per move. On the 19-cell board random play typically tops out around 512. A simple fixed-priority strategy typically reaches 1024 and sometimes 2048.

**Testing**
- All 12 tests pass.
- In the browser pane I checked a key move that merged to 2048, a mouse-drag swipe, all six swipe directions with synthetic events, undo, new game and the game-over panel.
- I played one game of 758 moves through the on-screen buttons; the tiles on screen matched the saved state at the end, and no console messages appeared.
- I looked at desktop, phone portrait, phone landscape and dark mode.

**Not verified**
- The slide and pop animations were never watched in motion, because the browser pane was hidden. For the same reason some screenshots missed the fading-in end panel until the animation was forced to finish.
- Nothing was tried on a real touch device.

As instructed, I didn't edit `demos.js`, the landing page or `.claude/launch.json`, didn't generate `prompt.md`, and didn't commit. My browser tab is closed and my local server is stopped.
