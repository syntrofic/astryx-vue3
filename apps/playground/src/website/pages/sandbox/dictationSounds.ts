// Copyright (c) Meta Platforms, Inc. and affiliates.
// Astryx Sandbox v0.7.17 (MIT).

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioContext();
  }
  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume();
  }
  return sharedAudioContext;
}

// Sound Mixer — Attack Styles × Note Patterns

type AttackStyleDef = {
  id: string;
  label: string;
  waveType: OscillatorType;
  noteDuration: number;
  pitchBend: number;
  attackTime: number;
  pitchDrop: number;
  harmonics: Array<{ratio: number; gain: number}>;
  volumeMultiplier: number;
  decayCurve: 'fast' | 'slow' | 'resonant';
};

type NotePatternDef = {
  id: string;
  label: string;
  desc: string;
  startNotes: Array<{freq: number; delay: number}>;
  stopNotes: Array<{freq: number; delay: number}>;
};

export function playMixedNotes(
  notes: Array<{freq: number; delay: number}>,
  style: AttackStyleDef,
  volume: number,
) {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  notes.forEach(({freq, delay}) => {
    // Scale duration for low frequencies — bass needs more time to speak.
    // Below 200Hz, stretch proportionally (e.g. 65Hz gets ~3x the duration).
    const freqScale = freq < 200 ? Math.max(1, 200 / freq) : 1;
    const dur = style.noteDuration * Math.min(freqScale, 3);
    const allHarmonics: Array<{ratio: number; gain: number}> = [
      {ratio: 1, gain: 1},
      ...style.harmonics,
    ];
    allHarmonics.forEach(({ratio, gain: hGain}) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const f = freq * ratio;
      const v = volume * style.volumeMultiplier * hGain;

      osc.type = style.waveType;
      osc.frequency.setValueAtTime(f * style.pitchBend, now + delay);
      osc.frequency.exponentialRampToValueAtTime(
        f,
        now + delay + style.attackTime,
      );
      if (style.pitchDrop !== 1) {
        osc.frequency.exponentialRampToValueAtTime(
          f * style.pitchDrop,
          now + delay + dur,
        );
      }

      gainNode.gain.setValueAtTime(0.001, now);
      gainNode.gain.setValueAtTime(v, now + delay);

      if (style.decayCurve === 'fast') {
        gainNode.gain.exponentialRampToValueAtTime(
          v * 0.2,
          now + delay + dur * 0.12,
        );
      } else if (style.decayCurve === 'slow') {
        gainNode.gain.exponentialRampToValueAtTime(
          v * 0.4,
          now + delay + dur * 0.3,
        );
      } else {
        gainNode.gain.exponentialRampToValueAtTime(
          v * 0.15,
          now + delay + dur * 0.1,
        );
      }
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur);
    });
  });
}

export const attackStyles: AttackStyleDef[] = [
  {
    id: 'drip',
    label: 'Drip',
    waveType: 'sine',
    noteDuration: 0.09,
    pitchBend: 1.3,
    attackTime: 0.01,
    pitchDrop: 0.97,
    harmonics: [],
    volumeMultiplier: 1,
    decayCurve: 'fast',
  },
  {
    id: 'gentle',
    label: 'Gentle',
    waveType: 'triangle',
    noteDuration: 0.2,
    pitchBend: 1.3,
    attackTime: 0.01,
    pitchDrop: 0.97,
    harmonics: [],
    volumeMultiplier: 1,
    decayCurve: 'slow',
  },
  {
    id: 'resonant',
    label: 'Resonant',
    waveType: 'sine',
    noteDuration: 0.25,
    pitchBend: 1.15,
    attackTime: 0.008,
    pitchDrop: 1,
    harmonics: [{ratio: 2.4, gain: 0.3}],
    volumeMultiplier: 1,
    decayCurve: 'resonant',
  },
  {
    id: 'kalimba',
    label: 'Kalimba',
    waveType: 'sine',
    noteDuration: 0.15,
    pitchBend: 1.15,
    attackTime: 0.008,
    pitchDrop: 1,
    harmonics: [{ratio: 2.4, gain: 0.3}],
    volumeMultiplier: 1.2,
    decayCurve: 'resonant',
  },
  {
    id: 'plop',
    label: 'Plop',
    waveType: 'sine',
    noteDuration: 0.06,
    pitchBend: 1.3,
    attackTime: 0.01,
    pitchDrop: 0.93,
    harmonics: [],
    volumeMultiplier: 1,
    decayCurve: 'fast',
  },
  {
    id: 'singing-bowl',
    label: 'Singing Bowl',
    waveType: 'sine',
    noteDuration: 0.4,
    pitchBend: 1.08,
    attackTime: 0.01,
    pitchDrop: 1,
    harmonics: [{ratio: 2.0, gain: 0.25}],
    volumeMultiplier: 0.9,
    decayCurve: 'slow',
  },
];

