// Keyboard + mouse input. Arrows/WASD steer and brake, Space drifts,
// Shift is nitro, P opens the pit decision, R restarts, Enter starts.

import { TRACK, WEATHERS } from '../config.js';

const TRACK_CORNERS = TRACK.corners;
const WEATHER_GRIP = Object.fromEntries(Object.entries(WEATHERS).map(([k, v]) => [k, v.grip]));

export function createInput() {
  const keys = new Set();
  const input = {
    throttle: false, brake: false, drift: false, nitro: false,
    steer: 0, pit: false, restart: false, start: false,
    attach() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        keys.add(e.key.toLowerCase());
        if (e.key === 'p' || e.key === 'P') input.pit = true;
        if (e.key === 'r' || e.key === 'R') input.restart = true;
        if (e.key === 'Enter') input.start = true;
      });
      window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
      window.addEventListener('blur', () => keys.clear());
    },
    poll() {
      input.throttle = keys.has('arrowup') || keys.has('w');
      input.brake = keys.has('arrowdown') || keys.has('s');
      input.drift = keys.has(' ');
      input.nitro = keys.has('shift');
      input.steer = (keys.has('arrowleft') || keys.has('a') ? -1 : 0) + (keys.has('arrowright') || keys.has('d') ? 1 : 0);
      return input;
    },
    consumePit() { const v = input.pit; input.pit = false; return v; },
    consumeRestart() { const v = input.restart; input.restart = false; return v; },
    consumeStart() { const v = input.start; input.start = false; return v; },
  };
  return input;
}

// The scripted input trace the director drives: a driving policy that
// reads the race itself — brake before corners, drift at the hairpins,
// nitro on the last straight of lap 3. Same state, same inputs, same
// race, every run.
export function scriptedInputFor(state) {
  const d = state.distanceM;
  const corner = nextCornerPolicy(state);
  const braking = corner.dist < 70 && state.speedKmh > corner.speed + 45;
  const drifting = state.grip > 45 && ((d > 1010 && d < 1080) || (d > 100 && d < 170) || (d > 1560 && d < 1620)) && state.speedKmh > 90;
  const onBackStraight = d > 1340 && d < 1580;
  return {
    throttle: true,
    brake: braking,
    drift: drifting,
    // Nitro is saved for the last straight: the final 200 m is where
    // the race is won, and 100% nitro there is worth more than any
    // earlier squirt.
    nitro: state.lap === 3 && d > 1700,
    pit: false,
    steer: 0,
  };
}

// The corner ahead and the speed it allows — the policy's braking cue.
function nextCornerPolicy(state) {
  const w = state.weather;
  let best = null;
  let bestDist = Infinity;
  for (const c of TRACK_CORNERS) {
    let diff = c.at - state.distanceM;
    if (diff < 0) diff += 1900;
    if (diff < bestDist) { bestDist = diff; best = c; }
  }
  const wet = best.wet && w === 'RAIN' ? 0.78 : 1.0;
  return { corner: best, dist: bestDist, speed: best.speed * wet * (WEATHER_GRIP[w] / 91) };
}
