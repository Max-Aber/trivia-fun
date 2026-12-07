// sounds.ts
// Short beeps for correct, wrong, the last 3 seconds, and winning. Off unless turned on in Settings.
// Tones are made on the fly with the Web Audio API, so the app ships no audio files.
// playSound never throws: browsers (and tests) without Web Audio simply stay silent.

import { loadSettings } from "../storage/storage.ts";

// The sounds the game can play.
export type SoundName = "correct" | "wrong" | "tick" | "win";

// Each sound is a list of notes (frequencies in Hz), played one after another.
const NOTES: Record<SoundName, number[]> = {
  correct: [660, 880],
  wrong: [220, 165],
  tick: [1000],
  win: [523, 659, 784, 1047],
};
// How long each note lasts, in seconds.
const NOTE_SECONDS = 0.12;
// Peak loudness (0 to 1); kept low so it is never startling.
const PEAK_VOLUME = 0.2;
// How fast each note fades in, in seconds (avoids a click).
const FADE_IN_SECONDS = 0.01;
// Near-silent level a note fades out to (a fade cannot reach exactly 0).
const SILENT_VOLUME = 0.001;

// Created on first use, because browsers only allow audio after the player interacts.
let audioContext: AudioContext | null = null;

// Plays one note with a quick fade in and fade out.
function playNote(context: AudioContext, frequency: number, startTime: number): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(PEAK_VOLUME, startTime + FADE_IN_SECONDS);
  gain.gain.exponentialRampToValueAtTime(SILENT_VOLUME, startTime + NOTE_SECONDS);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + NOTE_SECONDS);
}

// Plays a sound if the player turned sound on; otherwise does nothing.
export function playSound(name: SoundName): void {
  try {
    if (!loadSettings().isSoundOn) {
      return;
    }
    audioContext ??= new AudioContext();
    const startTime = audioContext.currentTime;
    let noteIndex = 0;
    for (const frequency of NOTES[name]) {
      playNote(audioContext, frequency, startTime + noteIndex * NOTE_SECONDS);
      noteIndex += 1;
    }
  } catch {
    // No Web Audio here (old browser or tests): stay silent.
  }
}
