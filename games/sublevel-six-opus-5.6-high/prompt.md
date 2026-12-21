# Prompts

- **Model:** claude-opus-5-6
- **Effort:** high
- **Session(s):** 5e77ee7f-f351-4e78-8368-8c01a9701ec1
- **Tokens:** input 128, output 241762, cache read 13705523, cache write 472949
- **Cost (tokscale estimate):** $11.36

## You

I really enjoyed the game series "Descent" as a kid. Its a 6-degree of freedom, 3d flying/shooter. The maps are constructed out of cubes, of which each side can be deformed, textured, or made to open to another cube.

Can we build something, simpler, a demo, like that in three.js?

Here are some requirements

1. The demo level should be a decent size, taking a few minutes to complete. There should be at least 10 distinct rooms, some of which have doors leading to them
2. There should be a "red key room", that has a floor of lava, that will damage the players ship if touched
3. The reactor should be behind a red key door
4. There should be 3 distinct types of enemies
5. There should be an automap, that will render just the cubes the palyer has traveled into or seen but not yet visited - ie: any cube behind a door will not show up on the map until the door has been opened
6. There should be at least one weapon pickup


Ignore any other prior art in this repository.

## Claude

Engine, level, robots, automap and HUD are written. Next: one bad tunnel cube, then first playtest in browser.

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

![screenshot 15](prompt-assets/015.webp)

![screenshot 16](prompt-assets/016.webp)

![screenshot 17](prompt-assets/017.webp)

Rendering works: portal-culled cubes, baked light, all rooms look right. Now running an autopilot through the whole level to check automap rules, doors, key, reactor and escape.

![screenshot 18](prompt-assets/018.webp)

![screenshot 19](prompt-assets/019.webp)

![screenshot 20](prompt-assets/020.webp)

![screenshot 21](prompt-assets/021.webp)

![screenshot 22](prompt-assets/022.webp)

![screenshot 23](prompt-assets/023.webp)

![screenshot 24](prompt-assets/024.webp)

![screenshot 25](prompt-assets/025.webp)

![screenshot 26](prompt-assets/026.webp)

![screenshot 27](prompt-assets/027.webp)

![screenshot 28](prompt-assets/028.webp)

All checks pass: key, doors, lava, secret, exit. Last look at clean page without debug flag.

![screenshot 29](prompt-assets/029.webp)

Demo built and playable: **Sublevel Six**, in [games/sublevel-six-opus-5.6-high/](index.html). Open now at http://localhost:8818/games/sublevel-six-opus-5.6-high/. Best in real Chrome: built-in pane refuses pointer lock, so mouse aim there is limited.

Built like Descent: 239 deformed cubes joined at faces. Drawing, collision, robot sight and automap all walk cube to cube through open faces.

| You asked | What is there |
| --- | --- |
| Decent size, 10+ rooms, doors | 14 rooms, 12 doors (one hides a secret room). Autopilot rushing through takes about 2:15; my guess for a human is 5–8 minutes |
| Red key room with lava | Lava floor and lavafall. Key hangs low over lava; touching lava burns shield and bounces ship |
| Reactor behind red door | Door stays shut without key. Reactor shoots back. Killing it starts 50-second escape to exit door in Hub |
| 3 enemy types | Drone (strafes, fires bursts), Lancer (keeps distance, charged fast shot, dodges), Ripper (rushes, melee) |
| Automap | Tab. Bright = visited, dim = seen only. Nothing behind door shows until door opens |
| Weapon pickup | Scatter gun in Armory, plasma cannon in secret room. Homing missiles too |

Also has three difficulties, energy recharge room, gamepad support and phone touch controls. Full key list on start screen.

**Tested**
- Autopilot flew whole level with real physics and combat. Won all four final runs on default difficulty, losing at most one of three ships.
- Lava damage, locked red door, sealed exit, secret door and automap door rule each checked.
- About 100 fps in built-in browser.

**Not tested**
- Mouse aim with pointer lock in real Chrome.
- Sound: all synthesized, and I can't hear it.
- Gamepad, and touch on real phone (layout checked at phone size only).
- Difficulty tuned against autopilot, not human. Tell me if too hard or easy.

three.js loads from CDN, so needs internet. Level lives in [js/level.js](js/level.js), easy to edit; run `node test/validate-level.mjs` after changes to catch overlapping cubes or unreachable rooms.

Nothing committed. Say "wrap up" when happy: I'll do `prompt.md`, landing-page screenshot and `demos.js` entry.

## You

wrap up

## Claude

![screenshot 30](prompt-assets/030.webp)

![screenshot 31](prompt-assets/031.webp)

Shot shows all three robots plus key. But bolts wash out to cream, so guns look alike; small color fix before capture.

![screenshot 32](prompt-assets/032.webp)

