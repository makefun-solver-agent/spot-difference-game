// The three Twinlight scenes, painted procedurally on canvas. Each painter draws the
// same picture twice; `variant` (0 = left twin, 1 = right twin) flips exactly the
// details listed in differences.js, nothing else. A seeded scatter keeps stars,
// flowers and wavelets identical across the twins.
import { PANEL } from './config.js';

const W = PANEL.width;
const H = PANEL.height;

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function triangle(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function stroke(ctx, points, color, width, cap = 'round') {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();
}

function star(ctx, x, y, r, fill, points = 5) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx, x, y, scale, fill) {
  ellipse(ctx, x, y, 42 * scale, 17 * scale, fill);
  ellipse(ctx, x - 30 * scale, y + 5 * scale, 28 * scale, 13 * scale, fill);
  ellipse(ctx, x + 32 * scale, y + 5 * scale, 30 * scale, 14 * scale, fill);
  ellipse(ctx, x + 2 * scale, y - 11 * scale, 26 * scale, 15 * scale, fill);
}

function skyGradient(ctx, stops, horizon = H) {
  const gradient = ctx.createLinearGradient(0, 0, 0, horizon);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, horizon);
}

function gull(ctx, x, y, scale, color) {
  stroke(ctx, [[x - 16 * scale, y], [x - 5 * scale, y - 7 * scale], [x, y - 1 * scale]], color, 3);
  stroke(ctx, [[x, y - 1 * scale], [x + 6 * scale, y - 7 * scale], [x + 17 * scale, y]], color, 3);
  ellipse(ctx, x, y + 2 * scale, 7 * scale, 4 * scale, color);
}

function pineTree(ctx, x, baseY, height, dark, light) {
  rect(ctx, x - 5, baseY - 18, 10, 20, '#5a3d2b');
  for (let tier = 0; tier < 3; tier += 1) {
    const tierWidth = height * (0.52 - tier * 0.11);
    const tierTop = baseY - height + tier * height * 0.24;
    triangle(ctx, x - tierWidth / 2, tierTop + height * 0.34, x + tierWidth / 2, tierTop + height * 0.34, x, tierTop, tier % 2 ? light : dark);
  }
}

