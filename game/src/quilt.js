// The puzzle's rules and state, with no drawing and no browser in it: the quilt disc, the three
// star patches, their home seams, the slow dimming, and the closing breathing cue. step()
// advances one fixed step and returns what happened as bit flags, so the caller can react
// (a chime, a line of text) without the world knowing about screens or sound.
//
// A session goes: title drift, then turning. Dragging or holding an arrow key turns the disc,
// capped slow, with heavy damping. A star patch settles when it drifts onto its home seam while
// the disc is barely moving; a settled star stays lit at its seam while the quilt keeps turning
// for the others. Each settled star dims the room one step and quiets the lullaby one step.
// When the third star is home, the quilt rests and the session closes on three slow breaths.

import { BREATH, DIM, FIELD, QUILT, STARS, TURN } from './config.js';

export const EVENT_SETTLE = 1;
export const EVENT_BREATHE = 2;
export const EVENT_GOODNIGHT = 4;

export const PHASE_TITLE = 'title';
export const PHASE_TURN = 'turn';
export const PHASE_BREATHE = 'breathe';
export const PHASE_GOODNIGHT = 'goodnight';

/** Wrap an angle into (-PI, PI]. */
export function wrapAngle(angle) {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

export function createQuilt(random) {
  const stars = STARS.map((def) => ({
    def,
    settled: false,
    // A whisper of seeded jitter so no two nights sew the stars in exactly the same place.
    jitter: (random() - 0.5) * 0.06,
  }));
  const state = {
    phase: PHASE_TITLE,
    angle: 0.7,
    velocity: 0,
    dragging: false,
    dim: 0,
    dimTarget: 0,
    settledCount: 0,
    stars,
    /** Seconds since the last star settled, while waiting for the breathing cue. */
    rest: 0,
    /** Seconds into the current breath (in + out is one breath). */
    breathTime: 0,
    breathsDone: 0,
    /** 0 at the start of an in-breath, 1 at the end of an out-breath. */
    breathPhase: 0,
    elapsed: 0,
  };

  function starWorldAngle(star) {
    return state.angle + star.def.rel + star.jitter;
  }

  function settleStar(star) {
    star.settled = true;
    state.settledCount += 1;
    state.dimTarget = Math.min(DIM.max, state.settledCount * DIM.perStar);
    state.rest = 0;
    return EVENT_SETTLE;
  }

  function checkSettling() {
    if (Math.abs(state.velocity) > TURN.settleMaxSpeed) return 0;
    let events = 0;
    for (const star of state.stars) {
      if (star.settled) continue;
      const gap = Math.abs(wrapAngle(starWorldAngle(star) - star.def.home));
      if (gap <= TURN.settleWindow) events |= settleStar(star);
    }
    return events;
  }

  function reset() {
    state.phase = PHASE_TITLE;
    state.angle = 0.7;
    state.velocity = 0;
    state.dragging = false;
    state.dim = 0;
    state.dimTarget = 0;
    state.settledCount = 0;
    state.rest = 0;
    state.breathTime = 0;
    state.breathsDone = 0;
    state.breathPhase = 0;
    state.elapsed = 0;
    for (const star of state.stars) star.settled = false;
  }

  /** Begin the session from the title screen: the quilt is yours to turn now. */
  function begin() {
    if (state.phase === PHASE_TITLE) state.phase = PHASE_TURN;
  }

  /** One fixed step. `direction` is -1, 0 or 1 from the keys; `dragDelta` is the disc angle
   *  the pointer drag added this step (0 when the pointer is up). */
  function step(dt, direction, dragDelta) {
    state.elapsed += dt;
    // The light always eases toward its target, never jumps: a settled star dims the room
    // over a few slow seconds.
    state.dim += (state.dimTarget - state.dim) * Math.min(1, DIM.ease * dt);
    if (Math.abs(state.dimTarget - state.dim) < 0.0005) state.dim = state.dimTarget;

    if (state.phase === PHASE_TITLE) {
      // The quilt drifts on its own behind the title, barely turning, like a mobile in still air.
      state.angle += 0.03 * dt;
      return 0;
    }
    if (state.phase === PHASE_BREATHE) {
      state.breathTime += dt;
      const inPart = state.breathTime / BREATH.inSeconds;
      if (inPart <= 1) {
        state.breathPhase = inPart * 0.5;
      } else {
        const outPart = (state.breathTime - BREATH.inSeconds) / BREATH.outSeconds;
        state.breathPhase = 0.5 + Math.min(1, outPart) * 0.5;
        if (outPart >= 1) {
          state.breathsDone += 1;
          state.breathTime = 0;
          state.breathPhase = 0;
          if (state.breathsDone >= BREATH.breaths) {
            state.phase = PHASE_GOODNIGHT;
            return EVENT_GOODNIGHT;
          }
        }
      }
      return 0;
    }
    if (state.phase !== PHASE_TURN) return 0;

    if (state.dragging && dragDelta !== 0) {
      state.velocity = Math.max(-TURN.maxSpeed, Math.min(TURN.maxSpeed, dragDelta / dt));
    } else if (direction !== 0) {
      state.velocity = direction * TURN.keySpeed;
    } else {
      // Let go and the quilt coasts to stillness instead of stopping dead.
      state.velocity *= Math.max(0, 1 - TURN.damping * dt);
      if (Math.abs(state.velocity) < 0.005) state.velocity = 0;
    }
    state.angle = wrapAngle(state.angle + state.velocity * dt);

    let events = checkSettling();
    if (state.settledCount === STARS.length) {
      state.rest += dt;
      if (state.rest >= BREATH.settlePause) {
        state.phase = PHASE_BREATHE;
        state.breathTime = 0;
        state.breathsDone = 0;
        state.breathPhase = 0;
        events |= EVENT_BREATHE;
      }
    }
    return events;
  }

  return { state, reset, begin, step, starWorldAngle };
}
