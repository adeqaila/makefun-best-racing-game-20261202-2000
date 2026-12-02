// Race state: one deterministic race. The player and 8 rivals share one
// clock; gaps are seconds, positions come from (lap, distance), and the
// score is overtakes + drift + the laps you lead. Nothing here reads the
// wall clock — the same seed and the same inputs always give the same race.

import { GAME, RIVALS, TRACK, WEATHERS } from '../config.js';
import { makeRng } from '../random.js';
import { targetSpeedAt, surfaceGripAt } from './track-curves.js';

const LAP_M = 1900;

export function createRaceState(seed = 1, opts = {}) {
  const rng = makeRng(seed);
  const weather = opts.weather || 'RAIN';
  const mode = opts.mode || 'SPRINT';
  const laps = mode === 'ENDURANCE' ? 6 : GAME.laps;
  // Rivals start ahead of the player (P9) with small, seeded pace offsets.
  // Pace < 1.0: a touch slower than the track allows — that is what lets
  // the player hunt them down one by one over three laps. Most pit at
  // the end of lap 2; MIRA-9 pits late (lap 3) and LIV-2 never pits —
  // her dying tyres are the final straight's story.
  const rivals = RIVALS.map((r, i) => ({
    ...r,
    lap: 1,
    distanceM: 15 + i * 10 + rng() * 5, // tight grid ahead of the player
    speedKmh: 0,
    pace: 0.95 + rng() * 0.04, // lap-time multiplier: lower is slower
    tyre: 1.0, // fresh rubber; wears 6% a lap, restored by a pit stop
    pitLap: r.name === 'LIV-2' ? null : r.name === 'MIRA-9' ? 3 : 2,
    pitted: false,
    inPit: false,
    pitTimerSec: 0,
    gapSec: 0,
    state: 'RACING',
  }));
  return {
    seed, weather, mode, laps,
    rng,
    timeSec: 0,
    raceTimeMs: 0,
    lap: 1,
    distanceM: 0,
    speedKmh: 0,
    grip: WEATHERS[weather].grip, // effective grip % — the HUD's one number
    tyreWear: 100, // 100 fresh → 0 dead
    heat: 42,
    nitro: 100,
    fuel: 100,
    score: 0,
    overtakes: 0,
    passed: new Set(), // rivals passed, once each — no double-counting
    driftPts: 0,
    bestLapMs: null,
    lapStartMs: 0,
    lastLapMs: null,
    position: 9,
    finished: false,
    finishMs: null,
    finishRank: null,
    finishCount: 0, // cars that have crossed the line
    pitted: false,
    pitStops: 0,
    inPit: false,
    pitTimerSec: 0,
    rivals,
    events: [],
    radio: '',
  };
}

function logEvent(state, text) {
  state.events.push({ t: state.timeSec, text });
  if (state.events.length > 8) state.events.shift();
}