function drawHarbor(ctx, variant, time) {
  skyGradient(ctx, [[0, '#6fb7dd'], [0.55, '#bfe3ee'], [1, '#ffe7bd']], 284);
  circle(ctx, 424, 72, 34, '#fff3c4');
  circle(ctx, 424, 72, 27, '#ffd66e');
  cloud(ctx, 210, 62, 1, 'rgba(255,255,255,0.92)');
  cloud(ctx, 330, 108, 0.72, 'rgba(255,255,255,0.85)');
  cloud(ctx, 90, 44, 0.62, 'rgba(255,255,255,0.8)');
  gull(ctx, 250, 132, 0.9, '#ffffff');
  gull(ctx, 548, 128, 0.8, '#ffffff');
  gull(ctx, 356, 52, 0.7, '#ffffff');
  if (variant === 0) gull(ctx, 492, 74, 1.05, '#ffffff');

  // Lighthouse on its grassy point.
  ellipse(ctx, 78, 262, 118, 34, '#5da46b');
  ellipse(ctx, 70, 252, 92, 28, '#71b87c');
  triangle(ctx, 58, 248, 114, 248, 104, 108, '#f7f3e8');
  triangle(ctx, 58, 248, 104, 108, 68, 108, '#f7f3e8');
  rect(ctx, 63, 196, 46, 20, '#e4574f');
  rect(ctx, 68, 146, 36, 18, '#e4574f');
  roundRect(ctx, 76, 136, 20, 28, 8, variant === 0 ? '#ffe08a' : '#33475c');
  rect(ctx, 62, 104, 48, 10, '#33475c');
  triangle(ctx, 56, 106, 116, 106, 86, 76, '#e4574f');
  circle(ctx, 86, 72, 5, '#33475c');
  roundRect(ctx, 78, 216, 16, 32, 7, '#5a3d2b');

  // Harbour houses with the chimney and flag differences.
  const houses = [
    { x: 356, w: 74, wall: '#f6d8a8', roof: '#c65b4e' },
    { x: 432, w: 82, wall: '#f3ead9', roof: '#4e7d96' },
    { x: 516, w: 70, wall: '#f2c9b8', roof: '#8a5a7d' },
  ];
  for (const house of houses) {
    rect(ctx, house.x, 214, house.w, 62, house.wall);
    triangle(ctx, house.x - 6, 216, house.x + house.w + 6, 216, house.x + house.w / 2, 180, house.roof);
    roundRect(ctx, house.x + 12, 230, 16, 20, 3, '#7fb6c9');
    roundRect(ctx, house.x + house.w - 28, 230, 16, 20, 3, '#ffe9a8');
    roundRect(ctx, house.x + house.w / 2 - 9, 244, 18, 32, 4, '#6b4632');
  }
  rect(ctx, 384, 168, 14, 26, '#9a6a55');
  if (variant === 0) {
    circle(ctx, 392, 150, 10, 'rgba(255,255,255,0.9)');
    circle(ctx, 404, 136, 8, 'rgba(255,255,255,0.75)');
    circle(ctx, 416, 124, 6, 'rgba(255,255,255,0.6)');
  } else {
    circle(ctx, 404, 136, 8, 'rgba(255,255,255,0.75)');
    circle(ctx, 416, 124, 6, 'rgba(255,255,255,0.6)');
  }
  stroke(ctx, [[470, 214], [470, 176]], '#5a3d2b', 4);
  if (variant === 0) triangle(ctx, 470, 176, 498, 186, 470, 198, '#e4574f');
  else {
    triangle(ctx, 470, 176, 498, 186, 470, 198, '#2a9d8f');
    circle(ctx, 480, 187, 4, '#ffffff');
  }

  // Sea, wavelets and sparkle (identical scatter on both twins).
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 284, W, H - 284);
  ctx.clip();
  const sea = ctx.createLinearGradient(0, 284, 0, H);
  sea.addColorStop(0, '#45a8bf');
  sea.addColorStop(1, '#1d6f8e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 284, W, H - 284);
  const rand = seeded(1234);
  for (let i = 0; i < 46; i += 1) {
    const x = rand() * W;
    const y = 294 + rand() * 140;
    const len = 14 + rand() * 30;
    const bob = Math.sin(time * 1.4 + i) * 1.5;
    stroke(ctx, [[x, y + bob], [x + len, y + bob]], 'rgba(255,255,255,0.35)', 2.5);
  }
  ctx.restore();

  // The big boat: sail stripe is the first difference most players find.
  stroke(ctx, [[292, 338], [292, 168]], '#5a3d2b', 6);
  triangle(ctx, 298, 176, 298, 318, 368, 318, '#fffaf0');
  triangle(ctx, 286, 190, 286, 318, 228, 318, '#f3ead9');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(298, 176);
  ctx.lineTo(298, 318);
  ctx.lineTo(368, 318);
  ctx.closePath();
  ctx.clip();
  rect(ctx, 296, 238, 76, 26, variant === 0 ? '#e4574f' : '#2a9d8f');
  ctx.restore();
  triangle(ctx, 292, 168, 320, 178, 292, 190, '#ffd66e');
  ctx.fillStyle = '#8a4b38';
  ctx.beginPath();
  ctx.moveTo(216, 332);
  ctx.lineTo(376, 332);
  ctx.lineTo(350, 364);
  ctx.lineTo(242, 364);
  ctx.closePath();
  ctx.fill();
  rect(ctx, 216, 326, 160, 9, '#c97b57');
  circle(ctx, 262, 348, 6, '#ffe9a8');
  circle(ctx, 296, 348, 6, '#ffe9a8');
  circle(ctx, 330, 348, 6, '#ffe9a8');

  // Small boat and the repainted buoy.
  triangle(ctx, 452, 300, 452, 348, 494, 348, '#fffaf0');
  stroke(ctx, [[452, 352], [452, 296]], '#5a3d2b', 4);
  ctx.fillStyle = '#4e7d96';
  ctx.beginPath();
  ctx.moveTo(424, 352);
  ctx.lineTo(502, 352);
  ctx.lineTo(488, 372);
  ctx.lineTo(438, 372);
  ctx.closePath();
  ctx.fill();
  const buoyMain = variant === 0 ? '#e4574f' : '#3a6ea5';
  triangle(ctx, 500, 382, 532, 382, 516, 332, buoyMain);
  rect(ctx, 506, 360, 20, 10, '#ffffff');
  circle(ctx, 516, 330, 6, '#ffd66e');
  ellipse(ctx, 516, 386, 26, 6, 'rgba(255,255,255,0.45)');

  if (variant === 1) {
    ctx.save();
    ctx.translate(402, 330);
    ctx.rotate(-0.5);
    ellipse(ctx, 0, 0, 22, 9, '#ffb703');
    triangle(ctx, -20, 0, -34, -10, -34, 10, '#fb8500');
    circle(ctx, 12, -2, 3, '#22303c');
    ctx.restore();
    stroke(ctx, [[372, 352], [388, 340], [404, 352]], 'rgba(255,255,255,0.8)', 3);
    stroke(ctx, [[404, 352], [420, 340], [436, 352]], 'rgba(255,255,255,0.8)', 3);
  }

  // Dock, crates and the harbour cat.
  rect(ctx, 0, 402, 252, 46, '#8a6248');
  for (let x = 8; x < 252; x += 34) rect(ctx, x, 402, 3, 46, '#6f4c36');
  rect(ctx, 0, 398, 252, 8, '#a97a58');
  roundRect(ctx, 36, 360, 44, 40, 4, '#c98d5f');
  stroke(ctx, [[36, 360], [80, 400]], '#9a6a45', 4);
  stroke(ctx, [[80, 360], [36, 400]], '#9a6a45', 4);
  roundRect(ctx, 88, 374, 34, 28, 4, '#b87f52');
  const cat = variant === 0 ? '#e8873a' : '#7d8590';
  const catDark = variant === 0 ? '#c96a24' : '#5d646d';
  ellipse(ctx, 150, 392, 24, 18, cat);
  circle(ctx, 150, 368, 15, cat);
  triangle(ctx, 138, 358, 142, 344, 150, 356, cat);
  triangle(ctx, 162, 358, 158, 344, 150, 356, cat);
  stroke(ctx, [[172, 398], [192, 388], [190, 368]], catDark, 7);
  circle(ctx, 144, 367, 2.6, '#22303c');
  circle(ctx, 156, 367, 2.6, '#22303c');
  stroke(ctx, [[146, 375], [154, 375]], '#22303c', 2);
  stroke(ctx, [[136, 386], [164, 386]], catDark, 3);
  stroke(ctx, [[138, 396], [162, 396]], catDark, 3);
}

