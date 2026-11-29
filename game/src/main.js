// Boot and the one loop: input is read every frame, the quilt advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// session moves between four screens: title, turning, breathing and goodnight.
//
// ?seed=N fixes the night's star jitter. ?shot=start|turn|dim|breathe (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { ACTION_BEGIN, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { EVENT_BREATHE, EVENT_GOODNIGHT, EVENT_SETTLE, PHASE_BREATHE, PHASE_GOODNIGHT, PHASE_TITLE, PHASE_TURN, createQuilt } from './quilt.js';
import { createLullaby } from './audio.js';
import { SCREEN_BREATHE, SCREEN_GOODNIGHT, SCREEN_TITLE, SCREEN_TURN, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const quilt = createQuilt(random);

/** The night's own faint stars, dealt once per seed, outside the quilt. */
const skyStars = [];
for (let i = 0; i < 90; i += 1) {
  skyStars.push({
    x: random() * FIELD.width,
    y: random() * FIELD.height,
    r: 0.6 + random() * 1.5,
    bright: 0.3 + random() * 0.7,
  });
}
const renderer = createRenderer(canvas, skyStars);

function runShot(name) {
  const scene = stageShot(name, quilt);
  let painted = 0;
  function paint() {
    renderer.draw(quilt.state, scene.screen, false, quilt.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const lullaby = createLullaby();
  let muted = false;
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  /** Convert a pointer's client coordinates into logical playfield coordinates. */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }
  const input = createInput(canvas, toLogical);

  // Screen readers (and anyone watching the page's text) hear the screen changes and each settle.
  function announce(message) {
    status.textContent = message;
  }

  function restart() {
    quilt.reset();
    screen = SCREEN_TITLE;
    announce('Lullock. Drag slowly, or use the arrow keys, to turn the quilt.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      muted = lullaby.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART) {
      restart();
      return;
    }
    if (actions & ACTION_BEGIN) {
      lullaby.prime();
      if (screen === SCREEN_TITLE) {
        quilt.begin();
        screen = SCREEN_TURN;
        announce('Turning. Tuck each star into its glowing seam.');
      } else if (screen === SCREEN_GOODNIGHT) {
        restart();
      }
    }
  }

  function step() {
    quilt.state.dragging = input.dragging();
    const events = quilt.step(STEP, input.direction(), input.takeDragDelta());
    lullaby.setDim(quilt.state.dim / 0.62);
    if (events & EVENT_SETTLE) {
      lullaby.chime();
      const left = 3 - quilt.state.settledCount;
      announce(left === 0 ? 'All three stars are home.' : `${quilt.state.settledCount} star${quilt.state.settledCount === 1 ? '' : 's'} tucked in. ${left} more.`);
    }
    if (events & EVENT_BREATHE) {
      screen = SCREEN_BREATHE;
      lullaby.breatheNote();
      announce('Breathe with the circle: in for five, out for seven, three breaths.');
    }
    if (events & EVENT_GOODNIGHT) {
      screen = SCREEN_GOODNIGHT;
      announce('Goodnight. Sleep well.');
    }
    if (quilt.state.phase === PHASE_TITLE && screen !== SCREEN_TITLE) screen = SCREEN_TITLE;
    if (quilt.state.phase === PHASE_TURN && screen === SCREEN_TITLE) screen = SCREEN_TURN;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(quilt.state, screen, muted, quilt.state.elapsed);
  }

  // Leaving the tab never rushes anything: the quilt simply waits, as it should.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) accumulator = 0;
  });

  announce('Lullock. Drag slowly, or use the arrow keys, to turn the quilt.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
