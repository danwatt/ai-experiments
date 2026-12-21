// Robot stats and briefing text. Order here is the order in the holo-tank.
export const FOES = {
  drone: { name: 'Drone', hp: 40, r: 2.9, speed: 15, score: 200, turn: 3.2, dmg: 7, role: 'Gun platform', text: 'Circles you and fires three-shot bursts. Keep sliding sideways and most of them miss.' },
  lancer: { name: 'Lancer', hp: 34, r: 2.6, speed: 17, score: 350, turn: 2.6, dmg: 17, role: 'Sniper', text: 'Hangs back and charges up before each shot. When you hear the whine, move. It dodges bolts.' },
  ripper: { name: 'Ripper', hp: 58, r: 2.6, speed: 33, score: 300, turn: 4.5, dmg: 11, role: 'Melee', text: 'Rushes in and cuts, backs off, then comes again. Fly backwards while you shoot.' },
  bulwark: { name: 'Bulwark', hp: 95, r: 3.4, speed: 11, score: 500, turn: 1.0, dmg: 11, role: 'Shield wall', text: 'The front plate stops almost everything. It turns slowly, so get above or behind it and hit the orange core.' },
  phantom: { name: 'Phantom', hp: 44, r: 2.6, speed: 26, score: 600, turn: 4.2, dmg: 4, role: 'Stealth', text: 'Cloaks, slips behind you and opens up at close range. Missiles cannot lock on until it shows itself.' },
  overseer: { name: 'Overseer', hp: 2400, r: 6, speed: 15, score: 10000, turn: 1.9, dmg: 18, boss: true, role: 'Boss', text: 'Teleports around its chamber and calls in help. It attacks faster as its hull fails. Use the pillars.' },
};
export const roster = L => [...Object.keys(FOES).filter(k => L.enemies.some(e => e[0] === k)), ...(L.boss ? [L.boss[0]] : [])];