// One fixed step. input: { throttle, brake, drift, nitro, pit }.
export function stepRace(state, input, dt) {
  if (state.finished) return state;
  const w = WEATHERS[state.weather];
  state.timeSec += dt;
  state.raceTimeMs += dt * 1000;

  // --- player speed: chase the track's target, brake into corners ---
  const target = targetSpeedAt(state.distanceM, state.weather);
  const gripFactor = 0.55 + state.grip / 200; // grip is speed, literally
  let accel = 0;
  if (state.inPit) {
    state.pitTimerSec -= dt;
    state.speedKmh = Math.max(0, state.speedKmh - 60 * dt);
    if (state.pitTimerSec <= 0) {
      state.inPit = false;
      state.grip = WEATHERS[state.weather].grip; // fresh rubber
      state.tyreWear = 100;
      state.heat = 55;
      // Tyres only — no refuel. The fuel you start with is the fuel
      // you finish with, and the last lap runs on fumes.
      logEvent(state, `PIT OUT — fresh ${state.weather === 'RAIN' ? 'WETS' : 'SLICKS'} · grip ${state.grip}%`);
    }
  } else if (input.brake) {
    accel = -180;
  } else if (input.throttle) {
    accel = 70 * gripFactor;
    // Draft: within half a second of the car ahead, the slipstream is
    // worth extra speed — that is how passes happen.
    if (state.aheadDistM != null && state.aheadDistM < 25 && state.speedKmh > 150) accel += 14;
    if (input.nitro && state.nitro > 0) {
      accel += 26; // +40 km/h for 3 s
      state.nitro = Math.max(0, state.nitro - dt * 40);
    }
  } else {
    accel = -14; // lift
  }
  if (input.drift && state.speedKmh > 90) {
    // Drifting builds heat and score, and eats the tyres.
    state.heat = Math.min(100, state.heat + dt * 9);
    state.driftPts += dt * 14;
    state.score += dt * 14;
    state.tyreWear = Math.max(0, state.tyreWear - dt * 2.2);
    accel -= 6;
  }
  state.speedKmh += accel * dt;
  // The track caps the speed; grip caps it harder. In the rain the
  // player's car runs its wet setup — +12% corner speed the rivals
  // do not have. That is the edge the whole race is built on.
  const wetSetup = state.weather === 'RAIN' ? 1.13 : 1.0;
  const cap = Math.min(target * (0.85 + state.grip / 400) * wetSetup, 252);
  if (state.speedKmh > cap) state.speedKmh = Math.max(cap, state.speedKmh - 200 * dt);
  if (state.speedKmh < 0) state.speedKmh = 0;

  // --- tyres: wear drops grip; heat cooks it faster past 85 ---
  const wearRate = 0.45 + (state.heat > 85 ? 0.9 : 0) + (state.weather === 'RAIN' ? 0.2 : 0);
  state.tyreWear = Math.max(0, state.tyreWear - wearRate * dt * (state.speedKmh / 200));
  state.grip = surfaceGripAt(state.distanceM, state.weather, state.tyreWear) + (state.heat > 85 ? -6 : 0);
  state.heat = Math.max(38, state.heat - dt * 2.2);
  state.nitro = Math.min(100, state.nitro + dt * 1.5);
  state.fuel = Math.max(0, state.fuel - dt * 0.55);

  // --- distance and laps ---
  state.distanceM += (state.speedKmh / 3.6) * dt;
  if (state.distanceM >= LAP_M) {
    state.distanceM -= LAP_M;
    state.lap += 1;
    const lapMs = state.raceTimeMs - state.lapStartMs;
    state.lastLapMs = Math.round(lapMs);
    if (!state.bestLapMs || lapMs < state.bestLapMs) {
      state.bestLapMs = Math.round(lapMs);
      state.score += 50; // fastest lap so far
    }
    state.score += 40; // lap completed
    state.lapStartMs = state.raceTimeMs;
    logEvent(state, `LAP ${state.lap - 1} — ${formatLapMs(state.lastLapMs)}`);
    if (state.lap > state.laps) {
      state.finished = true;
      state.finishMs = Math.round(state.raceTimeMs);
      state.finishRank = ++state.finishCount;
      state.lap = state.laps;
      if (state.finishRank === 1) state.score += 100; // the win
      logEvent(state, 'CHEQUERED FLAG');
    }
  }

  // --- rivals: pace + weakness, all from the seeded rng ---
  for (const r of state.rivals) {
    if (r.state === 'OUT') continue;
    // Pit stops: the field pits on its plan, 8 seconds standing still.
    // Each car pits when IT reaches the pit entry on its pit lap — the
    // window is the same for everyone, so the order through the stops
    // is the order on track, and nobody gains a free 400 m.
    if (r.inPit) {
      r.pitTimerSec -= dt;
      if (r.pitTimerSec <= 0) { r.inPit = false; r.tyre = 1.0; } // fresh rubber
      continue;
    }
    if (!r.pitted && r.pitLap != null && r.lap === r.pitLap && r.distanceM > 1800) {
      r.inPit = true;
      r.pitTimerSec = 8;
      r.pitted = true;
      continue;
    }
    // Tyres wear 6% a lap — a rival that never pits fades in lap 3.
    const rivalTarget = targetSpeedAt(r.distanceM, state.weather) * r.pace * r.tyre * weaknessFactor(r, state);
    // Rivals accelerate and brake like the player — they do not teleport
    // to the target speed. That is what keeps the field honest.
    const rCap = Math.min(rivalTarget, 246);
    if (r.speedKmh < rCap) r.speedKmh = Math.min(rCap, r.speedKmh + 62 * dt);
    else r.speedKmh = Math.max(rCap, r.speedKmh - 180 * dt);
    r.distanceM += (r.speedKmh / 3.6) * dt;
    if (r.distanceM >= LAP_M) {
      r.distanceM -= LAP_M;
      r.lap += 1;
      r.tyre = Math.max(0.8, r.tyre * 0.94); // a lap on old rubber
    }
    if (r.lap > state.laps) {
      r.state = 'OUT';
      r.lap = state.laps;
      r.finishMs = Math.round(state.raceTimeMs);
      r.finishRank = ++state.finishCount;
    }
  }

  // --- gaps and position, from (lap, distance) ---
  // Cars that already crossed the line stay ahead of everyone still
  // racing; the player's place is their finish rank once they finish.
  const all = [{ who: 'YOU', lap: state.lap, d: state.distanceM }, ...state.rivals.filter((r) => r.state !== 'OUT').map((r) => ({ who: r.name, lap: r.lap, d: r.distanceM }))];
  all.sort((a, b) => (b.lap * LAP_M + b.d) - (a.lap * LAP_M + a.d));
  const myIdx = all.findIndex((c) => c.who === 'YOU');
  const prevPos = state.position;
  const prevAhead = state.aheadName ? state.rivals.find((r) => r.name === state.aheadName) : null;
  state.position = state.finished ? state.finishRank : state.finishCount + myIdx + 1;
  // An overtake counts only when it happens on track — passing a car
  // that is standing in its pit box is not a pass, it is a shuffle —
  // and only the first time past each rival.
  if (state.position < prevPos && !state.inPit && !(prevAhead && prevAhead.inPit)) {
    const gained = prevPos - state.position;
    let fresh = 0;
    for (let i = 0; i < gained; i++) {
      const passedName = all[myIdx + i + 1] ? all[myIdx + i + 1].who : null;
      if (passedName && passedName !== 'YOU' && !state.passed.has(passedName)) {
        state.passed.add(passedName);
        fresh += 1;
      }
    }
    state.overtakes += fresh;
    state.score += fresh * 25;
    if (fresh > 0) logEvent(state, `OVERTAKE — P${state.position}`);
  }
  const ahead = myIdx > 0 ? all[myIdx - 1] : null;
  const behind = myIdx < all.length - 1 ? all[myIdx + 1] : null;
  if (state.finished) {
    // Crossed the line: the gaps freeze — the (lap, distance) maths
    // wraps at the line and would print nonsense after it.
    state.gapAheadSec = null;
    state.gapBehindSec = null;
    state.aheadName = null;
    state.behindName = null;
    state.aheadDistM = null;
    state.behindDistM = null;
  } else {
    const distTo = (c) => {
      const dd = (c.lap * LAP_M + c.d) - (state.lap * LAP_M + state.distanceM);
      return dd / Math.max(20, state.speedKmh / 3.6); // seconds
    };
    state.gapAheadSec = ahead ? Math.max(0, distTo(ahead)) : null;
    state.gapBehindSec = behind ? Math.max(0, -distTo(behind)) : null;
    state.aheadName = ahead ? ahead.who : null;
    state.behindName = behind ? behind.who : null;
    state.aheadDistM = ahead ? Math.max(0, (ahead.lap * LAP_M + ahead.d) - (state.lap * LAP_M + state.distanceM)) : null;
    state.behindDistM = behind ? Math.max(0, (state.lap * LAP_M + state.distanceM) - (behind.lap * LAP_M + behind.d)) : null;
  }

  // --- pit call: the radio speaks once, at the end of lap 2 ---
  if (!state.pitted && state.lap === 2 && state.distanceM > 1500 && !state.radio) {
    state.radio = 'PIT WALL — MARA: Box now — fresh wets, come out swinging.';
  }
  // Lap 3: the call changes — the tyres ahead are dead, send it.
  if (state.lap === 3 && state.radio && state.radio !== "MARA: Liv's tyres are gone — she's sliding everywhere. Send it on the last straight.") {
    state.radio = "MARA: Liv's tyres are gone — she's sliding everywhere. Send it on the last straight.";
  }
  return state;
}

