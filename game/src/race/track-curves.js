// Meridian Ring as numbers: 12 corners, 2 straights, wet sectors. The
// track model answers three questions: how fast is this piece of track,
// how much grip does it give, and where does the next braking zone start.

import { TRACK, WEATHERS } from '../config.js';

const LAP_M = 1900;

// Speed (km/h) the track allows at a distance, for a given weather:
// straights let the car run, corners cap it. Wet corners cap harder.
// Braking zones are short (70 m) — between them the car runs free.
export function targetSpeedAt(distanceM, weatherKey) {
  const w = WEATHERS[weatherKey];
  const d = ((distanceM % LAP_M) + LAP_M) % LAP_M;
  let cap = 248; // top speed on the straights
  for (const c of TRACK.corners) {
    const dist = cornerDistance(d, c.at);
    if (dist < 70) {
      const wetPenalty = c.wet && weatherKey === 'RAIN' ? 0.8 : 1.0;
      const cornerCap = c.speed * (w.grip / 94) * wetPenalty;
      const blend = dist / 70; // 0 at the corner, 1 at the braking point
      cap = Math.min(cap, cornerCap + (248 - cornerCap) * blend);
    }
  }
  return cap;
}

// Metres from here to the corner, going forward around the lap.
export function cornerDistance(d, at) {
  let diff = at - d;
  if (diff < 0) diff += LAP_M;
  return diff;
}

// The next corner ahead of a distance, with its braking point.
export function nextCorner(distanceM) {
  const d = ((distanceM % LAP_M) + LAP_M) % LAP_M;
  let best = null;
  let bestDist = Infinity;
  for (const c of TRACK.corners) {
    const dist = cornerDistance(d, c.at);
    if (dist < bestDist) { bestDist = dist; best = c; }
  }
  return { corner: best, distanceM: bestDist, brakeInM: Math.max(0, bestDist - 70) };
}

// Grip the tyres give here: the weather's fresh-tyre grip, worn down
// by tyre wear, cut again on wet sectors in the rain. This is the one
// number the HUD chip and the GRIP bar both show — they can never
// disagree, because they read the same state.
export function surfaceGripAt(distanceM, weatherKey, tyreWearPct) {
  const w = WEATHERS[weatherKey];
  const d = ((distanceM % LAP_M) + LAP_M) % LAP_M;
  let grip = w.grip * (0.35 + 0.65 * (tyreWearPct / 100));
  if (weatherKey === 'RAIN') {
    for (const c of TRACK.corners) {
      if (c.wet && cornerDistance(d, c.at) < 160) grip *= 0.85;
    }
  }
  return Math.round(grip);
}

// The track as a closed loop of points, for the minimap: a rounded
// harbour loop, 12 corner dots placed by distance.
export function minimapPoints(n = 120) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    // A kidney-shaped harbour loop: long back straight, tight hairpins.
    const rx = 1 + 0.22 * Math.sin(t * 2 + 0.6);
    const ry = 0.62 + 0.16 * Math.cos(t * 3);
    pts.push([0.5 + 0.42 * Math.cos(t) * rx, 0.5 + 0.42 * Math.sin(t) * ry]);
  }
  return pts;
}

// Corner dots on the minimap, by lap distance.
export function minimapCornerDots() {
  return TRACK.corners.map((c) => {
    const t = (c.at / LAP_M) * Math.PI * 2 - Math.PI / 2;
    const rx = 1 + 0.22 * Math.sin(t * 2 + 0.6);
    const ry = 0.62 + 0.16 * Math.cos(t * 3);
    return { id: c.id, x: 0.5 + 0.42 * Math.cos(t) * rx, y: 0.5 + 0.42 * Math.sin(t) * ry };
  });
}
