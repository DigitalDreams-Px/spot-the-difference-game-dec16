// Procedural painters for the three Twinlight Harbours scenes. Every picture
// is drawn with canvas paths at panel size (600 x 520); nothing is loaded.
// paintScene(ctx, scene, altered) draws the plain picture when `altered` is
// empty and the twin picture when it holds every difference id, so the two
// panels are identical except exactly where a difference says they are not.

import { PANEL_W, PANEL_H } from './scenes.js';

// Deterministic scatter so stars, sparkles and pebbles never move between
// the two panels (a moving speck would look like an unfair difference).
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circ(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ell(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, width = 3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}
function grad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}
function cloud(ctx, x, y, s, fill) {
  ell(ctx, x, y, 46 * s, 20 * s, fill);
  ell(ctx, x - 30 * s, y + 6 * s, 32 * s, 15 * s, fill);
  ell(ctx, x + 32 * s, y + 6 * s, 34 * s, 16 * s, fill);
  ell(ctx, x + 2 * s, y - 13 * s, 30 * s, 18 * s, fill);
}
function gull(ctx, x, y, s, stroke) {
  ctx.beginPath();
  ctx.arc(x - 11 * s, y, 11 * s, Math.PI * 1.08, Math.PI * 1.92);
  ctx.arc(x + 11 * s, y, 11 * s, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
}
function star(ctx, x, y, r, fill, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function flagString(ctx, x1, y1, x2, y2, sag, colours, flipIndex, flipColour) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  ctx.strokeStyle = 'rgba(40,30,60,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    const colour = i === flipIndex && flipColour ? flipColour : colours[i % colours.length];
    poly(ctx, [[x - 10, y], [x + 10, y], [x, y + 22]], colour);
  }
}

