// Level definition. Rooms are small lattices of cube segments whose corners get
// pushed around by a shape function. Tunnels are chains of segments swept along
// a Bezier curve from one room face to another.
//
// Cell reference: [room, i, j, k, side]
// Sides: 0 -x   1 +x   2 -y (floor)   3 +y (ceiling)   4 -z   5 +z

// Doors: normal, secret, exit, or a key colour (blue, yellow, red).
// Every level starts in a room called `bay` with the same footprint, because the
// main menu parks its camera and the holo-tank there.

const ORE = {
  name: 'Ore Works', brief: 'The robots have taken the mine. Find the red key, get through the red door, destroy the reactor, then reach the exit before it blows.',
  keys: ['red'], core: ['reactor', 1, 1, 1], coreHp: 1050, countdown: 50, exitAt: 'the exit in the Hub', seed: 6,
  start: { cell: ['bay', 1, 0, 2], look: [0, 0, -1] },

  rooms: {
    bay: {
      map: 0xb9c4cc, name: 'Launch Bay', pos: [0, 0, 0], n: [3, 1, 3], cell: [14, 16, 16],
      shape: ['octa', 0.35], tex: { wall: 'panel', floor: 'plate', ceil: 'panelDark' },
      lamps: [[1, 0, 0, 3], [1, 0, 2, 3], [0, 0, 1, 0], [2, 0, 1, 1]], lamp: 'white',
      checkpoint: true,
    },
    hub: {
      map: 0xe0a04c, name: 'Hub', pos: [0, 8, -90], n: [3, 2, 3], cell: [20, 16, 20],
      shape: ['octadome', 0.4, 7], tex: { wall: ['panel', 'rock'], floor: 'plate', ceil: 'rock' },
      lamps: [[1, 1, 1, 3], [0, 0, 0, 0], [2, 0, 1, 1], [0, 1, 2, 5], [2, 1, 0, 4]], lamp: 'amber',
      checkpoint: true,
    },
    stores: {
      map: 0xc07a48, name: 'Stores', pos: [-92, 0, -80], n: [2, 1, 2], cell: [18, 14, 18],
      shape: ['cave', 1.2], tex: { wall: 'rust', floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [1, 0, 1, 3]], lamp: 'amber',
    },
    energy: {
      map: 0xffd84a, name: 'Energy Center', pos: [95, -30, -50], n: [2, 2, 2], cell: [18, 14, 18],
      shape: ['octa', 0.3], tex: { wall: 'panelDark', floor: 'energy', ceil: 'panelDark' },
      lamps: [[0, 0, 1, 0], [1, 0, 1, 5], [1, 1, 1, 1]], lamp: 'yellow',
      special: { recharge: (i, j) => j === 0 },
      checkpoint: true, hint: 'Fly low to recharge',
    },
    exit: {
      map: 0x59e06a, name: 'Escape Tunnel', pos: [130, 40, -125], n: [3, 1, 1], cell: [20, 16, 16],
      shape: ['box'], tex: { wall: 'panel', floor: 'hazard', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [1, 0, 0, 3], [2, 0, 0, 1]], lamp: 'green',
    },
    shaft: {
      map: 0x4fc3cc, name: 'Main Shaft', pos: [0, -40, -175], n: [2, 5, 2], cell: [16, 18, 16],
      shape: ['octa', 0.3], tex: { wall: ['rock', 'panel', 'rock', 'panel', 'rock'], floor: 'plate', ceil: 'rock' },
      solid: [[1, 2, 0], [0, 1, 1]],
      lamps: [[0, 4, 0, 3], [1, 2, 1, 1], [0, 2, 0, 4], [1, 0, 0, 4], [0, 1, 0, 0]], lamp: 'teal',
      checkpoint: true,
    },
    lava: {
      map: 0xff5a26, name: 'Red Key Furnace', pos: [-100, -80, -190], n: [4, 2, 4], cell: [20, 18, 20],
      shape: ['cavern', 1.9, 6], tex: { wall: 'basalt', floor: 'lava', ceil: 'basalt' },
      solid: [[2, 0, 1], [2, 1, 1]],
      paint: [[0, 0, 2, 0, 'lava'], [0, 1, 2, 0, 'lava']],
      lamps: [[3, 1, 3, 3], [1, 1, 0, 4]], lamp: 'red', warn: 'Do not touch the lava',
    },
    cavern: {
      map: 0x8793ff, name: 'Crystal Cavern', pos: [95, -85, -150], n: [3, 2, 3], cell: [22, 18, 22],
      shape: ['cavern', 4, 5], tex: { wall: 'crystal', floor: 'crystal', ceil: 'crystal' },
      lamps: [], lamp: 'violet',
    },
    cache: {
      map: 0xd9d9d9, name: 'Hidden Cache', pos: [178, -94, -150], n: [2, 1, 1], cell: [16, 14, 16],
      shape: ['box'], tex: { wall: 'rust', floor: 'plate', ceil: 'panelDark' },
      lamps: [[1, 0, 0, 3]], lamp: 'white', secret: true,
    },
    armory: {
      map: 0xa9b27a, name: 'Armory', pos: [-85, -30, -130], n: [2, 1, 2], cell: [18, 14, 18],
      shape: ['octa', 0.3], tex: { wall: 'tech', floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [1, 0, 1, 3]], lamp: 'white',
    },
    gallery: {
      map: 0xd98d5a, name: 'Long Gallery', pos: [0, -10, -265], n: [2, 2, 4], cell: [20, 16, 20],
      shape: ['dome', 6], tex: { wall: ['rust', 'rock'], floor: 'plate', ceil: 'rock' },
      solid: [[0, 0, 1], [1, 1, 2]],
      lamps: [[0, 1, 3, 3], [1, 1, 1, 3], [0, 0, 2, 0], [1, 0, 0, 4]], lamp: 'amber',
      checkpoint: true,
    },
    hangar: {
      map: 0xa4b4c4, name: 'Robot Hangar', pos: [90, -20, -270], n: [3, 2, 2], cell: [20, 16, 20],
      shape: ['octa', 0.25], tex: { wall: ['hazard', 'panel'], floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 1, 0, 3], [1, 1, 1, 3], [2, 0, 0, 1], [2, 1, 0, 3]], lamp: 'white',
    },
    control: {
      map: 0xe06a5a, name: 'Control Room', pos: [-95, 10, -290], n: [2, 1, 2], cell: [20, 16, 20],
      shape: ['octa', 0.3], tex: { wall: 'tech', floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [1, 0, 1, 3]], lamp: 'red',
      checkpoint: true,
    },
    reactor: {
      map: 0x5fe8ff, name: 'Reactor', pos: [-190, 10, -250], n: [3, 3, 3], cell: [22, 20, 22],
      shape: ['sphere', 0.62], tex: { wall: 'reactor', floor: 'reactor', ceil: 'reactor' },
      lamps: [[1, 2, 1, 3], [1, 0, 1, 2], [0, 1, 1, 0], [1, 1, 0, 4], [1, 1, 2, 5]], lamp: 'teal', warn: 'Destroy the core',
    },
  },

  tunnels: [
    { a: ['bay', 1, 0, 0, 4], b: ['hub', 1, 0, 2, 5], n: 4, w: 13, h: 11, tex: 'panel', lamp: 'white', door: [2, 'normal'] },
    { a: ['hub', 0, 0, 1, 0], b: ['stores', 1, 0, 0, 1], n: 4, w: 12, h: 11, tex: 'rust', lamp: 'amber', door: [2, 'normal'] },
    { a: ['hub', 2, 0, 2, 1], b: ['energy', 0, 1, 0, 0], n: 5, w: 13, h: 12, tex: 'rock', lamp: 'yellow', door: [2, 'normal'], jitter: 1.2 },
    { a: ['hub', 2, 1, 0, 1], b: ['exit', 0, 0, 0, 0], n: 6, w: 14, h: 13, tex: 'panel', lamp: 'green', door: [1, 'exit'], id: 'exit' },
    { a: ['hub', 1, 0, 0, 4], b: ['shaft', 1, 4, 1, 5], n: 3, w: 14, h: 13, tex: 'rock', lamp: 'teal', jitter: 1.4 },
    { a: ['shaft', 0, 0, 0, 0], b: ['lava', 3, 1, 2, 1], n: 4, w: 13, h: 12, tex: 'basalt', lamp: 'red', door: [2, 'normal'], jitter: 1.2 },
    { a: ['shaft', 1, 0, 1, 1], b: ['cavern', 0, 1, 1, 0], n: 3, w: 14, h: 13, tex: 'rock', lamp: 'violet', jitter: 1.5 },
    { a: ['shaft', 0, 2, 1, 0], b: ['armory', 1, 0, 0, 1], n: 5, w: 12, h: 11, tex: 'panelDark', lamp: 'white', door: [3, 'normal'] },
    { a: ['energy', 1, 0, 0, 4], b: ['cavern', 2, 1, 2, 3], n: 7, w: 13, h: 13, tex: 'rock', lamp: 'violet', jitter: 1.8 },
    { a: ['cavern', 2, 0, 1, 1], b: ['cache', 0, 0, 0, 0], n: 3, w: 11, h: 10, tex: 'rust', lamp: 'white', door: [0, 'secret'] },
    { a: ['shaft', 1, 3, 0, 4], b: ['gallery', 1, 0, 3, 5], n: 4, w: 13, h: 12, tex: 'panel', lamp: 'amber', door: [2, 'normal'] },
    { a: ['gallery', 1, 0, 1, 1], b: ['hangar', 0, 1, 0, 0], n: 4, w: 13, h: 12, tex: 'panelDark', lamp: 'white', door: [2, 'normal'] },
    { a: ['hangar', 2, 0, 1, 5], b: ['cavern', 1, 1, 0, 4], n: 7, w: 13, h: 12, tex: 'rock', lamp: 'violet', door: [2, 'normal'], jitter: 1.5 },
    { a: ['gallery', 0, 1, 0, 0], b: ['control', 1, 0, 0, 1], n: 5, w: 12, h: 12, tex: 'tech', lamp: 'red', door: [3, 'normal'] },
    { a: ['control', 0, 0, 1, 0], b: ['reactor', 2, 1, 1, 1], n: 4, w: 14, h: 13, tex: 'panelDark', lamp: 'red', door: [2, 'red'] },
  ],

  // offsets are fractions of a cell from its centre
  items: [
    { type: 'shield', cell: ['stores', 0, 0, 0] },
    { type: 'missile', cell: ['stores', 0, 0, 1] },
    { type: 'energy', cell: ['stores', 1, 0, 1], off: [0.2, -0.2, 0.2] },
    { type: 'scatter', cell: ['armory', 0, 0, 1] },
    { type: 'missile', cell: ['armory', 0, 0, 0] },
    { type: 'shield', cell: ['shaft', 0, 0, 1] },
    { type: 'redkey', cell: ['lava', 0, 0, 0], off: [0, -0.12, 0] },
    { type: 'shield', cell: ['lava', 3, 0, 0], off: [0, 0, 0] },
    { type: 'missile', cell: ['cavern', 0, 0, 2] },
    { type: 'shield', cell: ['cavern', 2, 0, 0] },
    { type: 'plasma', cell: ['cache', 1, 0, 0] },
    { type: 'shield', cell: ['cache', 0, 0, 0], off: [0, 0, 0.2] },
    { type: 'missile', cell: ['hangar', 2, 0, 0] },
    { type: 'shield', cell: ['hangar', 2, 1, 1] },
    { type: 'energy', cell: ['gallery', 0, 0, 3] },
    { type: 'shield', cell: ['control', 0, 0, 0] },
    { type: 'energy', cell: ['control', 1, 0, 1] },
    { type: 'missile', cell: ['control', 0, 0, 1] },
  ],

  enemies: [
    ['drone', 'hub', 0, 0, 0], ['drone', 'hub', 2, 1, 1],
    ['drone', 'stores', 0, 0, 0],
    ['ripper', 'energy', 1, 0, 1],
    ['drone', 'shaft', 0, 3, 1], ['lancer', 'shaft', 1, 0, 0],
    ['drone', 'armory', 0, 0, 0], ['drone', 'armory', 0, 0, 1],
    ['drone', 'lava', 1, 1, 2], ['lancer', 'lava', 0, 1, 0], ['lancer', 'lava', 1, 0, 3], ['ripper', 'lava', 3, 0, 1],
    ['ripper', 'cavern', 1, 0, 1], ['ripper', 'cavern', 2, 0, 0], ['lancer', 'cavern', 2, 1, 2],
    ['drone', 'gallery', 1, 0, 1], ['ripper', 'gallery', 0, 1, 2], ['lancer', 'gallery', 0, 1, 0],
    ['drone', 'hangar', 1, 0, 0], ['drone', 'hangar', 2, 1, 1], ['ripper', 'hangar', 1, 1, 1], ['lancer', 'hangar', 2, 0, 0],
    ['lancer', 'control', 0, 0, 0], ['ripper', 'control', 0, 0, 1],
    ['drone', 'reactor', 0, 1, 0], ['drone', 'reactor', 0, 1, 2],
  ],
  // released during the escape countdown
  ambush: [['ripper', 'control', 1, 0, 0], ['ripper', 'gallery', 1, 0, 1], ['drone', 'gallery', 0, 1, 3], ['drone', 'hub', 1, 1, 1]],

  crystals: 'cavern',
};

