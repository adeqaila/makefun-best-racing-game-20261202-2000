[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/adeqaila/makefun-best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/adeqaila/makefun-best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# RAINLINE 27 — 8 rivals each with a weakness · 12 corners · 6 weathers · 24 upgrades · 3 race modes

![RAINLINE 27 — deterministic seed 1](https://img.shields.io/badge/seed-1%20%C2%B7%20deterministic-2ea44f)
![RAINLINE 27 — staged from a real race](https://img.shields.io/badge/screenshots-staged%20from%20a%20real%20race-1f6feb)
![RAINLINE 27 — rain win P1 score 660](https://img.shields.io/badge/rain%20win-P1%20%C2%B7%20score%20660%20%C2%B7%20best%200%3A47.500-f59e0b)

Night-rain GT racing on **Meridian Ring**, a 1.9 km harbour street
circuit with 12 named corners. You are **#27**, a teal-and-amber GT
coupe starting P9 against 8 rivals, each with a weakness and a
counter the HUD names: KAIRO-3 brakes early (out-brake him into T5),
MIRA-9 hates the wet (force her wide in the rain), SOLEN-5 fades on
straights (draft, then pass), OKONKWO-8 is slow out of hairpins
(attack on the exit of T7), LIV-2 overheats her tyres (pressure her
into lap 3), BARNES-6 is nervous in traffic (dive inside at T1),
YUKI-4 is weak on cold tyres (pass her before lap 2), ASH-12 drifts
wide (cut inside at T11).

The one number that runs the race is **tyre grip**. It is the same
number in the weather chip, in the GRIP bar, in the pit trade-off
and in the rivals' state lines: RAIN — fresh grip 78%, and it falls
as the tyres wear. The pit call at the end of lap 2 is a numbered
trade: fresh wets (grip 46% → 78%) for 8.0 seconds, while MIRA-9
and LIV-2 stay out and gain those 8 seconds. LIV-2 never pits — her
tyres die on lap 3 (grip 58% by the model: 78% × worn tyres × 0.84)
and the win is decided on the final straight, with nitro.

## The staged race (seed 1, deterministic)

| shot | moment | the race at that instant |
|---|---|---|
| 1-cover | lap 3/3, T12 Quay Bend | P3, LIV-2 +0.3 s / 8 m ahead, 93 km/h, braking zone |
| 2-duel | lap 3/3, back straight | P3, MIRA-9 +1.2 s / 61 m ahead, 177 km/h, drafting |
| 3-pit | lap 2/3, pit box | P2, the trade: grip 46% → 78%, −8.0 s, rejoin ≈ P2 |
| 4-finish | chequered flag | P1, score 660, best lap 0:47.500, 8 overtakes, LIV-2 −40 m |

Every number on screen is the sim's own output at that moment;
`src/shots/director.js` only chooses where to stop the clock. The
same race in the dry (sun set) also wins P1 (score 681, best
0:42.567) — the rain set is the submitted one because its cover is
nose-to-tail at the final corner.

## Play it

Serve the game and open it in a desktop browser — no network at
runtime, plain static files:

```
node serve.ts
# http://localhost:8080
```

Arrow keys / WASD to drive, SPACE for nitro, P to pit (lap 2+),
R to restart. Or watch the race: `?shot=cover|duel|pit|finish`
stages one frozen frame from the real race, `&set=sun` for the dry
set, `&seed=1`.

## How to run

```
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library. Two runs are
byte-identical (screenshots rendered twice from the same seed match
md5; see `candidates.md`).

## Structure

```
game/
  index.html                  the page (1280×480 canvas)
  src/main.js                 live game + staged-shot mode
  src/config.js               track, weathers, rivals, modes, upgrades, radio
  src/random.js               seeded rng (mulberry32)
  src/race/track-curves.js    target speeds, braking zones, grip by sector
  src/race/race-state.js      the race: gaps, positions, pits, score
  src/race/rival-brains-each-with-a-weakness.js
  src/race/pit-tradeoff-grip-vs-time.js
  src/feel/input.js           keyboard + the scripted driving policy
  src/feel/camera-that-shows-the-rival.js
  src/render/render-photo-scene.js   the photo + the whole HUD
  src/shots/director.js       plays the race, freezes the four moments
  assets/bg-rain-*.jpg        night-rain harbour photos (4 facets)
  assets/bg-sun-*.jpg         golden-hour coastal photos (4 facets)
screenshots/                  the 4 staged frames (candidate A wins)
```

## Modes and upgrades

- **SPRINT** — 3 laps, 8 rivals. **ENDURANCE** — 6 laps.
  **TIME ATTACK** — 3 laps alone, beat 0:47.500.
- **24 upgrades** in 4 groups of 6: TYRES, AERO, ENGINE, CHASSIS —
  listed in `src/config.js`, each one a real number the race uses.
- **6 weathers**: DRY 94, RAIN 78, DUSK 88, NIGHT 90, FOG 76,
  STORM 62 (fresh-tyre grip %).
