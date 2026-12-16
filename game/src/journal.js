// Twinlight expedition journal: a readable log of every difference found,
// kept per scene and persisted in localStorage between visits. The format
// helpers are pure functions so Node tests can import them directly; all
// storage access is wrapped in try/catch because private-mode browsers and
// file:// pages may refuse localStorage entirely.

export const JOURNAL_KEY = 'twinlight.journal.v1';
const MAX_ENTRIES = 240; // oldest entries fall off so storage stays small

/** Seconds -> "1:07" style clock used inside journal lines. */
export function formatElapsed(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** A short ordinal word for combo streaks, for flavour in the log. */
export function comboWord(combo) {
  if (combo >= 8) return 'a blazing streak';
  if (combo >= 6) return 'a hot streak';
  if (combo >= 4) return 'a tidy streak';
  if (combo >= 2) return 'back to back';
  return 'a first spot';
}

/**
 * Build one journal entry for a found difference. Pure: the caller passes
 * everything in, nothing is read from the clock or the DOM.
 */
export function makeEntry({ levelName, label, combo = 1, elapsed = 0, gained = 0, at = null }) {
  return {
    kind: 'found',
    levelName: String(levelName || 'Unknown scene'),
    label: String(label || 'A difference'),
    combo: Math.max(1, Math.floor(combo)),
    elapsed: Math.max(0, elapsed),
    gained: Math.max(0, Math.floor(gained)),
    at: at || null,
  };
}

/** One human-readable line for a single entry. */
export function formatEntry(entry, index = null) {
  const prefix = index === null ? '·' : `${index + 1}.`;
  const comboNote = entry.combo > 1 ? ` (${comboWord(entry.combo)}, combo x${entry.combo})` : '';
  const points = entry.gained > 0 ? ` +${entry.gained}` : '';
  return `${prefix} [${formatElapsed(entry.elapsed)}] ${entry.levelName} — ${entry.label}${comboNote}${points}`;
}

/**
 * Summarise a finished scene from its entries plus the run statistics.
 * Returns plain data; renderSummary turns it into text.
 */
export function summariseLevel(entries, stats = {}) {
  const found = entries.filter((entry) => entry.kind === 'found');
  const bestCombo = found.reduce((best, entry) => Math.max(best, entry.combo), 0);
  const points = found.reduce((sum, entry) => sum + entry.gained, 0);
  const firstAt = found.length ? Math.min(...found.map((entry) => entry.elapsed)) : null;
  const lastAt = found.length ? Math.max(...found.map((entry) => entry.elapsed)) : null;
  return {
    levelName: stats.levelName || (found[0] ? found[0].levelName : 'Scene'),
    foundCount: found.length,
    bestCombo,
    points,
    mistakes: stats.mistakes ?? 0,
    hintsUsed: stats.hintsUsed ?? 0,
    stars: stats.stars ?? 0,
    elapsed: stats.elapsed ?? lastAt ?? 0,
    firstFindAt: firstAt,
    lastFindAt: lastAt,
    flawless: (stats.mistakes ?? 0) === 0 && (stats.hintsUsed ?? 0) === 0 && found.length > 0,
  };
}

/** Multi-line text block describing one finished scene. */
export function renderSummary(summary) {
  const starText = summary.stars > 0 ? '★'.repeat(summary.stars) + '☆'.repeat(Math.max(0, 3 - summary.stars)) : 'no stars yet';
  const lines = [
    `${summary.levelName} — ${summary.foundCount} differences in ${formatElapsed(summary.elapsed)} (${starText})`,
    `Best combo x${summary.bestCombo}, ${summary.points} points from finds, `
      + `${summary.mistakes} mistake${summary.mistakes === 1 ? '' : 's'}, `
      + `${summary.hintsUsed} hint${summary.hintsUsed === 1 ? '' : 's'} used.`,
  ];
  if (summary.flawless) lines.push('A flawless hunt: no mistakes, no hints.');
  if (summary.firstFindAt !== null) {
    lines.push(`First spot at ${formatElapsed(summary.firstFindAt)}, last at ${formatElapsed(summary.lastFindAt)}.`);
  }
  return lines.join('\n');
}

/** Whole-journal export text, newest scene last, ready to copy or save. */
export function exportJournal(entries, summaries = []) {
  const lines = ['Twinlight expedition journal', '============================', ''];
  if (entries.length === 0) {
    lines.push('No differences logged yet. The twins are still hiding things.');
  } else {
    let currentLevel = null;
    entries.forEach((entry, index) => {
      if (entry.levelName !== currentLevel) {
        currentLevel = entry.levelName;
        lines.push('', currentLevel, '-'.repeat(currentLevel.length));
      }
      lines.push(formatEntry(entry, index));
    });
  }
  if (summaries.length > 0) {
    lines.push('', 'Scene summaries', '---------------');
    for (const summary of summaries) {
      lines.push(renderSummary(summary), '');
    }
  }
  return lines.join('\n').trimEnd() + '\n';
}

/** Group entries by scene name, preserving first-seen order. */
export function groupByLevel(entries) {
  const groups = new Map();
  for (const entry of entries) {
    if (!groups.has(entry.levelName)) groups.set(entry.levelName, []);
    groups.get(entry.levelName).push(entry);
  }
  return [...groups.entries()].map(([levelName, items]) => ({ levelName, items }));
}

function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__twinlight_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * Stateful journal used by the game. Keeps the current scene's entries in
 * memory, appends finished scenes to the persisted archive, and degrades
 * to memory-only when localStorage is unavailable.
 */
export class Journal {
  constructor(storage = safeStorage()) {
    this.storage = storage;
    this.entries = [];
    this.summaries = [];
    this.currentLevelName = null;
    this.currentEntries = [];
    this.load();
  }

  load() {
    if (!this.storage) return false;
    try {
      const raw = this.storage.getItem(JOURNAL_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (Array.isArray(data.entries)) this.entries = data.entries.slice(-MAX_ENTRIES);
      if (Array.isArray(data.summaries)) this.summaries = data.summaries.slice(-30);
      return true;
    } catch {
      return false;
    }
  }

  save() {
    if (!this.storage) return false;
    try {
      this.storage.setItem(JOURNAL_KEY, JSON.stringify({
        entries: this.entries.slice(-MAX_ENTRIES),
        summaries: this.summaries.slice(-30),
      }));
      return true;
    } catch {
      return false;
    }
  }

  beginLevel(levelName) {
    this.currentLevelName = levelName;
    this.currentEntries = [];
    return this;
  }

  recordFound({ label, combo, elapsed, gained }) {
    const entry = makeEntry({
      levelName: this.currentLevelName || 'Scene',
      label,
      combo,
      elapsed,
      gained,
      at: new Date().toISOString(),
    });
    this.currentEntries.push(entry);
    this.entries.push(entry);
    if (this.entries.length > MAX_ENTRIES) {
      this.entries.splice(0, this.entries.length - MAX_ENTRIES);
    }
    this.save();
    return entry;
  }

  finishLevel(stats = {}) {
    const summary = summariseLevel(this.currentEntries, {
      levelName: this.currentLevelName,
      ...stats,
    });
    this.summaries.push(summary);
    this.save();
    return summary;
  }

  /** Entries for the scene currently being played. */
  current() {
    return [...this.currentEntries];
  }

  /** Everything ever logged, oldest first. */
  all() {
    return [...this.entries];
  }

  latestSummary() {
    return this.summaries.length ? this.summaries[this.summaries.length - 1] : null;
  }

  exportText() {
    return exportJournal(this.entries, this.summaries);
  }

  /** Short panel text: latest scene summary plus the last few finds. */
  panelText(limit = 8) {
    const parts = [];
    const summary = this.latestSummary();
    if (summary) parts.push(renderSummary(summary), '');
    const recent = this.entries.slice(-limit);
    if (recent.length === 0) {
      parts.push('Nothing logged yet — find a difference and it lands here.');
    } else {
      parts.push('Recent finds:');
      recent.forEach((entry, i) => parts.push(formatEntry(entry, i)));
    }
    return parts.join('\n');
  }

  clear() {
    this.entries = [];
    this.summaries = [];
    this.currentEntries = [];
    if (this.storage) {
      try { this.storage.removeItem(JOURNAL_KEY); } catch { /* memory-only */ }
    }
  }
}

export function createJournal() {
  return new Journal();
}
