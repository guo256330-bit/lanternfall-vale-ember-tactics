// Canvas renderer for Lanternfall Vale. Logical size 1280x720, scaled to the window.
import { TILE, COLS, ROWS, BOARD_X, BOARD_Y, BOARD_H, PANEL_X, PANEL_W, W, H, PALETTE, FONT, MAPS } from './config.js';
import { tileAt, moveTiles, attackTargets, selected, turnOrder, alive, mapOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CLEAR = 'mapclear';
export const SCREEN_WIN = 'victory';
export const SCREEN_LOSE = 'defeat';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function tileXY(x, y) { return [BOARD_X + x * TILE, BOARD_Y + y * TILE]; }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(str, x, y, size, color, align = 'left', bold = false) {
    ctx.fillStyle = color; ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawTile(x, y, game) {
    const [px, py] = tileXY(x, y);
    const t = tileAt(mapOf(game), x, y);
    ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.grass : PALETTE.grass2;
    if (t === 'F') ctx.fillStyle = PALETTE.forest;
    if (t === 'R') ctx.fillStyle = PALETTE.rock;
    if (t === 'W') ctx.fillStyle = PALETTE.water;
    if (t === 'E') ctx.fillStyle = PALETTE.emberTile;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.strokeRect(px + 0.5, py + 0.5, TILE, TILE);
    if (t === 'F') {
      ctx.fillStyle = '#1d3d22';
      ctx.beginPath(); ctx.moveTo(px + 31, py + 10); ctx.lineTo(px + 50, py + 44); ctx.lineTo(px + 12, py + 44); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5da85a'; ctx.fillRect(px + 28, py + 44, 6, 10);
    }
    if (t === 'R') {
      ctx.fillStyle = '#6b6780';
      ctx.beginPath(); ctx.moveTo(px + 14, py + 46); ctx.lineTo(px + 22, py + 18); ctx.lineTo(px + 42, py + 14); ctx.lineTo(px + 52, py + 46); ctx.closePath(); ctx.fill();
    }
    if (t === 'W') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px + 10, py + 22); ctx.quadraticCurveTo(px + 31, py + 16, px + 52, py + 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px + 10, py + 40); ctx.quadraticCurveTo(px + 31, py + 34, px + 52, py + 40); ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (t === 'E') {
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath(); ctx.arc(px + 31, py + 31, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(px + 31, py + 31, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.font = `10px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`${x + 1},${y + 1}`, px + 4, py + 3);
  }

  function drawUnit(u, game) {
    const [px, py] = tileXY(u.x, u.y);
    const cx = px + TILE / 2, cy = py + TILE / 2;
    const sel = selected(game);
    if (sel && sel.id === u.id) {
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
      ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4); ctx.lineWidth = 1;
    }
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fillStyle = u.color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = u.kind === 'player' ? PALETTE.playerRing : PALETTE.enemyRing; ctx.stroke(); ctx.lineWidth = 1;
    text(u.glyph, cx, cy + 1, 26, '#1a1426', 'center', true);
    if (!u.moved || !u.acted) { /* fresh unit: small dot above */ }
    if (u.moved && u.acted) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill(); text(u.glyph, cx, cy + 1, 26, '#1a1426', 'center', true); }
    // HP bar
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(px + 8, py + TILE - 11, TILE - 16, 7);
    ctx.fillStyle = u.hp / u.maxHp > 0.5 ? '#7be495' : u.hp / u.maxHp > 0.25 ? '#f2c94c' : '#ff5a4e';
    ctx.fillRect(px + 8, py + TILE - 11, (TILE - 16) * (u.hp / u.maxHp), 7);
    text(`${u.hp}/${u.maxHp}`, cx, py + TILE - 15, 9, '#fff', 'center', true);
  }

  function drawHighlights(game) {
    const sel = selected(game);
    if (!sel || game.phase !== 'player') return;
    if (!sel.moved) {
      ctx.fillStyle = 'rgba(79,195,247,0.35)';
      for (const t of moveTiles(game, sel)) { const [px, py] = tileXY(t.x, t.y); ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4); }
    }
    if (!sel.acted) {
      for (const t of attackTargets(game, sel)) {
        const [px, py] = tileXY(t.x, t.y);
        ctx.strokeStyle = PALETTE.attack; ctx.lineWidth = 3;
        ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6); ctx.lineWidth = 1;
        ctx.fillStyle = 'rgba(255,90,78,0.25)'; ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
      }
    }
    const [sx, sy] = tileXY(sel.x, sel.y);
    text('▶', sx + TILE / 2, sy - 8, 14, PALETTE.gold, 'center', true);
  }

  function drawPanel(game, screen, muted) {
    ctx.fillStyle = PALETTE.panel; roundRect(PANEL_X, BOARD_Y, PANEL_W, BOARD_H, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.line; ctx.stroke();
    let y = BOARD_Y + 24;
    const sel = selected(game);
    text('TURN ORDER', PANEL_X + 18, y, 13, PALETTE.muted, 'left', true); y += 22;
    for (const u of turnOrder(game)) {
      const dead = !u.alive;
      ctx.fillStyle = dead ? 'rgba(255,255,255,0.25)' : u.color;
      ctx.beginPath(); ctx.arc(PANEL_X + 30, y, 9, 0, Math.PI * 2); ctx.fill();
      text(u.glyph, PANEL_X + 30, y + 0.5, 11, '#1a1426', 'center', true);
      const label = `${u.short}  ${u.hp}/${u.maxHp} HP  ·  MV ${u.move}  ·  RG ${u.range}  ·  DMG ${u.dmg}${u.heal ? `  ·  HEAL ${u.heal}` : ''}`;
      text(label, PANEL_X + 46, y, 13, dead ? '#777' : PALETTE.text);
      if (sel && sel.id === u.id) text('◀ SELECTED', PANEL_X + PANEL_W - 18, y, 11, PALETTE.gold, 'right', true);
      if (u.kind === 'player' && u.alive && game.phase === 'player') {
        text(u.moved && u.acted ? 'done' : u.moved ? 'moved' : u.acted ? 'acted' : 'ready', PANEL_X + PANEL_W - 18, y + 15, 10, PALETTE.muted, 'right');
      }
      y += 30;
      if (y > BOARD_Y + 250) break;
    }
    y = BOARD_Y + 268;
    ctx.strokeStyle = PALETTE.line; ctx.beginPath(); ctx.moveTo(PANEL_X + 14, y); ctx.lineTo(PANEL_X + PANEL_W - 14, y); ctx.stroke(); y += 18;
    if (sel) {
      text(`${sel.name} — ${sel.kind === 'player' ? 'Lantern Warden' : 'Emberkin'}`, PANEL_X + 18, y, 14, PALETTE.text, 'left', true); y += 20;
      text(`HP ${sel.hp}/${sel.maxHp}   Move ${sel.move}   Range ${sel.range}   Damage ${sel.dmg}${sel.heal ? `   Heal ${sel.heal}` : ''}`, PANEL_X + 18, y, 12, PALETTE.muted); y += 18;
      text(sel.kind === 'player'
        ? (sel.heal ? 'Click a blue tile to move, a red enemy to attack, or a hurt ally to heal.' : 'Click a blue tile to move, then a red enemy in range to attack.')
        : 'Enemy unit. Defeat all emberkin to clear the map.', PANEL_X + 18, y, 12, PALETTE.muted); y += 22;
    } else {
      text('Click one of your wardens to see its moves and range.', PANEL_X + 18, y, 13, PALETTE.muted); y += 40;
    }
    ctx.strokeStyle = PALETTE.line; ctx.beginPath(); ctx.moveTo(PANEL_X + 14, y); ctx.lineTo(PANEL_X + PANEL_W - 14, y); ctx.stroke(); y += 16;
    text('BATTLE LOG', PANEL_X + 18, y, 12, PALETTE.muted, 'left', true); y += 18;
    for (const line of game.log.slice(-4)) { text(line, PANEL_X + 18, y, 12, PALETTE.text); y += 17; }
    // Buttons (hit areas are also used by main.js)
    const by = BOARD_Y + BOARD_H - 52;
    ctx.fillStyle = '#3a6b3a'; roundRect(PANEL_X + 18, by, 150, 36, 8); ctx.fill();
    text('END TURN  [E]', PANEL_X + 93, by + 19, 14, '#fff', 'center', true);
    ctx.fillStyle = '#4a4258'; roundRect(PANEL_X + 182, by, 150, 36, 8); ctx.fill();
    text('RESTART  [R]', PANEL_X + 257, by + 19, 14, '#fff', 'center', true);
    ctx.fillStyle = '#4a4258'; roundRect(PANEL_X + 346, by, 110, 36, 8); ctx.fill();
    text(muted ? 'SOUND OFF' : 'SOUND ON', PANEL_X + 401, by + 19, 12, '#fff', 'center', true);
    text('Forest +1 defence · Ember tile −1 HP · Click / Arrows + Enter · Esc deselect', PANEL_X + 18, BOARD_Y + BOARD_H - 8, 11, PALETTE.muted);
  }

  function drawOverlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(10,6,20,0.78)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.panel; roundRect(340, 210, 600, 300, 14); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1;
    text(title, 640, 270, 34, accent, 'center', true);
    let y = 320;
    for (const line of lines) { text(line, 640, y, 16, PALETTE.text, 'center'); y += 28; }
    text('Click or press Enter to continue', 640, 470, 13, PALETTE.muted, 'center');
  }

  function draw(game, screen, opts = {}) {
    ctx.fillStyle = PALETTE.backdrop; ctx.fillRect(0, 0, W, H);
    // Top bar
    ctx.fillStyle = PALETTE.topbar; ctx.fillRect(0, 0, W, 56);
    text('🔥 LANTERNFALL VALE', 24, 29, 20, PALETTE.gold, 'left', true);
    const map = MAPS[game.mapIndex];
    text(map.name, 340, 29, 15, PALETTE.text, 'left', true);
    const phaseLabel = game.phase === 'player' ? 'YOUR TURN' : game.phase === 'enemy' ? 'ENEMY TURN…' : game.phase.toUpperCase();
    text(`Round ${game.round}  ·  ${phaseLabel}`, 640, 29, 14, game.phase === 'enemy' ? PALETTE.ember : PALETTE.heal, 'center', true);
    text(`Foes left: ${alive(game, 'enemy').length}   Wardens left: ${alive(game, 'player').length}   Kills: ${game.kills}`, 1256, 29, 13, PALETTE.muted, 'right');
    text(map.hint, 24, 66, 12, PALETTE.muted);
    // Board
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(x, y, game);
    drawHighlights(game);
    // Cursor
    if (game.phase === 'player' && game.cursor) {
      const [px, py] = tileXY(game.cursor.x, game.cursor.y);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2); ctx.lineWidth = 1;
    }
    for (const u of game.units) if (u.alive) drawUnit(u, game);
    // Floaters
    ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of game.floaters) {
      const [px, py] = tileXY(f.x, f.y);
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color; ctx.fillText(f.text, px + TILE / 2, py + 8 - (1 - f.life) * 18);
    }
    ctx.globalAlpha = 1;
    drawPanel(game, screen, opts.muted);
    if (screen === SCREEN_TITLE) {
      drawOverlay('LANTERNFALL VALE', ['A turn-based tactics game.', 'Lead 4 lantern wardens. Defeat every emberkin.', 'Click a warden, move on blue tiles, attack in red.', 'Forest defends. Ember tiles burn.'], PALETTE.gold);
    } else if (screen === SCREEN_CLEAR) {
      drawOverlay('MAP CLEARED!', [`${map.name} is safe.`, `Kills so far: ${game.kills}   ·   Damage dealt: ${game.stats.damageDealt}`, 'The next map is harder.'], PALETTE.heal);
    } else if (screen === SCREEN_WIN) {
      drawOverlay('THE VALE IS SAVED!', [`All 3 maps cleared in ${game.turnsPlayed} rounds.`, `Kills: ${game.kills}   ·   Damage dealt: ${game.stats.damageDealt}   ·   Healed: ${game.stats.healed}`, 'Press R to play again.'], PALETTE.gold);
    } else if (screen === SCREEN_LOSE) {
      drawOverlay('THE LIGHT GOES OUT', ['All wardens have fallen.', 'Press R or click to try this map again.'], PALETTE.ember);
    }
  }

  return { draw, tileXY };
}
