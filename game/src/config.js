// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// The whole session is tuned slow on purpose: nothing here moves fast, flashes or startles.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The quilt disc: its centre, its radius, and the ring the star patches ride on. */
export const QUILT = {
  cx: 640,
  cy: 372,
  radius: 248,
  starRing: 168,
  wedges: 12,
};

/** How the disc turns: capped slow, heavy damping, so a drag never whips the quilt around. */
export const TURN = {
  /** Fastest the disc may turn, radians a second — about one slow breath per quarter turn. */
  maxSpeed: 0.5,
  /** How fast a drag feeds the disc: a full sweep of the hand is still a gentle turn. */
  dragGain: 1.0,
  /** Keyboard turn speed, radians a second. */
  keySpeed: 0.34,
  /** The disc's spin decays toward still this fast when untouched. */
  damping: 1.6,
  /** A star settles only while the disc is barely moving. */
  settleMaxSpeed: 0.12,
  /** How close, in radians, a star must be to its home seam to settle. */
  settleWindow: 0.1,
};

/** The three star patches sewn onto the quilt, and the home seam each one belongs to. */
export const STARS = [
  { rel: 0.26, home: -Math.PI / 2, tint: '#f6d68a', name: 'the first star' },
  { rel: 2.35, home: Math.PI * 0.78, tint: '#f2b8c6', name: 'the second star' },
  { rel: 4.42, home: Math.PI * 0.22, tint: '#a8c8e8', name: 'the third star' },
];

/** Dimming: each settled star dims the room one step; the last step is the deepest night. */
export const DIM = {
  perStar: 0.21,
  /** The room never goes fully black: the quilt stays readable at the end. */
  max: 0.62,
  /** How quickly the light eases toward its target — slow, never a jump. */
  ease: 0.35,
};

/** The closing breathing cue: three slow breaths, in for five, out for seven. */
export const BREATH = {
  inSeconds: 5,
  outSeconds: 7,
  breaths: 3,
  /** A soft pause after the last star settles before the circle appears. */
  settlePause: 1.6,
};

/** The lullaby's master volume starts here and eases down as the room dims. */
export const SOUND = {
  startVolume: 0.5,
  endVolume: 0.16,
};

export const PALETTE = {
  backdrop: '#1a2033',
  skyTop: '#2c3550',
  skyBottom: '#1c2338',
  nightTop: '#12162a',
  nightBottom: '#0c0f1e',
  quiltRim: '#8a6f5c',
  quiltThread: 'rgba(255, 244, 224, 0.55)',
  patchA: '#c98f8f',
  patchB: '#8fa98f',
  patchC: '#8f8fb8',
  patchD: '#c9b183',
  patchE: '#7f9fb8',
  patchF: '#b08a9e',
  moonButton: '#f2e3b3',
  seamGlow: '#ffe9a8',
  text: '#f4ead8',
  muted: '#b9aec4',
  faint: '#8b84a0',
  breatheRing: '#e8dcc0',
  goodnight: '#f6ead0',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
