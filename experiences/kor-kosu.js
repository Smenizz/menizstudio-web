const game = document.querySelector('[data-run]');
const start = game.querySelector('[data-run-start]');
const hold = game.querySelector('[data-run-hold]');
const reset = game.querySelector('[data-run-reset]');
const score = game.querySelector('[data-run-score]');
const message = game.querySelector('[data-run-message]');
const gates = [
  { cycle: 2650, window: 1510, travel: 860, offset: 0 },
  { cycle: 2350, window: 1200, travel: 930, offset: 420 },
  { cycle: 2150, window: 1150, travel: 960, offset: 750 },
];
const copy = {
  tr: {
    idle: 'Başladığında kapılar belli bir ritimle açılıp kapanacak.',
    running: 'Kapı açılınca ilerle. Bıraktığında kaldığın yerde durursun.',
    cleared: 'Kapıyı geçtin. Sonraki kapının ritmine bak.',
    lost: 'Kapı kapalıydı. Bir sonraki denemede açılma anını kolla.',
    won: 'Üç kapıyı da geçtin. Parkur tamam!',
    start: 'Parkura başla',
    retry: 'Tekrar oyna',
  },
  en: {
    idle: 'The gates will open and close in a rhythm when you start.',
    running: 'Move when the gate opens. Releasing stops you where you are.',
    cleared: 'Gate cleared. Watch the next gate’s rhythm.',
    lost: 'The gate was closed. Watch for the opening on your next try.',
    won: 'All three gates cleared. Course complete!',
    start: 'Start the course',
    retry: 'Play again',
  },
};
let phase = 'idle';
let currentGate = 0;
let elapsed = 0;
let progress = 0;
let previousFrame = 0;
let frameId = 0;
let input = null;

function paintGate() {
  const gate = gates[currentGate];
  const open = gate && (elapsed + gate.offset) % gate.cycle < gate.window;
  game.classList.toggle('is-gate-open', Boolean(open));
  game.style.setProperty('--run-position', `${79 - 43 * progress}%`);
  return open;
}

function renderStatus() {
  const language = document.documentElement.lang === 'en' ? 'en' : 'tr';
  const text = copy[language];
  const isPlaying = phase === 'running' || phase === 'cleared';
  start.textContent = phase === 'idle' ? text.start : text.retry;
  start.hidden = isPlaying;
  hold.hidden = !isPlaying;
  reset.hidden = !isPlaying;
  score.textContent = `${currentGate} / ${gates.length}`;
  message.textContent = text[phase];
  game.dataset.runPhase = phase;
}

function tick(time) {
  const dt = previousFrame ? Math.min(time - previousFrame, 50) : 0;
  previousFrame = time;
  elapsed += dt;
  if (input !== null) progress = Math.min(1, progress + dt / gates[currentGate].travel);

  const open = paintGate();
  if (progress === 1) {
    if (!open) {
      end('lost');
      return;
    }
    currentGate += 1;
    if (currentGate === gates.length) {
      end('won');
      return;
    }
    elapsed = 0;
    progress = 0;
    phase = 'cleared';
    renderStatus();
    paintGate();
  }
  frameId = requestAnimationFrame(tick);
}

function release() {
  input = null;
  game.classList.remove('is-running');
}
function end(result) {
  cancelAnimationFrame(frameId);
  phase = result;
  release();
  renderStatus();
  paintGate();
  start.focus({ preventScroll: true });
}
function startCourse() {
  cancelAnimationFrame(frameId);
  release();
  phase = 'running';
  currentGate = 0;
  elapsed = 0;
  progress = 0;
  previousFrame = 0;
  renderStatus();
  paintGate();
  hold.focus({ preventScroll: true });
  frameId = requestAnimationFrame(tick);
}
function resetCourse() {
  currentGate = 0;
  elapsed = 0;
  progress = 0;
  end('idle');
}

start.addEventListener('click', startCourse);
reset.addEventListener('click', resetCourse);
hold.addEventListener('pointerdown', event => {
  if (event.button !== 0 || input !== null) return;
  event.preventDefault();
  hold.focus({ preventScroll: true });
  hold.setPointerCapture(event.pointerId);
  input = event.pointerId;
  game.classList.add('is-running');
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  hold.addEventListener(type, event => {
    if (input === event.pointerId) release();
  });
}
const movementKeys = [' ', 'Enter'];
hold.addEventListener('keydown', event => {
  if (!movementKeys.includes(event.key)) return;
  event.preventDefault();
  if (event.repeat || input !== null) return;
  input = event.key;
  game.classList.add('is-running');
});
hold.addEventListener('keyup', event => {
  if (!movementKeys.includes(event.key)) return;
  event.preventDefault();
  if (input === event.key) release();
});
hold.addEventListener('blur', release);
window.addEventListener('blur', release);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) release();
});
document.addEventListener('meniz:languagechange', renderStatus);

renderStatus();
paintGate();
game.hidden = false;
