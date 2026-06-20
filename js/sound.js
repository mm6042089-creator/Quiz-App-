/**
 * @fileoverview SoundManager - Handles game sound effects (correct / wrong)
 *
 * Note on approach:
 * I looked into free SFX libraries (Mixkit's "Correct" and "Wrong" collections,
 * https://mixkit.co/free-sound-effects/correct/ & .../wrong/) to grab ready-made
 * mp3 files. The problem is that depending on an external CDN means the sounds
 * can break if the link changes, gets blocked by an ad-blocker, or the user is
 * offline — not great for a game that should "just work".
 *
 * Instead this class generates the two sounds itself using the Web Audio API
 * (oscillators + a gain envelope). Zero external files, zero network requests,
 * works instantly in every modern browser.
 */
export default class SoundManager {
  constructor() {
    this.audioContext = null;
  }

  /**
   * Lazily creates (or resumes) the AudioContext.
   * Browsers block audio until a user gesture happens, so we create it
   * on first use instead of in the constructor.
   */
  getContext() {
    if (!this.audioContext) {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioContextClass();
    }

    if (this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }

    return this.audioContext;
  }

  /**
   * Plays a single tone.
   * @param {number} frequency - Pitch in Hz
   * @param {number} duration - Length in seconds
   * @param {OscillatorType} type - Waveform shape
   * @param {number} startDelay - Delay before this tone starts, in seconds
   */
  playTone(frequency, duration, type = "sine", startDelay = 0) {
    const ctx = this.getContext();

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    const startTime = ctx.currentTime + startDelay;
    const endTime = startTime + duration;

    // Quick fade in/out envelope so the tone doesn't "click"
    gainNode.gain.setValueAtTime(0.0001, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.3, startTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, endTime);

    oscillator.start(startTime);
    oscillator.stop(endTime + 0.05);
  }

  /**
   * Cheerful two-note ascending chime for correct answers.
   */
  playCorrect() {
    this.playTone(587.33, 0.15, "sine", 0); // D5
    this.playTone(880, 0.25, "sine", 0.12); // A5
  }

  /**
   * Low buzzer tone for wrong answers / time running out.
   */
  playWrong() {
    this.playTone(160, 0.18, "sawtooth", 0);
    this.playTone(110, 0.25, "sawtooth", 0.15);
  }
  playWarning() {
    this.playTone(700, 0.08, "square");
  }
}
