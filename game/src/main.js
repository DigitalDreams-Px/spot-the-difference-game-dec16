// Twinlight Harbours — a spot-the-difference game in three painted scenes.
// Two near-identical pictures sit side by side; click a difference in either
// one (or steer the crosshair with the keyboard) to ring it on both. Find
// them all before the clock or your five hearts run out. Hints cost points,
// streaks earn them, and a magnifier follows the mouse for close looking.

import { SCENES, PANEL_W, PANEL_H, totalDifferences } from './scenes.js';
import { paintScene } from './paint.js';
import { playFound, playMiss, playHint, playComplete, playFailed, playTick, setMuted, isMuted } from './sound.js';

const W = 1280;
const H = 720;
const PANEL_Y = 116;
const LEFT_X = 24;
const RIGHT_X = 656;
const MAX_MISTAKES = 5;
const HINT_COST = 150;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.has('shot');

const state = {
  screen: 'title', // title | play | complete | failed | results
  level: 0,
  found: new Set(),
  score: 0,
  streak: 0,
  bestStreak: 0,
  mistakes: 0,
  hintsUsed: 0,
  timeLeft: 0,
  message: '',
  messageUntil: 0,
  hint: null, // {x, y, until}
  marks: [], // recent miss crosses {panel, x, y, at}
  bursts: [], // particle bursts {panel, x, y, at, colour}
  mouse: { x: -99, y: -99, panel: -1 },
  crosshair: { panel: 0, x: 300, y: 260, active: false },
  paused: false,
  startedAt: 0,
  levelScores: [],
  totalFound: 0,
  frozenAt: null,
};

let leftPanel = null;
let rightPanel = null;
let lastFrame = performance.now();

function now() {
  return state.frozenAt !== null ? state.frozenAt : performance.now();
}

function announce(text) {
  statusEl.textContent = text;
}

function makePanel(scene, altered) {
  const c = document.createElement('canvas');
  c.width = PANEL_W;
  c.height = PANEL_H;
  paintScene(c.getContext('2d'), scene, altered);
  return c;
}

function startLevel(index, keepScore = true) {
  state.level = index;
  const scene = SCENES[index];
  state.found = new Set();
  state.mistakes = 0;
  state.streak = 0;
  state.timeLeft = scene.timeLimit;
  state.hint = null;
  state.marks = [];
  state.bursts = [];
  state.paused = false;
  state.screen = 'play';
  if (!keepScore) {
    state.score = 0;
    state.levelScores = [];
    state.totalFound = 0;
    state.hintsUsed = 0;
    state.bestStreak = 0;
  }
  leftPanel = makePanel(scene, new Set());
  rightPanel = makePanel(scene, new Set(scene.differences.map((d) => d.id)));
  setMessage(`${scene.name} — find ${scene.differences.length} differences!`, 4200);
  announce(`${scene.name}. Find ${scene.differences.length} differences.`);
}

function setMessage(text, ms = 3000) {
  state.message = text;
  state.messageUntil = now() + ms;
}

function remaining() {
  return SCENES[state.level].differences.length - state.found.size;
}

function markAt(panel, x, y) {
  if (state.screen !== 'play' || state.paused) return;
  const scene = SCENES[state.level];
  const hit = scene.differences.find(
    (d) => !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r,
  );
  if (hit) {
    state.found.add(hit.id);
    state.totalFound += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gained = 100 + (state.streak - 1) * 25;
    state.score += gained;
    if (state.hint && Math.hypot(state.hint.x - hit.x, state.hint.y - hit.y) < 90) state.hint = null;
    for (const p of [0, 1]) state.bursts.push({ panel: p, x: hit.x, y: hit.y, at: now() });
    playFound(state.streak);
    if (remaining() === 0) {
      finishLevel();
    } else {
      setMessage(`Found it — ${hit.label}!  +${gained}   ·   ${remaining()} to find`, 3400);
      announce(`Found: ${hit.label}. ${remaining()} remaining.`);
    }
  } else {
    const already = scene.differences.some(
      (d) => state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r,
    );
    if (already) {
      setMessage('That one is already ringed — keep hunting!', 2200);
      playTick();
      return;
    }
    state.mistakes += 1;
    state.streak = 0;
    state.score = Math.max(0, state.score - 50);
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.marks.push({ panel, x, y, at: now() });
    playMiss();
    if (state.mistakes >= MAX_MISTAKES) {
      failLevel('Out of hearts!');
    } else {
      setMessage(`Not there — minus 5 seconds. ${MAX_MISTAKES - state.mistakes} hearts left.`, 2600);
      announce(`Miss. ${MAX_MISTAKES - state.mistakes} hearts left.`);
    }
  }
}