// ---------------------------------------------------------------- harbour
function paintHarbour(ctx, alt) {
  ctx.fillStyle = grad(ctx, 0, 340, [[0, '#7ec8e8'], [0.55, '#bfe6f2'], [1, '#ffe3b3']]);
  ctx.fillRect(0, 0, PANEL_W, 345);
  // sun with a soft halo, low over the headland
  circ(ctx, 438, 118, 58, 'rgba(255,214,120,0.35)');
  circ(ctx, 438, 118, 38, '#ffd76e');
  circ(ctx, 438, 118, 31, '#ffe89a');
  if (!alt.has('cloud')) cloud(ctx, 118, 68, 1, 'rgba(255,255,255,0.95)');
  cloud(ctx, 282, 52, 0.8, 'rgba(255,255,255,0.85)');
  cloud(ctx, 540, 44, 0.65, 'rgba(255,255,255,0.8)');
  // distant headlands
  poly(ctx, [[0, 300], [90, 238], [190, 282], [270, 250], [360, 300], [360, 345], [0, 345]], '#7fae9d');
  poly(ctx, [[330, 310], [430, 252], [600, 296], [600, 345], [330, 345]], '#5d947f');
  poly(ctx, [[0, 322], [140, 282], [300, 318], [600, 322], [600, 348], [0, 348]], '#4c7f6d');
  // gulls
  gull(ctx, 210, 118, 1, '#33566b');
  gull(ctx, 258, 142, 0.8, '#33566b');
  gull(ctx, 96, 150, 0.9, '#33566b');
  if (alt.has('gull')) gull(ctx, 362, 92, 1, '#33566b');
  // sea
  ctx.fillStyle = grad(ctx, 340, PANEL_H, [[0, '#3d9db8'], [0.4, '#2b82a4'], [1, '#1d6488']]);
  ctx.fillRect(0, 340, PANEL_W, PANEL_H - 340);
  const sparkle = rng(41);
  ctx.strokeStyle = 'rgba(255,240,200,0.55)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = 14 + sparkle() * 560;
    const y = 356 + sparkle() * 140;
    const w = 10 + sparkle() * 26;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  // sun glitter path
  ctx.fillStyle = 'rgba(255,215,110,0.28)';
  poly(ctx, [[408, 344], [470, 344], [492, 520], [386, 520]], 'rgba(255,215,110,0.22)');
  // lighthouse on its rock, right side
  poly(ctx, [[448, 352], [548, 352], [532, 318], [466, 318]], '#6b6f7d');
  poly(ctx, [[466, 318], [532, 318], [522, 300], [476, 300]], '#7d8191');
  const stripe = alt.has('lighthouse') ? '#1f9e94' : '#e14b4b';
  poly(ctx, [[478, 302], [520, 302], [514, 196], [484, 196]], '#fdf6ec');
  poly(ctx, [[480, 272], [518, 272], [516, 244], [482, 244]], stripe);
  poly(ctx, [[483, 222], [515, 222], [514, 196], [484, 196]], stripe);
  rr(ctx, 480, 172, 38, 26, 4); ctx.fillStyle = '#2c3e50'; ctx.fill();
  circ(ctx, 499, 185, 9, '#ffe89a');
  poly(ctx, [[474, 174], [524, 174], [499, 148]], '#c93a3a');
  rr(ctx, 492, 282, 14, 20, 6); ctx.fillStyle = '#2c3e50'; ctx.fill();
  // cottage, left
  rr(ctx, 42, 262, 112, 88, 4); ctx.fillStyle = '#fdf1dc'; ctx.fill();
  poly(ctx, [[32, 266], [98, 216], [164, 266]], '#b5542f');
  poly(ctx, [[32, 266], [98, 216], [164, 266], [152, 266], [98, 228], [44, 266]], '#cf6a3d');
  rr(ctx, 126, 224, 16, 30, 2); ctx.fillStyle = '#8a8f9c'; ctx.fill();
  cloud(ctx, 140, 206, 0.32, 'rgba(255,255,255,0.75)');
  const win = alt.has('window') ? '#33566b' : '#ffd76e';
  rr(ctx, 80, 286, 32, 32, 3); ctx.fillStyle = win; ctx.fill();
  line(ctx, 96, 286, 96, 318, '#8a5a33', 3);
  line(ctx, 80, 302, 112, 302, '#8a5a33', 3);
  rr(ctx, 122, 296, 24, 54, 8); ctx.fillStyle = '#2e7d74'; ctx.fill();
  circ(ctx, 140, 324, 3, '#ffd76e');
  // flower boxes and path stones
  rr(ctx, 74, 320, 44, 10, 3); ctx.fillStyle = '#8a5a33'; ctx.fill();
  for (const fx of [82, 96, 110]) { circ(ctx, fx, 318, 5, '#e86a92'); circ(ctx, fx, 318, 2, '#fff3b0'); }
  // big fishing boat, centre
  line(ctx, 240, 356, 240, 238, '#6b4423', 5);
  const sail = alt.has('sail') ? '#ff7a59' : '#fdf6ec';
  poly(ctx, [[246, 244], [246, 350], [306, 350]], sail);
  poly(ctx, [[234, 252], [234, 350], [188, 350]], '#ffe3b3');
  poly(ctx, [[240, 238], [272, 248], [240, 258]], '#e14b4b');
  poly(ctx, [[168, 354], [318, 354], [292, 392], [192, 392]], '#2e6f8e');
  poly(ctx, [[168, 354], [318, 354], [310, 368], [176, 368]], '#e8b04b');
  circ(ctx, 214, 378, 6, '#fdf6ec'); circ(ctx, 244, 378, 6, '#fdf6ec'); circ(ctx, 274, 378, 6, '#fdf6ec');
  ell(ctx, 243, 398, 78, 7, 'rgba(20,70,95,0.35)');
  // small boat, right of centre
  line(ctx, 408, 388, 408, 322, '#6b4423', 4);
  poly(ctx, [[412, 328], [412, 384], [448, 384]], '#a8d8c8');
  poly(ctx, [[372, 386], [456, 386], [440, 408], [386, 408]], '#c93a3a');
  ell(ctx, 414, 414, 46, 6, 'rgba(20,70,95,0.35)');
  // bunting from cottage to mast
  flagString(ctx, 156, 238, 238, 244, 44, ['#e14b4b', '#ffd76e', '#2e9e94', '#f28bb4'], -1, null);
  flagString(ctx, 242, 240, 420, 210, 52, ['#2e9e94', '#f28bb4', '#ffd76e', '#5b8dd9'], alt.has('bunting') ? 4 : -1, '#7b4fd0');
  // dock planks along the bottom
  ctx.fillStyle = '#9a6b40';
  ctx.fillRect(0, 470, PANEL_W, 50);
  ctx.fillStyle = '#8a5c34';
  for (let x = 0; x < PANEL_W; x += 60) ctx.fillRect(x, 470, 3, 50);
  ctx.fillRect(0, 492, PANEL_W, 3);
  for (const px of [30, 210, 390, 560]) { rr(ctx, px, 448, 14, 34, 3); ctx.fillStyle = '#6b4423'; ctx.fill(); }
  // fish signpost on the dock
  line(ctx, 398, 470, 398, 396, '#6b4423', 6);
  const dir = alt.has('sign') ? -1 : 1;
  ctx.save();
  ctx.translate(398, 322);
  ctx.scale(dir, 1);
  ell(ctx, 0, 0, 34, 15, '#e8b04b');
  poly(ctx, [[30, 0], [50, -14], [50, 14]], '#d99a2b');
  circ(ctx, -18, -3, 4, '#2c3e50');
  ctx.beginPath(); ctx.arc(-6, 0, 11, -1.1, 1.1); ctx.strokeStyle = '#b57a1e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  line(ctx, 398, 338, 398, 396, '#6b4423', 6);
  // crates and barrels, bottom left
  rr(ctx, 52, 424, 92, 62, 4); ctx.fillStyle = '#c98d54'; ctx.fill();
  ctx.strokeStyle = '#9a6b40'; ctx.lineWidth = 4; ctx.strokeRect(52, 424, 92, 62);
  line(ctx, 52, 455, 144, 455, '#9a6b40', 4);
  if (!alt.has('crate')) star(ctx, 98, 455, 17, '#e14b4b');
  rr(ctx, 150, 442, 62, 44, 4); ctx.fillStyle = '#b57f47'; ctx.fill();
  ctx.strokeStyle = '#8a5c34'; ctx.strokeRect(150, 442, 62, 44);
  ell(ctx, 238, 462, 22, 26, '#7d5a8c');
  ell(ctx, 238, 440, 22, 7, '#9778ab');
  line(ctx, 216, 456, 260, 456, '#5d4270', 4);
  // coiled rope and a bucket
  ctx.beginPath(); ctx.arc(330, 478, 20, 0, Math.PI * 2); ctx.strokeStyle = '#d9c08a'; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(330, 478, 11, 0, Math.PI * 2); ctx.stroke();
  poly(ctx, [[452, 452], [486, 452], [480, 486], [458, 486]], '#5b8dd9');
  ell(ctx, 469, 452, 17, 5, '#8fb6e8');
  // buoy bobbing right
  const buoyTop = alt.has('buoy') ? '#2e9e94' : '#e14b4b';
  const buoyBand = alt.has('buoy') ? '#e14b4b' : '#fdf6ec';
  poly(ctx, [[522, 408], [540, 452], [504, 452]], buoyTop);
  poly(ctx, [[513, 430], [531, 430], [536, 444], [508, 444]], buoyBand);
  circ(ctx, 522, 404, 6, '#ffd76e');
  ell(ctx, 522, 458, 30, 6, 'rgba(20,70,95,0.4)');
}

