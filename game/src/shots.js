// The screenshot scenes behind ?shot=start|turn|dim|breathe. Each one plays the real rules
// forward from a fresh quilt: the turn scene drags the disc onto the first star's home seam
// through the real settling check, the dim scene settles all three stars the same way, and the
// breathe scene carries the settled quilt into its breathing cue. The frame is what a real
// session looks like at that moment, and the same seed always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_BREATHE, SCREEN_TITLE, SCREEN_TURN } from './render.js';
import { wrapAngle } from './quilt.js';

/** Turn the disc, through the real step(), until the named star settles home. */
function settleStarByTurning(quilt, index) {
  const star = quilt.state.stars[index];
  if (star.settled) return;
  quilt.state.angle = wrapAngle(star.def.home - star.def.rel - star.jitter);
  quilt.state.velocity = 0;
  for (let i = 0; i < 30 && !star.settled; i += 1) {
    quilt.step(STEP, 0, 0);
  }
}

/**
 * Set `quilt` to the named scene (start, turn, dim or breathe; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, quilt) {
  quilt.reset();
  if (name !== 'turn' && name !== 'dim' && name !== 'breathe') {
    for (let i = 0; i < 300; i += 1) quilt.step(STEP, 0, 0);
    return { screen: SCREEN_TITLE };
  }
  quilt.begin();
  if (name === 'turn') {
    settleStarByTurning(quilt, 0);
    for (let i = 0; i < 120; i += 1) quilt.step(STEP, 0, 0);
    return { screen: SCREEN_TURN };
  }
  settleStarByTurning(quilt, 0);
  settleStarByTurning(quilt, 1);
  settleStarByTurning(quilt, 2);
  // The dimming eases in over seconds in play; the screenshot shows the night it eases into.
  quilt.state.dim = quilt.state.dimTarget;
  quilt.state.rest = 0;
  if (name === 'dim') return { screen: SCREEN_TURN };
  // Breathe: halfway through the first slow in-breath, the circle half grown.
  quilt.state.phase = 'breathe';
  quilt.state.breathTime = 2.5;
  quilt.state.breathPhase = 0.25;
  quilt.state.breathsDone = 0;
  return { screen: SCREEN_BREATHE };
}
