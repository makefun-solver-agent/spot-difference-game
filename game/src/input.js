// Twinlight input: mouse clicks on either twin, the mirrored hover reticle,
// bottom buttons and tabs, and a full keyboard hunt (arrows + Enter).
import { BOTTOM, BUTTONS, DIFFICULTY_TABS, LEVEL_TABS, PANEL, pointInRect } from './config.js';
import { OVERLAY_BUTTON } from './render.js';
import { PHASE } from './state.js';

export function panelPoint(point) {
  for (const side of [0, 1]) {
    const originX = side === 0 ? PANEL.leftX : PANEL.rightX;
    const x = point.x - originX;
    const y = point.y - PANEL.top;
    if (x >= 0 && x <= PANEL.width && y >= 0 && y <= PANEL.height) return { side, x, y };
  }
  return null;
}

export function buttonAt(point, game) {
  if (game.phase !== PHASE.PLAYING && pointInRect(point, OVERLAY_BUTTON)) return { id: 'overlay' };
  const rowY = BOTTOM.top + 108;
  for (const button of BUTTONS) {
    if (pointInRect(point, { ...button, y: rowY })) return { id: button.id };
  }
  for (const tab of LEVEL_TABS) {
    if (pointInRect(point, { ...tab, y: rowY })) return { id: tab.id, level: tab.level };
  }
  for (const tab of DIFFICULTY_TABS) {
    if (pointInRect(point, { ...tab, y: rowY })) return { id: tab.id, difficulty: tab.difficulty };
  }
  return null;
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

export function attachInput(canvas, game, actions) {
  canvas.addEventListener('pointermove', (event) => {
    const hit = panelPoint(canvasPoint(canvas, event));
    game.hover = hit;
    if (hit) {
      game.cursor = { ...hit, active: false };
      canvas.style.cursor = 'crosshair';
    } else {
      canvas.style.cursor = 'pointer';
    }
  });
  canvas.addEventListener('pointerleave', () => {
    game.hover = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.focus();
    const point = canvasPoint(canvas, event);
    const button = buttonAt(point, game);
    if (button) {
      actions.button(button.id, button);
      return;
    }
    const hit = panelPoint(point);
    if (hit) actions.mark(hit.side, hit);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const step = event.shiftKey ? 42 : 16;
    if (key === 'arrowleft' || key === 'a') {
      game.cursor.x = Math.max(8, game.cursor.x - step);
      game.cursor.active = true;
      game.hover = null;
      event.preventDefault();
    } else if (key === 'arrowright' || key === 'd') {
      game.cursor.x = Math.min(PANEL.width - 8, game.cursor.x + step);
      game.cursor.active = true;
      game.hover = null;
      event.preventDefault();
    } else if (key === 'arrowup' || key === 'w') {
      game.cursor.y = Math.max(8, game.cursor.y - step);
      game.cursor.active = true;
      game.hover = null;
      event.preventDefault();
    } else if (key === 'arrowdown' || key === 's') {
      game.cursor.y = Math.min(PANEL.height - 8, game.cursor.y + step);
      game.cursor.active = true;
      game.hover = null;
      event.preventDefault();
    } else if (key === 'tab') {
      game.cursor.side = game.cursor.side === 0 ? 1 : 0;
      game.cursor.active = true;
      event.preventDefault();
    } else if (key === 'enter' || key === ' ') {
      if (game.phase === PHASE.PLAYING) actions.mark(game.cursor.side, game.cursor);
      else actions.button('overlay', { id: 'overlay' });
      event.preventDefault();
    } else if (key === 'h') actions.button('hint', { id: 'hint' });
    else if (key === 'p' || key === 'escape') actions.button('pause', { id: 'pause' });
    else if (key === 'r') actions.button('restart', { id: 'restart' });
    else if (key === 'm') actions.toggleMute();
    else if (key >= '1' && key <= '3') actions.button(`level-${Number(key) - 1}`, { level: Number(key) - 1 });
  });
}
