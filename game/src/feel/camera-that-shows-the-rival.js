// The camera that shows the rival: which car the frame is about, and
// the line under it. A racing screenshot is a duel, not a landscape —
// the camera's job is to keep the rival in the frame with the player.

import { rivalToWatch } from '../race/rival-brains-each-with-a-weakness.js';
import { nextCorner } from '../race/track-curves.js';

// Frame the shot: the rival to watch, the corner ahead, and the call.
export function frameShot(race) {
  const watch = rivalToWatch(race);
  const corner = nextCorner(race.distanceM);
  return {
    watch,
    corner: corner.corner,
    brakeInM: Math.round(corner.brakeInM),
    theLine: theLineFor(race, corner),
  };
}

// THE LINE strip: brake → apex → draft, in the words of this corner.
export function theLineFor(race, cornerInfo) {
  const c = cornerInfo ? cornerInfo.corner : null;
  if (race.finished) return 'THE LINE · FLAT OUT — HOLD IT';
  if (race.inPit) return 'THE TRADE · NITRO NOW vs LAST STRAIGHT';
  if (!c) return 'THE LINE · BRAKE → APEX → DRAFT';
  if (c.id === 'T5') return 'THE LINE · BRAKE EARLY — KAIRO DOES';
  if (c.id === 'T7') return 'THE LINE · LATE APEX — ATTACK THE EXIT';
  if (c.id === 'T11') return 'THE LINE · ASH DRIFTS WIDE — CUT INSIDE';
  if (c.id === 'T12') return 'THE LINE · BRAKE → APEX → DRAFT';
  if (c.id === 'T9') return 'THE LINE · DRAFT → SLIPSTREAM → PASS';
  return 'THE LINE · BRAKE → APEX → DRAFT';
}

// Where the rival sits on screen: ahead (upper right, smaller) or
// behind (lower left, looming in the mirror).
export function rivalScreenSpot(watch) {
  if (!watch) return null;
  if (watch.side === 'AHEAD') return { x: 0.68, y: 0.30, scale: 0.62, label: `${watch.gapSec.toFixed(1)} s AHEAD` };
  return { x: 0.22, y: 0.72, scale: 0.8, label: `${watch.gapSec.toFixed(1)} s BEHIND` };
}
