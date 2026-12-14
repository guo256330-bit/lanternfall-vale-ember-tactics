// Pure game logic for Lanternfall Vale — no DOM, no canvas, so Node tests can import it.
// A campaign is 3 maps. Each map: player phase (every living warden moves once and acts once),
// then the enemy phase (each emberkin moves and attacks), then the next round. Win a map by
// defeating every enemy; lose it when every warden falls. Win map 3 to win the campaign.
import { COLS, ROWS, MAPS, UNIT_TYPES } from './config.js';

let nextId = 1;

export function tileAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '#';
  return map.tiles[y][x];
}
export function blocked(map, x, y) {
  const t = tileAt(map, x, y);
  return t === 'R' || t === 'W' || t === '#';
}
export function defenceAt(map, x, y) {
  return tileAt(map, x, y) === 'F' ? 1 : 0;
}
export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function makeUnit(type, x, y) {
  const def = UNIT_TYPES[type];
  return {
    id: nextId++, type, name: def.name, short: def.short, glyph: def.glyph,
    color: def.color, kind: def.kind, x, y,
    hp: def.hp, maxHp: def.hp, move: def.move, range: def.range,
    dmg: def.dmg, speed: def.speed, heal: def.heal || 0,
    moved: false, acted: false, alive: true,
  };
}

export function createGame() {
  return {
    mapIndex: 0, round: 1, phase: 'title', // title | player | enemy | mapclear | victory | defeat
    units: [], log: [], floaters: [], kills: 0, turnsPlayed: 0,
    selectedId: null, hover: null, cursor: { x: 4, y: 6 },
    stats: { damageDealt: 0, damageTaken: 0, healed: 0 },
  };
}

export function loadMap(game, index) {
  const map = MAPS[index];
  game.mapIndex = index;
  game.round = 1;
  game.phase = 'player';
  game.units = [];
  game.selectedId = null;
  game.floaters = [];
  game.log = [`${map.name} — ${map.hint}`];
  for (const [type, x, y] of map.players) game.units.push(makeUnit(type, x, y));
  for (const [type, x, y] of map.enemies) game.units.push(makeUnit(type, x, y));
  return map;
}

export function startCampaign(game) {
  game.kills = 0; game.turnsPlayed = 0;
  game.stats = { damageDealt: 0, damageTaken: 0, healed: 0 };
  loadMap(game, 0);
}

export function mapOf(game) { return MAPS[game.mapIndex]; }
export function unitById(game, id) { return game.units.find((u) => u.id === id) || null; }
export function unitAt(game, x, y) {
  return game.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
export function alive(game, kind) { return game.units.filter((u) => u.alive && u.kind === kind); }
export function selected(game) { return game.selectedId === null ? null : unitById(game, game.selectedId); }

export function addLog(game, text) {
  game.log.push(text);
  if (game.log.length > 7) game.log.shift();
}
export function addFloater(game, x, y, text, color) {
  game.floaters.push({ x, y, text, color, life: 1 });
}

// BFS reachable tiles for a unit (cannot pass rocks, water or other units).
export function moveTiles(game, unit) {
  const map = mapOf(game);
  const seen = new Map([ [`${unit.x},${unit.y}`, 0] ]);
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  const out = [];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.d > 0) out.push({ x: cur.x, y: cur.y });
    if (cur.d === unit.move) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (seen.has(key) || blocked(map, nx, ny) || unitAt(game, nx, ny)) continue;
      seen.set(key, cur.d + 1);
      queue.push({ x: nx, y: ny, d: cur.d + 1 });
    }
  }
  return out;
}

// Enemies (or allies for the keeper's heal) inside attack range.
export function attackTargets(game, unit) {
  return game.units.filter((u) => {
    if (!u.alive || u.id === unit.id) return false;
    if (unit.heal && u.kind === 'player') return manhattan(unit, u) <= unit.range && u.hp < u.maxHp;
    if (u.kind === unit.kind) return false;
    return manhattan(unit, u) <= unit.range;
  });
}

export function canMoveTo(game, unit, x, y) {
  return moveTiles(game, unit).some((t) => t.x === x && t.y === y);
}

export function moveUnit(game, unit, x, y) {
  if (game.phase !== 'player' || unit.kind !== 'player' || unit.moved || !unit.alive) return false;
  if (!canMoveTo(game, unit, x, y)) return false;
  unit.x = x; unit.y = y; unit.moved = true;
  addLog(game, `${unit.short} moves to (${x + 1},${y + 1}).`);
  return true;
}