const COLD = {
  name: 'Cold Storage', brief: 'A frozen depot around a deep chasm. The blue key opens the turbine wing, the red key is past it, and the reactor sits behind the red door.',
  keys: ['blue', 'red'], core: ['reactor', 1, 1, 1], coreHp: 1250, countdown: 50, exitAt: 'the exit at the top of the Ice Chasm', seed: 22,
  start: { cell: ['bay', 1, 0, 2] },
  rooms: {
    bay: {
      map: 0xb9c4cc, name: 'Launch Bay', pos: [0, 0, 0], n: [3, 1, 3], cell: [14, 16, 16],
      shape: ['octa', 0.35], tex: { wall: 'panel', floor: 'plate', ceil: 'panelDark' },
      lamps: [[1, 0, 0, 3], [1, 0, 2, 3], [0, 0, 1, 0], [2, 0, 1, 1]], lamp: 'white', checkpoint: true,
    },
    chasm: {
      map: 0x8fd4ee, name: 'Ice Chasm', pos: [0, -10, -110], n: [3, 4, 4], cell: [20, 18, 20],
      shape: ['cavern', 2.2, 6], tex: { wall: ['ice', 'ice', 'panel', 'ice'], floor: 'ice', ceil: 'ice' },
      solid: [[1, 0, 1], [1, 1, 1], [0, 1, 3], [2, 1, 0]],
      lamps: [[2, 3, 3, 3], [0, 3, 0, 3], [0, 2, 0, 0], [2, 2, 1, 1], [0, 0, 2, 0], [2, 0, 3, 5]], lamp: 'white', checkpoint: true,
    },
    pump: {
      map: 0x5fa8c4, name: 'Pump Room', pos: [-95, 0, -100], n: [2, 2, 2], cell: [18, 16, 18],
      shape: ['octa', 0.3], tex: { wall: ['hazard', 'panelDark'], floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 1, 1, 3], [1, 0, 1, 5], [0, 1, 0, 0]], lamp: 'teal',
    },
    labs: {
      map: 0xa8c0d0, name: 'Cryo Labs', pos: [-110, -20, -185], n: [2, 1, 3], cell: [18, 14, 18],
      shape: ['octa', 0.3], tex: { wall: 'tech', floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [1, 0, 1, 3], [0, 0, 2, 3]], lamp: 'white', checkpoint: true,
    },
    sump: {
      map: 0x86e03c, name: 'Coolant Sump', pos: [-40, -85, -200], n: [4, 2, 3], cell: [20, 16, 20],
      shape: ['cavern', 1.8, 5], tex: { wall: 'rock', floor: 'acid', ceil: 'rock' },
      solid: [[1, 0, 1], [1, 1, 1]], paint: [[3, 0, 1, 1, 'acid'], [3, 1, 1, 1, 'acid']],
      lamps: [[0, 1, 2, 3], [3, 1, 0, 3]], lamp: 'green', warn: 'Do not touch the coolant',
    },
    energy: {
      map: 0xffd84a, name: 'Energy Center', pos: [95, -40, -120], n: [2, 2, 2], cell: [18, 14, 18],
      shape: ['octa', 0.3], tex: { wall: 'panelDark', floor: 'energy', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 4], [1, 0, 1, 1], [1, 1, 0, 1]], lamp: 'yellow', special: { recharge: (i, j) => j === 0 }, checkpoint: true, hint: 'Fly low to recharge',
    },
    locker: {
      map: 0xa9b27a, name: 'Weapons Locker', pos: [110, -30, -45], n: [2, 1, 2], cell: [16, 14, 16],
      shape: ['octa', 0.3], tex: { wall: 'rust', floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 0, 1, 3], [1, 0, 0, 3]], lamp: 'amber',
    },
    turbine: {
      map: 0x5f8cff, name: 'Turbine Hall', pos: [110, 10, -110], n: [3, 2, 2], cell: [22, 16, 20],
      shape: ['octadome', 0.3, 5], tex: { wall: ['hazard', 'panel'], floor: 'plate', ceil: 'panelDark' },
      solid: [[1, 0, 0]],
      lamps: [[0, 1, 0, 3], [2, 1, 1, 3], [2, 0, 1, 1], [0, 0, 0, 4]], lamp: 'blue', checkpoint: true,
    },
    freezer: {
      map: 0xb7ccff, name: 'Deep Freeze', pos: [215, 20, -140], n: [3, 3, 3], cell: [20, 16, 20],
      shape: ['cavern', 2.6, 5], tex: { wall: 'ice', floor: 'ice', ceil: 'ice' },
      solid: [[1, 1, 1], [1, 0, 1]], lamps: [[1, 2, 2, 3]], lamp: 'white',
    },
    sorting: {
      map: 0xc9a06a, name: 'Sorting Floor', pos: [150, 20, -225], n: [3, 1, 3], cell: [20, 16, 20],
      shape: ['octa', 0.3], tex: { wall: 'rust', floor: 'plate', ceil: 'panelDark' }, solid: [[1, 0, 1]],
      lamps: [[0, 0, 0, 3], [2, 0, 2, 3], [2, 0, 0, 3]], lamp: 'amber',
    },
    control: {
      map: 0xe06a5a, name: 'Control Room', pos: [0, 25, -205], n: [3, 1, 2], cell: [18, 16, 18],
      shape: ['octa', 0.3], tex: { wall: 'tech', floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [2, 0, 1, 3]], lamp: 'red', checkpoint: true,
    },
    reactor: {
      map: 0x5fe8ff, name: 'Reactor', pos: [0, 30, -300], n: [3, 3, 3], cell: [22, 20, 22],
      shape: ['sphere', 0.62], tex: { wall: 'reactor', floor: 'reactor', ceil: 'reactor' },
      lamps: [[1, 2, 1, 3], [1, 0, 1, 2], [0, 1, 1, 0], [1, 1, 0, 4], [2, 1, 1, 1]], lamp: 'blue', warn: 'Destroy the core',
    },
    exit: {
      map: 0x59e06a, name: 'Escape Tunnel', pos: [-90, 60, -75], n: [3, 1, 1], cell: [20, 16, 16],
      shape: ['box'], tex: { wall: 'panel', floor: 'hazard', ceil: 'panelDark' }, lamps: [[0, 0, 0, 0], [1, 0, 0, 3], [2, 0, 0, 3]], lamp: 'green',
    },
    cache: {
      map: 0xd9d9d9, name: 'Hidden Cache', pos: [110, 22, -45], n: [2, 1, 1], cell: [16, 14, 16],
      shape: ['box'], tex: { wall: 'rust', floor: 'plate', ceil: 'panelDark' }, lamps: [[1, 0, 0, 3]], lamp: 'white', secret: true,
    },
  },
  tunnels: [
    { a: ['bay', 1, 0, 0, 4], b: ['chasm', 1, 2, 3, 5], n: 5, w: 13, h: 11, tex: 'panel', lamp: 'white', door: [2, 'normal'] },
    { a: ['chasm', 0, 2, 2, 0], b: ['pump', 1, 1, 0, 1], n: 4, w: 13, h: 12, tex: 'panelDark', lamp: 'teal', door: [2, 'normal'] },
    { a: ['pump', 0, 0, 0, 4], b: ['labs', 1, 0, 2, 5], n: 4, w: 12, h: 11, tex: 'tech', lamp: 'white', door: [2, 'normal'] },
    { a: ['labs', 1, 0, 0, 2], b: ['sump', 0, 1, 1, 0], n: 5, w: 13, h: 12, tex: 'rock', lamp: 'green', door: [2, 'normal'], jitter: 1 },
    { a: ['chasm', 0, 0, 0, 4], b: ['sump', 2, 1, 2, 3], n: 4, w: 13, h: 12, tex: 'ice', lamp: 'green', jitter: 1 },
    { a: ['chasm', 2, 0, 1, 1], b: ['energy', 0, 1, 0, 0], n: 4, w: 13, h: 12, tex: 'panelDark', lamp: 'yellow', door: [2, 'normal'] },
    { a: ['energy', 1, 1, 1, 5], b: ['locker', 0, 0, 0, 4], n: 4, w: 12, h: 11, tex: 'rust', lamp: 'amber', door: [2, 'normal'] },
    { a: ['chasm', 2, 2, 2, 1], b: ['turbine', 0, 0, 1, 0], n: 4, w: 13, h: 12, tex: 'panel', lamp: 'blue', door: [2, 'blue'] },
    { a: ['turbine', 2, 1, 0, 1], b: ['freezer', 0, 1, 1, 0], n: 4, w: 13, h: 12, tex: 'ice', lamp: 'white', door: [2, 'normal'], jitter: 1 },
    { a: ['freezer', 1, 1, 0, 4], b: ['sorting', 2, 0, 1, 1], n: 5, w: 13, h: 12, tex: 'ice', lamp: 'amber', door: [3, 'normal'], jitter: 1 },
    { a: ['chasm', 2, 3, 0, 1], b: ['sorting', 0, 0, 2, 0], n: 8, w: 13, h: 12, tex: 'rust', lamp: 'blue', door: [2, 'blue'] },
    { a: ['chasm', 1, 3, 0, 4], b: ['control', 1, 0, 1, 5], n: 4, w: 13, h: 12, tex: 'tech', lamp: 'red', door: [2, 'red'] },
    { a: ['control', 1, 0, 0, 4], b: ['reactor', 1, 1, 2, 5], n: 4, w: 14, h: 13, tex: 'panelDark', lamp: 'blue', door: [2, 'normal'] },
    { a: ['chasm', 1, 3, 3, 3], b: ['exit', 2, 0, 0, 1], n: 6, w: 14, h: 13, tex: 'panel', lamp: 'green', door: [1, 'exit'], id: 'exit' },
    { a: ['turbine', 1, 1, 1, 5], b: ['cache', 0, 0, 0, 4], n: 3, w: 11, h: 10, tex: 'rust', lamp: 'white', door: [0, 'secret'] },
  ],
  items: [
    { type: 'missile', cell: ['pump', 0, 0, 1] }, { type: 'shield', cell: ['pump', 1, 0, 0] },
    { type: 'scatter', cell: ['labs', 0, 0, 0] }, { type: 'energy', cell: ['labs', 1, 0, 1] }, { type: 'shield', cell: ['labs', 0, 0, 2] },
    { type: 'bluekey', cell: ['sump', 0, 0, 0], off: [0, -0.1, 0] }, { type: 'shield', cell: ['sump', 3, 0, 0] },
    { type: 'plasma', cell: ['locker', 1, 0, 1] }, { type: 'missile', cell: ['locker', 0, 0, 1] }, { type: 'shield', cell: ['locker', 1, 0, 0] },
    { type: 'shield', cell: ['chasm', 2, 0, 2] }, { type: 'missile', cell: ['chasm', 0, 0, 3] },
    { type: 'missile', cell: ['turbine', 2, 0, 0] }, { type: 'energy', cell: ['turbine', 0, 0, 0] },
    { type: 'redkey', cell: ['freezer', 2, 0, 0] }, { type: 'shield', cell: ['freezer', 0, 0, 2] }, { type: 'shield', cell: ['freezer', 2, 2, 2] },
    { type: 'energy', cell: ['sorting', 0, 0, 0] }, { type: 'missile', cell: ['sorting', 2, 0, 0] },
    { type: 'shield', cell: ['control', 0, 0, 0] }, { type: 'shield', cell: ['control', 2, 0, 0] }, { type: 'energy', cell: ['control', 0, 0, 1] },
    { type: 'missile', cell: ['cache', 0, 0, 0] }, { type: 'missile', cell: ['cache', 1, 0, 0], off: [0, 0, 0.2] }, { type: 'shield', cell: ['cache', 1, 0, 0], off: [0.2, 0, -0.2] },
  ],
  enemies: [
    ['drone', 'chasm', 0, 2, 1], ['drone', 'chasm', 2, 2, 1], ['lancer', 'chasm', 1, 0, 0], ['ripper', 'chasm', 1, 0, 3],
    ['bulwark', 'pump', 0, 0, 0], ['drone', 'pump', 0, 1, 1],
    ['drone', 'labs', 0, 0, 1], ['lancer', 'labs', 1, 0, 0],
    ['bulwark', 'sump', 0, 1, 2], ['lancer', 'sump', 3, 1, 0], ['ripper', 'sump', 2, 0, 0], ['drone', 'sump', 2, 1, 1],
    ['ripper', 'energy', 1, 0, 1], ['drone', 'energy', 1, 1, 0], ['ripper', 'locker', 1, 0, 1],
    ['bulwark', 'turbine', 2, 1, 1], ['drone', 'turbine', 1, 1, 0], ['lancer', 'turbine', 2, 0, 0],
    ['lancer', 'freezer', 2, 2, 0], ['ripper', 'freezer', 1, 2, 1], ['bulwark', 'freezer', 2, 1, 2], ['drone', 'freezer', 1, 0, 2],
    ['drone', 'sorting', 0, 0, 0], ['drone', 'sorting', 2, 0, 2], ['bulwark', 'sorting', 0, 0, 1],
    ['bulwark', 'control', 1, 0, 0], ['lancer', 'control', 2, 0, 0],
    ['drone', 'reactor', 0, 1, 0], ['drone', 'reactor', 2, 1, 0], ['ripper', 'reactor', 1, 0, 0],
  ],
  ambush: [['ripper', 'control', 0, 0, 1], ['bulwark', 'chasm', 1, 2, 0], ['drone', 'chasm', 0, 3, 2], ['drone', 'chasm', 2, 3, 2]],
  crystals: 'freezer',
};

