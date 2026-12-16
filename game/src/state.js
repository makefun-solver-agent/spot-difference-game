// Twinlight game state: levels, timer, combo scoring, hints and mistakes.
// Pure logic with no DOM, so the same rules drive play, screenshots and tests.
import { DIFFICULTIES, LEVELS } from './config.js';
import { differencesFor, nearestDifference } from './differences.js';

export const PHASE = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_DONE: 'level-done',
  TIME_UP: 'time-up',
  CAMPAIGN_DONE: 'campaign-done',
};

export function createGame() {
  return {
    phase: PHASE.TITLE,
    levelIndex: 0,
    difficulty: 'classic',
    found: new Set(),
    foundOrder: [],
    score: 0,
    levelScore: 0,
    mistakes: 0,
    hintsLeft: DIFFICULTIES.classic.hints,
    hintsUsed: 0,
    combo: 0,
    bestCombo: 0,
    timeLeft: LEVELS[0].seconds,
    elapsed: 0,
    message: 'Click a difference in either picture.',
    lastFound: null,
    lastMiss: null,
    hintTarget: null,
    hintUntil: 0,
    stars: 0,
    campaignStars: 0,
    levelsCleared: 0,
    muted: false,
    cursor: { side: 0, x: 298, y: 224 },
    hover: null,
    shakeUntil: 0,
    sparkles: [],
    startedAt: 0,
  };
}

export function currentLevel(game) {
  return LEVELS[game.levelIndex];
}

export function currentDifferences(game) {
  return differencesFor(currentLevel(game).id);
}

export function remainingCount(game) {
  return currentDifferences(game).length - game.found.size;
}

export function startLevel(game, levelIndex, keepScore = true) {
  const difficulty = DIFFICULTIES[game.difficulty];
  game.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  game.phase = PHASE.PLAYING;
  game.found = new Set();
  game.foundOrder = [];
  game.levelScore = 0;
  if (!keepScore) {
    game.score = 0;
    game.campaignStars = 0;
    game.levelsCleared = 0;
  }
  game.mistakes = 0;
  game.hintsLeft = difficulty.hints;
  game.hintsUsed = 0;
  game.combo = 0;
  game.bestCombo = 0;
  game.timeLeft = Math.round(currentLevel(game).seconds * difficulty.timeScale);
  game.elapsed = 0;
  game.message = `${currentLevel(game).blurb} Find ${currentDifferences(game).length} differences.`;
  game.lastFound = null;
  game.lastMiss = null;
  game.hintTarget = null;
  game.sparkles = [];
  game.stars = 0;
  return game;
}

export function setDifficulty(game, difficultyId) {
  if (!DIFFICULTIES[difficultyId]) return false;
  game.difficulty = difficultyId;
  return true;
}

function burstSparkles(game, x, y, side, now) {
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2;
    game.sparkles.push({
      x,
      y,
      side,
      vx: Math.cos(angle) * (34 + (i % 4) * 14),
      vy: Math.sin(angle) * (34 + (i % 3) * 16) - 18,
      born: now,
      life: 0.85,
      hue: ['#ffd166', '#ff8fa3', '#8ecae6', '#90e0a8'][i % 4],
    });
  }
}

