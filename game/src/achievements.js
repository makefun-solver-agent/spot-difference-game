// Twinlight achievements and lifetime statistics. Events from the game
// (a find, a miss, a hint, a finished scene) fold into a stats record;
// achievement definitions are pure predicates over that record, so the
// unlock logic is testable in Node without any DOM. Progress persists in
// localStorage with try/catch guards for browsers that refuse it.

export const ACHIEVEMENTS_KEY = 'twinlight.achievements.v1';

export function emptyStats() {
  return {
    totalFound: 0,
    totalMistakes: 0,
    totalHints: 0,
    bestCombo: 0,
    levelsCompleted: 0,
    flawlessLevels: 0,
    threeStarLevels: 0,
    fastestLevelSeconds: null,
    campaignClears: 0,
    winsByDifficulty: { relaxed: 0, classic: 0, expert: 0 },
    scenesCleared: [],
  };
}

/**
 * Fold one game event into a stats record (mutates and returns it).
 * Event shapes:
 *   { type: 'found', combo }
 *   { type: 'miss' } / { type: 'hint' }
 *   { type: 'level-complete', levelId, difficulty, mistakes, hintsUsed,
 *     stars, elapsed, campaignDone }
 */
export function applyEvent(stats, event) {
  if (!event || typeof event.type !== 'string') return stats;
  if (event.type === 'found') {
    stats.totalFound += 1;
    const combo = Math.max(1, Math.floor(event.combo || 1));
    stats.bestCombo = Math.max(stats.bestCombo, combo);
  } else if (event.type === 'miss') {
    stats.totalMistakes += 1;
  } else if (event.type === 'hint') {
    stats.totalHints += 1;
  } else if (event.type === 'level-complete') {
    stats.levelsCompleted += 1;
    if ((event.mistakes ?? 0) === 0 && (event.hintsUsed ?? 0) === 0) {
      stats.flawlessLevels += 1;
    }
    if ((event.stars ?? 0) >= 3) stats.threeStarLevels += 1;
    if (typeof event.elapsed === 'number' && event.elapsed > 0) {
      stats.fastestLevelSeconds = stats.fastestLevelSeconds === null
        ? event.elapsed
        : Math.min(stats.fastestLevelSeconds, event.elapsed);
    }
    const difficulty = event.difficulty || 'classic';
    if (difficulty in stats.winsByDifficulty) {
      stats.winsByDifficulty[difficulty] += 1;
    }
    if (event.levelId && !stats.scenesCleared.includes(event.levelId)) {
      stats.scenesCleared.push(event.levelId);
    }
    if (event.campaignDone) stats.campaignClears += 1;
  }
  return stats;
}

export const ACHIEVEMENTS = [
  {
    id: 'first-spot',
    name: 'First Spot',
    detail: 'Find your very first difference.',
    test: (s) => s.totalFound >= 1,
  },
  {
    id: 'sharp-eyes',
    name: 'Sharp Eyes',
    detail: 'Find 10 differences in total.',
    test: (s) => s.totalFound >= 10,
  },
  {
    id: 'twin-whisperer',
    name: 'Twin Whisperer',
    detail: 'Find 27 differences — a whole campaign worth.',
    test: (s) => s.totalFound >= 27,
  },
  {
    id: 'on-a-roll',
    name: 'On a Roll',
    detail: 'Reach a combo of 4.',
    test: (s) => s.bestCombo >= 4,
  },
  {
    id: 'unstoppable',
    name: 'Unstoppable',
    detail: 'Reach a combo of 8.',
    test: (s) => s.bestCombo >= 8,
  },
  {
    id: 'flawless',
    name: 'Flawless Hunt',
    detail: 'Clear a scene with no mistakes and no hints.',
    test: (s) => s.flawlessLevels >= 1,
  },
  {
    id: 'three-stars',
    name: 'Star Collector',
    detail: 'Earn a three-star scene.',
    test: (s) => s.threeStarLevels >= 1,
  },
  {
    id: 'speedster',
    name: 'Speedster',
    detail: 'Clear any scene in under 60 seconds.',
    test: (s) => s.fastestLevelSeconds !== null && s.fastestLevelSeconds < 60,
  },
  {
    id: 'all-scenes',
    name: 'Every Twin',
    detail: 'Clear all three scenes at least once.',
    test: (s) => s.scenesCleared.length >= 3,
  },
  {
    id: 'campaign',
    name: 'Campaign Complete',
    detail: 'Finish the final scene and complete a campaign.',
    test: (s) => s.campaignClears >= 1,
  },
  {
    id: 'expert-clear',
    name: 'Expert Clear',
    detail: 'Clear a scene on Expert difficulty.',
    test: (s) => (s.winsByDifficulty.expert || 0) >= 1,
  },
  {
    id: 'hint-free',
    name: 'No Help Needed',
    detail: 'Clear two scenes while using no hints at all overall.',
    test: (s) => s.levelsCompleted >= 2 && s.totalHints === 0,
  },
];

