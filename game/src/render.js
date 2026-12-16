// Twinlight rendering: HUD, the twin panels, found rings, hint pulse, progress
// pips, buttons and overlays. Everything is drawn on one 1280 x 720 canvas.
import {
  BOTTOM, BUTTONS, DIFFICULTIES, DIFFICULTY_TABS, LEVEL_TABS, LEVELS, PANEL, VIEW, formatClock, panelOrigin,
} from './config.js';
import { drawScene } from './scenes.js';
import { PHASE, currentDifferences, currentLevel, remainingCount } from './state.js';

export const OVERLAY_BUTTON = { id: 'overlay', x: 520, y: 452, w: 240, h: 56 };
const FONT = "'Avenir Next', 'Trebuchet MS', Verdana, sans-serif";

function text(ctx, value, x, y, size, color, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function pill(ctx, x, y, w, h, fill, strokeColor) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawBackdrop(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#17233f');
  gradient.addColorStop(0.55, '#1d2c4e');
  gradient.addColorStop(1, '#141d33');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173) % VIEW.width;
    const y = (i * 97) % 92;
    ctx.beginPath();
    ctx.arc(x, y + 4, i % 5 === 0 ? 2 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, game) {
  const level = currentLevel(game);
  text(ctx, 'TWINLIGHT', 32, 30, 34, '#ffd166', 'left', 900);
  text(ctx, `${level.subtitle} — ${level.name}`, 34, 64, 19, '#c9d6f2', 'left', 600);

  const total = currentDifferences(game).length;
  const remain = remainingCount(game);
  pill(ctx, 452, 14, 376, 62, '#24365e', '#4a6396');
  text(ctx, `FOUND ${game.found.size} / ${total}`, 640, 34, 29, '#ffffff', 'center', 900);
  text(ctx, remain === 1 ? '1 difference remains' : `${remain} differences remain`, 640, 62, 18, '#ffd166', 'center', 700);

  const urgent = game.timeLeft <= 30 && game.phase === PHASE.PLAYING;
  pill(ctx, 884, 14, 168, 62, urgent ? '#5e2432' : '#24365e', urgent ? '#ff8fa3' : '#4a6396');
  text(ctx, formatClock(game.timeLeft), 968, 36, 32, urgent ? '#ffb3c1' : '#ffffff', 'center', 900);
  text(ctx, 'TIME LEFT', 968, 64, 13, '#9fb4d8', 'center', 700);

  pill(ctx, 1068, 14, 180, 62, '#24365e', '#4a6396');
  text(ctx, String(game.score), 1158, 36, 30, '#ffffff', 'center', 900);
  text(ctx, game.combo > 1 ? `SCORE · COMBO x${game.combo}` : 'SCORE', 1158, 64, 13, game.combo > 1 ? '#ffd166' : '#9fb4d8', 'center', 700);

  // Timer bar: the whole frame feels the clock.
  const full = Math.round(level.seconds * DIFFICULTIES[game.difficulty].timeScale);
  const fraction = Math.max(0, Math.min(1, game.timeLeft / full));
  pill(ctx, 32, 88, VIEW.width - 64, 8, 'rgba(255,255,255,0.14)');
  if (fraction > 0) {
    pill(ctx, 32, 88, Math.max(8, (VIEW.width - 64) * fraction), 8, urgent ? '#ff5d73' : '#ffd166');
  }
}

function drawFoundRing(ctx, diff, index, pulse) {
  const radius = diff.r + 6 + pulse;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ff3860';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  const badgeX = diff.x + radius * 0.72;
  const badgeY = diff.y - radius * 0.72;
  ctx.fillStyle = '#ff3860';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(badgeX, badgeY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  text(ctx, String(index + 1), badgeX, badgeY + 1, 15, '#ffffff', 'center', 900);
}

function drawPanel(ctx, game, side, now) {
  const origin = panelOrigin(side);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.roundRect(origin.x, origin.y, PANEL.width, PANEL.height, 18);
  ctx.fillStyle = '#0e1626';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(origin.x, origin.y);
  drawScene(ctx, currentLevel(game).id, side, now);

  if (game.hintTarget) {
    const pulse = 54 + Math.sin(now * 6) * 8;
    ctx.strokeStyle = 'rgba(255,209,102,0.95)';
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.arc(game.hintTarget.x, game.hintTarget.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,209,102,0.13)';
    ctx.beginPath();
    ctx.arc(game.hintTarget.x, game.hintTarget.y, pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  currentDifferences(game).forEach((diff) => {
    const order = game.foundOrder.indexOf(diff.id);
    if (order < 0) return;
    const fresh = game.lastFound && game.lastFound.id === diff.id
      ? Math.max(0, 1 - (now - game.lastFound.at) * 2.2) * 7
      : 0;
    drawFoundRing(ctx, diff, order, fresh);
  });

  if (game.lastMiss && game.lastMiss.side === side && now - game.lastMiss.at < 0.9) {
    const { x, y } = game.lastMiss;
    const fade = 1 - (now - game.lastMiss.at) / 0.9;
    ctx.strokeStyle = `rgba(255,56,80,${fade})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 15);
    ctx.lineTo(x + 15, y + 15);
    ctx.moveTo(x + 15, y - 15);
    ctx.lineTo(x - 15, y + 15);
    ctx.stroke();
  }

  for (const spark of game.sparkles) {
    if (spark.side !== side) continue;
    const age = (now - spark.born) / spark.life;
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = spark.hue;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, 4.5 - age * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Mirrored reticle: wherever you look in one twin, its ghost looks in the other.
  const reticle = game.hover && game.phase === PHASE.PLAYING
    ? { x: game.hover.x, y: game.hover.y, active: game.hover.side === side }
    : game.cursor.active && game.phase === PHASE.PLAYING
      ? { x: game.cursor.x, y: game.cursor.y, active: game.cursor.side === side }
      : null;
  if (reticle) {
    ctx.strokeStyle = reticle.active ? 'rgba(255,209,102,0.95)' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = reticle.active ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(reticle.x, reticle.y, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(reticle.x - 28, reticle.y);
    ctx.lineTo(reticle.x - 12, reticle.y);
    ctx.moveTo(reticle.x + 12, reticle.y);
    ctx.lineTo(reticle.x + 28, reticle.y);
    ctx.moveTo(reticle.x, reticle.y - 28);
    ctx.lineTo(reticle.x, reticle.y - 12);
    ctx.moveTo(reticle.x, reticle.y + 12);
    ctx.lineTo(reticle.x, reticle.y + 28);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = side === 0 ? '#ffd166' : '#8ecae6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(origin.x, origin.y, PANEL.width, PANEL.height, 18);
  ctx.stroke();
  pill(ctx, origin.x + 14, origin.y + 12, 118, 30, 'rgba(14,22,38,0.78)');
  text(ctx, side === 0 ? '◐ ORIGINAL' : '◑ TWIN', origin.x + 73, origin.y + 28, 15, '#ffffff', 'center', 800);
}

function drawButton(ctx, button, label, active, disabled = false) {
  pill(ctx, button.x, button.y, button.w, button.h, active ? '#ffd166' : '#24365e', active ? '#ffe3a3' : '#4a6396');
  text(ctx, label, button.x + button.w / 2, button.y + button.h / 2 + 1, 17,
    disabled ? '#7186ab' : active ? '#22303c' : '#e8eefb', 'center', 800);
}

function drawBottom(ctx, game) {
  pill(ctx, 32, BOTTOM.top, VIEW.width - 64, 58, '#1b2947', '#34497a');
  text(ctx, game.message, 56, BOTTOM.top + 30, 21, '#f2f5fd', 'left', 650);
  const meta = `Mistakes ${game.mistakes} · Hints ${game.hintsLeft} left · ${DIFFICULTIES[game.difficulty].label}`;
  text(ctx, meta, VIEW.width - 56, BOTTOM.top + 30, 17, '#9fb4d8', 'right', 650);

  // Progress pips: one per difference, filled and ticked as they are found.
  const total = currentDifferences(game).length;
  for (let i = 0; i < total; i += 1) {
    const x = 48 + i * 34;
    const y = BOTTOM.top + 82;
    const done = i < game.found.size;
    ctx.fillStyle = done ? '#ff3860' : '#24365e';
    ctx.strokeStyle = done ? '#ffffff' : '#4a6396';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, done ? '✓' : String(i + 1), x, y + 1, 14, done ? '#ffffff' : '#9fb4d8', 'center', 800);
  }

  for (const tab of LEVEL_TABS) {
    drawButton(ctx, { ...tab, y: BOTTOM.top + 108 }, tab.label, tab.level === game.levelIndex);
  }
  for (const tab of DIFFICULTY_TABS) {
    drawButton(ctx, { ...tab, y: BOTTOM.top + 108 }, tab.label, tab.difficulty === game.difficulty);
  }
  for (const button of BUTTONS) {
    let label = `${button.label} (${button.key})`;
    if (button.id === 'hint') label = `Hint ×${game.hintsLeft} (H)`;
    if (button.id === 'pause') label = game.phase === PHASE.PAUSED ? 'Resume (P)' : 'Pause (P)';
    drawButton(ctx, { ...button, y: BOTTOM.top + 108 }, label, false,
      button.id === 'hint' && game.hintsLeft <= 0);
  }
}

function drawStars(ctx, count, cx, y, size = 30) {
  for (let i = 0; i < 3; i += 1) {
    const x = cx + (i - 1) * (size * 2 + 14);
    ctx.fillStyle = i < count ? '#ffd166' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    for (let p = 0; p < 10; p += 1) {
      const radius = p % 2 === 0 ? size : size * 0.46;
      const angle = -Math.PI / 2 + (p * Math.PI) / 5;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function drawOverlay(ctx, game) {
  if (game.phase === PHASE.PLAYING) return;
  ctx.fillStyle = 'rgba(10,16,30,0.62)';
  ctx.fillRect(0, PANEL.top, VIEW.width, PANEL.height);
  const card = { x: 340, y: 176, w: 600, h: 360 };
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 28;
  ctx.beginPath();
  ctx.roundRect(card.x, card.y, card.w, card.h, 30);
  ctx.fillStyle = '#1e2d4f';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.shadowBlur = 0;
  const cx = VIEW.width / 2;

  if (game.phase === PHASE.TITLE) {
    text(ctx, 'TWINLIGHT', cx, 232, 52, '#ffd166', 'center', 900);
    text(ctx, 'Spot the difference', cx, 278, 28, '#ffffff', 'center', 800);
    text(ctx, 'Two near-identical pictures. Click every difference', cx, 322, 20, '#c9d6f2', 'center', 600);
    text(ctx, 'in either twin before the clock runs out.', cx, 350, 20, '#c9d6f2', 'center', 600);
    text(ctx, '3 scenes · 27 differences · hints, combos & stars', cx, 392, 19, '#8ecae6', 'center', 700);
    text(ctx, 'Mouse or arrows + Enter · H hint · P pause · R restart · M mute', cx, 420, 16, '#9fb4d8', 'center', 600);
    drawButton(ctx, OVERLAY_BUTTON, '▶  Start hunting', true);
  } else if (game.phase === PHASE.PAUSED) {
    text(ctx, 'Paused', cx, 268, 46, '#ffffff', 'center', 900);
    text(ctx, `${remainingCount(game)} differences still hide in ${currentLevel(game).name}.`, cx, 330, 21, '#c9d6f2', 'center', 600);
    drawButton(ctx, OVERLAY_BUTTON, 'Resume', true);
  } else if (game.phase === PHASE.LEVEL_DONE || game.phase === PHASE.CAMPAIGN_DONE) {
    const campaign = game.phase === PHASE.CAMPAIGN_DONE;
    text(ctx, campaign ? 'All three scenes solved!' : `${currentLevel(game).name} solved!`, cx, 234, 40, '#ffffff', 'center', 900);
    drawStars(ctx, game.stars, cx, 302, 32);
    text(ctx, `Level score ${game.levelScore} · Mistakes ${game.mistakes} · Best combo x${game.bestCombo}`, cx, 362, 20, '#c9d6f2', 'center', 650);
    text(ctx, campaign
      ? `Campaign score ${game.score} · ${game.campaignStars} of 9 stars`
      : `Next scene: ${LEVELS[game.levelIndex + 1].name}`, cx, 396, 20, '#8ecae6', 'center', 700);
    drawButton(ctx, OVERLAY_BUTTON, campaign ? 'Play again' : 'Next scene ▶', true);
  } else if (game.phase === PHASE.TIME_UP) {
    text(ctx, 'Time up', cx, 248, 48, '#ff8fa3', 'center', 900);
    text(ctx, `You found ${game.found.size} of ${currentDifferences(game).length} in ${currentLevel(game).name}.`, cx, 314, 22, '#c9d6f2', 'center', 650);
    text(ctx, 'The remaining differences stay hidden — this time.', cx, 350, 19, '#9fb4d8', 'center', 600);
    drawButton(ctx, OVERLAY_BUTTON, 'Try again', true);
  }
}

export function drawGame(ctx, game, now) {
  drawBackdrop(ctx);
  drawHud(ctx, game);
  const shake = now < game.shakeUntil ? Math.sin(now * 90) * 4 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  drawPanel(ctx, game, 0, now);
  drawPanel(ctx, game, 1, now);
  ctx.restore();
  drawBottom(ctx, game);
  drawOverlay(ctx, game);
}