function damage(game, attacker, target, amount) {
  const dealt = Math.max(1, amount - defenceAt(mapOf(game), target.x, target.y));
  target.hp -= dealt;
  addFloater(game, target.x, target.y, `-${dealt}`, '#ff6b6b');
  if (attacker.kind === 'player') game.stats.damageDealt += dealt;
  else game.stats.damageTaken += dealt;
  if (target.hp <= 0) {
    target.hp = 0; target.alive = false;
    game.kills += attacker.kind === 'player' ? 1 : 0;
    addLog(game, `${attacker.short} defeats ${target.short}!`);
    addFloater(game, target.x, target.y, 'DEFEATED', '#f2c94c');
  }
  return dealt;
}

export function actOn(game, unit, target) {
  if (game.phase !== 'player' || unit.kind !== 'player' || unit.acted || !unit.alive || !target.alive) return false;
  if (!attackTargets(game, unit).some((t) => t.id === target.id)) return false;
  unit.acted = true;
  if (unit.heal && target.kind === 'player') {
    const amount = Math.min(unit.heal, target.maxHp - target.hp);
    target.hp += amount;
    game.stats.healed += amount;
    addFloater(game, target.x, target.y, `+${amount}`, '#7be495');
    addLog(game, `${unit.short} heals ${target.short} for ${amount}.`);
  } else {
    const dealt = damage(game, unit, target, unit.dmg);
    addLog(game, `${unit.short} hits ${target.short} for ${dealt}.`);
  }
  checkEnd(game);
  return true;
}

// Ember tiles burn whoever stands on them at the start of their side's turn.
function emberBurn(game, kind) {
  for (const u of alive(game, kind)) {
    if (tileAt(mapOf(game), u.x, u.y) === 'E') {
      u.hp -= 1;
      addFloater(game, u.x, u.y, '-1 ember', '#ff7a3c');
      addLog(game, `${u.short} is burned by ember (-1).`);
      if (u.hp <= 0) { u.hp = 0; u.alive = false; addLog(game, `${u.short} falls to the embers.`); }
    }
  }
}

export function checkEnd(game) {
  if (game.phase === 'victory' || game.phase === 'defeat' || game.phase === 'mapclear') return;
  if (alive(game, 'enemy').length === 0) {
    game.phase = game.mapIndex >= MAPS.length - 1 ? 'victory' : 'mapclear';
    game.selectedId = null;
    addLog(game, game.phase === 'victory' ? 'The vale is saved! Campaign complete.' : `${mapOf(game).name} cleared!`);
  } else if (alive(game, 'player').length === 0) {
    game.phase = 'defeat';
    game.selectedId = null;
    addLog(game, 'All wardens have fallen.');
  }
}

export function nextMap(game) {
  if (game.phase !== 'mapclear') return false;
  loadMap(game, game.mapIndex + 1);
  return true;
}

export function endPlayerTurn(game) {
  if (game.phase !== 'player') return false;
  game.selectedId = null;
  for (const u of alive(game, 'player')) { u.moved = false; u.acted = false; }
  game.phase = 'enemy';
  emberBurn(game, 'enemy');
  checkEnd(game);
  return true;
}

// One enemy's turn: attack the weakest in range, else step toward the nearest warden, then attack.
export function enemyAct(game, enemy) {
  if (!enemy.alive) return;
  const players = alive(game, 'player');
  if (!players.length) return;
  const inRange = players.filter((p) => manhattan(enemy, p) <= enemy.range);
  if (inRange.length) {
    const target = [...inRange].sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
    const dealt = damage(game, enemy, target, enemy.dmg);
    addLog(game, `${enemy.short} hits ${target.short} for ${dealt}.`);
    return;
  }
  // Move: pick the reachable tile (or current tile) closest to the nearest player.
  const tiles = [{ x: enemy.x, y: enemy.y }, ...moveTiles(game, enemy)];
  let best = tiles[0];
  let bestDist = Infinity;
  for (const t of tiles) {
    const d = Math.min(...players.map((p) => Math.abs(p.x - t.x) + Math.abs(p.y - t.y)));
    if (d < bestDist) { bestDist = d; best = t; }
  }
  if (best.x !== enemy.x || best.y !== enemy.y) { enemy.x = best.x; enemy.y = best.y; }
  const after = players.filter((p) => p.alive && manhattan(enemy, p) <= enemy.range);
  if (after.length) {
    const target = [...after].sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
    const dealt = damage(game, enemy, target, enemy.dmg);
    addLog(game, `${enemy.short} hits ${target.short} for ${dealt}.`);
  }
}

