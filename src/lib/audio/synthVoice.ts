// A loudness curve that moves like speech, for driving the visualiser when no real audio is playing.
// Words are split into rough syllables; each syllable has a sharp consonant attack and a decaying vowel,
// stressed words are louder, punctuation adds breaths, and the pitch of a sentence drifts down as it goes.

export type WordTiming = {
  /** Total time for the word, including any pause after it */
  ms: number;
  /** Time spent actually voicing it */
  voicedMs: number;
  syllables: number;
  stress: number;
  seed: number;
};

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function timeWords(words: string[], seed: number): WordTiming[] {
  return words.map((word, i) => {
    const s = seed * 97 + i * 13;
    const syllables = Math.max(1, (word.toLowerCase().match(/[aeiouy]+/g) ?? []).length);
    const voicedMs = 60 + syllables * 100 * (0.8 + 0.4 * hash(s));
    const pause = /[.?!]$/.test(word) ? 380 + 160 * hash(s + 1) : /[,;:]$/.test(word) ? 200 + 80 * hash(s + 2) : 20 + 50 * hash(s + 3);
    // Longer words and the occasional short one carry the stress
    const stress = Math.min(1, 0.45 + 0.45 * hash(s + 4) + (word.length > 6 ? 0.15 : 0));
    return { ms: voicedMs + pause, voicedMs, syllables, stress, seed: s };
  });
}

/**
 * Loudness 0–1 at `clock` ms into a word.
 * `sentenceProgress` (0–1) lowers the level gently toward the end of a sentence.
 */
export function voiceLevel(word: WordTiming, clock: number, now: number, sentenceProgress: number): number {
  // Between words: near silence with a little breath
  if (clock >= word.voicedMs) return 0.02 + 0.03 * hash(Math.floor(now / 40));

  const syllableMs = word.voicedMs / word.syllables;
  const k = Math.min(word.syllables - 1, Math.floor(clock / syllableMs));
  const local = (clock - k * syllableMs) / syllableMs;

  // Consonant attack, then the vowel decays
  const shape = local < 0.18 ? local / 0.18 : Math.pow(1 - (local - 0.18) / 0.82, 1.2);
  const syllableAmp = 0.55 + 0.45 * hash(word.seed + k * 7.3);
  const firstBoost = k === 0 ? 1.1 : 0.92;
  // Vocal tremor around 9–10 Hz and per-frame grit keep it from looking like a clean sine
  const tremor = 1 + 0.1 * Math.sin(now * 0.06 + word.seed);
  const grit = (hash(Math.floor(now / 33) + word.seed) - 0.5) * 0.12;
  const declination = 1 - 0.28 * sentenceProgress;

  const level = word.stress * syllableAmp * firstBoost * shape * tremor * declination + grit;
  return level < 0 ? 0 : level > 1 ? 1 : level;
}
