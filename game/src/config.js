// RAINLINE 27 — config: the whole game in numbers. Every number the title
// promises lives here and is real: 8 rivals, 12 corners, 6 weathers,
// 24 upgrades, 3 race modes, one unifying mechanic — TYRE GRIP.

export const GAME = {
  title: 'RAINLINE 27',
  tagline: '8 rivals each with a weakness · 12 corners · 6 weathers · 24 upgrades · 3 race modes',
  carNumber: 27,
  carName: 'YOU — #27',
  carColors: { body: '#1f8a8a', accent: '#e8960f', plate: '#0b0f14' },
  laps: 3,
  trackLengthM: 1900,
  pitCostSec: 8.0,
  bestLapMs: 47500,
};

export const TRACK = {
  name: 'MERIDIAN RING',
  place: 'Harbour street circuit — 1.9 km',
  // 12 corners. Each: name, distance from start/finish (m), corner speed
  // (km/h) on dry slicks, and whether the sector is wet when it rains.
  corners: [
    { id: 'T1', name: 'HARBOUR HAIRPIN', at: 120, speed: 68, wet: false },
    { id: 'T2', name: 'CRANE SWEEP', at: 260, speed: 132, wet: false },
    { id: 'T3', name: 'DOCKS LEFT', at: 410, speed: 118, wet: false },
    { id: 'T4', name: 'FERRY KINK', at: 560, speed: 178, wet: false },
    { id: 'T5', name: 'LIGHTHOUSE', at: 720, speed: 84, wet: true },
    { id: 'T6', name: 'PIER DIVE', at: 880, speed: 96, wet: true },
    { id: 'T7', name: 'WAREHOUSE HAIRPIN', at: 1030, speed: 62, wet: true },
    { id: 'T8', name: 'MARKET S', at: 1190, speed: 104, wet: false },
    { id: 'T9', name: 'TUNNEL', at: 1340, speed: 156, wet: false },
    { id: 'T10', name: 'GRANDSTAND', at: 1450, speed: 122, wet: false },
    { id: 'T11', name: 'MARINA', at: 1580, speed: 92, wet: false },
    { id: 'T12', name: 'QUAY BEND', at: 1700, speed: 98, wet: false },
  ],
  straights: [
    { name: 'BACK STRAIGHT', from: 1340, to: 1580 },
    { name: 'FINAL STRAIGHT', from: 1700, to: 1900 },
  ],
};

// 6 weathers. grip is the grip a FRESH tyre has in that weather — the
// number the HUD chip shows when the tyres are new; worn tyres read
// lower, wet sectors lower still. Every weather changes the numbers,
// never just the picture.
export const WEATHERS = {
  DRY: { label: 'DRY', icon: '☀', grip: 94, desc: 'Slicks at their best — flat out everywhere.' },
  RAIN: { label: 'RAIN', icon: '🌧', grip: 78, desc: 'Wets only. Fresh grip 78% — brake 40 m earlier.' },
  DUSK: { label: 'DUSK', icon: '🌇', grip: 88, desc: 'Cooling track, low sun in your eyes at T5.' },
  NIGHT: { label: 'NIGHT', icon: '🌙', grip: 90, desc: 'Floodlights, cold tyres, long shadows.' },
  FOG: { label: 'FOG', icon: '🌫', grip: 76, desc: 'See 80 m. Brake on memory, not on sight.' },
  STORM: { label: 'STORM', icon: '⛈', grip: 62, desc: 'Standing water. Fresh grip 62% — survival first.' },
};

// 8 rivals. Each has a weakness the HUD names and a counter the race
// proves: exploit it and the gap closes; ignore it and they pull away.
export const RIVALS = [
  { num: 3, name: 'KAIRO-3', color: '#2b3a67', weakness: 'BRAKES EARLY', counter: 'OUT-BRAKE HIM INTO T5', trait: 'early-braker' },
  { num: 9, name: 'MIRA-9', color: '#7a1f2b', weakness: 'HATES THE WET', counter: 'FORCE HER WIDE IN THE RAIN', trait: 'wet-hater' },
  { num: 5, name: 'SOLEN-5', color: '#3f6b2f', weakness: 'FADES ON STRAIGHTS', counter: 'DRAFT, THEN PASS', trait: 'straight-fader' },
  { num: 8, name: 'OKONKWO-8', color: '#8a6d1f', weakness: 'SLOW OUT OF HAIRPINS', counter: 'ATTACK ON THE EXIT OF T7', trait: 'hairpin-slow' },
  { num: 2, name: 'LIV-2', color: '#5b2a6e', weakness: 'OVERHEATS HER TYRES', counter: 'PRESSURE HER INTO LAP 3', trait: 'tyre-cooker' },
  { num: 6, name: 'BARNES-6', color: '#24495e', weakness: 'NERVOUS IN TRAFFIC', counter: 'DIVE INSIDE AT T1', trait: 'traffic-nervous' },
  { num: 4, name: 'YUKI-4', color: '#9c2f4e', weakness: 'WEAK ON COLD TYRES', counter: 'PASS HER BEFORE LAP 2', trait: 'cold-tyres' },
  { num: 12, name: 'ASH-12', color: '#4a4a4a', weakness: 'DRIFTS WIDE', counter: 'CUT INSIDE AT T11', trait: 'wide-drifter' },
];