// ----------------------------------------------------------------- market
function lantern(ctx, x, y, r, body, glow) {
  circ(ctx, x, y, r * 1.7, glow);
  ell(ctx, x, y, r, r * 1.18, body);
  ctx.strokeStyle = 'rgba(90,30,20,0.35)';
  ctx.lineWidth = 1.6;
  for (const f of [-0.6, -0.3, 0, 0.3, 0.6]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(2, r * Math.cos(f * 1.2)), r * 1.18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  rr(ctx, x - r * 0.42, y - r * 1.32, r * 0.84, 6, 2); ctx.fillStyle = '#7a3b1e'; ctx.fill();
  rr(ctx, x - r * 0.42, y + r * 1.18, r * 0.84, 6, 2); ctx.fillStyle = '#7a3b1e'; ctx.fill();
  line(ctx, x, y + r * 1.32, x, y + r * 1.32 + 12, '#e8b04b', 3);
}
function paintMarket(ctx, alt) {
  ctx.fillStyle = grad(ctx, 0, PANEL_H, [[0, '#141b3d'], [0.55, '#2a2350'], [1, '#3d2a55']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  const stars = rng(97);
  for (let i = 0; i < 110; i++) {
    const x = stars() * PANEL_W;
    const y = stars() * 240;
    circ(ctx, x, y, stars() * 1.7 + 0.6, `rgba(255,246,220,${0.35 + stars() * 0.6})`);
  }
  // crescent moon (flips in the twin)
  circ(ctx, 522, 68, 34, '#f7e8b8');
  circ(ctx, 522 + (alt.has('moon') ? -16 : 16), 58, 30, '#1b2148');
  // rooftops silhouette
  poly(ctx, [[0, 250], [70, 206], [150, 250], [230, 198], [330, 250], [420, 204], [510, 250], [600, 214], [600, 520], [0, 520]], '#1d1838');
  poly(ctx, [[0, 250], [70, 206], [150, 250]], '#2c2450');
  poly(ctx, [[230, 198], [330, 250], [420, 204], [510, 250]], '#2c2450');
  // lit windows in the houses behind
  const winRng = rng(7);
  for (let i = 0; i < 26; i++) {
    const x = 16 + winRng() * 560;
    const y = 258 + winRng() * 60;
    if (x > 244 && x < 376) continue; // keep the lane between the stalls clear
    rr(ctx, x, y, 11, 15, 2);
    ctx.fillStyle = winRng() > 0.35 ? 'rgba(255,205,110,0.9)' : 'rgba(120,130,180,0.5)';
    ctx.fill();
  }
  // cat on the middle roof
  if (!alt.has('cat')) {
    // moonlit silhouette: deep violet body, pale rim along the back
    ell(ctx, 318, 206, 24, 13, '#332a63');
    circ(ctx, 296, 194, 11, '#332a63');
    poly(ctx, [[288, 188], [290, 176], [297, 185]], '#332a63');
    poly(ctx, [[300, 185], [306, 175], [308, 187]], '#332a63');
    ctx.beginPath();
    ctx.arc(344, 196, 16, Math.PI * 0.9, Math.PI * 1.9);
    ctx.strokeStyle = '#332a63'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(318, 203, 23, 12, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.strokeStyle = 'rgba(200,205,255,0.65)'; ctx.lineWidth = 2.5; ctx.stroke();
    circ(ctx, 292, 194, 2.2, '#ffd76e'); circ(ctx, 300, 194, 2.2, '#ffd76e');
    ell(ctx, 318, 214, 26, 4, 'rgba(0,0,0,0.35)');
  }
  // balloon that only drifts into the twin
  if (alt.has('balloon')) {
    ell(ctx, 392, 104, 24, 30, '#e86a92');
    ell(ctx, 383, 92, 8, 13, 'rgba(255,255,255,0.45)');
    poly(ctx, [[387, 134], [397, 134], [392, 142]], '#c94f78');
    ctx.beginPath();
    ctx.moveTo(392, 142);
    ctx.quadraticCurveTo(382, 162, 394, 182);
    ctx.strokeStyle = 'rgba(255,240,220,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // strings of bulbs across the lane
  for (const [x1, y1, x2, y2, sag] of [[-10, 84, 300, 60, 64], [300, 60, 610, 92, 64], [-10, 168, 610, 150, 70]]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
    ctx.strokeStyle = 'rgba(10,8,30,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    const cols = ['#ffd76e', '#ff9e7a', '#8fe3d0', '#f2a7c3'];
    for (let i = 0; i < 13; i++) {
      const t = (i + 0.5) / 13;
      const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
      circ(ctx, x, y + 7, 8, 'rgba(255,215,140,0.22)');
      circ(ctx, x, y + 7, 4, cols[i % cols.length]);
    }
  }
  // big lanterns
  lantern(ctx, 108, 122, 24, alt.has('lantern') ? '#f2b63c' : '#e14b4b', 'rgba(255,150,90,0.20)');
  lantern(ctx, 214, 96, 17, '#f28bb4', 'rgba(242,139,180,0.18)');
  lantern(ctx, 486, 140, 20, '#2e9e94', 'rgba(80,220,200,0.16)');
  lantern(ctx, 556, 196, 15, '#f2b63c', 'rgba(255,190,90,0.18)');
  lantern(ctx, 52, 208, 15, '#7b6fd0', 'rgba(150,140,255,0.16)');
  // ground
  ctx.fillStyle = grad(ctx, 448, PANEL_H, [[0, '#4a3560'], [1, '#33244a']]);
  ctx.fillRect(0, 448, PANEL_W, PANEL_H - 448);
  const cobble = rng(23);
  ctx.strokeStyle = 'rgba(200,180,240,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const x = cobble() * PANEL_W;
    const y = 456 + cobble() * 56;
    ctx.beginPath(); ctx.ellipse(x, y, 16 + cobble() * 14, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // left fruit stall
  line(ctx, 62, 448, 62, 268, '#6b4423', 7);
  line(ctx, 234, 448, 234, 268, '#6b4423', 7);
  const awnA = alt.has('awning') ? '#2e9e94' : '#e14b4b';
  for (let i = 0; i < 8; i++) {
    poly(ctx, [[44 + i * 26, 268], [70 + i * 26, 268], [64 + i * 26, 226], [50 + i * 26, 226]], i % 2 ? '#fdf1dc' : awnA);
  }
  rr(ctx, 52, 398, 192, 16, 3); ctx.fillStyle = '#8a5c34'; ctx.fill();
  rr(ctx, 60, 414, 176, 34, 3); ctx.fillStyle = '#6e4525'; ctx.fill();
  // fruit piles: oranges, or plums in the twin
  const fruit = alt.has('fruit') ? '#7b4fd0' : '#f28c28';
  const fruitHi = alt.has('fruit') ? '#a582e8' : '#ffb35c';
  for (const [fx, fy] of [[104, 388], [128, 388], [152, 388], [116, 368], [140, 368], [128, 350]]) {
    circ(ctx, fx, fy, 14, fruit);
    circ(ctx, fx - 4, fy - 5, 4.5, fruitHi);
  }
  for (const [fx, fy] of [[182, 388], [204, 388], [193, 370]]) {
    circ(ctx, fx, fy, 12, '#c93a5e');
    circ(ctx, fx - 4, fy - 4, 4, '#e86a92');
  }
  ell(ctx, 128, 334, 9, 5, '#3f9e5f', -0.5);
  // hanging sign, right stall
  line(ctx, 388, 448, 388, 272, '#6b4423', 7);
  line(ctx, 556, 448, 556, 272, '#6b4423', 7);
  for (let i = 0; i < 8; i++) {
    poly(ctx, [[372 + i * 26, 272], [398 + i * 26, 272], [392 + i * 26, 232], [378 + i * 26, 232]], i % 2 ? '#fdf1dc' : '#5b4fa8');
  }
  rr(ctx, 380, 400, 184, 16, 3); ctx.fillStyle = '#8a5c34'; ctx.fill();
  rr(ctx, 388, 416, 168, 32, 3); ctx.fillStyle = '#6e4525'; ctx.fill();
  line(ctx, 456, 272, 456, 226, '#2c2450', 4);
  rr(ctx, 428, 226, 56, 64, 6); ctx.fillStyle = '#fdf1dc'; ctx.fill();
  ctx.strokeStyle = '#c93a3a'; ctx.lineWidth = 4; ctx.strokeRect(428, 226, 56, 64);
  if (alt.has('sign')) star(ctx, 456, 258, 17, '#c93a3a');
  else {
    ctx.beginPath(); ctx.arc(456, 258, 15, 0, Math.PI * 2);
    ctx.strokeStyle = '#c93a3a'; ctx.lineWidth = 6; ctx.stroke();
    circ(ctx, 456, 258, 4, '#c93a3a');
  }
  // spice jars on the right counter
  const jarCols = alt.has('jars')
    ? ['#2e9e94', '#e14b4b', '#f2b63c', '#7b4fd0']
    : ['#e14b4b', '#f2b63c', '#2e9e94', '#e86a92'];
  jarCols.forEach((colour, i) => {
    const x = 414 + i * 44;
    rr(ctx, x, 362, 32, 40, 7); ctx.fillStyle = colour; ctx.fill();
    rr(ctx, x + 3, 354, 26, 10, 4); ctx.fillStyle = '#8a5c34'; ctx.fill();
    rr(ctx, x + 6, 374, 20, 14, 3); ctx.fillStyle = 'rgba(255,246,230,0.85)'; ctx.fill();
  });
  // parasol between the stalls: folded, or open in the twin
  line(ctx, 318, 472, 318, 392, '#6b4423', 5);
  if (alt.has('umbrella')) {
    ctx.beginPath();
    ctx.arc(318, 430, 58, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#e86a92'; ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i + 0.5) * (Math.PI / 5);
      line(ctx, 318, 430, 318 + Math.cos(a) * 58, 430 + Math.sin(a) * 58, 'rgba(160,50,90,0.55)', 3);
    }
    circ(ctx, 318, 368, 5, '#ffd76e');
  } else {
    poly(ctx, [[318, 372], [334, 448], [302, 448]], '#e86a92');
    poly(ctx, [[318, 372], [326, 448], [310, 448]], '#d15584');
    circ(ctx, 318, 368, 5, '#ffd76e');
  }
  // crates and a stool in the lane
  rr(ctx, 256, 452, 52, 40, 4); ctx.fillStyle = '#8a5c34'; ctx.fill();
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 4; ctx.strokeRect(256, 452, 52, 40);
  circ(ctx, 270, 446, 10, '#f28c28'); circ(ctx, 292, 446, 10, '#f2b63c');
  rr(ctx, 338, 462, 40, 8, 3); ctx.fillStyle = '#5b4fa8'; ctx.fill();
  line(ctx, 346, 470, 342, 494, '#463d85', 5);
  line(ctx, 370, 470, 374, 494, '#463d85', 5);
}

// ------------------------------------------------------------------- reef
function fish(ctx, x, y, s, body, fin, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * s, s);
  ell(ctx, 0, 0, 20, 11, body);
  poly(ctx, [[16, 0], [30, -11], [30, 11]], fin);
  poly(ctx, [[-2, -9], [8, -18], [12, -8]], fin);
  circ(ctx, -11, -2, 3, '#12303f');
  ctx.beginPath(); ctx.arc(2, 0, 9, -1.2, 1.2); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}
function coralBranch(ctx, x, y, s, colour) {
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  const branch = (bx, by, angle, len, width, depth) => {
    const ex = bx + Math.cos(angle) * len;
    const ey = by + Math.sin(angle) * len;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    circ(ctx, ex, ey, width * 0.55, colour);
    if (depth <= 0) return;
    branch(ex, ey, angle - 0.45, len * 0.72, width * 0.7, depth - 1);
    branch(ex, ey, angle + 0.4, len * 0.72, width * 0.7, depth - 1);
  };
  branch(x, y, -Math.PI / 2, 44 * s, 11 * s, 3);
}
function paintReef(ctx, alt) {
  ctx.fillStyle = grad(ctx, 0, PANEL_H, [[0, '#37b6c9'], [0.45, '#1d86a8'], [1, '#0f5578']]);
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // god rays from the surface
  for (const [x, w] of [[70, 60], [210, 44], [360, 70], [500, 40]]) {
    poly(ctx, [[x, 0], [x + w, 0], [x + w + 90, 520], [x + 40, 520]], 'rgba(255,255,230,0.10)');
  }
  // distant reef silhouettes
  poly(ctx, [[0, 430], [80, 360], [170, 420], [260, 372], [360, 428], [470, 366], [600, 424], [600, 520], [0, 520]], 'rgba(13,84,110,0.55)');
  // sandy floor
  ctx.fillStyle = grad(ctx, 452, PANEL_H, [[0, '#eed9a4'], [1, '#d9ba7d']]);
  ctx.beginPath();
  ctx.moveTo(0, 478);
  ctx.quadraticCurveTo(150, 452, 300, 472);
  ctx.quadraticCurveTo(450, 492, 600, 466);
  ctx.lineTo(600, 520); ctx.lineTo(0, 520);
  ctx.closePath(); ctx.fill();
  const pebble = rng(53);
  for (let i = 0; i < 40; i++) {
    ell(ctx, pebble() * PANEL_W, 478 + pebble() * 36, 4 + pebble() * 8, 2.5, 'rgba(170,140,90,0.5)');
  }
  // jellyfish that only visits the twin
  if (alt.has('jelly')) {
    ctx.beginPath();
    ctx.arc(112, 100, 30, Math.PI, 0);
    ctx.quadraticCurveTo(112, 122, 82, 100);
    ctx.closePath();
    ctx.fillStyle = 'rgba(242,167,195,0.85)'; ctx.fill();
    ell(ctx, 100, 88, 10, 7, 'rgba(255,255,255,0.5)');
    ctx.strokeStyle = 'rgba(242,167,195,0.8)';
    ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (const dx of [-20, -8, 4, 16]) {
      ctx.beginPath();
      ctx.moveTo(112 + dx, 112);
      ctx.quadraticCurveTo(112 + dx - 8, 136, 112 + dx + 4, 158);
      ctx.stroke();
    }
  }
  // bubble column (taller in the twin)
  const bubbleCount = alt.has('bubbles') ? 9 : 5;
  for (let i = 0; i < bubbleCount; i++) {
    const x = 252 + Math.sin(i * 1.7) * 13;
    const y = 168 - i * 15;
    ctx.beginPath(); ctx.arc(x, y, 4 + (i % 3) * 2.2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.stroke();
    circ(ctx, x - 2, y - 2, 1.6, 'rgba(255,255,255,0.9)');
  }
  // turtle cruising centre-top
  ctx.save();
  ctx.translate(336, 182);
  ell(ctx, -52, 16, 22, 10, '#4f9e7a', 0.6);
  ell(ctx, 40, 22, 24, 10, '#4f9e7a', -0.5);
  ell(ctx, 0, 0, 58, 38, '#3d8a66');
  ell(ctx, 0, -3, 48, 30, '#57ab7f');
  for (const [sx, sy, sr] of [[-26, -12, 12], [4, -18, 13], [30, -8, 11], [-12, 8, 12], [20, 10, 10]]) {
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(24,80,54,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  }
  if (alt.has('turtle')) circ(ctx, -2, -4, 11, '#e8b04b');
  circ(ctx, 68, -8, 15, '#57ab7f');
  circ(ctx, 73, -12, 3, '#12303f');
  ctx.beginPath(); ctx.arc(74, -4, 6, 0.2, 1.6); ctx.strokeStyle = '#2c6b4a'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  // school of fish, left (one changes colour in the twin)
  const schoolAt = [[128, 238], [168, 222], [206, 240], [148, 272], [190, 282], [228, 266], [104, 268]];
  schoolAt.forEach(([x, y], i) => {
    const changed = alt.has('school') && i === 4;
    fish(ctx, x, y, 0.92, changed ? '#b06fd0' : '#f2b63c', changed ? '#8a4fb0' : '#e8873a', 1);
  });
  fish(ctx, 492, 232, 1.15, '#5b8dd9', '#3a68b8', -1);
  fish(ctx, 540, 282, 0.8, '#e86a92', '#c94f78', -1);
  fish(ctx, 70, 168, 0.85, '#8fe3d0', '#4fb8a4', 1);
  fish(ctx, 428, 322, 0.7, '#8fe3d0', '#4fb8a4', -1);
  fish(ctx, 262, 352, 0.62, '#f2a7c3', '#d177a4', 1);
  // sea-grass tufts along the sand
  for (const gx of [168, 252, 356, 418]) {
    for (const lean of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(gx, 492);
      ctx.quadraticCurveTo(gx + lean * 0.4, 466, gx + lean, 448);
      ctx.strokeStyle = '#2e8a5f'; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  // fan coral, left (violet in the twin)
  coralBranch(ctx, 72, 470, 1.25, alt.has('coral') ? '#9a6fd0' : '#ff8a6b');
  coralBranch(ctx, 540, 478, 1.0, '#f28bb4');
  coralBranch(ctx, 196, 486, 0.75, '#ffb35c');
  // anemone with its tenant fish
  for (let i = 0; i < 14; i++) {
    const a = Math.PI + (i / 13) * Math.PI;
    const x = 392 + Math.cos(a) * 34;
    const y = 428 + Math.sin(a) * 26;
    line(ctx, 392, 432, x, y, '#c94f9e', 6);
    circ(ctx, x, y, 5, '#f2a7d8');
  }
  ell(ctx, 392, 436, 36, 12, '#a83d82');
  if (!alt.has('anemone')) fish(ctx, 392, 392, 0.72, '#ff8a3c', '#fdf6ec', 1);
  // seaweed forest, right, with a bloom in the twin
  for (const [x, h, sway] of [[520, 150, 14], [548, 190, -12], [574, 130, 10]]) {
    ctx.beginPath();
    ctx.moveTo(x, 486);
    ctx.quadraticCurveTo(x + sway, 486 - h * 0.55, x + sway * 0.4, 486 - h);
    ctx.strokeStyle = '#2e8a5f'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, 486);
    ctx.quadraticCurveTo(x + sway, 486 - h * 0.55, x + sway * 0.4, 486 - h);
    ctx.strokeStyle = '#43ab77'; ctx.lineWidth = 5; ctx.stroke();
  }
  if (alt.has('flower')) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ell(ctx, 542 + Math.cos(a) * 13, 356 + Math.sin(a) * 13, 10, 6, '#f28bb4', a);
    }
    circ(ctx, 542, 356, 7, '#ffd76e');
  }
  // starfish on the sand (gone in the twin)
  if (!alt.has('starfish')) {
    star(ctx, 122, 468, 24, '#f28c28', -Math.PI / 2 + 0.4);
    for (const [dx, dy] of [[0, -12], [-11, 4], [11, 4], [-6, 12], [7, 12]]) circ(ctx, 122 + dx, 468 + dy, 2.6, '#fff3d6');
  }
  // clam with a pearl (hidden in the twin)
  ctx.beginPath();
  ctx.arc(302, 478, 34, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = '#b58ad9'; ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (i + 0.5) * (Math.PI / 6);
    line(ctx, 302, 478, 302 + Math.cos(a) * 34, 478 + Math.sin(a) * 34, 'rgba(110,70,160,0.6)', 3);
  }
  ell(ctx, 302, 480, 36, 10, '#9778c4');
  if (!alt.has('pearl')) {
    circ(ctx, 302, 462, 11, '#fdf6ec');
    circ(ctx, 298, 458, 4, '#ffffff');
  }
  // treasure chest, bottom right (open and glowing in the twin)
  if (alt.has('chest')) {
    circ(ctx, 472, 428, 42, 'rgba(255,215,110,0.35)');
    ctx.save();
    ctx.translate(434, 448);
    ctx.rotate(-0.85);
    rr(ctx, 0, -26, 76, 26, 12); ctx.fillStyle = '#7a4a26'; ctx.fill();
    ctx.restore();
    for (const [gx, gy, gc] of [[448, 440, '#ffd76e'], [466, 432, '#e86a92'], [484, 440, '#8fe3d0'], [458, 448, '#f2b63c'], [492, 448, '#ffd76e']]) {
      circ(ctx, gx, gy, 8, gc);
    }
  } else {
    ctx.beginPath();
    ctx.arc(472, 452, 38, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#7a4a26'; ctx.fill();
  }
  rr(ctx, 434, 452, 76, 42, 5); ctx.fillStyle = '#8a5a30'; ctx.fill();
  rr(ctx, 464, 420, 16, 74, 3); ctx.fillStyle = '#5d3c1c'; ctx.fill();
  rr(ctx, 462, 446, 20, 24, 4); ctx.fillStyle = '#e8b04b'; ctx.fill();
  circ(ctx, 472, 456, 4.5, '#5d3c1c');
  // scattered shells
  for (const [x, y, c] of [[212, 492, '#f2a7c3'], [368, 498, '#fdf1dc'], [64, 500, '#f2d8a7']]) {
    ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
  }
}

const PAINTERS = { harbour: paintHarbour, market: paintMarket, reef: paintReef };

// Paint one panel of a scene. `altered` is a Set of difference ids to flip.
export function paintScene(ctx, scene, altered) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_W, PANEL_H);
  ctx.clip();
  PAINTERS[scene.id](ctx, altered);
  // a whisper of vignette so the panels feel like framed prints
  const v = ctx.createRadialGradient(300, 250, 240, 300, 260, 460);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(10,10,40,0.16)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.restore();
}
