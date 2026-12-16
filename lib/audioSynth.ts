/**
 * Generates deterministic, pleasant harmonic WAV audio streams for catalog
 * tracks when external Isaimini MP3 links are unavailable in sandboxed or
 * offline environments. Supports byte-range slicing for smooth scrubbing.
 */

const SAMPLE_RATE = 22050;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;

// Carnatic/Kollywood-inspired pentatonic & major/minor scales (Hz)
const SCALES: number[][] = [
  [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // Mohanam / Major Pentatonic
  [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],  // Hindolam / Minor Pentatonic
  [293.66, 329.63, 369.99, 440.0, 493.88, 587.33], // Kalyani feel
  [246.94, 277.18, 329.63, 369.99, 440.0, 493.88], // Warm melody
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const wavCache = new Map<string, Buffer>();

export function generateSynthWavBuffer(trackId: string, durationSec: number): Buffer {
  const safeDuration = Math.max(12, Math.min(durationSec || 45, 90));
  const cacheKey = `${trackId}:${safeDuration}`;
  const cached = wavCache.get(cacheKey);
  if (cached) return cached;

  const seed = hashSeed(trackId);
  const scale = SCALES[seed % SCALES.length];
  const tempoBpm = 88 + (seed % 44);
  const beatSec = 60 / tempoBpm;

  const numSamples = Math.floor(SAMPLE_RATE * safeDuration);
  const dataSize = numSamples * CHANNELS * (BITS_PER_SAMPLE / 8);
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20);  // PCM format
  buffer.writeUInt16LE(CHANNELS, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8), 28);
  buffer.writeUInt16LE(CHANNELS * (BITS_PER_SAMPLE / 8), 32);
  buffer.writeUInt16LE(BITS_PER_SAMPLE, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // 8-step melodic motif deterministic per track
  const motif: number[] = [];
  for (let i = 0; i < 8; i++) {
    motif.push(((seed >> (i * 3)) + i) % scale.length);
  }

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const beatIndex = Math.floor(t / beatSec);
    const beatPhase = (t % beatSec) / beatSec;

    const noteIdx = motif[beatIndex % motif.length];
    const leadFreq = scale[noteIdx];
    const bassFreq = scale[motif[Math.floor(beatIndex / 2) % motif.length]] * 0.5;

    // Smooth ADSR envelope per beat
    const attack = Math.min(1, beatPhase / 0.08);
    const release = Math.max(0, 1 - Math.max(0, beatPhase - 0.55) / 0.45);
    const env = attack * (0.45 + 0.55 * release);

    const lead =
      Math.sin(2 * Math.PI * leadFreq * t) * 0.42 +
      Math.sin(2 * Math.PI * leadFreq * 2 * t) * 0.1;
    const pad = Math.sin(2 * Math.PI * bassFreq * t) * 0.28;

    // Gentle fade in/out at track edges
    const edgeFade =
      Math.min(1, t / 0.4) * Math.min(1, (safeDuration - t) / 0.6);

    const sample = Math.max(-1, Math.min(1, (lead * env + pad) * 0.55 * edgeFade));
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }

  if (wavCache.size > 40) {
    const firstKey = wavCache.keys().next().value;
    if (firstKey) wavCache.delete(firstKey);
  }
  wavCache.set(cacheKey, buffer);
  return buffer;
}
