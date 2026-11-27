// All sound is synthesised with WebAudio — no audio files, no network.
// Each effect is a short envelope over an oscillator; the context is
// created on the first user gesture, so a silent page never errors.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, type, volume, when = 0, slideTo = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const start = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + seconds);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + seconds + 0.05);
    } catch {
      // Sound is garnish: a failed note never breaks the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(280, 0.16, 'sine', 0.16, 0, 620);
    },
    slide() {
      tone(180, 0.12, 'triangle', 0.1, 0, 120);
    },
    dash() {
      tone(520, 0.18, 'sawtooth', 0.08, 0, 980);
    },
    corn() {
      tone(880, 0.09, 'sine', 0.14);
      tone(1318, 0.12, 'sine', 0.12, 0.07);
    },
    goldCorn() {
      tone(880, 0.09, 'sine', 0.14);
      tone(1108, 0.09, 'sine', 0.14, 0.07);
      tone(1318, 0.16, 'sine', 0.14, 0.14);
    },
    pie() {
      tone(523, 0.12, 'triangle', 0.16);
      tone(659, 0.12, 'triangle', 0.16, 0.1);
      tone(784, 0.2, 'triangle', 0.16, 0.2);
    },
    hit() {
      tone(160, 0.22, 'sawtooth', 0.2, 0, 60);
      tone(90, 0.25, 'square', 0.12, 0.02, 45);
    },
    gobble() {
      tone(320, 0.07, 'square', 0.1, 0, 180);
      tone(320, 0.07, 'square', 0.1, 0.09, 180);
      tone(260, 0.12, 'square', 0.1, 0.18, 140);
    },
    spotted() {
      tone(196, 0.14, 'sawtooth', 0.16, 0, 392);
      tone(392, 0.14, 'sawtooth', 0.14, 0.12, 523);
    },
    caught() {
      tone(392, 0.22, 'sawtooth', 0.18, 0, 196);
      tone(311, 0.22, 'sawtooth', 0.18, 0.2, 155);
      tone(233, 0.4, 'sawtooth', 0.18, 0.4, 110);
    },
    escaped() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.16, i * 0.13));
    },
    stage() {
      tone(440, 0.1, 'triangle', 0.12);
      tone(587, 0.14, 'triangle', 0.12, 0.09);
    },
  };
}