![screenshot 33](prompt-assets/033.webp)

![screenshot 34](prompt-assets/034.webp)

![screenshot 35](prompt-assets/035.webp)

Bolts now read red, orange, purple, green. Second shot works for card: all three robots, key, plasma.

![screenshot 36](prompt-assets/036.webp)

Wrapped up, nothing committed yet.

- **Landing page:** Sublevel Six card added first under Games & toys in [demos.js](../../demos.js), with new [screenshot](../../screenshots/games/sublevel-six-opus-5.6-high.webp). Checked in browser: card shows and links right.
- **Prompt log:** [prompt.md](prompt.md) has both your prompts, my replies and 35 screenshots (1.8 MB). It records Opus 5.6, high effort, about $5.90. My closing messages from this turn came after it ran, so they aren't in it.
- **One game fix:** taking the screenshot, I saw shots washed out to cream, so all guns looked alike. Each gun and robot now fires its own glowing color. Autopilot still wins the full level after that change.

Still untested: mouse aim in real Chrome, sound by ear, gamepad, real phone.

Commit would cover only the demo folder, `demos.js` and the screenshot. Your uncommitted Bluebonnet, `wildflower-bg.js` and `launch.json` changes stay out.

Want me to commit Sublevel Six to master?

## You

Yes

## Claude

Committed to master as `b22cb73`: "Add Sublevel Six: a 6DOF shooter in a mine of deformed cubes". 50 files: demo folder, one line in `demos.js`, landing-page screenshot.

Your Bluebonnet, `wildflower-bg.js` and `launch.json` changes untouched, still uncommitted. Not pushed; say "push" when you want it live on Pages.

## You

Alright, there appears to be a bug. When I made it to the exit, the ship started to exit automatically (good Descent behavior), but when it go to the end, all I saw was a white screen, no success or end of mission report or anything.

## Claude

Found likely cause: white fade overlay sits above menu and nothing clears it once game state ends. Report was there, hidden underneath. My autopilot only checked "won" state, not what screen showed. Fixing, then checking real end screens.

![screenshot 37](prompt-assets/037.webp)

![screenshot 38](prompt-assets/038.webp)

![screenshot 39](prompt-assets/039.webp)

Fixed. Your mission report was there all along, hidden: escape fades screen to white, and that white layer sat on top of the menu. Game stopped updating the moment you won, so white never cleared.

White now fades out over about a second to show "You got out" with score, time, robots destroyed, mine explored and secret. Menu also sits above the white layer now, so it can't get covered again.

Running out the escape countdown had the same bug. I ran all three endings in the browser and looked at each screen: escape, countdown timeout and losing last ship all show their report. "Fly again" starts clean afterward.

My miss earlier: autopilot only checked that game registered a win, never looked at the final screen.

Do a hard reload (Cmd+Shift+R) before playing, or browser may keep old files. Changes are in [game.js](js/game.js) and [index.html](index.html), not committed.

Want me to commit this fix to master?

## You

yes

## Claude

Committed to master as `0aacc06`: "Sublevel Six: show the mission report after the escape instead of a white screen".

Also refreshed `prompt.md` in same commit, so it now covers your bug report and fix, plus four new screenshots of the end screens.

Your other uncommitted changes untouched. Not pushed: both Sublevel Six commits are local until you say "push".

## You

Lets fill this out a bit more.

Lets have a total of 3 levels, each one adding another enemy type and adding an extra key (l2 has blue,red, l3 has blue, yellow, red). Level 3 will need a boss robot instead of a reactor, and the exit should be located closer to the boss robot.

Also add to the main menu a holo-tank that lets the player see what enemies they will be facing.

## Claude

Code for levels, robots, boss and holo-tank written. Loading it in the browser now to check it runs.

![screenshot 40](prompt-assets/040.webp)

![screenshot 41](prompt-assets/041.webp)

Sharp black rectangle = NaN pixel spreading through bloom. `pow()` of slightly negative values in the new glass/hologram shaders.

![screenshot 42](prompt-assets/042.webp)

Tank works. Hologram blown out to white though. Checking inputs.

![screenshot 43](prompt-assets/043.webp)

![screenshot 44](prompt-assets/044.webp)

Overseer hologram fine; white ball is separate scene object. Identify it.

Uninitialised bolt instances sitting at the origin. Hide unused instances; also adapt autopilot to all levels.

![screenshot 45](prompt-assets/045.webp)

![screenshot 46](prompt-assets/046.webp)

![screenshot 47](prompt-assets/047.webp)

![screenshot 48](prompt-assets/048.webp)

![screenshot 49](prompt-assets/049.webp)

Pane is hidden so animation crawls; I'll skip the reveal for captures. Real issue: additive hologram washes out against lit wall. Adding dark interior to tank.

