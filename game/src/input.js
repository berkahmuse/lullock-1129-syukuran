// Keyboard and pointer input. Dragging the quilt turns it by the angle the pointer sweeps
// around the quilt's centre; holding a key turns it at the same gentle pace. One-shot presses
// (begin, mute, restart) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice.

import { QUILT } from './config.js';

export const ACTION_BEGIN = 1;
export const ACTION_MUTE = 2;
export const ACTION_RESTART = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);
const BEGIN = new Set(['Space', 'Enter']);

/** The mute button's circle, in logical playfield coordinates. */
const MUTE_BUTTON = { x: 1236, y: 44, radius: 24 };

export function createInput(canvas, toLogical) {
  let left = false;
  let right = false;
  let actions = 0;
  let pointerId = null;
  let lastAngle = 0;
  let dragDelta = 0;

  function pointerAngle(event) {
    const point = toLogical(event.clientX, event.clientY);
    return Math.atan2(point.y - QUILT.cy, point.x - QUILT.cx);
  }

  function insideMute(event) {
    const point = toLogical(event.clientX, event.clientY);
    const dx = point.x - MUTE_BUTTON.x;
    const dy = point.y - MUTE_BUTTON.y;
    return dx * dx + dy * dy <= MUTE_BUTTON.radius * MUTE_BUTTON.radius;
  }

  function onPointerDown(event) {
    if (insideMute(event)) {
      actions |= ACTION_MUTE;
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    pointerId = event.pointerId;
    lastAngle = pointerAngle(event);
    dragDelta = 0;
    actions |= ACTION_BEGIN;
  }

  function onPointerMove(event) {
    if (event.pointerId !== pointerId) return;
    const angle = pointerAngle(event);
    let delta = angle - lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    lastAngle = angle;
    dragDelta += delta;
  }

  function onPointerUp(event) {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (BEGIN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BEGIN;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    pointerId = null;
  });
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The disc angle the pointer drag added since the last call; 0 when the pointer is up. */
    takeDragDelta() {
      const taken = dragDelta;
      dragDelta = 0;
      return taken;
    },
    /** True while the pointer is dragging the quilt. */
    dragging() {
      return pointerId !== null;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
