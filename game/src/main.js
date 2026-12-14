// Lanternfall Vale — boot and the one loop.
// ?seed=N is accepted (maps are fixed, so play is deterministic). ?shot=start|play|combat|victory
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS, PANEL_X } from './config.js';
import {
  createGame, startCampaign, loadMap, nextMap, selected, unitAt, unitById,
  moveUnit, actOn, attackTargets, endPlayerTurn, runEnemyPhase, enemyAct,
  alive, checkEnd, mapOf, finishEnemyPhase,
} from './world.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_CLEAR, SCREEN_WIN, SCREEN_LOSE } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1; // maps are fixed; seed is kept for repeatability
void seed;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame();
window.__game = game; // play-test hook: lets a headless check read the live state
const renderer = createRenderer(canvas);
const audio = createAudio();

let screen = SCREEN_TITLE;
let enemyQueue = [];
let enemyTimer = 0;

function announce(msg) { status.textContent = msg; }
function syncScreen() {
  if (game.phase === 'mapclear') screen = SCREEN_CLEAR;
  else if (game.phase === 'victory') screen = SCREEN_WIN;
  else if (game.phase === 'defeat') screen = SCREEN_LOSE;
  else if (screen !== SCREEN_TITLE) screen = SCREEN_PLAY;
}
function beginEnemyPhase() {
  enemyQueue = alive(game, 'enemy').sort((a, b) => b.speed - a.speed || a.id - b.id);
  enemyTimer = 0.35;
}
function startGame() {
  startCampaign(game);
  screen = SCREEN_PLAY;
  announce(`${mapOf(game).name}. Your turn — click a warden.`);
}

function onBoardClick(tx, ty) {
  if (game.phase !== 'player') return;
  const clicked = unitAt(game, tx, ty);
  const sel = selected(game);
  game.cursor = { x: tx, y: ty };
  if (sel) {
    // Attack / heal a target in range.
    if (clicked && clicked.id !== sel.id && attackTargets(game, sel).some((t) => t.id === clicked.id)) {
      const wasHeal = clicked.kind === 'player';
      if (actOn(game, sel, clicked)) { if (wasHeal) audio.heal(); else audio.attack(); syncScreen(); }
      return;
    }
    // Move to a blue tile.
    if (!clicked && moveUnit(game, sel, tx, ty)) { audio.move(); return; }
    // Clicking another unit selects it; clicking the selected unit deselects.
    if (clicked && clicked.kind === 'player') {
      game.selectedId = clicked.id === sel.id ? null : clicked.id;
      if (game.selectedId) audio.select();
      return;
    }
    if (clicked && clicked.kind === 'enemy') { game.selectedId = null; return; }
    game.selectedId = null;
    return;
  }
  if (clicked && clicked.kind === 'player') { game.selectedId = clicked.id; audio.select(); }
}

function onClick(pos) {
  const { x, y } = pos;
  // Panel buttons.
  const by = BOARD_Y + (ROWS * TILE) - 52;
  if (y >= by && y <= by + 36) {
    if (x >= PANEL_X + 18 && x <= PANEL_X + 168) { doEndTurn(); return; }
    if (x >= PANEL_X + 182 && x <= PANEL_X + 332) { restartMap(); return; }
    if (x >= PANEL_X + 346 && x <= PANEL_X + 456) { audio.toggle(); return; }
  }
  if (screen === SCREEN_TITLE) { startGame(); return; }
  if (screen === SCREEN_CLEAR) { if (nextMap(game)) { screen = SCREEN_PLAY; announce(`${mapOf(game).name}. Your turn.`); } return; }
  if (screen === SCREEN_WIN) { startGame(); return; }
  if (screen === SCREEN_LOSE) { loadMap(game, game.mapIndex); screen = SCREEN_PLAY; announce('Try again. Your turn.'); return; }
  if (x >= BOARD_X && x < BOARD_X + COLS * TILE && y >= BOARD_Y && y < BOARD_Y + ROWS * TILE) {
    onBoardClick(Math.floor((x - BOARD_X) / TILE), Math.floor((y - BOARD_Y) / TILE));
  }
}

function doEndTurn() {
  if (game.phase !== 'player') return;
  if (endPlayerTurn(game)) { beginEnemyPhase(); announce('Enemy turn.'); }
}
function restartMap() {
  if (screen === SCREEN_TITLE) return;
  loadMap(game, game.mapIndex);
  screen = SCREEN_PLAY;
  announce('Map restarted. Your turn.');
}

function onKey(code) {
  if (shot) return;
  if (code === 'Enter' || code === 'Space') {
    if (screen === SCREEN_TITLE) { startGame(); return; }
    if (screen === SCREEN_CLEAR) { if (nextMap(game)) screen = SCREEN_PLAY; return; }
    if (screen === SCREEN_WIN) { startGame(); return; }
    if (screen === SCREEN_LOSE) { loadMap(game, game.mapIndex); screen = SCREEN_PLAY; return; }
    // Enter on the cursor tile acts like a click.
    onBoardClick(game.cursor.x, game.cursor.y);
    return;
  }
  if (code === 'Escape') { game.selectedId = null; return; }
  if (code === 'KeyE') { doEndTurn(); return; }
  if (code === 'KeyR') { restartMap(); return; }
  if (code === 'KeyM') { audio.toggle(); return; }
  const cur = game.cursor;
  if (code === 'ArrowLeft') cur.x = Math.max(0, cur.x - 1);
  if (code === 'ArrowRight') cur.x = Math.min(COLS - 1, cur.x + 1);
  if (code === 'ArrowUp') cur.y = Math.max(0, cur.y - 1);
  if (code === 'ArrowDown') cur.y = Math.min(ROWS - 1, cur.y + 1);
}

function runShot(name) {
  const scene = stageShot(name, game);
  screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(game, screen, { muted: audio.muted });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, onClick, onKey);
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (1280 / rect.width);
    const y = (event.clientY - rect.top) * (720 / rect.height);
    if (x >= BOARD_X && x < BOARD_X + COLS * TILE && y >= BOARD_Y && y < BOARD_Y + ROWS * TILE) {
      game.cursor = { x: Math.floor((x - BOARD_X) / TILE), y: Math.floor((y - BOARD_Y) / TILE) };
    }
  });
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    for (const f of game.floaters) f.life -= dt * 0.7;
    game.floaters = game.floaters.filter((f) => f.life > 0);
    if (game.phase === 'enemy' && screen === SCREEN_PLAY) {
      enemyTimer -= dt;
      if (enemyTimer <= 0) {
        enemyTimer = 0.45;
        // Pop the next living enemy off the queue (never act the same one twice).
        let next = null;
        while (enemyQueue.length > 0 && next === null) {
          const cand = enemyQueue.shift();
          if (cand.alive) next = cand;
        }
        if (next) {
          enemyAct(game, next);
          audio.attack();
          syncScreen();
          if (game.phase === 'defeat') { screen = SCREEN_LOSE; audio.lose(); }
        } else {
          finishEnemyPhase(game);
          syncScreen();
          if (game.phase === 'victory') audio.win();
          else if (game.phase === 'mapclear') audio.win();
          else if (game.phase === 'defeat') { screen = SCREEN_LOSE; audio.lose(); }
        }
      }
    } else if (game.phase === 'mapclear' || game.phase === 'victory' || game.phase === 'defeat') {
      syncScreen();
    }
    renderer.draw(game, screen, { muted: audio.muted });
  }
  announce('Lanternfall Vale. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