export function finishEnemyPhase(game) {
  if (game.phase !== 'enemy') return false;
  game.round += 1;
  game.turnsPlayed += 1;
  game.phase = 'player';
  emberBurn(game, 'player');
  checkEnd(game);
  return true;
}

export function runEnemyPhase(game) {
  if (game.phase !== 'enemy') return false;
  const enemies = alive(game, 'enemy').sort((a, b) => b.speed - a.speed || a.id - b.id);
  for (const e of enemies) {
    if (alive(game, 'player').length === 0) break;
    enemyAct(game, e);
    checkEnd(game);
    if (game.phase === 'defeat') return true;
  }
  if (game.phase === 'enemy') finishEnemyPhase(game);
  return true;
}

// Turn order for the panel: units sorted by speed, current side first.
export function turnOrder(game) {
  const all = [...game.units].sort((a, b) => b.speed - a.speed || a.id - b.id);
  return all;
}

// Autopilot used by screenshots and tests: plays the player side sensibly, then the enemy side.
export function autopilotPlayerTurn(game) {
  if (game.phase !== 'player') return;
  // How many living enemies could reach a tile next turn (move + range): standing where
  // three of them can hit you is worse than standing one tile further back.
  const dangerAt = (x, y) => alive(game, 'enemy').filter(
    (e) => Math.abs(e.x - x) + Math.abs(e.y - y) <= e.move + e.range,
  ).length;
  const moveToward = (unit, targets, preferInRange) => {
    const tiles = [{ x: unit.x, y: unit.y }, ...moveTiles(game, unit)];
    let best = tiles[0]; let bestScore = Infinity;
    for (const t of tiles) {
      const d = Math.min(...targets.map((f) => Math.abs(f.x - t.x) + Math.abs(f.y - t.y)));
      const inRange = preferInRange && targets.some((f) => Math.abs(f.x - t.x) + Math.abs(f.y - t.y) <= unit.range) ? -10 : 0;
      const score = d + inRange + dangerAt(t.x, t.y) * 1.2 - (tileAt(mapOf(game), t.x, t.y) === 'F' ? 0.5 : 0);
      if (score < bestScore) { bestScore = score; best = t; }
    }
    if (best.x !== unit.x || best.y !== unit.y) moveUnit(game, unit, best.x, best.y);
  };
  const players = alive(game, 'player').sort((a, b) => b.speed - a.speed || a.id - b.id);
  for (const u of players) {
    if (!u.alive || game.phase !== 'player') continue;
    // Keeper: heal the most hurt ally in range; otherwise walk toward them first.
    if (u.heal) {
      const hurt = alive(game, 'player').filter((a) => a.hp < a.maxHp * 0.7)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) {
        if (manhattan(u, hurt) <= u.range) { actOn(game, u, hurt); continue; }
        if (!u.moved) moveToward(u, [hurt], false);
        if (manhattan(u, hurt) <= u.range && !u.acted) { actOn(game, u, hurt); continue; }
      }
    }
    let targets = attackTargets(game, u).filter((t) => t.kind === 'enemy');
    if (!targets.length && !u.moved) {
      const foes = alive(game, 'enemy');
      if (foes.length) moveToward(u, foes, true);
      targets = attackTargets(game, u).filter((t) => t.kind === 'enemy');
    }
    if (targets.length) {
      const target = [...targets].sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
      actOn(game, u, target);
    }
  }
  if (game.phase === 'player') endPlayerTurn(game);
  if (game.phase === 'enemy') runEnemyPhase(game);
}

export function autopilotUntil(game, stop, maxTurns = 60) {
  let turns = 0;
  while (turns < maxTurns && game.phase !== 'victory' && game.phase !== 'defeat' && game.phase !== 'mapclear') {
    const before = game.kills;
    autopilotPlayerTurn(game);
    turns += 1;
    if (stop && stop(game, before)) break;
  }
  return turns;
}
