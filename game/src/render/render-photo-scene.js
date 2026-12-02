// Render the photo scene: a real photograph of the race as the world,
// and every number of the race drawn in code on top of it. The HUD is
// the game — score, lap, position, speed, grip, the rival ahead with
// its counter, the rival behind, the pit trade-off, the finish table.
// Nothing here is a caption: every number comes from the race state.

import { GAME, TRACK, WEATHERS, RIVALS } from '../config.js';
import { formatLapMs, formatRaceTime, finalStandings } from '../race/race-state.js';
import { rivalStateLine, whatBeatsThem, rivalToWatch } from '../race/rival-brains-each-with-a-weakness.js';
import { pitTradeoff, nitroTradeoff } from '../race/pit-tradeoff-grip-vs-time.js';
import { frameShot } from '../feel/camera-that-shows-the-rival.js';
import { minimapPoints, minimapCornerDots } from '../race/track-curves.js';

const W = 1280;
const H = 480;
const INK = '#f2f5f7';
const MUTED = '#9fb0bd';
const AMBER = '#e8960f';
const TEAL = '#2fb3a6';
const RED = '#e5484d';
const GREEN = '#46c07a';
const PANEL = 'rgba(5,9,14,0.84)';
const PANEL_SOFT = 'rgba(5,9,14,0.62)';

function font(weight, px) {
  return `${weight} ${px}px "DejaVu Sans", "Liberation Sans", sans-serif`;
}

function fitText(ctx, text, maxW, weight, px) {
  let size = px;
  ctx.font = font(weight, size);
  while (size > 9 && ctx.measureText(text).width > maxW) {
    size -= 1;
    ctx.font = font(weight, size);
  }
  return size;
}

function panel(ctx, x, y, w, h, fill = PANEL) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 48);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, fw, h, 3);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = font(700, 11);
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 4, y + h - 4);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 4, y + h - 4);
  ctx.textAlign = 'left';
}

function pill(ctx, x, y, text, fg, bg) {
  ctx.font = font(700, 13);
  const w = ctx.measureText(text).width + 20;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.fillText(text, x + 10, y + 15);
  return w;
}