export const notePatterns: NotePatternDef[] = [
  {
    id: 'v-i',
    label: 'V \u2192 I',
    desc: 'G-B-D \u2192 C-E-G \u2014 the classic resolution',
    startNotes: [
      {freq: 392, delay: 0},
      {freq: 494, delay: 0.05},
      {freq: 587, delay: 0.1},
    ],
    stopNotes: [
      {freq: 523, delay: 0},
      {freq: 659, delay: 0.05},
      {freq: 784, delay: 0.1},
    ],
  },
  {
    id: 'sus4-major',
    label: 'sus4 \u2192 major',
    desc: 'C-F-G \u2192 C-E-G \u2014 suspended tension releasing',
    startNotes: [
      {freq: 523, delay: 0},
      {freq: 698, delay: 0.05},
      {freq: 784, delay: 0.1},
    ],
    stopNotes: [
      {freq: 523, delay: 0},
      {freq: 659, delay: 0.05},
      {freq: 784, delay: 0.1},
    ],
  },
  {
    id: 'dim-major',
    label: 'dim \u2192 major',
    desc: 'B-D-F \u2192 C-E-G \u2014 maximum tension to clean',
    startNotes: [
      {freq: 494, delay: 0},
      {freq: 587, delay: 0.05},
      {freq: 698, delay: 0.1},
    ],
    stopNotes: [
      {freq: 523, delay: 0},
      {freq: 659, delay: 0.05},
      {freq: 784, delay: 0.1},
    ],
  },
  {
    id: 'min-major',
    label: 'minor \u2192 major',
    desc: 'C-Eb-G \u2192 C-E-G \u2014 dark to bright',
    startNotes: [
      {freq: 523, delay: 0},
      {freq: 622, delay: 0.05},
      {freq: 784, delay: 0.1},
    ],
    stopNotes: [
      {freq: 523, delay: 0},
      {freq: 659, delay: 0.05},
      {freq: 784, delay: 0.1},
    ],
  },
  {
    id: 'maj7sharp11',
    label: 'Cmaj7#11',
    desc: 'C2-B3-G3-D4-F#4 \u2014 wide voicing, jazz/film tension',
    startNotes: [
      {freq: 65.4, delay: 0},
      {freq: 246.9, delay: 0.04},
      {freq: 196.0, delay: 0.07},
      {freq: 293.7, delay: 0.1},
      {freq: 370.0, delay: 0.13},
    ],
    stopNotes: [
      {freq: 65.4, delay: 0},
      {freq: 246.9, delay: 0.04},
      {freq: 164.8, delay: 0.07},
      {freq: 196.0, delay: 0.1},
    ],
  },
  {
    id: 'tritone-fifth',
    label: 'tritone \u2192 fifth',
    desc: 'F-B \u2192 C-G \u2014 dissonance to consonance',
    startNotes: [
      {freq: 349, delay: 0},
      {freq: 494, delay: 0.06},
    ],
    stopNotes: [
      {freq: 523, delay: 0},
      {freq: 784, delay: 0.06},
    ],
  },
  {
    id: 'asc-fourth',
    label: 'ascending 4th',
    desc: 'G \u2192 C \u2014 simple doorbell, strong pull',
    startNotes: [
      {freq: 392, delay: 0},
      {freq: 523, delay: 0.07},
    ],
    stopNotes: [
      {freq: 523, delay: 0},
      {freq: 392, delay: 0.07},
    ],
  },
  {
    id: 'whole-tone',
    label: 'whole tone',
    desc: 'C-D-E \u2192 E-D-C, rising energy then settling',
    startNotes: [
      {freq: 523, delay: 0},
      {freq: 587, delay: 0.05},
      {freq: 659, delay: 0.1},
    ],
    stopNotes: [
      {freq: 659, delay: 0},
      {freq: 587, delay: 0.05},
      {freq: 523, delay: 0.1},
    ],
  },
  {
    id: 'triple-asc',
    label: 'triple ascending',
    desc: '400-600-850 \u2192 800-550-350',
    startNotes: [
      {freq: 400, delay: 0},
      {freq: 600, delay: 0.05},
      {freq: 850, delay: 0.1},
    ],
    stopNotes: [
      {freq: 800, delay: 0},
      {freq: 550, delay: 0.05},
      {freq: 350, delay: 0.1},
    ],
  },
];
