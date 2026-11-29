# Lullock — the bedtime puzzle that dims you to sleep

[![u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/berkahmuse/lullock-1129-syukuran/rank.svg)](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/berkahmuse/lullock-1129-syukuran/reward.svg)](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

An original, complete, playable web app for desktop Chrome. No install, no
network: every file it loads lives under `game/`.

## How to open it

Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts --port 8135
# then open http://localhost:8135
```

## How a session goes

One slow rotating puzzle: a round patchwork quilt, sewn in twelve soft wedges,
turns under your hand. Three embroidered star patches ride the quilt, and each
one belongs to a glowing thread seam at the rim. Turn the quilt — drag slowly,
or hold ← → — until a star drifts onto its seam while the quilt is barely
moving, and the star settles home with a soft music-box chime. Each settled
star dims the room one step and quiets the lullaby one step; as the light
falls, the night's own faint stars come out. When all three stars are home,
the quilt rests and the session closes on a short breathing cue: a soft
circle swells and fades, in for five, out for seven, three breaths — then
goodnight.

There is no score, no timer, no fail state and no fast action. The whole
point is a calm wind-down for an adult who plays to switch off.

Press **M** (or the ♪ button) to mute. The sound is synthesised live with
WebAudio — an original slow music-box lullaby over a low pad and a soft
night breeze — there are no audio files.

## Files

- `game/index.html` — the page; `game/src/` — one file per job: `config.js`
  (tuning and palette), `random.js` (seeded night), `quilt.js` (the puzzle:
  disc, stars, settling, dimming, breathing), `audio.js` (synthesised
  music-box lullaby, pad and breeze, WebAudio only), `render.js` (canvas
  drawing), `input.js` (pointer drag and keys), `shots.js` (screenshot
  presets), `main.js` (boot, loop, phases).
- `screenshots/` — four real renders of the app: the bright opening, one star
  tucked in, the dimmed night with all three stars home, and the breathing cue.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored
  `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
