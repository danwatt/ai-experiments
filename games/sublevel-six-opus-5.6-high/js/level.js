// Level definition. Rooms are small lattices of cube segments whose corners get
// pushed around by a shape function. Tunnels are chains of segments swept along
// a Bezier curve from one room face to another.
//
// Cell reference: [room, i, j, k, side]
// Sides: 0 -x   1 +x   2 -y (floor)   3 +y (ceiling)   4 -z   5 +z

export const LEVEL = {
  seed: 6,
  start: { cell: ['bay', 1, 0, 2], look: [0, 0, -1] },

  rooms: {
    bay: {
      name: 'Launch Bay', pos: [0, 0, 0], n: [3, 1, 3], cell: [14, 16, 16],
      shape: ['octa', 0.35], tex: { wall: 'panel', floor: 'plate', ceil: 'panelDark' },
      lamps: [[1, 0, 0, 3], [1, 0, 2, 3], [0, 0, 1, 0], [2, 0, 1, 1]], lamp: 'white',
      checkpoint: true,
    },
    hub: {
      name: 'Hub', pos: [0, 8, -90], n: [3, 2, 3], cell: [20, 16, 20],
      shape: ['octadome', 0.4, 7], tex: { wall: ['panel', 'rock'], floor: 'plate', ceil: 'rock' },
      lamps: [[1, 1, 1, 3], [0, 0, 0, 0], [2, 0, 1, 1], [0, 1, 2, 5], [2, 1, 0, 4]], lamp: 'amber',
      checkpoint: true,
    },
    stores: {
      name: 'Stores', pos: [-92, 0, -80], n: [2, 1, 2], cell: [18, 14, 18],
      shape: ['cave', 1.2], tex: { wall: 'rust', floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [1, 0, 1, 3]], lamp: 'amber',
    },
    energy: {
      name: 'Energy Center', pos: [95, -30, -50], n: [2, 2, 2], cell: [18, 14, 18],
      shape: ['octa', 0.3], tex: { wall: 'panelDark', floor: 'energy', ceil: 'panelDark' },
      lamps: [[0, 0, 1, 0], [1, 0, 1, 5], [1, 1, 1, 1]], lamp: 'yellow',
      special: { recharge: (i, j) => j === 0 },
      checkpoint: true,
    },
    exit: {
      name: 'Escape Tunnel', pos: [130, 40, -125], n: [3, 1, 1], cell: [20, 16, 16],
      shape: ['box'], tex: { wall: 'panel', floor: 'hazard', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [1, 0, 0, 3], [2, 0, 0, 1]], lamp: 'green',
    },
    shaft: {
      name: 'Main Shaft', pos: [0, -40, -175], n: [2, 5, 2], cell: [16, 18, 16],
      shape: ['octa', 0.3], tex: { wall: ['rock', 'panel', 'rock', 'panel', 'rock'], floor: 'plate', ceil: 'rock' },
      solid: [[1, 2, 0], [0, 1, 1]],
      lamps: [[0, 4, 0, 3], [1, 2, 1, 1], [0, 2, 0, 4], [1, 0, 0, 4], [0, 1, 0, 0]], lamp: 'teal',
      checkpoint: true,
    },
    lava: {
      name: 'Red Key Furnace', pos: [-100, -80, -190], n: [4, 2, 4], cell: [20, 18, 20],
      shape: ['cavern', 1.9, 6], tex: { wall: 'basalt', floor: 'lava', ceil: 'basalt' },
      solid: [[2, 0, 1], [2, 1, 1]],
      paint: [[0, 0, 2, 0, 'lava'], [0, 1, 2, 0, 'lava']],
      lamps: [[3, 1, 3, 3], [1, 1, 0, 4]], lamp: 'red',
      checkpoint: false,
    },
    cavern: {
      name: 'Crystal Cavern', pos: [95, -85, -150], n: [3, 2, 3], cell: [22, 18, 22],
      shape: ['cavern', 4, 5], tex: { wall: 'crystal', floor: 'crystal', ceil: 'crystal' },
      lamps: [], lamp: 'violet',
    },
    cache: {
      name: 'Hidden Cache', pos: [178, -94, -150], n: [2, 1, 1], cell: [16, 14, 16],
      shape: ['box'], tex: { wall: 'rust', floor: 'plate', ceil: 'panelDark' },
      lamps: [[1, 0, 0, 3]], lamp: 'white', secret: true,
    },
    armory: {
      name: 'Armory', pos: [-85, -30, -130], n: [2, 1, 2], cell: [18, 14, 18],
      shape: ['octa', 0.3], tex: { wall: 'tech', floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [1, 0, 1, 3]], lamp: 'white',
    },
    gallery: {
      name: 'Long Gallery', pos: [0, -10, -265], n: [2, 2, 4], cell: [20, 16, 20],
      shape: ['dome', 6], tex: { wall: ['rust', 'rock'], floor: 'plate', ceil: 'rock' },
      solid: [[0, 0, 1], [1, 1, 2]],
      lamps: [[0, 1, 3, 3], [1, 1, 1, 3], [0, 0, 2, 0], [1, 0, 0, 4]], lamp: 'amber',
      checkpoint: true,
    },
    hangar: {
      name: 'Robot Hangar', pos: [90, -20, -270], n: [3, 2, 2], cell: [20, 16, 20],
      shape: ['octa', 0.25], tex: { wall: ['hazard', 'panel'], floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 1, 0, 3], [1, 1, 1, 3], [2, 0, 0, 1], [2, 1, 0, 3]], lamp: 'white',
    },
    control: {
      name: 'Control Room', pos: [-95, 10, -290], n: [2, 1, 2], cell: [20, 16, 20],
      shape: ['octa', 0.3], tex: { wall: 'tech', floor: 'plate', ceil: 'panelDark' },
      lamps: [[0, 0, 0, 3], [1, 0, 1, 3]], lamp: 'red',
      checkpoint: true,
    },
    reactor: {
      name: 'Reactor', pos: [-190, 10, -250], n: [3, 3, 3], cell: [22, 20, 22],
      shape: ['sphere', 0.62], tex: { wall: 'reactor', floor: 'reactor', ceil: 'reactor' },
      lamps: [[1, 2, 1, 3], [1, 0, 1, 2], [0, 1, 1, 0], [1, 1, 0, 4], [1, 1, 2, 5]], lamp: 'teal',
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