export function markDifference(game, side, point, now = 0) {
  if (game.phase !== PHASE.PLAYING) return { kind: 'ignored' };
  const difficulty = DIFFICULTIES[game.difficulty];
  const diff = nearestDifference(currentDifferences(game), point, game.found, difficulty.hitRadius);
  if (diff) {
    game.found.add(diff.id);
    game.foundOrder.push(diff.id);
    game.combo += 1;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    const gained = 100 + (game.combo - 1) * 25;
    game.score += gained;
    game.levelScore += gained;
    game.lastFound = { ...diff, side, at: now, gained };
    game.lastMiss = null;
    game.message = diff.label;
    if (game.hintTarget && game.hintTarget.id === diff.id) game.hintTarget = null;
    burstSparkles(game, diff.x, diff.y, side, now);
    if (remainingCount(game) === 0) finishLevel(game);
    return { kind: 'found', diff, gained, remaining: remainingCount(game) };
  }
  // A click inside an already-found ring is a gentle no-op, not a mistake.
  const already = currentDifferences(game).some(
    (item) => game.found.has(item.id) && Math.hypot(point.x - item.x, point.y - item.y) <= item.r,
  );
  if (already) {
    game.message = 'That one is already ringed — keep hunting.';
    return { kind: 'already' };
  }
  game.combo = 0;
  game.mistakes += 1;
  game.timeLeft = Math.max(0, game.timeLeft - difficulty.mistakeSeconds);
  game.lastMiss = { x: point.x, y: point.y, side, at: now };
  game.shakeUntil = now + 0.32;
  game.message = difficulty.mistakeSeconds > 0
    ? `Not there — ${difficulty.mistakeSeconds} seconds gone.`
    : 'Not there. Take a breath and look again.';
  if (game.timeLeft <= 0) game.phase = PHASE.TIME_UP;
  return { kind: 'miss', mistakes: game.mistakes };
}

export function useHint(game, now = 0) {
  if (game.phase !== PHASE.PLAYING) return { kind: 'ignored' };
  if (game.hintsLeft <= 0) {
    game.message = 'No hints left on this level.';
    return { kind: 'none' };
  }
  const unfound = currentDifferences(game).filter((diff) => !game.found.has(diff.id));
  if (unfound.length === 0) return { kind: 'none' };
  // Deterministic pick: the unfound difference nearest the centre of the picture,
  // so hints feel fair and screenshot staging is reproducible.
  const target = [...unfound].sort(
    (a, b) => Math.hypot(a.x - 298, a.y - 224) - Math.hypot(b.x - 298, b.y - 224),
  )[0];
  const difficulty = DIFFICULTIES[game.difficulty];
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  game.combo = 0;
  game.timeLeft = Math.max(1, game.timeLeft - difficulty.hintSeconds);
  game.hintTarget = target;
  game.hintUntil = now + 2.6;
  game.message = difficulty.hintSeconds > 0
    ? `Hint spent (${difficulty.hintSeconds}s): watch the pulsing ring.`
    : 'Hint: watch the pulsing ring.';
  return { kind: 'hint', target };
}

export function starsFor(game) {
  const flawless = game.mistakes === 0 && game.hintsUsed === 0;
  const tidy = game.mistakes <= 3 && game.hintsUsed <= 1;
  if (flawless) return 3;
  if (tidy) return 2;
  return 1;
}

export function finishLevel(game) {
  const timeBonus = Math.round(game.timeLeft) * 2;
  game.score += timeBonus;
  game.levelScore += timeBonus;
  game.stars = starsFor(game);
  game.campaignStars += game.stars;
  game.levelsCleared += 1;
  game.phase = game.levelIndex >= LEVELS.length - 1 ? PHASE.CAMPAIGN_DONE : PHASE.LEVEL_DONE;
  game.message = `Scene complete — time bonus ${timeBonus}.`;
  return { timeBonus, stars: game.stars };
}

export function nextLevel(game) {
  if (game.levelIndex >= LEVELS.length - 1) {
    return startLevel(game, 0, false);
  }
  return startLevel(game, game.levelIndex + 1, true);
}

export function tick(game, dt, now = 0) {
  if (game.phase === PHASE.PLAYING) {
    game.elapsed += dt;
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      game.phase = PHASE.TIME_UP;
      game.message = 'Time up — the twins keep their secrets.';
    }
  }
  if (game.hintTarget && now > game.hintUntil) game.hintTarget = null;
  game.sparkles = game.sparkles.filter((spark) => now - spark.born < spark.life);
  for (const spark of game.sparkles) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 130 * dt;
  }
  return game;
}

export function togglePause(game) {
  if (game.phase === PHASE.PLAYING) game.phase = PHASE.PAUSED;
  else if (game.phase === PHASE.PAUSED) game.phase = PHASE.PLAYING;
  return game.phase;
}
