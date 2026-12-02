// RAINLINE 27 — main loop. Live: title screen, countdown, race with
// keyboard, pit decision, finish table. Staged: ?shot=cover|duel|pit|
// finish&set=rain|sun renders one frozen frame from the real sim, for
// the screenshots — same code, same numbers, no special-casing.

import { GAME, WEATHERS, MODES, UPGRADES } from './config.js';
import { createRaceState, stepRace, formatLapMs, formatRaceTime } from './race/race-state.js';
import { createInput } from './feel/input.js';
import { renderPhotoScene } from './render/render-photo-scene.js';
import { stageShot } from './shots/director.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotParam = params.get('shot');
const setParam = params.get('set') || 'rain';
const atParam = params.get('at') ? Number(params.get('at')) : null;
const seedParam = Number(params.get('seed') || 1);

function sizeCanvas() {
  canvas.width = 1280;
  canvas.height = 480;
}
sizeCanvas();

function loadPhoto(name) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `./assets/${name}`;
  });
}

function drawTitle(ctx, photo, weatherKey, modeIdx) {
  if (photo) ctx.drawImage(photo, 0, 0, 1280, 480);
  ctx.fillStyle = 'rgba(4,7,11,0.55)';
  ctx.fillRect(0, 0, 1280, 480);
  ctx.fillStyle = '#f2f5f7';
  ctx.font = '800 64px "DejaVu Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('RAINLINE 27', 60, 120);
  ctx.font = '600 20px "DejaVu Sans", sans-serif';
  ctx.fillStyle = '#e8960f';
  ctx.fillText(GAME.tagline, 62, 152);
  ctx.fillStyle = '#f2f5f7';
  ctx.font = '700 18px "DejaVu Sans", sans-serif';
  ctx.fillText('MERIDIAN RING · 1.9 KM · 12 CORNERS · 9 CARS', 62, 190);
  ctx.font = '600 16px "DejaVu Sans", sans-serif';
  ctx.fillStyle = '#9fb0bd';
  ctx.fillText('WIN: Finish P1 — beat 0:47.500.   LOSE: Grip hits 25% and the car spins.', 62, 222);
  ctx.fillStyle = '#f2f5f7';
  ctx.font = '700 16px "DejaVu Sans", sans-serif';
  ctx.fillText(`MODE: ${MODES[modeIdx].id} — ${MODES[modeIdx].desc}`, 62, 260);
  const w = WEATHERS[weatherKey];
  ctx.fillText(`WEATHER: ${w.icon} ${w.label} — GRIP ${w.grip}% — ${w.desc}`, 62, 288);
  ctx.font = '600 15px "DejaVu Sans", sans-serif';
  ctx.fillStyle = '#9fb0bd';
  ctx.fillText('ARROWS / WASD drive · SPACE drift · SHIFT nitro · P pit · R restart · ENTER race', 62, 330);
  ctx.fillStyle = '#e8960f';
  ctx.font = '800 20px "DejaVu Sans", sans-serif';
  ctx.fillText('PRESS ENTER — LIGHTS OUT', 62, 372);
  ctx.fillStyle = '#9fb0bd';
  ctx.font = '600 13px "DejaVu Sans", sans-serif';
  ctx.fillText('One rule: GRIP IS SPEED. Drift builds heat and score — and eats the tyres. Pit for fresh rubber or stay out and risk the spin.', 62, 404);
  ctx.textAlign = 'left';
}

// ---- staged screenshot mode: one frozen frame, then stop ----
if (shotParam) {
  const { race, photo } = stageShot(shotParam, setParam, atParam);
  const img = await loadPhoto(photo);
  renderPhotoScene(ctx, race, img, shotParam);
  statusEl.textContent = `RAINLINE 27 ${shotParam} shot staged from a real race, seed ${seedParam}.`;
} else {
  // ---- live game ----
  const input = createInput();
  input.attach();
  let weatherKey = 'RAIN';
  let modeIdx = 0;
  let phase = 'title'; // title | countdown | racing | finished
  let race = createRaceState(seedParam, { weather: weatherKey, mode: MODES[modeIdx].id });
  let countdownT = 0;
  let photoName = `bg-rain-cover.jpg`;
  let photo = await loadPhoto(photoName);
  let last = performance.now();

  function switchPhoto(name) {
    if (name === photoName) return;
    photoName = name;
    loadPhoto(name).then((img) => { if (img) photo = img; });
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    input.poll();
    if (input.consumeRestart()) {
      race = createRaceState(seedParam, { weather: weatherKey, mode: MODES[modeIdx].id });
      phase = 'countdown';
      countdownT = 3;
    }
    if (phase === 'title') {
      if (input.consumeStart()) { phase = 'countdown'; countdownT = 3; }
      drawTitle(ctx, photo, weatherKey, modeIdx);
    } else if (phase === 'countdown') {
      countdownT -= dt;
      renderPhotoScene(ctx, race, photo, 'cover');
      ctx.fillStyle = 'rgba(4,7,11,0.45)';
      ctx.fillRect(0, 0, 1280, 480);
      ctx.fillStyle = '#e8960f';
      ctx.font = '800 120px "DejaVu Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(countdownT > 2 ? '3' : countdownT > 1 ? '2' : countdownT > 0 ? '1' : 'GO!', 640, 280);
      ctx.textAlign = 'left';
      if (countdownT <= 0) phase = 'racing';
    } else if (phase === 'racing') {
      if (input.consumePit() && !race.inPit && !race.pitted && race.lap >= 2) {
        race.inPit = true;
        race.pitTimerSec = 8;
        race.pitted = true;
        race.pitStops += 1;
      }
      stepRace(race, input, dt);
      switchPhoto(race.inPit ? `bg-${setParam}-pit.jpg` : `bg-${setParam}-cover.jpg`);
      renderPhotoScene(ctx, race, photo, 'cover');
      statusEl.textContent = `Lap ${race.lap}/${race.laps}, P${race.position}, ${Math.round(race.speedKmh)} km/h, grip ${race.grip}%.`;
      if (race.finished) phase = 'finished';
    } else if (phase === 'finished') {
      switchPhoto(`bg-${setParam}-finish.jpg`);
      renderPhotoScene(ctx, race, photo, 'finish');
      if (input.consumeStart()) {
        race = createRaceState(seedParam, { weather: weatherKey, mode: MODES[modeIdx].id });
        phase = 'countdown';
        countdownT = 3;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
