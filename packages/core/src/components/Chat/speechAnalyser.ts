// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/useSpeechRecognition.ts / useChatDictation.ts
// 中的 VolumeAnalyser（两处官方实现逐字相同，Vue 版抽成共享内部模块）。

/**
 * @file speechAnalyser.ts
 * @output createVolumeAnalyser / getDefaultAudioContext / VolumeAnalyser
 * @position Chat 语音子系统内部模块（useSpeechRecognition / useChatDictation 共享）。
 */

export interface VolumeAnalyser {
  calibrate: () => void;
  getVolume: () => number;
  getBands: (count: number) => number[];
  getRawBands: (count: number) => number[];
  cleanup: () => void;
}

export async function createVolumeAnalyser(
  getCtx: () => AudioContext,
): Promise<VolumeAnalyser | null> {
  let stream: MediaStream | undefined;
  try {
    if (typeof navigator === 'undefined' || navigator.mediaDevices == null) {
      return null;
    }
    const media = await navigator.mediaDevices.getUserMedia({audio: true});
    stream = media;
    const audioContext = getCtx();
    const source = audioContext.createMediaStreamSource(media);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.5;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    const noiseFloor = new Float32Array(analyser.frequencyBinCount);
    let calibrationSamples = 0;
    const CALIBRATION_FRAMES = 60;

    function calibrate() {
      analyser.getByteFrequencyData(dataArray);
      calibrationSamples++;
      for (let i = 0; i < dataArray.length; i++) {
        const val = (dataArray[i] ?? 0) / 255;
        if (val > (noiseFloor[i] ?? 0)) {
          noiseFloor[i] = val;
        }
      }
    }

    function getCleanBin(i: number): number {
      const raw = (dataArray[i] ?? 0) / 255;
      if (calibrationSamples < CALIBRATION_FRAMES) {
        return 0;
      }
      return Math.max(0, raw - (noiseFloor[i] ?? 0) * 1.1);
    }

    const voiceSplits = [3, 6, 11, 18, dataArray.length];
    const bandValues = (count: number, clean: boolean): number[] => {
      analyser.getByteFrequencyData(dataArray);
      if (clean && calibrationSamples < CALIBRATION_FRAMES) {
        calibrate();
      }
      const splits = count <= voiceSplits.length ? voiceSplits.slice(0, count) : voiceSplits;
      const bands: number[] = [];
      let start = 1;
      for (let b = 0; b < splits.length; b++) {
        const end = splits[b] ?? dataArray.length;
        let sum = 0;
        for (let i = start; i < end; i++) {
          sum += clean ? getCleanBin(i) : (dataArray[i] ?? 0) / 255;
        }
        bands.push(sum / (end - start));
        start = end;
      }
      return bands;
    };

    return {
      calibrate,
      getVolume: () => {
        analyser.getByteFrequencyData(dataArray);
        if (calibrationSamples < CALIBRATION_FRAMES) {
          calibrate();
        }
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += getCleanBin(i);
        }
        return sum / dataArray.length;
      },
      getBands: (count: number) => bandValues(count, true),
      getRawBands: (count: number) => bandValues(count, false),
      cleanup: () => {
        source.disconnect();
        for (const track of media.getTracks()) {
          track.stop();
        }
      },
    };
  } catch {
    stream?.getTracks().forEach(track => track.stop());
    return null;
  }
}

let sharedAudioContext: AudioContext | null = null;

export function getDefaultAudioContext(): AudioContext {
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioContext();
  }
  if (sharedAudioContext.state === 'suspended') {
    void sharedAudioContext.resume();
  }
  return sharedAudioContext;
}