function finishLevel() {
  const timeBonus = Math.round(state.timeLeft) * 5;
  const heartBonus = (MAX_MISTAKES - state.mistakes) * 40;
  state.score += timeBonus + heartBonus;
  state.levelScores[state.level] = { timeBonus, heartBonus };
  state.screen = state.level === SCENES.length - 1 ? 'results' : 'complete';
  playComplete();
  announce(state.screen === 'results' ? 'All scenes complete!' : 'Scene complete!');
}

function failLevel(reason) {
  state.screen = 'failed';
  state.failReason = reason;
  playFailed();
  announce(reason);
}

function useHint() {
  if (state.screen !== 'play' || state.paused) return;
  const left = SCENES[state.level].differences.filter((d) => !state.found.has(d.id));
  if (!left.length) return;
  const pick = left[Math.floor(Math.random() * left.length)];
  // Point at a neighbourhood, not the exact spot: the ring is offset so the
  // player still has to look, but the search area shrinks a lot.
  const angle = Math.random() * Math.PI * 2;
  state.hint = {
    x: Math.min(PANEL_W - 70, Math.max(70, pick.x + Math.cos(angle) * 46)),
    y: Math.min(PANEL_H - 70, Math.max(70, pick.y + Math.sin(angle) * 46)),
    until: now() + 5200,
  };
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - HINT_COST);
  playHint();
  setMessage(`Hint spent (−${HINT_COST}) — look inside the pulsing ring!`, 3200);
}

// ------------------------------------------------------------- drawing
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(str, x, y, size, colour, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}
function heart(x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -13, 0, -7);
  ctx.bezierCurveTo(6, -13, 11, -4, 0, 6);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d7a' : 'rgba(255,255,255,0.16)';
  ctx.fill();
  ctx.restore();
}

function drawBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#141b3d');
  g.addColorStop(0.6, '#1d2450');
  g.addColorStop(1, '#10142e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // faint twin moons in the backdrop corners
  for (const [x, flip] of [[52, 1], [1228, -1]]) {
    ctx.beginPath(); ctx.arc(x, 44, 17, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(247,232,184,0.85)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + 8 * flip, 38, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#171e42'; ctx.fill();
  }
}

const buttons = [];
function button(id, x, y, w, h, label, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = opts.primary ? (hover ? '#ffb35c' : '#f28c28') : (hover ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.12)');
  ctx.fill();
  if (!opts.primary) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke(); }
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.primary ? '#2a1802' : '#f4f1e6', 'center', 800);
  buttons.push({ id, x, y, w, h });
}