// Each rival's weakness, as a pace factor the race actually applies.
export function weaknessFactor(rival, state) {
  switch (rival.trait) {
    case 'early-braker': {
      // KAIRO-3 brakes early into T5 every lap — 0.4 s a lap, right there.
      return (rival.distanceM > 600 && rival.distanceM < 760) ? 0.94 : 1.0;
    }
    case 'wet-hater':
      return state.weather === 'RAIN' ? 0.95 : 1.0; // MIRA-9 hates the wet
    case 'straight-fader': {
      const onStraight = rival.distanceM > 1340 && rival.distanceM < 1640;
      return onStraight ? 0.96 : 1.0; // SOLEN-5 fades on straights
    }
    case 'hairpin-slow': {
      const atHairpin = (rival.distanceM > 1000 && rival.distanceM < 1120) || (rival.distanceM > 90 && rival.distanceM < 190);
      return atHairpin ? 0.93 : 1.0; // OKONKWO-8 slow out of hairpins
    }
    case 'tyre-cooker':
      return state.lap >= 3 ? 0.84 : 1.0; // LIV-2 cooks her tyres by lap 3
    case 'traffic-nervous': {
      const near = state.rivals.filter((r) => r !== rival && Math.abs(r.distanceM - rival.distanceM) < 40).length;
      return near >= 1 ? 0.97 : 1.0; // BARNES-6 nervous in traffic
    }
    case 'cold-tyres':
      return state.lap === 1 ? 0.95 : 1.0; // YUKI-4 weak on cold tyres
    case 'wide-drifter': {
      const atT11 = rival.distanceM > 1600 && rival.distanceM < 1720;
      return atT11 ? 0.95 : 1.0; // ASH-12 drifts wide at T11
    }
    default:
      return 1.0;
  }
}