function lantern(ctx, x, y, color, scale = 1) {
  ellipse(ctx, x, y, 17 * scale, 21 * scale, color);
  ellipse(ctx, x, y, 9 * scale, 20 * scale, 'rgba(255,255,255,0.22)');
  rect(ctx, x - 7 * scale, y - 25 * scale, 14 * scale, 6 * scale, '#5a3d2b');
  rect(ctx, x - 7 * scale, y + 19 * scale, 14 * scale, 6 * scale, '#5a3d2b');
  stroke(ctx, [[x, y + 25 * scale], [x, y + 38 * scale]], '#e4574f', 3);
  circle(ctx, x, y, 6 * scale, 'rgba(255,240,180,0.85)');
}

function drawGarden(ctx, variant, time) {
  skyGradient(ctx, [[0, '#2e2a5e'], [0.55, '#7b4b7d'], [1, '#e8907c']], 300);
  circle(ctx, 542, 58, 26, '#f7ead2');
  circle(ctx, 532, 50, 22, '#3a3468');
  const rand = seeded(777);
  for (let i = 0; i < 40; i += 1) {
    const x = rand() * W;
    const y = rand() * 170;
    circle(ctx, x, y, 1.4 + rand() * 1.6, 'rgba(255,255,255,0.8)');
  }
  if (variant === 0) star(ctx, 512, 66, 9, '#ffe9a8', 4);

  // Lantern strings sagging across the market.
  const strings = [
    { y: 44, sag: 54, colors: ['#ff8fa3', '#ffd166', '#8ecae6', '#ffb703', '#90e0a8'] },
    { y: 96, sag: 40, colors: ['#ffd166', '#ff8fa3', '#90e0a8', '#8ecae6'] },
  ];
  strings.forEach((string, row) => {
    ctx.strokeStyle = 'rgba(30,24,48,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, string.y);
    ctx.quadraticCurveTo(W / 2, string.y + string.sag * 2, W + 10, string.y - 6);
    ctx.stroke();
    string.colors.forEach((color, i) => {
      const t = (i + 0.7) / (string.colors.length + 0.4);
      const x = -10 + t * (W + 20);
      const y = (1 - t) * (1 - t) * string.y + 2 * (1 - t) * t * (string.y + string.sag * 2) + t * t * (string.y - 6);
      const sway = Math.sin(time * 1.2 + i * 1.7 + row) * 2;
      stroke(ctx, [[x, y], [x + sway, y + 16]], 'rgba(30,24,48,0.8)', 2);
      const shown = row === 0 && i === 1 ? (variant === 0 ? '#ffd166' : '#4cc9f0') : color;
      lantern(ctx, x + sway, y + 38, shown, 0.92);
    });
  });
  // The named lantern difference sits on the first string; glow it softly.
  ellipse(ctx, 180, 128, 32, 32, 'rgba(255,209,102,0.14)');

  // Trees framing the garden.
  for (const treeX of [34, 566]) {
    rect(ctx, treeX - 7, 250, 14, 120, '#4a3226');
    circle(ctx, treeX, 216, 52, '#2f6b4f');
    circle(ctx, treeX - 34, 246, 36, '#38785a');
    circle(ctx, treeX + 34, 246, 36, '#2a5f45');
    circle(ctx, treeX, 178, 38, '#3f8663');
  }

  // Ground, path and pond.
  rect(ctx, 0, 298, W, H - 298, '#2c5f46');
  ellipse(ctx, 298, 306, 360, 26, '#357050');
  ellipse(ctx, 298, 452, 340, 74, '#357050');
  ctx.fillStyle = '#cbb59a';
  ctx.beginPath();
  ctx.moveTo(248, 448);
  ctx.lineTo(300, 330);
  ctx.lineTo(348, 330);
  ctx.lineTo(430, 448);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 478, 404, 104, 38, '#2a6f97');
  ellipse(ctx, 478, 398, 92, 30, '#3a8fb7');
  stroke(ctx, [[420, 404], [470, 404]], 'rgba(255,255,255,0.5)', 3);
  stroke(ctx, [[478, 418], [536, 418]], 'rgba(255,255,255,0.4)', 3);
  ellipse(ctx, 420, 390, 20, 8, '#3f9d63');
  ellipse(ctx, 520, 384, 16, 7, '#357f52');
  ellipse(ctx, 452, 392, 22, 9, '#3f9d63');
  if (variant === 1) {
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = (petal / 5) * Math.PI * 2;
      ellipse(ctx, 452 + Math.cos(angle) * 9, 388 + Math.sin(angle) * 6, 8, 5, '#ff8fa3');
    }
    circle(ctx, 452, 388, 5, '#ffd166');
  }

  // Tea stall with the striped awning difference.
  rect(ctx, 52, 258, 132, 96, '#7a4a35');
  rect(ctx, 64, 286, 108, 10, '#5a3d2b');
  for (let i = 0; i < 6; i += 1) {
    const stripe = i % 2 === 0 ? '#e4574f' : (variant === 0 ? '#fff3e0' : '#8ecae6');
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.moveTo(42 + i * 26, 262);
    ctx.lineTo(68 + i * 26, 262);
    ctx.lineTo(60 + i * 26, 228);
    ctx.lineTo(52 + i * 26, 228);
    ctx.closePath();
    ctx.fill();
  }
  circle(ctx, 92, 316, 13, '#f7ead2');
  circle(ctx, 128, 316, 13, '#ffd166');
  circle(ctx, 160, 316, 11, '#8ecae6');
  roundRect(ctx, 78, 332, 80, 14, 4, '#4a3226');

  // Signpost whose symbol changes.
  rect(ctx, 244, 232, 10, 118, '#5a3d2b');
  roundRect(ctx, 206, 198, 88, 46, 8, '#8a6248');
  roundRect(ctx, 212, 204, 76, 34, 6, '#a97a58');
  if (variant === 0) star(ctx, 250, 222, 14, '#ffd166');
  else {
    circle(ctx, 250, 222, 12, '#ffd166');
    circle(ctx, 256, 217, 10, '#a97a58');
  }

  // Right stall and its balloons.
  rect(ctx, 430, 272, 120, 82, '#6b4a5e');
  triangle(ctx, 418, 274, 562, 274, 490, 232, '#4cc9f0');
  roundRect(ctx, 448, 300, 84, 12, 4, '#4a3226');
  circle(ctx, 466, 326, 12, '#ff8fa3');
  circle(ctx, 500, 326, 12, '#ffd166');
  const balloonColors = variant === 0 ? ['#ff8fa3', '#ffd166', '#8ecae6'] : ['#ff8fa3', '#ffd166'];
  balloonColors.forEach((color, i) => {
    const x = 452 + i * 28;
    const y = 178 - (i % 2) * 18;
    stroke(ctx, [[490, 286], [x, y + 24]], 'rgba(255,255,255,0.7)', 2);
    ellipse(ctx, x, y, 17, 21, color);
    ellipse(ctx, x - 5, y - 7, 5, 8, 'rgba(255,255,255,0.45)');
  });
  if (variant === 1) {
    stroke(ctx, [[490, 286], [508, 224]], 'rgba(255,255,255,0.7)', 2);
  }

  // Tulip bed, fox and fireflies.
  const tulip = variant === 0 ? '#ff5d8f' : '#ffd166';
  for (let i = 0; i < 7; i += 1) {
    const x = 40 + i * 13;
    stroke(ctx, [[x, 402], [x, 378]], '#3f9d63', 3);
    ellipse(ctx, x, 370, 7, 11, tulip);
    triangle(ctx, x - 7, 366, x, 354, x + 7, 366, tulip);
  }
  ellipse(ctx, 76, 410, 58, 16, '#2a5f45');
  const foxX = 318;
  ellipse(ctx, foxX, 392, 34, 24, '#e8873a');
  circle(ctx, foxX - 28, 366, 19, '#e8873a');
  triangle(ctx, foxX - 44, 356, foxX - 40, 336, foxX - 30, 352, '#e8873a');
  triangle(ctx, foxX - 22, 350, foxX - 14, 334, foxX - 8, 352, '#e8873a');
  ellipse(ctx, foxX - 40, 374, 12, 8, '#fff3e0');
  circle(ctx, foxX - 50, 370, 4, '#22303c');
  circle(ctx, foxX - 32, 362, 3, '#22303c');
  stroke(ctx, [[foxX + 28, 398], [foxX + 58, 386], [foxX + 62, 360]], '#e8873a', 15);
  circle(ctx, foxX + 62, 358, 10, '#fff3e0');
  const scarf = variant === 0 ? '#2a9d8f' : '#e4574f';
  stroke(ctx, [[foxX - 42, 380], [foxX - 12, 386]], scarf, 11);
  stroke(ctx, [[foxX - 18, 386], [foxX - 10, 408]], scarf, 9);
  const fireflyBase = variant === 0 ? { x: 392, y: 286 } : { x: 420, y: 262 };
  const flies = seeded(42);
  for (let i = 0; i < 9; i += 1) {
    const x = fireflyBase.x + (flies() - 0.5) * 64;
    const y = fireflyBase.y + (flies() - 0.5) * 44 + Math.sin(time * 2 + i) * 2;
    circle(ctx, x, y, 7, 'rgba(255,240,160,0.25)');
    circle(ctx, x, y, 3, '#fff3a6');
  }
}

