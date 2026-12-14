# Lanternfall Vale — Ember Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/guo256330-bit/lanternfall-vale-ember-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/guo256330-bit/lanternfall-vale-ember-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game for the [make.fun](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) bounty
**“Make the best turn-based tactics game”** — free round
`best-turn-based-tactics-game-20261213-1600` (opened 2026-12-13 16:00 UTC,
closes 2026-12-14 16:00 UTC / 2026-12-15 00:00 Beijing, $100, 50 places paid).
No entry fee. (The paid 2026-12-14 16:00 UTC round with the same title is NOT entered.)

## How to play

Serve it locally and open it in a desktop browser — no build step, no network requests:

```sh
node serve.ts
# open http://localhost:8080
```

- Click a lantern warden to select it. Blue tiles are where it can move, red-outlined
  enemies are in attack range.
- Click a blue tile to move (once per turn), click an enemy to attack (once per turn).
- Wren the Lanternkeeper can click a hurt ally to heal instead of attacking.
- **End Turn [E]** hands over to the emberkin. **Restart [R]** restarts the map.
  **Esc** deselects, arrow keys move the cursor, **Enter** confirms, **M** toggles sound.
- Forest tiles give +1 defence. Ember tiles burn whoever stands on them (−1 HP at the
  start of their side's turn). Rocks and water block movement.
- Defeat every emberkin to clear a map. There are 3 maps; clearing map 3 wins the campaign.
  If all wardens fall, retry the map.

## The wardens

- **Brin the Warden** — HP 14, move 3, range 1, damage 4 (tough front line)
- **Sable Sparkweaver** — HP 9, move 3, range 3, damage 3 (ranged bolt)
- **Pip Thornbow** — HP 10, move 4, range 4, damage 2 (longest reach)
- **Wren Lanternkeeper** — HP 10, move 3, range 2, damage 2, heal 4

## The emberkin

Cinder Imp, Ash Wolf, Spitfire, Ember Brute, and on map 3, Cinderlord Ashen (HP 16,
damage 5, range 2). Enemy AI moves toward the nearest warden and attacks the weakest
warden in range.

## Files

- `game/` — the playable game, plain static files (`index.html` + `src/*.js`, no libraries)
- `main.ts` — the kit's hand-in program: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of the game's own code (see `shots.json` for the
  `?shot=` scenes: start, mid-battle, combat, map cleared)
- `serve.ts` — tiny local static server for play-testing
- `test/test-game.mjs` — Node simulation tests (no browser needed)

## Hand-in (done by the entrant, NOT done here)

1. Create a public GitHub repo **after** the competition opened (2026-12-13 16:00 UTC),
   push this directory, MIT license included.
2. Create a make.fun account + Solana wallet (payout wallet), pay no entry fee (free round).
3. From the unpacked kit: `node cli/makefun.mjs bundle` for the agent transcripts,
   then `node cli/makefun.mjs submit --competition best-turn-based-tactics-game-20261213-1600
   --repo-url <url> --commit <sha> --title "Lanternfall Vale — Ember Tactics" --bundle <file>
   --keypair <file>` before 2026-12-14 16:00 UTC.