const DEEP = {
  name: 'The Overseer', brief: 'The machine that runs the robots is at the bottom. Three keys in order: blue, yellow, red. There is no reactor here. Kill the Overseer and take the exit behind it.',
  keys: ['blue', 'yellow', 'red'], boss: ['overseer', 'arena', 2, 1, 1], countdown: 30, exitAt: 'the exit behind the Overseer', seed: 31,
  start: { cell: ['bay', 1, 0, 2] },
  rooms: {
    bay: {
      map: 0xc9a27c, name: 'Launch Bay', pos: [0, 0, 0], n: [3, 1, 3], cell: [14, 16, 16],
      shape: ['octa', 0.35], tex: { wall: 'rust', floor: 'plate', ceil: 'panelDark' },
      lamps: [[1, 0, 0, 3], [1, 0, 2, 3], [0, 0, 1, 0], [2, 0, 1, 1]], lamp: 'amber', checkpoint: true,
    },
    rotunda: {
      map: 0xd9b36a, name: 'Rotunda', pos: [0, 0, -115], n: [5, 2, 5], cell: [18, 16, 18],
      shape: ['octadome', 0.27, 6], tex: { wall: ['panel', 'panelDark'], floor: 'plate', ceil: 'panelDark' },
      solid: [[2, 0, 2], [2, 1, 2], [0, 0, 0], [4, 0, 4]],
      lamps: [[1, 1, 1, 3], [3, 1, 3, 3], [2, 0, 1, 5], [2, 0, 3, 4], [1, 0, 2, 1], [3, 0, 2, 0]], lamp: 'amber', checkpoint: true,
    },
    smelter: {
      map: 0xff5a26, name: 'Smelter', pos: [-130, -30, -115], n: [4, 2, 3], cell: [20, 16, 20],
      shape: ['cavern', 1.4, 5], tex: { wall: ['basalt', 'rust'], floor: 'lava', ceil: 'basalt' }, solid: [[1, 0, 1], [2, 1, 0]],
      paint: [[2, 0, 0, 4, 'lava']], lamps: [[3, 1, 2, 3], [0, 1, 2, 3]], lamp: 'red', warn: 'Do not touch the lava',
    },
    pit: {
      map: 0xb0663c, name: 'Slag Pit', pos: [-225, -40, -150], n: [2, 3, 2], cell: [20, 16, 20],
      shape: ['cavern', 2.2, 4], tex: { wall: 'basalt', floor: 'rock', ceil: 'basalt' }, lamps: [[0, 0, 1, 0], [1, 1, 0, 4], [0, 2, 0, 3]], lamp: 'amber', checkpoint: true,
    },
    energy: {
      map: 0xffd84a, name: 'Energy Center', pos: [110, -15, -75], n: [2, 2, 2], cell: [18, 14, 18],
      shape: ['octa', 0.3], tex: { wall: 'panelDark', floor: 'energy', ceil: 'panelDark' },
      lamps: [[0, 0, 1, 0], [1, 0, 0, 4], [0, 1, 1, 5]], lamp: 'yellow', special: { recharge: (i, j) => j === 0 }, checkpoint: true, hint: 'Fly low to recharge',
    },
    line: {
      map: 0x5f8cff, name: 'Assembly Line', pos: [150, 20, -145], n: [5, 1, 2], cell: [20, 16, 20],
      shape: ['octa', 0.25], tex: { wall: 'hazard', floor: 'plate', ceil: 'panelDark' }, solid: [[2, 0, 1]],
      lamps: [[0, 0, 0, 3], [2, 0, 0, 3], [4, 0, 1, 3], [3, 0, 1, 5]], lamp: 'blue', checkpoint: true,
    },
    baths: {
      map: 0x86e03c, name: 'Acid Baths', pos: [255, 0, -150], n: [3, 2, 3], cell: [20, 16, 20],
      shape: ['cavern', 1.6, 5], tex: { wall: ['rust', 'panelDark'], floor: 'acid', ceil: 'rust' }, solid: [[1, 0, 1]],
      lamps: [[2, 1, 2, 3], [0, 1, 0, 3], [2, 1, 0, 1]], lamp: 'green', warn: 'Do not touch the acid',
    },
    magazine: {
      map: 0xa9b27a, name: 'Magazine', pos: [200, -10, -70], n: [2, 1, 2], cell: [18, 14, 18],
      shape: ['octa', 0.3], tex: { wall: 'tech', floor: 'plate', ceil: 'panelDark' }, lamps: [[0, 0, 0, 3], [1, 0, 1, 3]], lamp: 'white',
    },
    crypt: {
      map: 0x8793ff, name: 'Catacombs', pos: [-60, -60, -230], n: [3, 2, 3], cell: [22, 18, 22],
      shape: ['cavern', 2.8, 5], tex: { wall: 'crystal', floor: 'crystal', ceil: 'crystal' }, solid: [[1, 0, 1]], lamps: [], lamp: 'violet', checkpoint: true,
    },
    tap: {
      map: 0xff7a3a, name: 'Core Tap', pos: [-160, -70, -230], n: [3, 3, 2], cell: [18, 16, 18],
      shape: ['octa', 0.3], tex: { wall: ['basalt', 'reactor', 'basalt'], floor: 'lava', ceil: 'basalt' }, solid: [[1, 0, 0], [1, 1, 0]],
      paint: [[0, 0, 0, 0, 'lava']], lamps: [[2, 2, 1, 3], [0, 1, 1, 5]], lamp: 'red', warn: 'Do not touch the lava',
    },
    pens: {
      map: 0xa4b4c4, name: 'Holding Pens', pos: [50, -60, -250], n: [3, 2, 2], cell: [20, 16, 20],
      shape: ['octa', 0.25], tex: { wall: ['hazard', 'rust'], floor: 'plate', ceil: 'panelDark' }, lamps: [[0, 1, 1, 3], [2, 1, 0, 3], [2, 0, 1, 1]], lamp: 'white',
    },
    threshold: {
      map: 0xe06a5a, name: 'Threshold', pos: [30, 20, -215], n: [2, 1, 2], cell: [18, 16, 18],
      shape: ['octa', 0.3], tex: { wall: 'reactor', floor: 'plate', ceil: 'panelDark' }, lamps: [[0, 0, 0, 3], [1, 0, 1, 3]], lamp: 'red', checkpoint: true, hint: 'Something large is moving behind the next door',
    },
    arena: {
      map: 0xff4a6a, name: 'Overseer Chamber', pos: [20, 30, -340], n: [5, 3, 5], cell: [22, 20, 22],
      shape: ['octadome', 0.27, 7], tex: { wall: ['reactor', 'panelDark', 'basalt'], floor: 'plate', ceil: 'basalt' },
      solid: [[1, 0, 1], [1, 1, 1], [1, 2, 1], [3, 0, 3], [3, 1, 3], [3, 2, 3], [3, 0, 1], [1, 0, 3]],
      lamps: [[2, 2, 2, 3], [0, 1, 2, 0], [4, 1, 2, 1], [2, 0, 2, 2], [1, 1, 0, 4], [3, 1, 4, 5], [0, 0, 0, 0], [4, 0, 4, 1]], lamp: 'violet', warn: 'Destroy the Overseer',
    },
    exit: {
      map: 0x59e06a, name: 'Escape Tunnel', pos: [20, 40, -480], n: [1, 1, 3], cell: [16, 16, 20],
      shape: ['box'], tex: { wall: 'panel', floor: 'hazard', ceil: 'panelDark' }, lamps: [[0, 0, 0, 4], [0, 0, 1, 3], [0, 0, 2, 3]], lamp: 'green',
    },
    cache: {
      map: 0xd9d9d9, name: 'Hidden Cache', pos: [150, 22, -215], n: [2, 1, 1], cell: [16, 14, 16],
      shape: ['box'], tex: { wall: 'rust', floor: 'plate', ceil: 'panelDark' }, lamps: [[1, 0, 0, 3]], lamp: 'white', secret: true,
    },
  },
  tunnels: [
    { a: ['bay', 1, 0, 0, 4], b: ['rotunda', 2, 0, 4, 5], n: 5, w: 13, h: 11, tex: 'rust', lamp: 'amber', door: [2, 'normal'] },
    { a: ['rotunda', 0, 0, 2, 0], b: ['smelter', 3, 1, 1, 1], n: 4, w: 13, h: 12, tex: 'basalt', lamp: 'red', door: [2, 'normal'], jitter: 1 },
    { a: ['smelter', 0, 1, 0, 0], b: ['pit', 1, 2, 1, 1], n: 4, w: 13, h: 12, tex: 'basalt', lamp: 'amber', door: [2, 'normal'], jitter: 1 },
    { a: ['rotunda', 4, 0, 3, 1], b: ['energy', 0, 1, 0, 0], n: 4, w: 13, h: 12, tex: 'panelDark', lamp: 'yellow', door: [2, 'normal'] },
    { a: ['rotunda', 4, 1, 1, 1], b: ['line', 0, 0, 1, 0], n: 5, w: 13, h: 12, tex: 'panel', lamp: 'blue', door: [2, 'blue'] },
    { a: ['line', 4, 0, 0, 1], b: ['baths', 0, 1, 1, 0], n: 3, w: 13, h: 12, tex: 'rust', lamp: 'green', door: [1, 'normal'] },
    { a: ['baths', 1, 1, 2, 5], b: ['magazine', 1, 0, 0, 1], n: 5, w: 12, h: 11, tex: 'tech', lamp: 'white', door: [3, 'normal'] },
    { a: ['energy', 1, 1, 1, 1], b: ['magazine', 0, 0, 1, 0], n: 5, w: 12, h: 11, tex: 'tech', lamp: 'blue', door: [2, 'blue'] },
    { a: ['rotunda', 1, 0, 0, 4], b: ['crypt', 2, 1, 2, 5], n: 6, w: 13, h: 12, tex: 'rock', lamp: 'yellow', door: [2, 'yellow'], jitter: 1 },
    { a: ['crypt', 0, 0, 1, 0], b: ['tap', 2, 1, 0, 1], n: 4, w: 13, h: 12, tex: 'basalt', lamp: 'red', door: [2, 'normal'], jitter: 1 },
    { a: ['crypt', 2, 0, 0, 1], b: ['pens', 0, 0, 0, 0], n: 4, w: 13, h: 12, tex: 'panelDark', lamp: 'white', door: [2, 'normal'] },
    { a: ['rotunda', 3, 1, 0, 4], b: ['threshold', 0, 0, 1, 5], n: 4, w: 13, h: 12, tex: 'reactor', lamp: 'red', door: [2, 'red'] },
    { a: ['threshold', 0, 0, 0, 4], b: ['arena', 2, 1, 4, 5], n: 5, w: 15, h: 13, tex: 'panelDark', lamp: 'violet', door: [3, 'normal'] },
    { a: ['arena', 2, 1, 0, 4], b: ['exit', 0, 0, 2, 5], n: 5, w: 14, h: 13, tex: 'panel', lamp: 'green', door: [1, 'exit'], id: 'exit' },
    { a: ['line', 2, 0, 0, 4], b: ['cache', 0, 0, 0, 5], n: 3, w: 11, h: 10, tex: 'rust', lamp: 'white', door: [0, 'secret'] },
  ],
  items: [
    { type: 'shield', cell: ['rotunda', 0, 1, 0] }, { type: 'missile', cell: ['rotunda', 4, 1, 4] }, { type: 'scatter', cell: ['rotunda', 2, 0, 1] },
    { type: 'shield', cell: ['smelter', 3, 0, 0] }, { type: 'missile', cell: ['smelter', 0, 0, 2] },
    { type: 'bluekey', cell: ['pit', 0, 0, 0] }, { type: 'shield', cell: ['pit', 1, 0, 1] }, { type: 'missile', cell: ['pit', 0, 1, 1] },
    { type: 'plasma', cell: ['energy', 1, 1, 0] },
    { type: 'energy', cell: ['line', 1, 0, 0] }, { type: 'missile', cell: ['line', 4, 0, 1] },
    { type: 'yellowkey', cell: ['baths', 2, 0, 0], off: [0, -0.1, 0] }, { type: 'shield', cell: ['baths', 0, 0, 2] },
    { type: 'shield', cell: ['magazine', 0, 0, 0] }, { type: 'missile', cell: ['magazine', 1, 0, 1] }, { type: 'missile', cell: ['magazine', 0, 0, 1], off: [0.2, 0, 0.2] }, { type: 'energy', cell: ['magazine', 1, 0, 0] },
    { type: 'shield', cell: ['crypt', 0, 1, 0] }, { type: 'missile', cell: ['crypt', 1, 0, 2] },
    { type: 'redkey', cell: ['tap', 0, 0, 0] }, { type: 'shield', cell: ['tap', 0, 2, 1] },
    { type: 'shield', cell: ['pens', 2, 0, 0] }, { type: 'missile', cell: ['pens', 2, 0, 1] }, { type: 'energy', cell: ['pens', 1, 0, 1] }, { type: 'shield', cell: ['pens', 0, 1, 1] },
    { type: 'shield', cell: ['threshold', 1, 0, 0] }, { type: 'shield', cell: ['threshold', 1, 0, 1] }, { type: 'missile', cell: ['threshold', 0, 0, 1], off: [-0.2, 0, 0] }, { type: 'energy', cell: ['threshold', 0, 0, 0], off: [-0.2, 0, 0] },
    { type: 'shield', cell: ['arena', 0, 0, 2] }, { type: 'shield', cell: ['arena', 4, 0, 2] }, { type: 'missile', cell: ['arena', 4, 0, 0] }, { type: 'missile', cell: ['arena', 0, 0, 4] }, { type: 'energy', cell: ['arena', 2, 0, 0] },
    { type: 'missile', cell: ['cache', 0, 0, 0] }, { type: 'missile', cell: ['cache', 1, 0, 0], off: [0, 0, 0.2] }, { type: 'shield', cell: ['cache', 1, 0, 0], off: [0.2, 0, -0.2] }, { type: 'shield', cell: ['cache', 1, 0, 0], off: [-0.2, 0, -0.2] },
  ],
  enemies: [
    ['drone', 'rotunda', 1, 0, 1], ['drone', 'rotunda', 3, 1, 1], ['phantom', 'rotunda', 2, 1, 0], ['bulwark', 'rotunda', 3, 0, 0],
    ['ripper', 'smelter', 2, 0, 2], ['lancer', 'smelter', 0, 1, 2], ['drone', 'smelter', 2, 1, 2],
    ['phantom', 'pit', 0, 1, 0], ['bulwark', 'pit', 1, 0, 0],
    ['ripper', 'energy', 1, 0, 1], ['lancer', 'energy', 0, 1, 1],
    ['drone', 'line', 1, 0, 1], ['drone', 'line', 3, 0, 0], ['bulwark', 'line', 4, 0, 1], ['phantom', 'line', 2, 0, 0],
    ['lancer', 'baths', 2, 1, 0], ['phantom', 'baths', 0, 0, 0], ['ripper', 'baths', 2, 0, 2],
    ['drone', 'magazine', 0, 0, 0], ['ripper', 'magazine', 1, 0, 1],
    ['phantom', 'crypt', 0, 1, 1], ['phantom', 'crypt', 1, 1, 0], ['ripper', 'crypt', 0, 0, 2], ['lancer', 'crypt', 0, 0, 0],
    ['bulwark', 'tap', 0, 1, 0], ['lancer', 'tap', 0, 2, 0], ['drone', 'tap', 2, 2, 1],
    ['ripper', 'pens', 1, 0, 0], ['ripper', 'pens', 2, 1, 1], ['drone', 'pens', 1, 1, 0], ['drone', 'pens', 2, 1, 0],
    ['bulwark', 'threshold', 0, 0, 0], ['phantom', 'threshold', 1, 0, 0],
  ],
  ambush: [['ripper', 'arena', 0, 1, 0], ['ripper', 'arena', 4, 1, 0]],
  crystals: 'crypt',
};

export const LEVELS = [ORE, COLD, DEEP];
