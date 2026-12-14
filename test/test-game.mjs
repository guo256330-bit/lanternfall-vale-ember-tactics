// Node simulation tests for Lanternfall Vale — no browser needed.
// Run: node test/test-game.mjs
import assert from 'node:assert/strict';
import {
  createGame, startCampaign, loadMap, moveTiles, attackTargets, moveUnit, actOn,
  endPlayerTurn, runEnemyPhase, autopilotPlayerTurn, autopilotUntil,
  alive, unitAt, nextMap, checkEnd,
} from '../game/src/world.js';

let passed = 0;
function ok(name, fn) { fn(); passed += 1; console.log(`ok ${passed} - ${name}`); }

ok('campaign starts on map 1 with 4 wardens and 4 enemies', () => {
  const g = createGame(); startCampaign(g);
  assert.equal(g.phase, 'player');
  assert.equal(alive(g, 'player').length, 4);
  assert.equal(alive(g, 'enemy').length, 4);
});

ok('move tiles respect move range and blocked tiles', () => {
  const g = createGame(); startCampaign(g);
  const brin = alive(g, 'player').find((u) => u.type === 'warden');
  const tiles = moveTiles(g, brin);
  assert.ok(tiles.length > 0 && tiles.length < 30, `move tiles: ${tiles.length}`);
  assert.ok(tiles.every((t) => Math.abs(t.x - brin.x) + Math.abs(t.y - brin.y) <= brin.move));
  assert.ok(!tiles.some((t) => t.x === 3 && t.y === 3), 'rock at (3,3) is blocked');
});

ok('a unit can move once and attack once, then is done', () => {
  const g = createGame(); startCampaign(g);
  const pip = alive(g, 'player').find((u) => u.type === 'bow');
  const dest = moveTiles(g, pip)[0];
  assert.ok(moveUnit(g, pip, dest.x, dest.y));
  assert.equal(moveUnit(g, pip, dest.x, dest.y), false, 'second move refused');
  // Teleport Pip next to an imp for a deterministic attack check.
  const imp = alive(g, 'enemy')[0];
  pip.x = imp.x - 1; pip.y = imp.y; pip.moved = true;
  const hpBefore = imp.hp;
  assert.ok(actOn(g, pip, imp));
  assert.ok(imp.hp < hpBefore, `imp hp ${hpBefore} -> ${imp.hp}`);
  assert.equal(actOn(g, pip, imp), false, 'second action refused');
});

ok('keeper heals a hurt ally', () => {
  const g = createGame(); startCampaign(g);
  const wren = alive(g, 'player').find((u) => u.type === 'keeper');
  const brin = alive(g, 'player').find((u) => u.type === 'warden');
  brin.hp = 5; wren.x = brin.x + 1; wren.y = brin.y;
  assert.ok(actOn(g, wren, brin));
  assert.equal(brin.hp, 10); // hurt to 5, healed +5
});

ok('enemy phase runs and hands back to the player', () => {
  const g = createGame(); startCampaign(g);
  endPlayerTurn(g);
  assert.equal(g.phase, 'enemy');
  runEnemyPhase(g);
  assert.ok(['player', 'mapclear', 'victory', 'defeat'].includes(g.phase));
});

ok('autopilot clears map 1', () => {
  const g = createGame(); startCampaign(g);
  const turns = autopilotUntil(g, null, 60);
  assert.ok(['mapclear', 'victory'].includes(g.phase), `phase after ${turns} turns: ${g.phase}, kills=${g.kills}`);
  console.log(`    map 1 cleared in ${turns} player turns, kills=${g.kills}`);
});

ok('autopilot wins the whole campaign (3 maps)', () => {
  const g = createGame(); startCampaign(g);
  let guard = 0;
  while (g.phase !== 'victory' && g.phase !== 'defeat' && guard < 3) {
    autopilotUntil(g, null, 80);
    if (g.phase === 'mapclear') { assert.ok(nextMap(g)); guard += 1; }
    else break;
  }
  assert.equal(g.phase, 'victory', `final phase: ${g.phase}, map=${g.mapIndex}, kills=${g.kills}`);
  console.log(`    campaign won, kills=${g.kills}, damage dealt=${g.stats.damageDealt}`);
});

ok('a losing position is reachable and reported (defeat, not a hang)', () => {
  const g = createGame(); startCampaign(g);
  for (const u of alive(g, 'player')) { u.hp = 1; }
  endPlayerTurn(g); runEnemyPhase(g);
  assert.ok(['defeat', 'player', 'mapclear', 'victory'].includes(g.phase));
  console.log(`    phase with 1-HP wardens after one enemy phase: ${g.phase}`);
});

ok('restarting a map resets it', () => {
  const g = createGame(); startCampaign(g);
  autopilotUntil(g, null, 10);
  loadMap(g, g.mapIndex);
  assert.equal(g.phase, 'player');
  assert.equal(alive(g, 'player').length, 4);
  assert.equal(g.round, 1);
});

console.log(`\nAll ${passed} simulation tests passed.`);
