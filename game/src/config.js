// Twinlight — layout, difficulty and level table for the spot-the-difference hunt.
export const VIEW = { width: 1280, height: 720 };
export const PANEL = { width: 596, height: 448, top: 104, leftX: 32, rightX: 652 };
export const BOTTOM = { top: 566, height: 126 };

export const DIFFICULTIES = {
  relaxed: { label: 'Relaxed', timeScale: 1.5, hints: 5, mistakeSeconds: 0, hitRadius: 34, hintSeconds: 0 },
  classic: { label: 'Classic', timeScale: 1, hints: 3, mistakeSeconds: 5, hitRadius: 30, hintSeconds: 10 },
  expert: { label: 'Expert', timeScale: 0.72, hints: 2, mistakeSeconds: 8, hitRadius: 24, hintSeconds: 15 },
};

export const LEVELS = [
  {
    id: 'harbor',
    name: 'Sunrise Harbor',
    subtitle: 'Level 1 · Warm-up waters',
    seconds: 180,
    blurb: 'Gulls, sails and one very smug harbour cat.',
  },
  {
    id: 'garden',
    name: 'Lantern Garden',
    subtitle: 'Level 2 · Dusk market',
    seconds: 210,
    blurb: 'Paper lanterns, pond lilies and a fox in a scarf.',
  },
  {
    id: 'observatory',
    name: 'Star Observatory',
    subtitle: 'Level 3 · The quiet hill',
    seconds: 240,
    blurb: 'Aurora, an owl, and a telescope that will not sit still.',
  },
];

export const BUTTONS = [
  { id: 'hint', label: 'Hint', key: 'H', x: 872, y: 640, w: 112, h: 40 },
  { id: 'pause', label: 'Pause', key: 'P', x: 996, y: 640, w: 112, h: 40 },
  { id: 'restart', label: 'Restart', key: 'R', x: 1120, y: 640, w: 128, h: 40 },
];

export const LEVEL_TABS = LEVELS.map((level, index) => ({
  id: `level-${index}`,
  level: index,
  label: `${index + 1} ${level.name.split(' ')[1] || level.name}`,
  x: 32 + index * 150,
  y: 640,
  w: 138,
  h: 40,
}));

export const DIFFICULTY_TABS = Object.keys(DIFFICULTIES).map((id, index) => ({
  id: `difficulty-${id}`,
  difficulty: id,
  label: DIFFICULTIES[id].label,
  x: 500 + index * 118,
  y: 640,
  w: 106,
  h: 40,
}));

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function panelOrigin(side) {
  return { x: side === 0 ? PANEL.leftX : PANEL.rightX, y: PANEL.top };
}

export function pointInRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}
