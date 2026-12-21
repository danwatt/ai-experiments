# Prompts

- **Model:** claude-opus-5-6
- **Effort:** high
- **Session(s):** 5e77ee7f-f351-4e78-8368-8c01a9701ec1
- **Tokens:** input 48, output 146090, cache read 5159303, cache write 242772
- **Cost (tokscale estimate):** $5.9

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