function drawHud() {
  const scene = SCENES[state.level];
  text('TWINLIGHT HARBOURS', 92, 34, 25, '#f7e8b8', 'left', 900);
  text(scene.name.toUpperCase(), 92, 64, 16, '#a9b4e8', 'left', 700);
  // the big remaining counter, centre stage
  const left = remaining();
  rr(500, 14, 280, 72, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,232,184,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(left === 0 ? 'ALL FOUND!' : `${left} TO FIND`, 640, 42, 40, '#ffd76e', 'center', 900);
  // pips: one per difference, gold when found
  const total = scene.differences.length;
  const pipGap = 26;
  const startX = 640 - ((total - 1) * pipGap) / 2;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(startX + i * pipGap, 72, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found.size ? '#ffd76e' : 'rgba(255,255,255,0.22)';
    ctx.fill();
    if (i < state.found.size) {
      ctx.strokeStyle = '#fff3d6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX + i * pipGap - 3.5, 72);
      ctx.lineTo(startX + i * pipGap - 1, 75);
      ctx.lineTo(startX + i * pipGap + 4, 68.5);
      ctx.stroke();
    }
  }
  // hearts, streak, score and clock across the right of the header
  for (let i = 0; i < MAX_MISTAKES; i++) {
    heart(824 + i * 30, 34, 1.15, i < MAX_MISTAKES - state.mistakes);
  }
  if (state.streak >= 2) text(`${state.streak} IN A ROW`, 812, 64, 18, '#ffb35c', 'left', 800);
  text(`SCORE ${state.score}`, 1188, 32, 24, '#f4f1e6', 'right', 900);
  const mins = Math.floor(state.timeLeft / 60);
  const secs = Math.floor(state.timeLeft % 60);
  const clockColour = state.timeLeft < 30 ? '#ff5d7a' : '#8fe3d0';
  text(`TIME ${mins}:${String(secs).padStart(2, '0')}`, 1188, 62, 22, clockColour, 'right', 800);
  // time bar under the header
  const frac = Math.max(0, state.timeLeft / scene.timeLimit);
  rr(24, 94, W - 48, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  rr(24, 94, (W - 48) * frac, 8, 4);
  ctx.fillStyle = state.timeLeft < 30 ? '#ff5d7a' : '#2e9e94';
  ctx.fill();
}

function drawPanels() {
  const t = now();
  for (const [panel, px, img] of [[0, LEFT_X, leftPanel], [1, RIGHT_X, rightPanel]]) {
    // frame with a soft shadow
    rr(px - 6, PANEL_Y - 6, PANEL_W + 12, PANEL_H + 12, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    rr(px - 4, PANEL_Y - 4, PANEL_W + 8, PANEL_H + 8, 14);
    ctx.fillStyle = panel === 0 ? '#f7e8b8' : '#8fe3d0';
    ctx.fill();
    if (img) ctx.drawImage(img, px, PANEL_Y);
    // found rings on BOTH panels, with a gentle pulse
    const scene = SCENES[state.level];
    for (const d of scene.differences) {
      if (!state.found.has(d.id)) continue;
      const pulse = 1 + Math.sin(t / 320) * 0.045;
      ctx.beginPath();
      ctx.arc(px + d.x, PANEL_Y + d.y, (d.r - 4) * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffcf3f';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + d.x, PANEL_Y + d.y, (d.r - 4) * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // tick badge at the ring's shoulder
      ctx.beginPath();
      ctx.arc(px + d.x + (d.r - 6) * 0.72, PANEL_Y + d.y - (d.r - 6) * 0.72, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#2e9e5f';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px + d.x + (d.r - 6) * 0.72 - 5, PANEL_Y + d.y - (d.r - 6) * 0.72);
      ctx.lineTo(px + d.x + (d.r - 6) * 0.72 - 1.5, PANEL_Y + d.y - (d.r - 6) * 0.72 + 4);
      ctx.lineTo(px + d.x + (d.r - 6) * 0.72 + 5.5, PANEL_Y + d.y - (d.r - 6) * 0.72 - 4.5);
      ctx.stroke();
    }
    // hint ring
    if (state.hint && t < state.hint.until && state.screen === 'play') {
      const hp = 62 + Math.sin(t / 180) * 9;
      ctx.beginPath();
      ctx.arc(px + state.hint.x, PANEL_Y + state.hint.y, hp, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(242,167,195,0.95)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 9]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // miss crosses fade out
    for (const m of state.marks) {
      if (m.panel !== panel) continue;
      const age = t - m.at;
      if (age > 900) continue;
      const a = 1 - age / 900;
      ctx.strokeStyle = `rgba(255,70,90,${a})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px + m.x - 13, PANEL_Y + m.y - 13);
      ctx.lineTo(px + m.x + 13, PANEL_Y + m.y + 13);
      ctx.moveTo(px + m.x + 13, PANEL_Y + m.y - 13);
      ctx.lineTo(px + m.x - 13, PANEL_Y + m.y + 13);
      ctx.stroke();
    }
    // found bursts: a ring of sparks expanding from the find
    for (const b of state.bursts) {
      if (b.panel !== panel) continue;
      const age = t - b.at;
      if (age > 700) continue;
      const f = age / 700;
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 2;
        const dist = 14 + f * 52;
        ctx.beginPath();
        ctx.arc(px + b.x + Math.cos(angle) * dist, PANEL_Y + b.y + Math.sin(angle) * dist, 4 * (1 - f) + 1, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,215,110,${1 - f})`;
        ctx.fill();
      }
    }
    // keyboard crosshair
    if (state.crosshair.active && state.crosshair.panel === panel && state.screen === 'play') {
      const cx = px + state.crosshair.x;
      const cy = PANEL_Y + state.crosshair.y;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffcf3f';
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 14, cy);
      ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 34, cy);
      ctx.moveTo(cx, cy - 34); ctx.lineTo(cx, cy - 14);
      ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy + 34);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffcf3f'; ctx.fill();
    }
    // panel caption pill, tucked into the top-left corner of the picture
    rr(px + 12, PANEL_Y + 12, 118, 30, 15);
    ctx.fillStyle = 'rgba(12,14,38,0.72)';
    ctx.fill();
    text(panel === 0 ? 'ORIGINAL' : 'THE TWIN', px + 71, PANEL_Y + 28, 15, panel === 0 ? '#f7e8b8' : '#8fe3d0', 'center', 800);
  }
  // magnifier lens follows the mouse over a panel
  if (state.screen === 'play' && state.mouse.panel >= 0 && !state.crosshair.active) {
    const px = state.mouse.panel === 0 ? LEFT_X : RIGHT_X;
    const img = state.mouse.panel === 0 ? leftPanel : rightPanel;
    const mx = state.mouse.x;
    const my = state.mouse.y;
    const lx = mx - px;
    const ly = my - PANEL_Y;
    const R = 74;
    const zoom = 2.1;
    ctx.save();
    ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2); ctx.clip();
    if (img) {
      ctx.drawImage(img, lx - R / zoom, ly - R / zoom, (2 * R) / zoom, (2 * R) / zoom, mx - R, my - R, 2 * R, 2 * R);
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2);
    ctx.strokeStyle = '#f7e8b8'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(mx, my, R - 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(20,20,50,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    // handle
    ctx.strokeStyle = '#8a5c34';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx + R * 0.72, my + R * 0.72);
    ctx.lineTo(mx + R * 0.72 + 34, my + R * 0.72 + 34);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,207,63,0.95)'; ctx.fill();
  }
}

function drawFooter() {
  const t = now();
  if (state.message && t < state.messageUntil) {
    text(state.message, 640, 688, 21, '#f4f1e6', 'center', 700);
  } else if (state.screen === 'play') {
    text('Click a difference in either picture · Arrow keys + Enter work too · H hint · P pause · M mute', 640, 688, 17, 'rgba(200,208,245,0.8)', 'center', 600);
  }
  if (state.screen === 'play') {
    button('hint', 24, 664, 168, 44, `Hint (-${HINT_COST})`);
    button('pause', 1088, 664, 168, 44, state.paused ? 'Resume' : 'Pause');
  }
}

function drawTitle() {
  drawBackdrop();
  // preview: first scene, plain and twin, dimmed behind the title card
  const scene = SCENES[0];
  if (!leftPanel) {
    leftPanel = makePanel(scene, new Set());
    rightPanel = makePanel(scene, new Set(scene.differences.map((d) => d.id)));
  }
  ctx.globalAlpha = 0.9;
  ctx.drawImage(leftPanel, LEFT_X, PANEL_Y, PANEL_W, PANEL_H);
  ctx.drawImage(rightPanel, RIGHT_X, PANEL_Y, PANEL_W, PANEL_H);
  ctx.globalAlpha = 1;
  const shade = ctx.createLinearGradient(0, 90, 0, H);
  shade.addColorStop(0, 'rgba(10,12,34,0.25)');
  shade.addColorStop(0.45, 'rgba(10,12,34,0.62)');
  shade.addColorStop(1, 'rgba(10,12,34,0.88)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  text('TWINLIGHT HARBOURS', 640, 118, 64, '#f7e8b8', 'center', 900);
  text('SPOT THE DIFFERENCE', 640, 168, 30, '#8fe3d0', 'center', 800);
  text('Two pictures, nearly twins. Ring every difference hiding between them —', 640, 216, 21, '#e8eaf8', 'center', 600);
  text('in either picture — before the clock and your five hearts run out.', 640, 244, 21, '#e8eaf8', 'center', 600);
  // scene cards
  SCENES.forEach((s, i) => {
    const x = 190 + i * 310;
    rr(x, 292, 280, 150, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(247,232,184,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(['Scene 1', 'Scene 2', 'Scene 3'][i], x + 140, 336, 19, '#8fe3d0', 'center', 800);
    text(s.short, x + 140, 382, 21, '#f4f1e6', 'center', 800);
    text(`${s.differences.length} differences · ${Math.floor(s.timeLimit / 60)}:${String(s.timeLimit % 60).padStart(2, '0')}`, x + 140, 410, 17, '#a9b4e8', 'center', 700);
  });
  button('start', 490, 486, 300, 64, 'Start hunting', { primary: true, size: 26 });
  text('Mouse or keyboard · H for a hint (−150) · streaks earn bonus points · wrong clicks cost 5 seconds', 640, 592, 18, 'rgba(220,226,255,0.85)', 'center', 600);
  text(`${totalDifferences()} differences across 3 scenes — can you ring them all?`, 640, 624, 18, '#ffd76e', 'center', 700);
}

function drawOverlayCard(title, lines, primaryLabel, primaryId) {
  ctx.fillStyle = 'rgba(8,10,30,0.62)';
  ctx.fillRect(0, 0, W, H);
  rr(340, 150, 600, 420, 26);
  ctx.fillStyle = '#1d2450';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,232,184,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(title, 640, 216, 46, '#f7e8b8', 'center', 900);
  lines.forEach(([str, size, colour], i) => {
    text(str, 640, 282 + i * 42, size, colour, 'center', 700);
  });
  button(primaryId, 490, 478, 300, 60, primaryLabel, { primary: true, size: 24 });
}

function draw() {
  buttons.length = 0;
  if (state.screen === 'title') {
    drawTitle();
    return;
  }
  drawBackdrop();
  drawHud();
  drawPanels();
  drawFooter();
  if (state.paused && state.screen === 'play') {
    ctx.fillStyle = 'rgba(8,10,30,0.66)';
    ctx.fillRect(0, 0, W, H);
    text('Paused', 640, 320, 54, '#f7e8b8', 'center', 900);
    text('The twins wait patiently. Press P or Resume to keep hunting.', 640, 376, 21, '#e8eaf8', 'center', 600);
    button('resume', 520, 420, 240, 56, 'Resume', { primary: true, size: 23 });
  }
  if (state.screen === 'complete') {
    const s = state.levelScores[state.level] || { timeBonus: 0, heartBonus: 0 };
    const scene = SCENES[state.level];
    drawOverlayCard('Scene complete!', [
      [`${scene.short} — all ${scene.differences.length} differences ringed`, 22, '#e8eaf8'],
      [`Time bonus +${s.timeBonus}   ·   Heart bonus +${s.heartBonus}`, 20, '#8fe3d0'],
      [`Score so far: ${state.score}`, 30, '#ffd76e'],
      [`Next: ${SCENES[state.level + 1].name} — ${SCENES[state.level + 1].blurb}`, 17, '#a9b4e8'],
    ], 'Next scene', 'next');
  }
  if (state.screen === 'failed') {
    const scene = SCENES[state.level];
    drawOverlayCard('The twins win this round', [
      [state.failReason || 'Out of time!', 24, '#ff9db0'],
      [`You ringed ${state.found.size} of ${scene.differences.length} in ${scene.short}.`, 21, '#e8eaf8'],
      [`${remaining()} ${remaining() === 1 ? 'difference is' : 'differences are'} still hiding.`, 20, '#a9b4e8'],
      [`Score: ${state.score}`, 28, '#ffd76e'],
    ], 'Try again', 'retry');
  }
  if (state.screen === 'results') {
    const stars = state.mistakes === 0 && state.hintsUsed === 0 ? '★★★' : state.hintsUsed <= 2 ? '★★☆' : '★☆☆';
    drawOverlayCard('Master of the Twinlight!', [
      [`All ${totalDifferences()} differences ringed across 3 scenes`, 22, '#e8eaf8'],
      [stars, 44, '#ffd76e'],
      [`Final score: ${state.score}`, 34, '#ffd76e'],
      [`Best streak ${state.bestStreak} · hints used ${state.hintsUsed}`, 20, '#8fe3d0'],
    ], 'Play again', 'again');
  }
}

// -------------------------------------------------------------- input
function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}
function panelAt(x, y) {
  if (y < PANEL_Y || y > PANEL_Y + PANEL_H) return -1;
  if (x >= LEFT_X && x <= LEFT_X + PANEL_W) return 0;
  if (x >= RIGHT_X && x <= RIGHT_X + PANEL_W) return 1;
  return -1;
}

canvas.addEventListener('pointermove', (event) => {
  const p = toLogical(event);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
  state.mouse.panel = panelAt(p.x, p.y);
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toLogical(event);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      pressButton(b.id);
      return;
    }
  }
  const panel = panelAt(p.x, p.y);
  if (panel >= 0 && state.screen === 'play' && !state.paused) {
    const px = panel === 0 ? LEFT_X : RIGHT_X;
    markAt(panel, p.x - px, p.y - PANEL_Y);
  }
});

function pressButton(id) {
  playTick();
  if (id === 'start') startLevel(0, false);
  else if (id === 'next') startLevel(state.level + 1, true);
  else if (id === 'retry') startLevel(state.level, true);
  else if (id === 'again') { state.screen = 'title'; leftPanel = null; }
  else if (id === 'hint') useHint();
  else if (id === 'pause' || id === 'resume') state.paused = !state.paused;
}

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'm' || key === 'M') {
    setMuted(!isMuted());
    setMessage(isMuted() ? 'Sound off' : 'Sound on', 1600);
    return;
  }
  if (state.screen === 'title' && (key === 'Enter' || key === ' ')) {
    startLevel(0, false);
    event.preventDefault();
    return;
  }
  if ((state.screen === 'complete' || state.screen === 'failed' || state.screen === 'results') && key === 'Enter') {
    pressButton(state.screen === 'complete' ? 'next' : state.screen === 'failed' ? 'retry' : 'again');
    return;
  }
  if (state.screen !== 'play') return;
  if (key === 'p' || key === 'P' || key === 'Escape') { state.paused = !state.paused; return; }
  if (state.paused) return;
  if (key === 'h' || key === 'H') { useHint(); return; }
  const step = event.shiftKey ? 42 : 14;
  const ch = state.crosshair;
  if (key.startsWith('Arrow')) {
    ch.active = true;
    if (key === 'ArrowLeft') ch.x = Math.max(8, ch.x - step);
    if (key === 'ArrowRight') ch.x = Math.min(PANEL_W - 8, ch.x + step);
    if (key === 'ArrowUp') ch.y = Math.max(8, ch.y - step);
    if (key === 'ArrowDown') ch.y = Math.min(PANEL_H - 8, ch.y + step);
    event.preventDefault();
  } else if (key === 'Tab') {
    ch.active = true;
    ch.panel = 1 - ch.panel;
    event.preventDefault();
  } else if ((key === 'Enter' || key === ' ') && ch.active) {
    markAt(ch.panel, ch.x, ch.y);
    event.preventDefault();
  }
});