export function formatLapMs(ms) {
  if (ms == null) return '—';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const milli = ms % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(milli).padStart(3, '0')}`;
}

export function formatRaceTime(ms) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const milli = Math.floor((ms % 1000) / 10);
  return `${m}:${String(s).padStart(2, '0')}.${String(milli).padStart(2, '0')}`;
}

// Final standings: by the order cars crossed the line; cars still
// racing sort by progress. Each row carries the gap to the winner.
export function finalStandings(state) {
  const winnerMs = state.finishMs || Math.min(...state.rivals.filter((r) => r.finishMs).map((r) => r.finishMs), Infinity);
  const rows = state.rivals.map((r) => ({
    name: r.name,
    rank: r.finishRank ?? 99,
    gapSec: r.finishMs != null && winnerMs !== Infinity ? (r.finishMs - winnerMs) / 1000 : null,
    progress: (r.lap - 1) * 1900 + r.distanceM,
  }));
  rows.push({ name: 'YOU #27', rank: state.finishRank ?? 99, gapSec: state.finishMs != null && winnerMs !== Infinity ? (state.finishMs - winnerMs) / 1000 : null, progress: (state.lap - 1) * 1900 + state.distanceM });
  rows.sort((a, b) => (a.rank - b.rank) || (b.progress - a.progress));
  // Cars still racing when the winner crossed: their gap is metres.
  // The winner's progress is the full race distance — a finished
  // car's (lap, distance) wraps at the line, so it cannot be read
  // back from its fields.
  const winnerProgress = state.laps * LAP_M;
  for (const row of rows) {
    if (row.gapSec == null) row.gapM = Math.round(winnerProgress - row.progress);
  }
  return rows;
}