![screenshot 50](prompt-assets/050.webp)

![screenshot 51](prompt-assets/051.webp)

![screenshot 52](prompt-assets/052.webp)

Tank reads well. Boost saturation, tilt a bit so flat robots show shape. Then autopilot all levels.

Local `L` in the HUD shadows the level variable. Rename; check for other shadowing.

![screenshot 53](prompt-assets/053.webp)

![screenshot 54](prompt-assets/054.webp)

![screenshot 55](prompt-assets/055.webp)

Flow, report and carry-over work. L2 rough for the bot, which ignores flanking and missiles. Teach it both, log damage by robot type, then judge balance.

All three levels winnable on Pilot: L2 3 of 4 runs, L3 4 of 4. L2 slightly harsher than L3, so trim it: weaker Bulwark rockets, one fewer Ripper in Deep Freeze. Then look at rooms.

![screenshot 56](prompt-assets/056.webp)

![screenshot 57](prompt-assets/057.webp)

![screenshot 58](prompt-assets/058.webp)

![screenshot 59](prompt-assets/059.webp)

![screenshot 60](prompt-assets/060.webp)

Level 2 looks good: ice, blue door, coolant, Bulwark with its orange rear core. Now level 3, boss fight, automap.

![screenshot 61](prompt-assets/061.webp)

![screenshot 62](prompt-assets/062.webp)

![screenshot 63](prompt-assets/063.webp)

![screenshot 64](prompt-assets/064.webp)

![screenshot 65](prompt-assets/065.webp)

![screenshot 66](prompt-assets/066.webp)

![screenshot 67](prompt-assets/067.webp)

![screenshot 68](prompt-assets/068.webp)

Holo-tank done well. Fixes: Bulwark's plate looks detached (lengthen arms), and menu shifts between levels as text wraps (reserve space). Then test the live click path.

![screenshot 69](prompt-assets/069.webp)

Layout identical across levels. Real click on Launch for level 3, then pause, automap, main menu, death and retry.

![screenshot 70](prompt-assets/070.webp)

![screenshot 71](prompt-assets/071.webp)

![screenshot 72](prompt-assets/072.webp)

![screenshot 73](prompt-assets/073.webp)

Everything in the live path works. Phone layout, then final autopilot round on final code.

![screenshot 74](prompt-assets/074.webp)

![screenshot 75](prompt-assets/075.webp)

![screenshot 76](prompt-assets/076.webp)

Phone fine. Small tidy: level buttons on one row, darker strip behind difficulty. Final regression on finished code, including level-switch leak check and the automap door rule on new levels.

![screenshot 77](prompt-assets/077.webp)

Sublevel Six now has three levels, a boss fight and a holo-tank on the main menu. A test autopilot finished all three on Pilot difficulty: 4 of 4 runs on level 1, 4 of 4 on level 2 and 3 of 4 on level 3.

| Level | Keys | Robots | Goal |
| --- | --- | --- | --- |
| 1. Ore Works | red | Drone, Lancer, Ripper | reactor |
| 2. Cold Storage | blue, red | adds Bulwark | reactor |
| 3. The Overseer | blue, yellow, red | adds Phantom | Overseer boss |

- **Bulwark:** front plate stops nearly all fire. Turns slowly, so get behind it and hit the orange core.
- **Phantom:** cloaks, slips behind you, attacks at close range. Missiles can't lock on while it's cloaked.
- **Overseer:** teleports, fires several attack patterns and calls in help as its health drops. The exit is in the chamber wall behind it, 9 cubes away versus 39 from the reactor on level 1. You get 30 seconds to escape instead of 50.
- **Holo-tank:** stands in the launch bay beside the menu. Pick a level, then a robot, to see it with stats and a tip. Drag to turn it. New robots are marked "new".
- **Level flow:** guns, missiles and score carry to the next level; shields and ships reset. All levels are open from the menu, and later ones start with better guns. The carry-over and open levels were my choice, easy to change.

Level 2 and 3 also have new looks: ice, and green acid that burns like lava. The automap still shows only what you've seen.

I checked menu, pause, automap and end screens in the browser, plus the menu and boss fight at phone size. Not checked: sound by ear, mouse aim in real Chrome, frame rate on the new levels, or a real phone. The autopilot isn't a person, so your feel for difficulty counts more, especially the boss.

Nothing committed yet. The landing-page card still describes the one-level version; wrapping up would update that, the screenshot and `prompt.md`.

Want me to wrap up and commit Sublevel Six to master?

## You

Wrap up

## Claude

![screenshot 78](prompt-assets/078.webp)

Good, but boss small for a card thumbnail. Retake closer; also lit key chips have smudgy text shadow, fixing that.

![screenshot 79](prompt-assets/079.webp)

Good thumbnail. Screenshot, card, then prompt log.