/** Ids of every achievement the stats currently satisfy. Pure. */
export function evaluateAchievements(stats) {
  return ACHIEVEMENTS.filter((item) => item.test(stats)).map((item) => item.id);
}

/** Definitions for a list of ids, in catalogue order. Pure. */
export function describeAchievements(ids) {
  const wanted = new Set(ids);
  return ACHIEVEMENTS.filter((item) => wanted.has(item.id));
}

/** Readable one-block summary of stats plus unlocked achievements. Pure. */
export function renderStats(stats, unlockedIds) {
  const fastest = stats.fastestLevelSeconds === null
    ? '—'
    : `${Math.round(stats.fastestLevelSeconds)}s`;
  const lines = [
    `Differences found: ${stats.totalFound}`,
    `Mistakes: ${stats.totalMistakes} · Hints used: ${stats.totalHints}`,
    `Best combo: x${Math.max(1, stats.bestCombo)} · Fastest scene: ${fastest}`,
    `Scenes cleared: ${stats.levelsCompleted} `
      + `(Relaxed ${stats.winsByDifficulty.relaxed}, `
      + `Classic ${stats.winsByDifficulty.classic}, `
      + `Expert ${stats.winsByDifficulty.expert})`,
    `Flawless scenes: ${stats.flawlessLevels} · Three-star scenes: ${stats.threeStarLevels}`,
    '',
    `Achievements: ${unlockedIds.length} of ${ACHIEVEMENTS.length}`,
  ];
  for (const item of ACHIEVEMENTS) {
    const mark = unlockedIds.includes(item.id) ? '★' : '☆';
    lines.push(`${mark} ${item.name} — ${item.detail}`);
  }
  return lines.join('\n');
}

function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * Stateful tracker: folds events, reports newly unlocked achievements,
 * and persists stats + unlocks. Falls back to memory-only storage.
 */
export class AchievementTracker {
  constructor(storage = safeStorage()) {
    this.storage = storage;
    this.stats = emptyStats();
    this.unlocked = [];
    this.load();
  }

  load() {
    if (!this.storage) return false;
    try {
      const raw = this.storage.getItem(ACHIEVEMENTS_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (data.stats && typeof data.stats === 'object') {
        this.stats = { ...emptyStats(), ...data.stats };
        this.stats.winsByDifficulty = {
          ...emptyStats().winsByDifficulty,
          ...(data.stats.winsByDifficulty || {}),
        };
        if (!Array.isArray(this.stats.scenesCleared)) this.stats.scenesCleared = [];
      }
      if (Array.isArray(data.unlocked)) {
        const known = new Set(ACHIEVEMENTS.map((item) => item.id));
        this.unlocked = data.unlocked.filter((id) => known.has(id));
      }
      return true;
    } catch {
      return false;
    }
  }

  save() {
    if (!this.storage) return false;
    try {
      this.storage.setItem(ACHIEVEMENTS_KEY, JSON.stringify({
        stats: this.stats,
        unlocked: this.unlocked,
      }));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Record one event; returns the achievement definitions unlocked by
   * this event (empty array when nothing new), so the UI can toast them.
   */
  record(event) {
    applyEvent(this.stats, event);
    const nowUnlocked = evaluateAchievements(this.stats);
    const fresh = nowUnlocked.filter((id) => !this.unlocked.includes(id));
    if (fresh.length > 0) this.unlocked.push(...fresh);
    this.save();
    return describeAchievements(fresh);
  }

  isUnlocked(id) {
    return this.unlocked.includes(id);
  }

  panelText() {
    return renderStats(this.stats, this.unlocked);
  }

  reset() {
    this.stats = emptyStats();
    this.unlocked = [];
    if (this.storage) {
      try { this.storage.removeItem(ACHIEVEMENTS_KEY); } catch { /* memory-only */ }
    }
  }
}

export function createAchievementTracker() {
  return new AchievementTracker();
}

/** Small toast in the corner announcing a fresh unlock. Browser only. */
export function showUnlockToast(achievement) {
  if (typeof document === 'undefined' || !achievement) return null;
  const toast = document.createElement('div');
  toast.setAttribute('role', 'status');
  toast.style.cssText = [
    'position:fixed', 'right:18px', 'bottom:18px', 'z-index:70',
    'background:#16213d', 'color:#eef2ff', 'border:1px solid #ffd166',
    'border-radius:12px', 'padding:12px 16px', 'max-width:320px',
    'font-family:system-ui,-apple-system,"Segoe UI",sans-serif',
    'box-shadow:0 16px 40px rgba(0,0,0,0.45)', 'line-height:1.4',
  ].join(';');
  const title = document.createElement('strong');
  title.textContent = `★ ${achievement.name}`;
  const detail = document.createElement('div');
  detail.textContent = achievement.detail;
  detail.style.color = '#c9d6f5';
  toast.append(title, detail);
  document.body.appendChild(toast);
  window.setTimeout(() => toast.remove(), 4200);
  return toast;
}
