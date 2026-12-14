// Lanternfall Vale — Ember Tactics. All tuning, maps and unit definitions in one place.
// Original game: lantern wardens defend a vale against emberkin. No borrowed names, art or music.
export const TILE = 62;
export const COLS = 10;
export const ROWS = 8;
export const BOARD_X = 24;
export const BOARD_Y = 72;
export const BOARD_W = COLS * TILE; // 620
export const BOARD_H = ROWS * TILE; // 496
export const PANEL_X = 668;
export const PANEL_W = 588;
export const W = 1280;
export const H = 720;

export const PALETTE = {
  backdrop: '#14101c', topbar: '#1e1830', panel: '#221c33', panel2: '#2a2340',
  text: '#f2ead8', muted: '#a89ec2', gold: '#f2c94c', ember: '#ff7a3c',
  grass: '#3f6b3a', grass2: '#386132', forest: '#2c5230', rock: '#4a4658',
  water: '#2b5d7a', emberTile: '#6b3418', move: '#4fc3f7', attack: '#ff5a4e',
  player: '#ffd76a', playerRing: '#f2c94c', enemy: '#ff7a3c', enemyRing: '#ff5a4e',
  heal: '#7be495', line: '#3a3252',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'lanternfall-vale.best';

// Unit types: hp, move (tiles), range (Manhattan), damage, speed (turn order), glyph, colour.
export const UNIT_TYPES = {
  warden:   { name: 'Brin the Warden',     short: 'Brin',  hp: 16, move: 3, range: 1, dmg: 4, speed: 5, glyph: 'W', color: '#ffd76a', kind: 'player' },
  weaver:   { name: 'Sable Sparkweaver',  short: 'Sable', hp: 10, move: 3, range: 3, dmg: 4, speed: 7, glyph: 'S', color: '#7cc7ff', kind: 'player' },
  bow:      { name: 'Pip Thornbow',       short: 'Pip',   hp: 10, move: 4, range: 4, dmg: 3, speed: 8, glyph: 'P', color: '#9be27a', kind: 'player' },
  keeper:   { name: 'Wren Lanternkeeper', short: 'Wren',  hp: 10, move: 3, range: 2, dmg: 2, speed: 6, glyph: 'L', color: '#ffb3d9', kind: 'player', heal: 5 },
  imp:      { name: 'Cinder Imp',         short: 'Imp',   hp: 6,  move: 3, range: 1, dmg: 2, speed: 6, glyph: 'i', color: '#ff9a5c', kind: 'enemy' },
  wolf:     { name: 'Ash Wolf',           short: 'Wolf',  hp: 8,  move: 4, range: 1, dmg: 3, speed: 9, glyph: 'w', color: '#c9a0ff', kind: 'enemy' },
  spit:     { name: 'Spitfire',           short: 'Spit',  hp: 7,  move: 2, range: 3, dmg: 2, speed: 5, glyph: 's', color: '#ff6b6b', kind: 'enemy' },
  brute:    { name: 'Ember Brute',        short: 'Brute', hp: 12, move: 2, range: 1, dmg: 3, speed: 4, glyph: 'B', color: '#ff5a4e', kind: 'enemy' },
  lord:     { name: 'Cinderlord Ashen',   short: 'Lord',  hp: 16, move: 2, range: 2, dmg: 4, speed: 7, glyph: 'C', color: '#ff2e63', kind: 'enemy' },
};

// Tile legend: '.' grass, 'F' forest (+1 defence), 'R' rock (blocked), 'W' water (blocked), 'E' ember (1 damage at the start of the side's turn).
export const MAPS = [
  {
    name: 'Map 1 — Meadow Gate', hint: 'Defeat all 4 emberkin.',
    tiles: [
      '..........', '..F....F..', '..........', '...R......',
      '......R...', '..........', '..F....F..', '..........',
    ],
    players: [['warden', 1, 6], ['weaver', 3, 7], ['bow', 5, 6], ['keeper', 7, 7]],
    enemies: [['imp', 2, 1], ['imp', 7, 1], ['wolf', 4, 0], ['spit', 5, 2]],
  },
  {
    name: 'Map 2 — Ashen Ford', hint: 'Cross the ford. Defeat all 5 emberkin.',
    tiles: [
      '..........', '..F..W....', '....WWW...', '...R..W...',
      '......R...', '..E....E..', '..F....F..', '..........',
    ],
    players: [['warden', 1, 6], ['weaver', 3, 7], ['bow', 5, 6], ['keeper', 7, 7]],
    enemies: [['brute', 4, 1], ['wolf', 2, 0], ['wolf', 7, 0], ['imp', 1, 2], ['spit', 5, 1]],
  },
  {
    name: 'Map 3 — Ember Hollow', hint: 'Defeat Cinderlord Ashen and his guard.',
    tiles: [
      '..E....E..', '..F....F..', '..........', '...R..R...',
      '..........', '..F....F..', '..E....E..', '..........',
    ],
    players: [['warden', 1, 6], ['weaver', 3, 7], ['bow', 5, 6], ['keeper', 7, 7]],
    enemies: [['lord', 4, 1], ['brute', 2, 2], ['imp', 3, 0], ['wolf', 6, 0], ['spit', 5, 3]],
  },
];
