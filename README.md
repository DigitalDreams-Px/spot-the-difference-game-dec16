# Twinlight Harbours — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/DigitalDreams-Px/spot-the-difference-game-dec16/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/DigitalDreams-Px/spot-the-difference-game-dec16/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

Two pictures, nearly twins. Ring every difference hiding between them —
click in either picture — before the clock and your five hearts run out.

## The game

Three hand-painted canvas scenes, 28 differences in all:

1. **Dawn Harbour** — fishing boats, a striped lighthouse, first light (9 differences)
2. **Lantern Night Market** — paper lanterns, fruit stalls, a rooftop cat (9 differences)
3. **The Coral Observatory** — a turtle, a treasure chest, ten quiet changes (10 differences)

Every scene is drawn procedurally with canvas paths; there are no image or
audio files. The twin picture is the same painting with each difference
flipped, so the two panels differ exactly where the game says they do.

- **Finds ring both panels** with a gold ring and tick badge; the big
  "N TO FIND" counter and its pips track what remains.
- **Streaks** earn bonus points; a wrong click costs 50 points, 5 seconds
  and one of five hearts.
- **Hints** (H, −150 points) pulse a dashed ring around a neighbourhood of
  a remaining difference — close, but you still have to look.
- **Magnifier** follows the mouse at 2.1× for close inspection.
- **Keyboard play**: arrow keys steer a crosshair, Tab swaps picture,
  Enter/Space marks, P pauses, M mutes.
- WebAudio synth chimes climb with your streak; no audio files.

## Play it

Serve `game/` with any static file server and open `index.html` in a desktop
browser. It plays fully offline with no network requests.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with the vendored `vendor/makefun-game.ts` library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell
- `game/src/main.js` — game state, HUD, input, screens
- `game/src/paint.js` — procedural painters for the three scenes
- `game/src/scenes.js` — scene catalogue and difference data
- `game/src/sound.js` — WebAudio synth effects
- `screenshots/` — real renders of the game
- `vendor/makefun-game.ts` — make.fun dossier library, unchanged from the kit

MIT licensed — see `LICENSE`.
