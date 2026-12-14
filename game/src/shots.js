// Screenshot scenes: each one plays the real rules forward from a fresh campaign with a
// deterministic autopilot, so the frame is what a real game looks like and the same seed
// always gives the same frame. Names: start | play | combat | victory.
import { startCampaign, autopilotUntil, autopilotPlayerTurn, selected, alive, unitById } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_CLEAR, SCREEN_WIN } from './render.js';

function selectFirstReady(game) {
  const u = alive(game, 'player').find((p) => !p.moved || !p.acted) || alive(game, 'player')[0];
  if (u) { game.selectedId = u.id; game.cursor = { x: u.x, y: u.y }; }
  return u;
}

export function stageShot(name, game) {
  startCampaign(game);
  if (name === 'start') {
    selectFirstReady(game);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'play') {
    // 1 full round of real play: mid-battle, all foes still standing, a warden selected.
    for (let i = 0; i < 1; i++) {
      if (game.phase !== 'player') break;
      autopilotPlayerTurn(game);
    }
    if (game.phase === 'player') selectFirstReady(game);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'combat') {
    // Play until a warden has just defeated an enemy, then freeze on that moment.
    autopilotUntil(game, (g, killsBefore) => g.kills > killsBefore, 40);
    if (game.phase === 'player') selectFirstReady(game);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'victory') {
    autopilotUntil(game, null, 60);
    if (game.phase === 'mapclear' || game.phase === 'victory') return { screen: game.phase === 'victory' ? SCREEN_WIN : SCREEN_CLEAR };
    // Fallback: if the autopilot did not clear map 1, show the furthest real state.
    if (game.phase === 'player') selectFirstReady(game);
    return { screen: SCREEN_PLAY };
  }
  selectFirstReady(game);
  return { screen: SCREEN_PLAY };
}
