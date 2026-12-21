# Prompts

- **Model:** claude-sonnet-5-6
- **Effort:** medium
- **Session(s):** a3ababd85d909a467
- **Tokens:** input 16, output 14424, cache read 478581, cache write 78829
- **Cost (tokscale estimate):** $0.39

## You

Build me a game of 2048, but on a hexagonal grid. Store this in /Users/danwatt/git/ai-experiments/games/2048/2048-sonnet-5.6-medium.

Platform: Runnable as a browser-based game.

Do not look in this repository for prior art, work on this in isolation.

Ground rules: write only inside that directory (create it). Other agents are working in sibling directories; do not read or touch them. Do not edit demos.js, the landing page or .claude/launch.json, do not generate prompt.md, and do not commit. If you use a browser to test, use your own new tab and close it when done; stop any server you start. Do the work yourself, without spawning agents.

## Claude

![screenshot 1](prompt-assets/001.webp)

![screenshot 2](prompt-assets/002.webp)

![screenshot 3](prompt-assets/003.webp)

![screenshot 4](prompt-assets/004.webp)

Hex 2048 is built and playable in `/Users/danwatt/git/ai-experiments/games/2048/2048-sonnet-5.6-medium/`. Open `index.html` in a browser; there is no build step or dependency. Files: `index.html`, `style.css`, `game.js` (rendering and input), `logic.js` (rules, no DOM).

**What it does**
- Pointy-top hex board with six move directions, in two sizes: Small (19 cells, default) and Large (37 cells).
- Controls: Q/E/A/D/Z/C, left and right arrows, a six-button on-screen pad, and swipe in any of six directions. U undoes.
- Standard 2048 rules: one merge per tile per move, new tiles are 2 (90%) or 4 (10%), a win screen at 2048 with "Keep going", and a game-over screen.
- Undo goes back up to 10 moves. Tiles slide and pop. The game in progress and best score are saved per size in localStorage.

**Testing**
- Node tests passed: cell counts, row building in all six directions, merge cases, and 600 random games checking that moves conserve tile totals and never overlap tiles. The test script is in the session scratchpad, not in the game directory.
- In the browser (served from localhost): keyboard play on desktop, simulated swipes at a 375px phone width with no horizontal overflow, and the win, "Keep going", undo and game-over paths using injected board states. No console messages.
- Not tested: real touch on a device, and opening via `file://`. It uses plain scripts, so `file://` should work.

I did not touch `demos.js`, the landing page or `launch.json`, generate `prompt.md`, or commit. My local server is stopped and my browser tab is closed. I did not look at other code in the repository.
