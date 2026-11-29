// Drawing only: the night sky, the quilt disc, the star patches, the dimming light and the
// breathing circle, on one canvas. The 1280x720 playfield is scaled to fit the window and
// centred, the margin filled with the backdrop colour. Everything is drawn from the quilt's
// state, so a screenshot of any moment is a real frame of the game.

import { FIELD, FONT, FONT_SANS, PALETTE, QUILT } from './config.js';
import { PHASE_BREATHE, PHASE_GOODNIGHT, PHASE_TITLE, PHASE_TURN, wrapAngle } from './quilt.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_TURN = 'turn';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_GOODNIGHT = 'goodnight';

const WEDGE_COLOURS = [PALETTE.patchA, PALETTE.patchB, PALETTE.patchC, PALETTE.patchD, PALETTE.patchE, PALETTE.patchF];

/** Mix two hex colours by t (0 = a, 1 = b). */
function mix(hexA, hexB, t) {
  const a = Number.parseInt(hexA.slice(1), 16);
  const b = Number.parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function starPath(context, x, y, outer, inner, points = 5, rotation = -Math.PI / 2) {
  context.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (i * Math.PI) / points;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

export function createRenderer(canvas, skyStars) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font = FONT) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(dim) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mix(PALETTE.skyTop, PALETTE.nightTop, dim));
    gradient.addColorStop(1, mix(PALETTE.skyBottom, PALETTE.nightBottom, dim));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // As the room dims, the night's own stars come out — faint, never twinkling hard.
    for (const star of skyStars) {
      const alpha = 0.08 + dim * star.bright * 0.75;
      context.fillStyle = `rgba(232, 228, 255, ${alpha.toFixed(3)})`;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    // A warm lamp glow behind the quilt, shrinking as the room dims.
    const glow = context.createRadialGradient(QUILT.cx, QUILT.cy, 40, QUILT.cx, QUILT.cy, 430);
    glow.addColorStop(0, `rgba(255, 214, 150, ${(0.16 * (1 - dim)).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(255, 214, 150, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  /** A small glowing thread arc marking where a star belongs, at a fixed world angle. */
  function drawHomeSeam(def, pulse) {
    const angle = def.home;
    const x = QUILT.cx + Math.cos(angle) * (QUILT.radius + 26);
    const y = QUILT.cy + Math.sin(angle) * (QUILT.radius + 26);
    context.save();
    context.translate(x, y);
    context.rotate(angle + Math.PI / 2);
    context.strokeStyle = PALETTE.seamGlow;
    context.globalAlpha = 0.35 + pulse * 0.4;
    context.lineWidth = 2;
    context.setLineDash([5, 5]);
    context.beginPath();
    context.arc(0, 0, 17, -0.9, 0.9);
    context.stroke();
    context.setLineDash([]);
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.seamGlow;
    context.beginPath();
    context.arc(0, 0, 3, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawStarPatch(x, y, tint, glow, rotation) {
    context.save();
    context.translate(x, y);
    if (glow > 0) {
      context.shadowColor = tint;
      context.shadowBlur = 18 * glow;
    }
    starPath(context, 0, 0, 26, 11, 5, rotation);
    context.fillStyle = tint;
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = 'rgba(60, 44, 30, 0.5)';
    context.lineWidth = 1.5;
    context.stroke();
    context.restore();
  }

  function drawQuilt(state, time) {
    const { angle } = state;
    context.save();
    context.translate(QUILT.cx, QUILT.cy);
    // The cloth: twelve soft wedges, sewn in a slow circle.
    for (let i = 0; i < QUILT.wedges; i += 1) {
      const a0 = angle + (i * Math.PI * 2) / QUILT.wedges;
      const a1 = angle + ((i + 1) * Math.PI * 2) / QUILT.wedges;
      context.beginPath();
      context.moveTo(0, 0);
      context.arc(0, 0, QUILT.radius, a0, a1);
      context.closePath();
      context.fillStyle = WEDGE_COLOURS[i % WEDGE_COLOURS.length];
      context.fill();
    }
    // Stitched seams between the wedges.
    context.strokeStyle = PALETTE.quiltThread;
    context.lineWidth = 1.5;
    context.setLineDash([7, 6]);
    for (let i = 0; i < QUILT.wedges; i += 1) {
      const a = angle + (i * Math.PI * 2) / QUILT.wedges;
      context.beginPath();
      context.moveTo(Math.cos(a) * 26, Math.sin(a) * 26);
      context.lineTo(Math.cos(a) * (QUILT.radius - 6), Math.sin(a) * (QUILT.radius - 6));
      context.stroke();
    }
    context.setLineDash([]);
    // The rim and the centre moon button.
    context.beginPath();
    context.arc(0, 0, QUILT.radius, 0, Math.PI * 2);
    context.strokeStyle = PALETTE.quiltRim;
    context.lineWidth = 10;
    context.stroke();
    context.beginPath();
    context.arc(0, 0, QUILT.radius - 12, 0, Math.PI * 2);
    context.strokeStyle = 'rgba(255, 244, 224, 0.25)';
    context.lineWidth = 1.5;
    context.stroke();
    context.beginPath();
    context.arc(0, 0, 30, 0, Math.PI * 2);
    context.fillStyle = PALETTE.moonButton;
    context.fill();
    context.beginPath();
    context.arc(-8, -6, 22, 0, Math.PI * 2);
    context.fillStyle = 'rgba(190, 160, 110, 0.35)';
    context.fill();
    context.restore();

    // The home seams sit outside the quilt, fixed to the room — the stars travel to them.
    const nearest = nearestUnsettled(state);
    for (const star of state.stars) {
      if (star.settled) continue;
      drawHomeSeam(star.def, star === nearest ? 0.5 + 0.5 * Math.sin(time * 1.2) : 0.15);
    }
    // Settled stars stay lit at their seams; the rest ride the turning quilt.
    for (const star of state.stars) {
      if (star.settled) {
        const x = QUILT.cx + Math.cos(star.def.home) * (QUILT.radius + 26);
        const y = QUILT.cy + Math.sin(star.def.home) * (QUILT.radius + 26);
        drawStarPatch(x, y, star.def.tint, 1, 0);
      } else {
        const world = angle + star.def.rel + star.jitter;
        const x = QUILT.cx + Math.cos(world) * QUILT.starRing;
        const y = QUILT.cy + Math.sin(world) * QUILT.starRing;
        drawStarPatch(x, y, star.def.tint, 0, world + Math.PI / 2);
      }
    }
  }

  /** The unsettled star closest to home, so its seam can glow a little brighter as a guide. */
  function nearestUnsettled(state) {
    let best = null;
    let bestGap = Infinity;
    for (const star of state.stars) {
      if (star.settled) continue;
      const gap = Math.abs(wrapAngle(state.angle + star.def.rel + star.jitter - star.def.home));
      if (gap < bestGap) {
        bestGap = gap;
        best = star;
      }
    }
    return best;
  }

  function drawBreathing(state) {
    const phase = state.breathPhase;
    const radius = 66 + 92 * Math.sin(Math.PI * Math.min(1, phase));
    const cx = FIELD.width / 2;
    const cy = 330;
    context.save();
    context.globalAlpha = 0.9;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fillStyle = 'rgba(232, 220, 192, 0.10)';
    context.fill();
    context.strokeStyle = PALETTE.breatheRing;
    context.lineWidth = 2.5;
    context.stroke();
    context.beginPath();
    context.arc(cx, cy, 8, 0, Math.PI * 2);
    context.fillStyle = PALETTE.breatheRing;
    context.fill();
    context.restore();
    const inhaling = phase < 0.5;
    text(inhaling ? 'breathe in…' : '…and out', cx, cy + radius + 52, 30, PALETTE.text, 'center');
    // Three small dots: one fills per finished breath.
    for (let i = 0; i < 3; i += 1) {
      context.beginPath();
      context.arc(cx - 28 + i * 28, cy + radius + 92, 6, 0, Math.PI * 2);
      context.fillStyle = i < state.breathsDone ? PALETTE.breatheRing : 'rgba(232, 220, 192, 0.3)';
      context.fill();
    }
  }

  function drawMute(muted) {
    const x = FIELD.width - 44;
    const y = 44;
    context.beginPath();
    context.arc(x, y, 20, 0, Math.PI * 2);
    context.fillStyle = 'rgba(20, 24, 44, 0.55)';
    context.fill();
    context.strokeStyle = 'rgba(244, 234, 216, 0.6)';
    context.lineWidth = 1.5;
    context.stroke();
    text(muted ? '♪̶' : '♪', x, y + 8, 22, PALETTE.text, 'center', FONT_SANS);
    if (muted) {
      context.beginPath();
      context.moveTo(x - 11, y + 11);
      context.lineTo(x + 11, y - 11);
      context.strokeStyle = PALETTE.text;
      context.lineWidth = 2;
      context.stroke();
    }
  }

  function progressLine(state) {
    if (state.settledCount === 0) return 'Turn the quilt, slowly — tuck each star into its glowing seam.';
    if (state.settledCount === 1) return 'One star tucked in. The room dims a little… two more to go.';
    if (state.settledCount === 2) return 'Two stars tucked in. The room is dimming… one more, gently.';
    return 'All three stars are home.';
  }

  /** Paint one frame: the sky, the quilt, then the words for the screen the game is on. */
  function draw(state, screen, muted, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const dim = state.dim;
    drawSky(dim);
    if (screen === SCREEN_TITLE) {
      drawQuilt(state, time);
      text('Lullock', FIELD.width / 2, 118, 64, PALETTE.text, 'center');
      text('the bedtime puzzle that dims you to sleep', FIELD.width / 2, 156, 24, PALETTE.muted, 'center');
      text('Turn the quilt, tuck the stars into their glowing seams.', FIELD.width / 2, 668, 21, PALETTE.text, 'center');
      text('Drag slowly, or use ← →. No score, no timer — just wind down.', FIELD.width / 2, 696, 18, PALETTE.faint, 'center');
      drawMute(muted);
      return;
    }
    drawQuilt(state, time);
    if (screen === SCREEN_BREATHE) {
      // The quilt rests in the dark now; veil it so the breathing circle is the whole screen.
      context.fillStyle = `rgba(10, 12, 26, ${0.4 + dim * 0.25})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawBreathing(state);
      text('The stars are tucked in. Now breathe with the circle.', FIELD.width / 2, 668, 21, PALETTE.text, 'center');
    } else if (screen === SCREEN_GOODNIGHT) {
      // The quilt rests in the dark; the goodnight is the whole screen now.
      context.fillStyle = `rgba(10, 12, 26, ${0.35 + dim * 0.3})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      text('The stars are tucked in.', FIELD.width / 2, 300, 44, PALETTE.goodnight, 'center');
      text('Goodnight. Sleep well.', FIELD.width / 2, 356, 30, PALETTE.muted, 'center');
      text('Press R, or click, to dream again.', FIELD.width / 2, 420, 19, PALETTE.faint, 'center');
    } else {
      text(progressLine(state), FIELD.width / 2, 668, 21, PALETTE.text, 'center');
      text('M to mute · R to start over', FIELD.width / 2, 696, 16, PALETTE.faint, 'center');
    }
    // The dimming veil: a last slow layer of night over everything.
    if (dim > 0) {
      context.fillStyle = `rgba(8, 10, 26, ${(dim * 0.35).toFixed(3)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    drawMute(muted);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
