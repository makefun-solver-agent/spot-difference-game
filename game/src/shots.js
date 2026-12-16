// Deterministic screenshot scenes behind ?shot=cover|garden|observatory|win.
// Each one plays the real rules: it starts a level and marks real differences
// through markDifference, so a screenshot is a frame a player could reach.
import { currentDifferences, markDifference, startLevel, useHint } from './state.js';

const STAGING = {
  cover: { level: 0, finds: ['sail-stripe', 'cat', 'buoy'], hint: true, timeLeft: 118, mistakes: 1 },
  garden: { level: 1, finds: ['lantern', 'fox-scarf', 'tulips', 'sign'], hint: false, timeLeft: 142, mistakes: 0 },
  observatory: { level: 2, finds: ['planet-ring', 'owl', 'clock'], hint: true, timeLeft: 96, mistakes: 2 },
  win: { level: 1, finds: 'all', hint: false, timeLeft: 74, mistakes: 1 },
};

export function applyShot(name, game, now = 12) {
  const staging = STAGING[name] || STAGING.cover;
  game.difficulty = 'classic';
  startLevel(game, staging.level, false);
  const differences = currentDifferences(game);
  game.mistakes = staging.mistakes;
  if (staging.finds === 'all') game.timeLeft = staging.timeLeft;
  const wanted = staging.finds === 'all' ? differences.map((diff) => diff.id) : staging.finds;
  wanted.forEach((id, index) => {
    const diff = differences.find((item) => item.id === id);
    if (diff) markDifference(game, index % 2, { x: diff.x, y: diff.y }, now - 2 + index * 0.1);
  });
  if (staging.hint) useHint(game, now - 0.4);
  if (staging.finds !== 'all') game.timeLeft = staging.timeLeft;
  game.hover = null;
  game.cursor.active = false;
  game.sparkles = [];
  if (name === 'cover') game.message = 'The buoy repainted its stripes. 5 remain — the hint ring is pulsing.';
  if (name === 'garden') game.message = 'The garden sign grew a new symbol. 5 differences remain.';
  if (name === 'observatory') game.message = 'The tower clock tells a different time. 7 differences remain.';
  return game;
}
