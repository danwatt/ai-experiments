# Prompts

- **Model:** claude-opus-5-6
- **Effort:** high
- **Session(s):** 6316cd3b-b900-4fc9-b79f-de8f2bee9ae3
- **Tokens:** input 32, output 45959, cache read 1806015, cache write 254264
- **Cost (tokscale estimate):** $3.31

## You

I want to make a quick tracker for a game of Phase 10. HTML, CSS, JS.

Prompt for player names, keep track of what phase each player is in - including starting the app for tracking mid-game. At the end of each round, prompt for points to add to their running totals.

Have a place that shows the phases that are currently in play for reference.

This will need to run mobile or on desktop.

Make it look awesome.

Ignore any prior art in this repository.

## Claude

I'll build this as a standalone demo in `games/`, without looking at other demos.

Directory will be `games/phase10-opus-5.6-high`.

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

Core scoring, corrections and mid-game start all work. Now I'm tightening the mid-game rows on phones, then checking a small phone with 8 players and the tie and win screens.

![screenshot 14](prompt-assets/014.webp)

![screenshot 15](prompt-assets/015.webp)

![screenshot 16](prompt-assets/016.webp)

![screenshot 17](prompt-assets/017.webp)

![screenshot 18](prompt-assets/018.webp)

Found a real bug: with 8 players, the screen-reader labels in the rounds table make the whole page scroll sideways. Fixing that, plus the row-reorder animation when a win gets corrected.

![screenshot 19](prompt-assets/019.webp)

![screenshot 20](prompt-assets/020.webp)

Phase 10 tracker done, in [games/phase10-opus-5.6-high/](games/phase10-opus-5.6-high/). Running now at http://localhost:8819/games/phase10-opus-5.6-high/. Played full games through it at phone (down to 320px), tablet and desktop widths, including ties, corrections and reloads. Not tried on a real phone.

**How it plays**
- **Start:** enter 2–8 names. Pick **Mid-game** to set round number plus each player's phase and points.
- **Scoreboard:** ranked by phase, then lowest points. Colored track shows phases completed.
- **Phases in play:** one panel per phase someone is on, with who's on it and an example hand drawn as cards. **Show all 10** gives full list.
- **End of round:** tap **Score round**. For each player choose **Missed it**, **Made it** or **Went out**, then type points or tap cards to add them up (1–9 is 5, 10–12 is 10, Skip is 15, Wild is 25). It flags likely mistakes, such as a missed phase with under 50 points.
- **Winning:** first to finish Phase 10 wins. If several finish same round, lowest total wins.

**Handy at the table**
- Tap any past round to fix it; phases, totals and winner all recalculate.
- **Players** button renames, adds or removes people mid-game.
- Game saves in browser, even a half-scored round, so refresh or locked phone loses nothing.

Two limits:
- Preview only reachable from this Mac. Phone needs it on GitHub Pages.
- Fonts load from Google; offline it falls back to plainer ones.

Separate: caveman plugin's statusline badge isn't set up. Say so if you want it.

Want me to wrap up (`prompt.md`, landing-page screenshot and card) and commit the Phase 10 demo?

## You

Wrap it up

## Claude

![screenshot 21](prompt-assets/021.webp)