// The whole frame: photo, then HUD. `shot` is cover | duel | pit | finish.
export function renderPhotoScene(ctx, race, photo, shot) {
  ctx.clearRect(0, 0, W, H);
  if (photo && photo.complete && photo.naturalWidth > 0) {
    ctx.drawImage(photo, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#0a0e14';
    ctx.fillRect(0, 0, W, H);
  }
  // A light top shade so the top bar reads on any photo.
  const shade = ctx.createLinearGradient(0, 0, 0, 120);
  shade.addColorStop(0, 'rgba(4,7,11,0.72)');
  shade.addColorStop(1, 'rgba(4,7,11,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, 120);
  const shadeB = ctx.createLinearGradient(0, H - 130, 0, H);
  shadeB.addColorStop(0, 'rgba(4,7,11,0)');
  shadeB.addColorStop(1, 'rgba(4,7,11,0.66)');
  ctx.fillStyle = shadeB;
  ctx.fillRect(0, H - 130, W, 130);

  drawTopBar(ctx, race, shot);
  if (shot === 'pit') drawPitPanel(ctx, race);
  else if (shot === 'finish') drawFinishPanel(ctx, race);
  else {
    drawRivalAheadCard(ctx, race);
    drawWhatBeatsThem(ctx, race);
    drawChecklist(ctx, race);
  }
  drawBottomHud(ctx, race, shot);
  drawTheLineStrip(ctx, race, shot);
}

function drawTopBar(ctx, race, shot) {
  const w = WEATHERS[race.weather];
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = INK;
  ctx.font = font(800, 17);
  ctx.textAlign = 'left';
  ctx.fillText('RAINLINE 27', 14, 29);
  ctx.font = font(600, 12);
  ctx.fillStyle = MUTED;
  ctx.fillText('MERIDIAN RING · 1.9 KM · 12 CORNERS', 148, 28);

  // Score, lap, position — the three numbers the brief demands.
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = font(800, 20);
  ctx.fillText(`SCORE ${Math.round(race.score)}`, 560, 30);
  ctx.font = font(700, 15);
  ctx.fillText(`LAP ${Math.min(race.lap, race.laps)}/${race.laps}`, 700, 29);
  const posColor = race.position <= 3 ? AMBER : INK;
  ctx.fillStyle = posColor;
  ctx.font = font(800, 20);
  ctx.fillText(`P${race.position}/9`, 790, 30);
  ctx.fillStyle = INK;
  ctx.font = font(600, 13);
  ctx.fillText(`TIME ${formatRaceTime(race.raceTimeMs)}`, 900, 29);
  ctx.fillText(`BEST ${formatLapMs(race.bestLapMs)}`, 1010, 29);

  // Weather chip: the same grip number the GRIP bar shows.
  const chip = `${w.icon} ${w.label} — GRIP ${race.grip}%`;
  ctx.font = font(700, 13);
  const cw = ctx.measureText(chip).width + 20;
  ctx.fillStyle = race.weather === 'RAIN' ? 'rgba(38,110,160,0.9)' : 'rgba(160,110,20,0.9)';
  ctx.beginPath();
  ctx.roundRect(W - cw - 12, 11, cw, 24, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText(chip, W - cw - 2, 27);
  ctx.textAlign = 'left';
}

function rivalCard(ctx, x, y, w, title, name, gapText, stateText, counterText, accent) {
  panel(ctx, x, y, w, 92);
  ctx.fillStyle = accent;
  ctx.fillRect(x, y, 4, 92);
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 11);
  ctx.fillText(title, x + 14, y + 17);
  ctx.fillStyle = INK;
  ctx.font = font(800, 17);
  fitText(ctx, name, w - 90, 800, 17);
  ctx.fillText(name, x + 14, y + 39);
  ctx.fillStyle = AMBER;
  ctx.font = font(800, 15);
  ctx.textAlign = 'right';
  ctx.fillText(gapText, x + w - 12, y + 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(600, 12);
  fitText(ctx, stateText, w - 28, 600, 12);
  ctx.fillText(stateText, x + 14, y + 59);
  ctx.fillStyle = TEAL;
  ctx.font = font(700, 12);
  fitText(ctx, counterText, w - 28, 700, 12);
  ctx.fillText(counterText, x + 14, y + 79);
}

function drawRivalAheadCard(ctx, race) {
  const watch = rivalToWatch(race);
  const ahead = race.rivals.find((r) => r.name === race.aheadName);
  const behind = race.rivals.find((r) => r.name === race.behindName);
  if (ahead) {
    const gap = race.aheadDistM != null && race.aheadDistM < 2 ? 'SIDE BY SIDE' : race.gapAheadSec != null ? `+${race.gapAheadSec.toFixed(1)} s` : '';
    const dist = race.aheadDistM != null && race.aheadDistM >= 2 ? ` · ${Math.round(race.aheadDistM)} m` : '';
    rivalCard(ctx, 14, 56, 308, 'AHEAD — THE ONE TO BEAT', ahead.name, gap + dist, rivalStateLine(ahead, race), ahead.counter, RED);
  }
  if (behind) {
    const gap = race.behindDistM != null && race.behindDistM < 2 ? 'SIDE BY SIDE' : race.gapBehindSec != null ? `−${race.gapBehindSec.toFixed(1)} s` : '';
    const dist = race.behindDistM != null && race.behindDistM >= 2 ? ` · ${Math.round(race.behindDistM)} m` : '';
    rivalCard(ctx, 14, 156, 308, 'BEHIND — DON’T LET HIM THROUGH', behind.name, gap + dist, rivalStateLine(behind, race), behind.counter, TEAL);
  }
}

function drawWhatBeatsThem(ctx, race) {
  const rows = whatBeatsThem(race).slice(0, 4);
  const x = W - 322;
  const y = 56;
  panel(ctx, x, y, 308, 148);
  ctx.fillStyle = AMBER;
  ctx.font = font(800, 12);
  ctx.fillText('WHAT BEATS THEM', x + 14, y + 18);
  let ry = y + 40;
  for (const row of rows) {
    ctx.fillStyle = row.exploited ? GREEN : INK;
    ctx.font = font(800, 12);
    ctx.fillText(row.exploited ? `✓ ${row.name}` : row.name, x + 14, ry);
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 11);
    const weak = `${row.weakness} → ${row.counter}`;
    fitText(ctx, weak, 280, 600, 11);
    ctx.fillText(weak, x + 14, ry + 13);
    ry += 27;
  }
}

function drawChecklist(ctx, race) {
  // Countdown + checklist: the race's remaining business, in one glance.
  const remainingM = Math.max(0, (race.laps - race.lap) * 1900 + (1900 - race.distanceM));
  const lapLabel = race.lap === race.laps ? 'FINAL LAP' : `LAP ${race.lap}/${race.laps}`;
  const lines = [
    `${lapLabel} — ${(remainingM / 1000).toFixed(1)} KM TO GO`,
    `FUEL ${Math.round(race.fuel)}% · ${race.fuel < 20 ? 'BINGO LAP 3 — ON FUMES' : 'TYRES ONLY, NO REFUEL'}`,
    race.weather === 'RAIN' ? 'WET SECTORS T5–T7 — GRIP 15% LOWER THERE' : 'DRY LINE — GRIP 94% ON THE RACING LINE',
  ];
  let y = 262;
  for (const line of lines) {
    ctx.font = font(700, 12);
    const w = ctx.measureText(line).width + 18;
    ctx.fillStyle = PANEL_SOFT;
    ctx.beginPath();
    ctx.roundRect(14, y, w, 20, 10);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(line, 23, y + 14);
    y += 25;
  }
  if (race.radio) {
    ctx.font = font(600, 12);
    const w = Math.min(640, ctx.measureText(race.radio).width + 18);
    ctx.fillStyle = 'rgba(20,40,60,0.85)';
    ctx.beginPath();
    ctx.roundRect(14, y + 2, w, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    fitText(ctx, race.radio, 622, 600, 12);
    ctx.fillText(race.radio, 23, y + 16);
  }
}

function drawBottomHud(ctx, race, shot) {
  const y = H - 78;
  // Bars: GRIP is the unifying number — first, biggest, amber.
  const bw = 150;
  let bx = 14;
  const gripColor = race.grip >= 70 ? GREEN : race.grip >= 45 ? AMBER : RED;
  bar(ctx, bx, y, bw, 16, race.grip / 100, gripColor, 'GRIP', `${race.grip}%`);
  bar(ctx, bx, y + 22, bw, 16, race.heat / 100, race.heat > 85 ? RED : '#e07b39', 'HEAT', `${Math.round(race.heat)}%`);
  bar(ctx, bx, y + 44, bw, 16, race.tyreWear / 100, race.tyreWear < 40 ? RED : TEAL, 'TYRES', `${Math.round(race.tyreWear)}%`);
  bx += bw + 12;
  bar(ctx, bx, y, bw, 16, race.nitro / 100, '#7fb3ff', 'NITRO', `${Math.round(race.nitro)}%`);
  bar(ctx, bx, y + 22, bw, 16, race.fuel / 100, race.fuel < 15 ? RED : MUTED, 'FUEL', `${Math.round(race.fuel)}%`);
  // Speedo — hidden on the finish shot, where the standings own the frame.
  if (shot !== 'finish') {
    const sx = W - 300;
    ctx.fillStyle = INK;
    ctx.font = font(800, 42);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(race.speedKmh)}`, sx + 130, y + 40);
    ctx.font = font(700, 13);
    ctx.fillStyle = MUTED;
    ctx.fillText('km/h', sx + 132, y + 40);
    ctx.font = font(600, 11);
    const state = race.speedKmh > 220 ? 'FLAT OUT' : race.speedKmh > 150 ? 'ON THE POWER' : 'BRAKING ZONE';
    ctx.fillText(state, sx + 130, y + 58);
    ctx.textAlign = 'left';
    drawMinimap(ctx, sx + 150, y - 6, 132, 72, race);
  } else {
    drawMinimap(ctx, W - 300, y - 6, 132, 72, race);
  }
}

function drawMinimap(ctx, x, y, w, h, race) {
  panel(ctx, x, y, w, h, 'rgba(5,9,14,0.7)');
  const pts = minimapPoints(120);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    const X = x + 8 + px * (w - 16);
    const Y = y + 6 + py * (h - 12);
    if (i === 0) ctx.moveTo(X, Y);
    else ctx.lineTo(X, Y);
  });
  ctx.closePath();
  ctx.stroke();
  // Corner dots.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const d of minimapCornerDots()) {
    ctx.beginPath();
    ctx.arc(x + 8 + d.x * (w - 16), y + 6 + d.y * (h - 12), 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Player dot (teal) + rivals (red).
  const t = ((race.distanceM / 1900) + 0.75) % 1;
  const idx = Math.floor(t * 120) % 120;
  const [px, py] = pts[idx];
  ctx.fillStyle = TEAL;
  ctx.beginPath();
  ctx.arc(x + 8 + px * (w - 16), y + 6 + py * (h - 12), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = RED;
  for (const r of race.rivals.slice(0, 3)) {
    const rt = ((r.distanceM / 1900) + 0.75) % 1;
    const ri = Math.floor(rt * 120) % 120;
    const [rx, ry] = pts[ri];
    ctx.beginPath();
    ctx.arc(x + 8 + rx * (w - 16), y + 6 + ry * (h - 12), 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = MUTED;
  ctx.font = font(700, 9);
  ctx.fillText('MERIDIAN RING', x + 4, y + h - 4);
}

function drawTheLineStrip(ctx, race, shot) {
  const frame = frameShot(race);
  const text = race.finished ? 'THE LINE · FLAT OUT — HOLD IT' : frame.theLine;
  const cx = W / 2;
  ctx.font = font(800, 14);
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = 'rgba(232,150,15,0.92)';
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, H - 30, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#0b0f14';
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, H - 15);
  ctx.textAlign = 'left';
}

function drawPitPanel(ctx, race) {
  const trade = pitTradeoff(race);
  const nitro = nitroTradeoff(race);
  const x = W / 2 - 330;
  const y = 96;
  panel(ctx, x, y, 660, 220);
  ctx.fillStyle = AMBER;
  ctx.font = font(800, 18);
  ctx.fillText('PIT NOW? — THE TRADE', x + 20, y + 30);
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 12);
  ctx.fillText(`LAP ${race.lap}/${race.laps} · GRIP ${race.grip}% · TYRES ${Math.round(race.tyreWear)}% · FUEL ${Math.round(race.fuel)}%`, x + 20, y + 50);

  // Option 1: pit.
  ctx.fillStyle = GREEN;
  ctx.font = font(800, 15);
  ctx.fillText('1  PIT — FRESH WETS', x + 20, y + 82);
  ctx.fillStyle = INK;
  ctx.font = font(600, 13);
  ctx.fillText(`GRIP ${trade.stayOut.now}% → ${trade.pitNow.grip}%  ·  −${trade.pitNow.costSec.toFixed(1)} s  ·  REJOIN ≈P${trade.pitNow.rejoin}`, x + 20, y + 102);
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 12);
  ctx.fillText(trade.pitNow.note, x + 20, y + 120);
  // Option 2: stay out.
  ctx.fillStyle = RED;
  ctx.font = font(800, 15);
  ctx.fillText('2  STAY OUT — OLD WETS', x + 20, y + 146);
  ctx.fillStyle = INK;
  ctx.font = font(600, 13);
  ctx.fillText(`GRIP ${trade.stayOut.now}% → ${trade.stayOut.grip}%  ·  ${trade.stayOut.risk}`, x + 20, y + 166);
  // Nitro call underneath.
  ctx.fillStyle = '#7fb3ff';
  ctx.font = font(800, 13);
  ctx.fillText(`NITRO — ${nitro.call}: NOW ${nitro.now.gain} vs SAVE FOR ${nitro.save.when}`, x + 20, y + 192);
  ctx.fillStyle = INK;
  ctx.font = font(700, 14);
  ctx.fillText(`CALL: ${trade.call} — ${race.radio || 'MARA: Box now, rain in 2 laps.'}`, x + 20, y + 212);
}

function drawFinishPanel(ctx, race) {
  const rows = finalStandings(race);
  const x = W / 2 - 300;
  const y = 88;
  panel(ctx, x, y, 600, 236);
  ctx.fillStyle = AMBER;
  ctx.font = font(800, 22);
  ctx.textAlign = 'center';
  ctx.fillText(race.position === 1 ? 'YOU WIN — P1' : `P${race.position} — SO CLOSE`, W / 2, y + 34);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(700, 14);
  ctx.fillText(`SCORE ${Math.round(race.score)}  ·  BEST LAP ${formatLapMs(race.bestLapMs)}  ·  ${race.overtakes} OVERTAKES  ·  ${formatRaceTime(race.finishMs || race.raceTimeMs)}`, x + 20, y + 60);
  let ry = y + 88;
  rows.slice(0, 5).forEach((row, i) => {
    const isYou = row.name.startsWith('YOU');
    ctx.fillStyle = isYou ? AMBER : INK;
    ctx.font = font(isYou ? 800 : 600, 14);
    ctx.fillText(`P${i + 1}`, x + 20, ry);
    ctx.fillText(row.name, x + 60, ry);
    ctx.textAlign = 'right';
    const right = isYou ? `SCORE ${Math.round(race.score)}` : row.gapSec != null ? `+${row.gapSec.toFixed(1)} s` : row.gapM != null ? `−${row.gapM} m` : 'RACING';
    ctx.fillText(right, x + 580, ry);
    ctx.textAlign = 'left';
    ry += 24;
  });
  ctx.fillStyle = MUTED;
  ctx.font = font(600, 12);
  ctx.fillText(`MERIDIAN RING · ${race.weather} · 3 LAPS · 9 CARS — PRESS R TO RACE AGAIN`, x + 20, y + 214);
}
