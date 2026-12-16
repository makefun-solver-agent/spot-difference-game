// Twinlight how-to-play overlay: a short stepped tour built entirely in
// JavaScript so index.html stays a bare canvas page. It appears on the
// first visit (remembered in localStorage) or whenever the player presses
// the How to play button, and it never appears in ?shot= screenshot mode.
// Keyboard: Left/Right step, Esc closes. Pure step data is exported so
// tests can verify the tour covers the rules without a DOM.

export const TUTORIAL_KEY = 'twinlight.tutorial.seen.v1';

export const STEPS = [
  {
    id: 'twins',
    title: 'Two pictures, one secret',
    body: 'Each scene shows the same picture twice, side by side — almost. '
      + 'A handful of details quietly differ between the twins: a colour, '
      + 'a missing lantern, a cat facing the other way.',
  },
  {
    id: 'spot',
    title: 'Click the difference',
    body: 'Click (or tap) a difference in either picture. A numbered ring '
      + 'marks it on both panels at once. Prefer the keyboard? Move the '
      + 'reticle with the arrow keys and press Enter to mark a spot.',
  },
  {
    id: 'combo',
    title: 'Combos pay',
    body: 'Finds in a row build a combo: each chained spot is worth more '
      + 'points and rings a higher chime. A mistake or a hint breaks the '
      + 'chain, so steady eyes beat fast fingers.',
  },
  {
    id: 'clock',
    title: 'Mind the clock',
    body: 'Every scene is timed. On Classic and Expert a wrong click costs '
      + 'seconds off the clock, and running out ends the hunt. Finish with '
      + 'time to spare and the leftover seconds become bonus points.',
  },
  {
    id: 'hint',
    title: 'Hints, when stuck',
    body: 'Press H or the Hint button and a pulsing ring circles one '
      + 'remaining difference for a moment. Hints are limited per scene '
      + 'and cost time on harder difficulties, so spend them late.',
  },
  {
    id: 'difficulty',
    title: 'Pick your pace',
    body: 'Relaxed gives more time, more hints and forgiving clicks. '
      + 'Expert shortens the clock and tightens the click tolerance. '
      + 'Clear a scene cleanly — no mistakes, no hints — for three stars.',
  },
];

/** Clamp a step index into range; pure helper shared by UI and tests. */
export function clampStep(index, total = STEPS.length) {
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(total - 1, Math.floor(index)));
}

/** Progress label such as "Step 2 of 6". */
export function stepLabel(index, total = STEPS.length) {
  return `Step ${clampStep(index, total) + 1} of ${total}`;
}

function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function hasSeenTutorial(storage = safeStorage()) {
  if (!storage) return false;
  try {
    return storage.getItem(TUTORIAL_KEY) === 'yes';
  } catch {
    return false;
  }
}

export function markTutorialSeen(storage = safeStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(TUTORIAL_KEY, 'yes');
    return true;
  } catch {
    return false;
  }
}

/**
 * Should the tour auto-open? Only on a genuine first visit: never in
 * screenshot mode, never when it was already seen or dismissed.
 */
export function shouldAutoShow({ shot = null, seen = false } = {}) {
  if (shot) return false;
  return !seen;
}

const PANEL_CSS = [
  'position:fixed', 'inset:0', 'z-index:60', 'display:grid',
  'place-items:center', 'background:rgba(8,12,26,0.72)',
  'font-family:system-ui,-apple-system,"Segoe UI",sans-serif',
].join(';');

const CARD_CSS = [
  'max-width:min(520px,92vw)', 'background:#16213d', 'color:#eef2ff',
  'border:1px solid #35508a', 'border-radius:16px', 'padding:26px 28px',
  'box-shadow:0 24px 60px rgba(0,0,0,0.5)', 'line-height:1.55',
].join(';');

const BUTTON_CSS = [
  'background:#24365f', 'color:#eef2ff', 'border:1px solid #46639f',
  'border-radius:999px', 'padding:8px 18px', 'cursor:pointer',
  'font-size:15px',
].join(';');

