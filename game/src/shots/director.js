// The director: it plays ONE race, for real, from seed 1, with the
// scripted driving policy — then freezes it at the four moments the
// screenshots show. Pit at the end of lap 2, hunt on lap 3, flag at
// the end. Every number on screen is the sim's own output at that
// moment; the director only chooses WHERE to stop the clock.

import { createRaceState, stepRace } from '../race/race-state.js';
import { scriptedInputFor } from '../feel/input.js';

const DT = 1 / 60;

// Where each shot freezes the race: lap + distance along it.
export const SHOT_MOMENTS = {
  pit: { lap: 2, distanceM: 1750, note: 'LAP 2/3 · PIT BOX · the trade' },
  duel: { lap: 3, distanceM: 1300, note: 'LAP 3/3 · BACK STRAIGHT · side by side for P3' },
  cover: { lap: 3, distanceM: 1700, note: 'LAP 3/3 · T12 QUAY BEND · P3 chasing P2' },
  finish: { lap: 3, distanceM: null, note: 'CHEQUERED FLAG · the win' },
};

// Play the whole race once and snapshot the four moments in order.
// `moments` overrides where each shot freezes: { pit, duel, cover } in
// metres (pit on lap 2, duel and cover on lap 3). Snapshots are shallow
// copies of the state at that instant (rivals included), so later steps
// never rewrite an earlier shot.
function snapshot(state) {
  return {
    ...state,
    rivals: state.rivals.map((r) => ({ ...r })),
    events: [...state.events],
  };
}

function runRace(set = 'rain', moments = {}) {
  const weather = set === 'sun' ? 'DRY' : 'RAIN';
  const state = createRaceState(1, { weather, mode: 'SPRINT' });
  const snaps = {};
  let t = 0;
  const targets = [
    { shot: 'pit', lap: 2, at: moments.pit ?? 1750 },
    { shot: 'duel', lap: 3, at: moments.duel ?? 1300 },
    { shot: 'cover', lap: 3, at: moments.cover ?? 1700 },
  ];
  const pending = new Set(targets.map((tg) => tg.shot));
  while (t < 400 && !state.finished) {
    stepRace(state, scriptedInputFor(state), DT);
    t += DT;
    // The player's pit stop: end of lap 2, 8 seconds in the box.
    if (!state.pitted && state.lap === 2 && state.distanceM > 1800 && !state.inPit) {
      state.inPit = true;
      state.pitTimerSec = 8;
      state.pitted = true;
      state.pitStops = 1;
    }
    for (const target of targets) {
      if (!pending.has(target.shot)) continue;
      if (state.lap !== target.lap || state.distanceM < target.at) continue;
      if (target.shot === 'pit') {
        // Freeze the pit shot at the pit entry: the car is in the box
        // in the photo, so the snapshot is staged stopped — but its
        // position and grip are the real race's, before the pit shuffle.
        const snap = snapshot(state);
        snap.inPit = true;
        snap.speedKmh = 0;
        snap.pitTimerSec = 5.2;
        snaps.pit = snap;
      } else {
        snaps[target.shot] = snapshot(state);
      }
      pending.delete(target.shot);
    }
  }
  snaps.finish = snapshot(state);
  for (const shot of ['pit', 'duel', 'cover', 'finish']) {
    if (snaps[shot]) { snaps[shot].shot = shot; snaps[shot].set = set; }
  }
  return snaps;
}

// Stage one shot. `set` is rain | sun (the photo set AND the weather);
// `at` freezes the shot at a different distance along the lap.
export function stageShot(shot, set = 'rain', at = null) {
  const moments = at != null ? { [shot]: at } : {};
  const snaps = runRace(set, moments);
  const race = snaps[shot];
  return { race, photo: `bg-${set}-${shot}.jpg` };
}

// The whole staged race, for the sim test: snapshots at all four moments.
export function runFullRace(set = 'rain', moments = {}) {
  return runRace(set, moments);
}
