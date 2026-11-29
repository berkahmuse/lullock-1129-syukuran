// Sound, synthesised live with WebAudio — no audio files. A slow music-box lullaby over a low
// pad and a soft night breeze, all of it easing quieter as the room dims. The melody is an
// original pentatonic line, one unhurried note at a time; nothing here is loud or sudden.
// The context is created on the first gesture (a browser will not play sound before one).

import { SOUND } from './config.js';

/** The lullaby, as [MIDI note, seconds to hold before the next note]. Slow, with room to breathe. */
const MELODY = [
  [72, 1.9], [76, 1.9], [79, 2.4], [76, 1.9],
  [81, 2.4], [79, 1.9], [76, 1.9], [74, 2.4],
  [72, 1.9], [76, 1.9], [79, 2.4], [81, 2.4],
  [79, 1.9], [76, 1.9], [74, 2.4], [72, 3.4],
];

function midiToFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function createLullaby() {
  let context = null;
  let master = null;
  let padGain = null;
  let breezeGain = null;
  let melodyGain = null;
  let melodyTimer = null;
  let melodyIndex = 0;
  let muted = false;
  let targetVolume = SOUND.startVolume;
  let currentVolume = SOUND.startVolume;

  function startPad() {
    padGain = context.createGain();
    padGain.gain.value = 0.05;
    padGain.connect(master);
    for (const [freq, detune] of [[130.81, -4], [196.0, 3], [261.63, 0]]) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = context.createGain();
      g.gain.value = freq < 200 ? 0.5 : 0.22;
      osc.connect(g);
      g.connect(padGain);
      osc.start();
    }
    // The pad breathes almost imperceptibly, in and out over twelve slow seconds.
    const lfo = context.createOscillator();
    lfo.frequency.value = 1 / 12;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    lfo.start();
  }

  function startBreeze() {
    const length = context.sampleRate * 3;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    breezeGain = context.createGain();
    breezeGain.gain.value = 0.012;
    source.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(master);
    source.start();
  }

  /** One music-box note: a bright sine with a faint octave shimmer, fading over seconds. */
  function pluck(midi, when, loudness) {
    const freq = midiToFreq(midi);
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const shimmer = context.createOscillator();
    shimmer.type = 'triangle';
    shimmer.frequency.value = freq * 2;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(loudness, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0004, when + 2.8);
    const shimmerGain = context.createGain();
    shimmerGain.gain.value = 0.18;
    osc.connect(gain);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(gain);
    gain.connect(melodyGain);
    osc.start(when);
    shimmer.start(when);
    osc.stop(when + 3);
    shimmer.stop(when + 3);
  }

  function scheduleNext() {
    if (!context) return;
    const [midi, hold] = MELODY[melodyIndex % MELODY.length];
    melodyIndex += 1;
    pluck(midi, context.currentTime + 0.05, 0.32);
    melodyTimer = setTimeout(scheduleNext, hold * 1000);
  }

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      return false;
    }
    master = context.createGain();
    master.gain.value = muted ? 0 : currentVolume;
    master.connect(context.destination);
    melodyGain = context.createGain();
    melodyGain.gain.value = 0.9;
    melodyGain.connect(master);
    startPad();
    startBreeze();
    scheduleNext();
    return true;
  }

  return {
    /** Call from any gesture: creates the context (or resumes it) so sound can begin. */
    prime() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master && context) {
        master.gain.setTargetAtTime(muted ? 0 : currentVolume, context.currentTime, 0.4);
      }
      return muted;
    },
    /** Ease the whole lullaby toward its new volume as the room dims. Call every frame. */
    setDim(dim01) {
      targetVolume = SOUND.startVolume + (SOUND.endVolume - SOUND.startVolume) * dim01;
      if (!master || !context) {
        currentVolume = targetVolume;
        return;
      }
      currentVolume += (targetVolume - currentVolume) * 0.02;
      if (!muted) master.gain.setTargetAtTime(currentVolume, context.currentTime, 0.8);
    },
    /** A soft triad, staggered, when a star settles home. */
    chime() {
      if (!context) return;
      const now = context.currentTime + 0.05;
      pluck(72, now, 0.22);
      pluck(76, now + 0.14, 0.2);
      pluck(79, now + 0.28, 0.18);
    },
    /** A single low, warm note when the breathing cue begins. */
    breatheNote() {
      if (!context) return;
      pluck(67, context.currentTime + 0.05, 0.2);
      pluck(72, context.currentTime + 0.35, 0.14);
    },
    stop() {
      if (melodyTimer !== null) clearTimeout(melodyTimer);
      if (context) void context.close();
      context = null;
    },
  };
}