/**
 * Overlay controller. Builds its DOM on first open, removes it on close,
 * and restores focus to whatever had it before (usually the canvas).
 */
export class Tutorial {
  constructor({ onClose = null } = {}) {
    this.onClose = onClose;
    this.index = 0;
    this.root = null;
    this.previouslyFocused = null;
    this.handleKey = (event) => this.onKey(event);
  }

  get isOpen() {
    return this.root !== null;
  }

  open(startAt = 0) {
    if (this.isOpen || typeof document === 'undefined') return false;
    this.index = clampStep(startAt);
    this.previouslyFocused = document.activeElement;

    const root = document.createElement('div');
    root.id = 'tutorial-overlay';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'How to play Twinlight');
    root.style.cssText = PANEL_CSS;

    const card = document.createElement('div');
    card.style.cssText = CARD_CSS;

    this.progressEl = document.createElement('p');
    this.progressEl.style.cssText = 'margin:0 0 6px;color:#9db4e4;font-size:13px;letter-spacing:0.08em;text-transform:uppercase';
    this.titleEl = document.createElement('h2');
    this.titleEl.style.cssText = 'margin:0 0 10px;font-size:24px';
    this.bodyEl = document.createElement('p');
    this.bodyEl.style.cssText = 'margin:0 0 18px;font-size:16px;color:#d7e0f7';

    this.dotsEl = document.createElement('div');
    this.dotsEl.style.cssText = 'display:flex;gap:6px;margin:0 0 18px';
    this.dotEls = STEPS.map(() => {
      const dot = document.createElement('span');
      dot.style.cssText = 'width:9px;height:9px;border-radius:50%;background:#35508a;display:inline-block';
      this.dotsEl.appendChild(dot);
      return dot;
    });

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;justify-content:space-between;align-items:center';
    const left = document.createElement('div');
    left.style.cssText = 'display:flex;gap:10px';
    this.backBtn = this.makeButton('Back', () => this.step(-1));
    this.nextBtn = this.makeButton('Next', () => this.step(1));
    left.append(this.backBtn, this.nextBtn);
    this.skipBtn = this.makeButton('Skip tour', () => this.close());
    row.append(left, this.skipBtn);

    card.append(this.progressEl, this.titleEl, this.bodyEl, this.dotsEl, row);
    root.appendChild(card);
    root.addEventListener('click', (event) => {
      if (event.target === root) this.close();
    });
    document.body.appendChild(root);
    document.addEventListener('keydown', this.handleKey, true);
    this.root = root;
    this.render();
    this.nextBtn.focus();
    return true;
  }

  makeButton(label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.style.cssText = BUTTON_CSS;
    button.addEventListener('click', onClick);
    return button;
  }

  render() {
    const step = STEPS[this.index];
    this.progressEl.textContent = stepLabel(this.index);
    this.titleEl.textContent = step.title;
    this.bodyEl.textContent = step.body;
    this.backBtn.disabled = this.index === 0;
    this.backBtn.style.opacity = this.index === 0 ? '0.45' : '1';
    this.nextBtn.textContent = this.index === STEPS.length - 1 ? 'Start hunting' : 'Next';
    this.dotEls.forEach((dot, i) => {
      dot.style.background = i === this.index ? '#ffd166' : '#35508a';
    });
  }

  step(delta) {
    const next = this.index + delta;
    if (next >= STEPS.length) {
      this.close();
      return;
    }
    this.index = clampStep(next);
    this.render();
  }

  onKey(event) {
    if (!this.isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      this.step(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      this.step(-1);
    }
  }

  close() {
    if (!this.isOpen) return false;
    document.removeEventListener('keydown', this.handleKey, true);
    this.root.remove();
    this.root = null;
    markTutorialSeen();
    if (this.previouslyFocused && typeof this.previouslyFocused.focus === 'function') {
      this.previouslyFocused.focus();
    }
    if (this.onClose) this.onClose();
    return true;
  }
}

export function createTutorial(options = {}) {
  return new Tutorial(options);
}
