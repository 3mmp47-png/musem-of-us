/* ==========================================================================
   Our Melody — Web Audio API Ambient Romantic Synthesizer
   Zero external audio dependencies; works reliably offline & online.
   ========================================================================== */

(function () {
  class RomanticSynth {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.delayNode = null;
      this.isPlaying = false;
      this.mood = "piano"; // "piano" | "musicbox"
      this.timer = null;
      this.step = 0;

      // Dreamy romantic progression: Fmaj7 -> G6 -> Em7 -> Am7 -> Dm7 -> G9 -> Cmaj7 -> Cmaj9
      this.chords = [
        [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
        [196.0, 246.94, 293.66, 329.63, 440.0], // G6/9
        [164.81, 246.94, 293.66, 392.0, 493.88], // Em7
        [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
        [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
        [196.0, 246.94, 293.66, 349.23, 440.0], // G9
        [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
        [130.81, 196.0, 246.94, 329.63, 392.0], // Cmaj7
      ];

      this.melodyNotes = [
        523.25, 659.25, 587.33, 493.88,
        523.25, 440.0, 392.0, 440.0,
        523.25, 587.33, 659.25, 783.99,
        659.25, 587.33, 523.25, 493.88,
      ];
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.24;

      // Soft warm lowpass filter
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = "lowpass";
      this.filter.frequency.value = 2400;

      // Gentle ambient delay for dreamy space
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.42;

      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.34;

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.32;

      this.filter.connect(this.masterGain);
      this.filter.connect(this.delayNode);
      this.delayNode.connect(feedback);
      feedback.connect(this.delayNode);
      this.delayNode.connect(wetGain);
      wetGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    playNote(freq, startTime, duration, volume = 0.14, isMusicBox = false) {
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (isMusicBox) {
        osc.type = "sine";
        osc2.type = "triangle";
        osc.frequency.setValueAtTime(freq * 2, startTime);
        osc2.frequency.setValueAtTime(freq * 4, startTime);
      } else {
        osc.type = "sine";
        osc2.type = "triangle";
        osc.frequency.setValueAtTime(freq, startTime);
        osc2.frequency.setValueAtTime(freq * 2, startTime);
      }

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.value = isMusicBox ? 0.18 : 0.08;

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + (isMusicBox ? 0.015 : 0.08));
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      osc2.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(this.filter);

      osc.start(startTime);
      osc2.start(startTime);
      osc.stop(startTime + duration + 0.05);
      osc2.stop(startTime + duration + 0.05);
    }

    scheduleBar() {
      if (!this.isPlaying || !this.ctx) return;
      const now = this.ctx.currentTime + 0.05;
      const chord = this.chords[this.step % this.chords.length];
      const isBox = this.mood === "musicbox";

      // Arpeggiate warm chord notes
      chord.forEach((freq, idx) => {
        const offset = idx * (isBox ? 0.22 : 0.34);
        this.playNote(freq, now + offset, isBox ? 2.6 : 3.6, isBox ? 0.085 : 0.1, isBox);
      });

      // Gentle upper melody note
      const mel1 = this.melodyNotes[(this.step * 2) % this.melodyNotes.length];
      const mel2 = this.melodyNotes[(this.step * 2 + 1) % this.melodyNotes.length];
      this.playNote(mel1, now + 0.65, isBox ? 2.2 : 2.8, isBox ? 0.09 : 0.085, isBox);
      this.playNote(mel2, now + 1.95, isBox ? 2.2 : 2.8, isBox ? 0.08 : 0.075, isBox);

      this.step += 1;
    }

    start() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      if (this.isPlaying) return;
      this.isPlaying = true;
      this.scheduleBar();
      this.timer = window.setInterval(() => this.scheduleBar(), 3200);
    }

    stop() {
      this.isPlaying = false;
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    }

    toggle() {
      if (this.isPlaying) {
        this.stop();
      } else {
        this.start();
      }
      return this.isPlaying;
    }

    setMood(mood) {
      this.mood = mood === "musicbox" ? "musicbox" : "piano";
    }

    playChime() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === "suspended") this.ctx.resume();
      const now = this.ctx.currentTime + 0.02;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playNote(f, now + i * 0.08, 1.3, 0.08, true);
      });
    }

    playLanternRelease() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === "suspended") this.ctx.resume();
      const now = this.ctx.currentTime + 0.02;
      [392.0, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => {
        this.playNote(f, now + i * 0.09, 1.8, 0.075, false);
      });
    }

    playFootstep() {
      if (!this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(95 + Math.random() * 20, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.075);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  }

  window.romanticSynth = new RomanticSynth();
})();