// 3 race modes.
export const MODES = [
  { id: 'SPRINT', laps: 3, rivals: 8, desc: '3 laps, 8 rivals, rain from the start.' },
  { id: 'ENDURANCE', laps: 6, rivals: 8, desc: '6 laps — two pit windows, tyres decide it.' },
  { id: 'TIME ATTACK', laps: 3, rivals: 0, desc: 'Alone on track. Beat 0:47.500.' },
];

// 24 upgrades — 4 groups of 6. The garage screen lists them all; the pit
// shot shows the three the radio calls for this race.
export const UPGRADES = [
  // Tyres
  { group: 'TYRES', name: 'SOFT SLICKS', cost: 400, effect: '+6% dry grip, wears 2× faster' },
  { group: 'TYRES', name: 'WET TYRES', cost: 450, effect: '+32% grip in rain' },
  { group: 'TYRES', name: 'INTERMEDIATES', cost: 380, effect: 'Best on a drying track' },
  { group: 'TYRES', name: 'HARD SLICKS', cost: 350, effect: 'Wears half as fast, −4% grip' },
  { group: 'TYRES', name: 'QUALIFYING SOFTS', cost: 600, effect: '+9% grip for one lap' },
  { group: 'TYRES', name: 'ENDURANCE COMPOUND', cost: 500, effect: 'Holds 80% grip for 6 laps' },
  // Aero
  { group: 'AERO', name: 'FRONT WING +2', cost: 700, effect: '+5% corner speed' },
  { group: 'AERO', name: 'REAR WING +2', cost: 700, effect: '+5% corner speed, −3 km/h top' },
  { group: 'AERO', name: 'DIFFUSER', cost: 900, effect: '+4% grip at high speed' },
  { group: 'AERO', name: 'LOW-DRAG FLOOR', cost: 850, effect: '+8 km/h top speed' },
  { group: 'AERO', name: 'BRAKE DUCTS', cost: 300, effect: 'Brakes stay cool in the wet' },
  { group: 'AERO', name: 'DRS FLAP', cost: 800, effect: '+14 km/h on straights' },
  // Engine
  { group: 'ENGINE', name: 'TURBO +1', cost: 1200, effect: '+12 km/h top speed' },
  { group: 'ENGINE', name: 'FUEL MAP LEAN', cost: 250, effect: 'Fuel lasts 2 laps longer' },
  { group: 'ENGINE', name: 'ERS BOOST', cost: 1000, effect: 'Nitro refills 30% faster' },
  { group: 'ENGINE', name: 'EXHAUST', cost: 650, effect: '+6 km/h, louder' },
  { group: 'ENGINE', name: 'COOLING PACK', cost: 400, effect: 'Heat builds 25% slower' },
  { group: 'ENGINE', name: 'REV LIMIT +500', cost: 550, effect: '+5 km/h, more wear' },
  // Chassis
  { group: 'CHASSIS', name: 'SUSPENSION SOFT', cost: 500, effect: '+7% grip in the wet' },
  { group: 'CHASSIS', name: 'DAMPERS RACE', cost: 600, effect: 'Stable over the kerbs' },
  { group: 'CHASSIS', name: 'ANTI-ROLL BAR', cost: 450, effect: '+4% corner speed' },
  { group: 'CHASSIS', name: 'BALLAST −20 KG', cost: 900, effect: '+3 km/h everywhere' },
  { group: 'CHASSIS', name: 'QUICK STEERING', cost: 350, effect: 'Sharper turn-in at T1/T7' },
  { group: 'CHASSIS', name: 'CARBON BRAKES', cost: 750, effect: 'Brake 15 m later' },
];

// Pit-wall radio — named, and each line is a decision, not flavour.
export const RADIO = {
  pitCall: 'PIT WALL — MARA: Box now — fresh wets, come out swinging.',
  kairo: 'MARA: Kairo brakes early into T5 — out-brake him.',
  liv: "MARA: Liv's tyres are gone — she's sliding everywhere. Send it on the last straight.",
  solen: 'MARA: Solen fades on the straight — draft him, then go.',
  start: 'MARA: Lights out. Grip is everything — bring the tyres home.',
};