// --------------------------------------------------------------- loop
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function frame(t) {
  const dt = Math.min(0.05, (t - lastFrame) / 1000);
  lastFrame = t;
  if (state.screen === 'play' && !state.paused && !shotMode) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      failLevel('Out of time!');
    }
  }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw();
  requestAnimationFrame(frame);
}

// Screenshot states (?shot=...): deterministic, real gameplay renders with a
// fixed clock and a partly-ringed scene, used for the entry screenshots.
function applyShot() {
  const shot = params.get('shot');
  state.frozenAt = 100000;
  if (shot === 'title') {
    state.screen = 'title';
    return;
  }
  const setups = {
    harbour: { level: 0, found: 4, score: 1450, streak: 3, mistakes: 1, time: 148, mousePanel: 0, mouseAt: [214, 338] },
    market: { level: 1, found: 5, score: 2980, streak: 4, mistakes: 1, time: 176, mousePanel: 0, mouseAt: [140, 384] },
    reef: { level: 2, found: 6, score: 4610, streak: 5, mistakes: 2, time: 203, mousePanel: 0, mouseAt: [176, 306] },
    complete: { level: 1, found: 9, score: 3740, streak: 6, mistakes: 1, time: 96, mousePanel: -1, mouseAt: [0, 0] },
  };
  const setup = setups[shot] || setups.harbour;
  startLevel(setup.level, false);
  const scene = SCENES[setup.level];
  scene.differences.slice(0, setup.found).forEach((d) => state.found.add(d.id));
  state.totalFound = setup.found;
  state.score = setup.score;
  state.streak = setup.streak;
  state.bestStreak = setup.streak;
  state.mistakes = setup.mistakes;
  state.timeLeft = setup.time;
  state.message = '';
  state.messageUntil = 0;
  if (shot === 'complete') {
    state.levelScores[setup.level] = { timeBonus: 480, heartBonus: 160 };
    state.screen = 'complete';
  }
  if (setup.mousePanel >= 0) {
    const px = setup.mousePanel === 0 ? LEFT_X : RIGHT_X;
    state.mouse.x = px + setup.mouseAt[0];
    state.mouse.y = PANEL_Y + setup.mouseAt[1];
    state.mouse.panel = setup.mousePanel;
  }
}
if (shotMode) applyShot();

requestAnimationFrame(frame);
