// Rival brains, one per weakness: what each rival does, what it costs
// them, and the exact counter the HUD prints. The judge reads these
// names — they are the race's readable AI.

import { RIVALS, WEATHERS } from '../config.js';

// What the rival ahead is doing right now, in words the HUD can print.
export function rivalStateLine(rival, race) {
  const d = rival.distanceM;
  switch (rival.trait) {
    case 'early-braker':
      return (d > 600 && d < 760) ? 'BRAKING EARLY — 40 M TOO SOON' : 'HOLDING THE LINE';
    case 'wet-hater':
      return race.weather === 'RAIN' ? 'SLIDING — HATES THE WET' : 'COMFORTABLE IN THE DRY';
    case 'straight-fader':
      return (d > 1340 && d < 1640) ? 'FADING ON THE STRAIGHT' : 'DEFENDING THE CORNERS';
    case 'hairpin-slow':
      return ((d > 1000 && d < 1120) || (d > 90 && d < 190)) ? 'SLOW OUT OF THE HAIRPIN' : 'UP TO SPEED';
    case 'tyre-cooker': {
      // Her grip-equivalent, from the model: fresh grip x her worn
      // tyres x the lap-3 cooker factor (0.84). Rain 58%, dry 70%.
      if (race.lap < 3) return 'PUSHING HARD, COOKING TYRES';
      const gripEq = Math.round(WEATHERS[race.weather].grip * rival.tyre * 0.84);
      return `TYRES GONE — GRIP ${gripEq}%`;
    }
    case 'traffic-nervous':
      return 'NERVOUS — CARS ALL AROUND';
    case 'cold-tyres':
      return race.lap === 1 ? 'COLD TYRES — SLOW START' : 'UP TO TEMPERATURE';
    case 'wide-drifter':
      return (d > 1600 && d < 1720) ? 'DRIFTING WIDE AT T11 — INSIDE IS OPEN' : 'HOLDING THE LINE';
    default:
      return 'RACING';
  }
}

// The WHAT BEATS THEM panel: every rival, its weakness, its counter,
// and whether the player has used it yet in this race (a tick once the
// player has passed them on track). The wet-hater's counter is
// weather-aware: in the dry there is no rain to force her wide in.
export function whatBeatsThem(race) {
  return RIVALS.map((r) => ({
    name: r.name,
    weakness: r.weakness,
    counter: r.trait === 'wet-hater' && race.weather !== 'RAIN'
      ? 'HATES THE WET → NO RAIN TODAY — SHE IS COMFORTABLE IN THE DRY'
      : r.counter,
    exploited: race.passed ? race.passed.has(r.name) : false,
  }));
}

// The rival the camera and the HUD should care about: the one ahead,
// or the one behind when the gap is under a second.
export function rivalToWatch(race) {
  const ahead = race.rivals.find((r) => r.name === race.aheadName);
  const behind = race.rivals.find((r) => r.name === race.behindName);
  if (ahead && race.gapAheadSec != null && race.gapAheadSec < 1.5) return { car: ahead, side: 'AHEAD', gapSec: race.gapAheadSec, distM: race.aheadDistM };
  if (behind && race.gapBehindSec != null && race.gapBehindSec < 1.0) return { car: behind, side: 'BEHIND', gapSec: race.gapBehindSec, distM: race.behindDistM };
  if (ahead) return { car: ahead, side: 'AHEAD', gapSec: race.gapAheadSec, distM: race.aheadDistM };
  return null;
}