function drawObservatory(ctx, variant, time) {
  skyGradient(ctx, [[0, '#0d1b3e'], [0.6, '#1d3468'], [1, '#35507e']], 340);
  const rand = seeded(2026);
  for (let i = 0; i < 110; i += 1) {
    const x = rand() * W;
    const y = rand() * 300;
    circle(ctx, x, y, 0.8 + rand() * 1.8, `rgba(255,255,255,${0.45 + rand() * 0.55})`);
  }
  // Aurora ribbons; their palette is one of the differences.
  const aurora = variant === 0 ? ['rgba(84,255,190,0.34)', 'rgba(76,201,240,0.26)'] : ['rgba(255,143,163,0.32)', 'rgba(167,139,250,0.3)'];
  aurora.forEach((color, band) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-20, 66 + band * 30);
    for (let x = -20; x <= W + 20; x += 40) {
      ctx.lineTo(x, 44 + band * 30 + Math.sin(x / 90 + band * 2 + time * 0.25) * 20);
    }
    for (let x = W + 20; x >= -20; x -= 40) {
      ctx.lineTo(x, 92 + band * 30 + Math.sin(x / 90 + band * 2 + time * 0.25) * 20);
    }
    ctx.closePath();
    ctx.fill();
  });

  // Ringed planet, comet and the constellation with a missing star.
  circle(ctx, 104, 82, 24, '#f2c48d');
  circle(ctx, 96, 74, 6, '#e0a96d');
  circle(ctx, 114, 92, 5, '#e0a96d');
  if (variant === 0) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(104, 84, 44, 13, -0.32, 0, Math.PI * 2);
    ctx.stroke();
  }
  const cometTail = variant === 0 ? 54 : 96;
  const cometGradient = ctx.createLinearGradient(196, 120, 196 - cometTail, 120 - cometTail * 0.45);
  cometGradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  cometGradient.addColorStop(1, 'rgba(140,220,255,0)');
  ctx.fillStyle = cometGradient;
  ctx.beginPath();
  ctx.moveTo(196, 112);
  ctx.lineTo(196 - cometTail, 120 - cometTail * 0.45);
  ctx.lineTo(196, 130);
  ctx.closePath();
  ctx.fill();
  circle(ctx, 196, 120, 9, '#ffffff');
  circle(ctx, 196, 120, 13, 'rgba(180,230,255,0.35)');
  const constellation = [[452, 66], [486, 92], [516, 58], [540, 104], [500, 132]];
  stroke(ctx, constellation, 'rgba(255,255,255,0.45)', 2);
  constellation.forEach(([x, y], i) => {
    if (variant === 1 && i === 1) return;
    star(ctx, x, y, i === 1 ? 10 : 7, '#ffe9a8', 4);
  });

  // Snowy hill and pines.
  ellipse(ctx, 298, 470, 380, 120, '#dfeaf5');
  ellipse(ctx, 120, 448, 220, 72, '#eef5fb');
  pineTree(ctx, 64, 412, 118, '#1f4d3a', '#2a6b4f');
  pineTree(ctx, 548, 424, 132, '#1f4d3a', '#2a6b4f');
  pineTree(ctx, 500, 404, 92, '#265c45', '#33755a');
  if (variant === 0) star(ctx, 64, 302, 12, '#ffd166');
  circle(ctx, 48, 368, 5, '#e4574f');
  circle(ctx, 82, 384, 5, '#4cc9f0');
  circle(ctx, 60, 398, 5, '#ffd166');

  // Clock tower.
  rect(ctx, 112, 226, 76, 196, '#5d6b8a');
  rect(ctx, 104, 214, 92, 16, '#46536e');
  triangle(ctx, 100, 216, 200, 216, 150, 168, '#33415e');
  circle(ctx, 150, 162, 6, '#ffd166');
  circle(ctx, 150, 238, 27, '#f7ead2');
  ctx.strokeStyle = '#33415e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(150, 238, 27, 0, Math.PI * 2);
  ctx.stroke();
  const hourAngle = variant === 0 ? -0.6 : 2.2;
  const minuteAngle = variant === 0 ? 0.9 : -2.4;
  stroke(ctx, [[150, 238], [150 + Math.sin(hourAngle) * 14, 238 - Math.cos(hourAngle) * 14]], '#22303c', 5);
  stroke(ctx, [[150, 238], [150 + Math.sin(minuteAngle) * 20, 238 - Math.cos(minuteAngle) * 20]], '#22303c', 3.5);
  circle(ctx, 150, 238, 4, '#e4574f');
  roundRect(ctx, 136, 300, 28, 40, 12, '#ffe9a8');
  roundRect(ctx, 132, 368, 36, 54, 6, '#4a3226');

  // Observatory dome, telescope and door.
  rect(ctx, 238, 292, 238, 130, '#7c8db0');
  rect(ctx, 238, 292, 238, 14, '#5d6b8a');
  ctx.fillStyle = '#aebdd6';
  ctx.beginPath();
  ctx.arc(357, 296, 112, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,83,110,0.55)';
  ctx.lineWidth = 3;
  for (const offset of [-72, -36, 0, 36, 72]) {
    ctx.beginPath();
    ctx.moveTo(357 + offset, 296);
    ctx.quadraticCurveTo(357 + offset * 0.7, 210, 357, 186);
    ctx.stroke();
  }
  const tilt = variant === 0 ? -0.62 : -0.28;
  ctx.save();
  ctx.translate(356, 196);
  ctx.rotate(tilt);
  roundRect(ctx, -16, -92, 32, 104, 12, '#e4574f');
  rect(ctx, -16, -62, 32, 12, '#ffd166');
  rect(ctx, -16, -30, 32, 10, '#33415e');
  ellipse(ctx, 0, -92, 16, 7, '#22303c');
  ellipse(ctx, 0, -92, 9, 4, '#8ecae6');
  ctx.restore();
  circle(ctx, 356, 204, 13, '#33415e');
  roundRect(ctx, 272, 244, 28, 28, 6, variant === 0 ? '#33475c' : '#ffe08a');
  roundRect(ctx, 414, 244, 28, 28, 6, '#ffe9a8');
  roundRect(ctx, 262, 336, 34, 44, 6, '#ffe9a8');
  roundRect(ctx, 384, 330, 42, 92, 8, '#4a3226');
  circle(ctx, 416, 378, 4, '#ffd166');
  if (variant === 0) {
    ctx.strokeStyle = '#2a9d5f';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(404, 368, 17, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, 392, 356, 5, '#e4574f');
    circle(ctx, 416, 356, 5, '#e4574f');
    circle(ctx, 404, 384, 5, '#ffd166');
  }

  // Owl on its branch, eyes open or shut.
  stroke(ctx, [[462, 330], [556, 314]], '#5a3d2b', 9);
  ellipse(ctx, 500, 300, 24, 30, '#8a6248');
  ellipse(ctx, 500, 310, 15, 19, '#e8d5b5');
  triangle(ctx, 480, 278, 486, 260, 494, 276, '#8a6248');
  triangle(ctx, 520, 278, 514, 260, 506, 276, '#8a6248');
  if (variant === 0) {
    circle(ctx, 490, 292, 8, '#ffffff');
    circle(ctx, 510, 292, 8, '#ffffff');
    circle(ctx, 490, 292, 4, '#22303c');
    circle(ctx, 510, 292, 4, '#22303c');
  } else {
    stroke(ctx, [[482, 292], [498, 292]], '#22303c', 3.5);
    stroke(ctx, [[502, 292], [518, 292]], '#22303c', 3.5);
  }
  triangle(ctx, 494, 300, 506, 300, 500, 308, '#ffb703');
  stroke(ctx, [[488, 328], [488, 336]], '#ffb703', 4);
  stroke(ctx, [[512, 328], [512, 336]], '#ffb703', 4);

  // Path of footprints in the snow.
  const prints = seeded(9);
  for (let i = 0; i < 8; i += 1) {
    ellipse(ctx, 404 + (prints() - 0.5) * 26, 428 + i * 3, 7, 4, 'rgba(140,170,200,0.5)');
  }
}

export const SCENE_PAINTERS = {
  harbor: drawHarbor,
  garden: drawGarden,
  observatory: drawObservatory,
};

export function drawScene(ctx, levelId, variant, time) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 18);
  ctx.clip();
  const painter = SCENE_PAINTERS[levelId] || drawHarbor;
  painter(ctx, variant, time);
  ctx.restore();
}
