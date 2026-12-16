// Twinlight boot: wires state, input, sound and the render loop together.
// Runs from static files with no network request; ?shot=<name> stages the
// deterministic screenshot scenes instead of the title screen.
import { createAchievementTracker, showUnlockToast } from './achievements.js';
import { playFanfare, playFound, playHint, playMiss, playTick } from './audio.js';
import { createCelebration } from './celebration.js';
import { panelOrigin } from './config.js';
import { attachInput } from './input.js';
import { createJournal } from './journal.js';
import { createTutorial, hasSeenTutorial, shouldAutoShow } from './tutorial.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';
import {
  PHASE, createGame, currentLevel, markDifference, nextLevel, remainingCount,
  setDifficulty, startLevel, tick, togglePause, useHint,
} from './state.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const game = createGame();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let lastFrame = performance.now() / 1000;
let lastWholeSecond = Math.ceil(game.timeLeft);

// Extras layer: celebration particles, expedition journal, achievements
// and the how-to-play tour. In ?shot= screenshot mode none of it mounts,
// so the staged scenes stay pixel-identical to the plain game.
const celebration = shot ? null : createCelebration();
const journal = createJournal();
const tracker = createAchievementTracker();
const tutorial = createTutorial({ onClose: () => canvas.focus() });
let journalLevelId = null;

function toastUnlocks(fresh) {
  for (const achievement of fresh) showUnlockToast(achievement);
}

function noteLevelStart() {
  const level = currentLevel(game);
  if (journalLevelId !== level.id || game.found.size === 0) {
    journal.beginLevel(level.name);
    journalLevelId = level.id;
  }
  if (celebration) celebration.setTheme(level.id);
}

function burstAtDifference(side, diff) {
  if (!celebration || !diff) return;
  const origin = panelOrigin(side);
  const rect = canvas.getBoundingClientRect();
  const scaleX = rect.width / canvas.width;
  const scaleY = rect.height / canvas.height;
  celebration.burst(
    rect.left + (origin.x + diff.x) * scaleX,
    rect.top + (origin.y + diff.y) * scaleY,
    { theme: currentLevel(game).id },
  );
}

function noteLevelComplete() {
  const level = currentLevel(game);
  journal.finishLevel({
    mistakes: game.mistakes,
    hintsUsed: game.hintsUsed,
    stars: game.stars,
    elapsed: game.elapsed,
  });
  toastUnlocks(tracker.record({
    type: 'level-complete',
    levelId: level.id,
    difficulty: game.difficulty,
    mistakes: game.mistakes,
    hintsUsed: game.hintsUsed,
    stars: game.stars,
    elapsed: game.elapsed,
    campaignDone: game.phase === PHASE.CAMPAIGN_DONE,
  }));
  if (celebration) celebration.finale({ theme: 'finale' });
}

function announce() {
  status.textContent = `${game.message} ${remainingCount(game)} differences remain.`;
}

const actions = {
  mark(side, point) {
    const now = performance.now() / 1000;
    const result = markDifference(game, side, point, now);
    if (result.kind === 'found') {
      playFound(game.combo, game.muted);
      burstAtDifference(side, result.diff);
      journal.recordFound({
        label: result.diff.label,
        combo: game.combo,
        elapsed: game.elapsed,
        gained: result.gained,
      });
      toastUnlocks(tracker.record({ type: 'found', combo: game.combo }));
      if (remainingCount(game) === 0) {
        playFanfare(game.muted);
        noteLevelComplete();
      }
    } else if (result.kind === 'miss') {
      playMiss(game.muted);
      tracker.record({ type: 'miss' });
    }
    announce();
  },
  button(id, detail = {}) {
    const now = performance.now() / 1000;
    if (id === 'overlay') {
      if (game.phase === PHASE.TITLE) startLevel(game, game.levelIndex, false);
      else if (game.phase === PHASE.PAUSED) togglePause(game);
      else if (game.phase === PHASE.LEVEL_DONE || game.phase === PHASE.CAMPAIGN_DONE) nextLevel(game);
      else if (game.phase === PHASE.TIME_UP) startLevel(game, game.levelIndex, true);
    } else if (id === 'hint') {
      const result = useHint(game, now);
      if (result.kind === 'hint') {
        playHint(game.muted);
        tracker.record({ type: 'hint' });
      }
    } else if (id === 'pause') {
      togglePause(game);
    } else if (id === 'restart') {
      startLevel(game, game.levelIndex, game.levelIndex > 0);
    } else if (id.startsWith('level-')) {
      startLevel(game, detail.level ?? Number(id.slice(6)), false);
    } else if (id.startsWith('difficulty-')) {
      setDifficulty(game, detail.difficulty);
      startLevel(game, game.levelIndex, false);
    }
    if (game.phase === PHASE.PLAYING) noteLevelStart();
    announce();
  },
  toggleMute() {
    game.muted = !game.muted;
    game.message = game.muted ? 'Sound off. Press M to bring the chimes back.' : 'Sound on.';
    announce();
  },
};

attachInput(canvas, game, actions);

// Toolbar above the canvas: tour, journal and trophies panels. Hidden in
// screenshot mode so staged shots show only the game itself.
const extras = document.getElementById('extras');
const extrasPanel = document.getElementById('extras-panel');
let openPanel = null;

function togglePanel(name, text) {
  if (!extrasPanel) return;
  if (openPanel === name) {
    extrasPanel.hidden = true;
    openPanel = null;
    canvas.focus();
    return;
  }
  extrasPanel.textContent = text;
  extrasPanel.hidden = false;
  openPanel = name;
}

if (shot) {
  if (extras) extras.style.display = 'none';
  if (extrasPanel) extrasPanel.hidden = true;
} else {
  document.getElementById('btn-howto')?.addEventListener('click', () => {
    if (extrasPanel) extrasPanel.hidden = true;
    openPanel = null;
    tutorial.open();
  });
  document.getElementById('btn-journal')?.addEventListener('click', () => {
    togglePanel('journal', journal.panelText());
  });
  document.getElementById('btn-trophies')?.addEventListener('click', () => {
    togglePanel('trophies', tracker.panelText());
  });
  if (shouldAutoShow({ shot, seen: hasSeenTutorial() })) {
    window.setTimeout(() => tutorial.open(), 350);
  }
}

if (shot) {
  applyShot(shot, game, 12);
  drawGame(ctx, game, 12);
  announce();
} else {
  const frame = (nowMs) => {
    const now = nowMs / 1000;
    const dt = Math.min(0.05, now - lastFrame);
    lastFrame = now;
    tick(game, dt, now);
    const whole = Math.ceil(game.timeLeft);
    if (game.phase === PHASE.PLAYING && whole !== lastWholeSecond && whole <= 10 && whole > 0) {
      playTick(game.muted);
    }
    lastWholeSecond = whole;
    drawGame(ctx, game, now);
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
  announce();
}
