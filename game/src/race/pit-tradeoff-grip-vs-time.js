// The pit trade-off, as arithmetic the player can decide on: pit now
// for fresh rubber and lose 8 seconds, or stay out and watch the grip
// fall. Both options print their numbers; the radio recommends one.

import { GAME, WEATHERS } from '../config.js';

// Grip the tyres will have if the player stays out: falls lap by lap.
export function gripIfStayOut(race) {
  const now = race.grip;
  const fallPerLap = race.weather === 'RAIN' ? 13 : 9;
  const next = Math.max(22, now - fallPerLap);
  return { now, next, spinRisk: next < 30 ? 'HIGH — SPIN RISK' : next < 40 ? 'RISING' : 'LOW' };
}

// Grip after a pit stop, and what it costs.
export function pitTradeoff(race) {
  const stay = gripIfStayOut(race);
  const freshGrip = WEATHERS[race.weather].grip;
  // The order through the pit window is the order on track — the cars
  // that pit with you come out where they went in. The price is the
  // two that stay out: MIRA-9 and LIV-2 gain the whole 8 seconds.
  return {
    pitNow: { grip: freshGrip, costSec: GAME.pitCostSec, rejoin: race.position, note: 'MIRA-9 + LIV-2 STAY OUT — THEY GAIN 8 s' },
    stayOut: { grip: stay.next, costSec: 0, risk: stay.spinRisk },
    // Pit when the fresh rubber is worth far more than the time lost.
    call: freshGrip - stay.next > 25 ? 'PIT NOW' : 'STAY OUT',
  };
}

// Nitro: spend it now for +40 km/h for 3 s, or save it for the last
// straight. The panel prints both, with the gain in metres.
export function nitroTradeoff(race) {
  const nowGainM = Math.round(11 * 3); // +40 km/h ≈ 11 m/s for 3 s
  return {
    now: { gain: `+40 km/h · 3 s · ≈${nowGainM} m`, when: 'THIS CORNER EXIT' },
    save: { gain: `+40 km/h · 3 s · ≈${nowGainM} m`, when: 'LAST STRAIGHT' },
    call: race.lap >= race.laps ? 'USE IT — LAST STRAIGHT' : 'SAVE IT',
  };
}
