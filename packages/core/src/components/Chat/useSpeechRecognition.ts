// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/useSpeechRecognition.ts（478 行）

/**
 * @file useSpeechRecognition.ts
 * @output useSpeechRecognition —— SpeechRecognition 的无头封装
 * @position 工具 hook：start/stop/toggle、transcript 状态、实时音量。
 *
 * Vue 版差异（docs/parity/Chat.md 登记）：
 * - 返回值是「带 getter 的稳定对象」（读 ref 的最新值），模板里直接
 *   `dictation.isListening` 即可；等价于官方 hook 返回值。
 * - SSR 期间 `isSupported` 恒为 false（与官方 useIsHydrating 语义一致），
 *   挂载后校正。
 */

import {onBeforeUnmount, onMounted, ref} from 'vue';
import {useLocale} from '../../i18n';
import {createVolumeAnalyser, getDefaultAudioContext, type VolumeAnalyser} from './speechAnalyser';
import {useChatTranslate} from './i18n';

export interface UseSpeechRecognitionOptions {
  /** BCP-47 language tag. @default InternationalizationProvider locale */
  lang?: string;
  /** Whether recognition continues until explicitly stopped. @default true */
  continuous?: boolean;
  /** Whether interim results are reported. @default true */
  interimResults?: boolean;
  /** Shared AudioContext — uses an internal lazy singleton by default. */
  audioContext?: AudioContext;
  /** Transform transcript text before reporting. */
  transformTranscript?: (text: string) => string;
  /** Called on each transcript result (interim or final). */
  onTranscript?: (transcript: string, isFinal: boolean) => void;
  /** Called when a final result is produced. */
  onResult?: (transcript: string) => void;
  /** Called when a recognition error occurs. */
  onError?: (error: {error: string; message?: string}) => void;
  /** Called when recognition starts. */
  onStart?: () => void;
  /** Called when recognition ends. */
  onEnd?: () => void;
}

export interface UseSpeechRecognitionReturn {
  /** Whether the browser supports SpeechRecognition. */
  isSupported: boolean;
  /** Whether recognition is currently active. */
  isListening: boolean;
  /** Whether speech is currently being detected. */
  isSpeaking: boolean;
  /** Real-time microphone volume level, 0 to 1. */
  volume: number;
  /** Frequency band levels (low to high), each 0-1. */
  bands: number[];
  /** Raw (uncalibrated) band levels for debugging. */
  rawBands: number[];
  /** The current interim transcript text. */
  interimTranscript: string;
  /** Start speech recognition. */
  start: () => void;
  /** Stop speech recognition gracefully. */
  stop: () => void;
  /** Abort speech recognition immediately. */
  abort: () => void;
  /** Toggle between start and stop. */
  toggle: () => void;
}

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onerror: ((event: {error: string; message?: string}) => void) | null;
  onnomatch: (() => void) | null;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      length: number;
      [index: number]: {transcript: string};
    };
  };
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {},
): UseSpeechRecognitionReturn {
  const {
    lang,
    continuous = true,
    interimResults = true,
    onTranscript,
    onResult,
    onError,
    onStart,
    onEnd,
    audioContext: externalAudioContext,
    transformTranscript,
  } = options;

  const translate = useChatTranslate();
  const locale = useLocale();
  const isSupported = ref(false);
  const isListening = ref(false);
  const isSpeaking = ref(false);
  const volume = ref(0);
  const bands = ref<number[]>([0, 0, 0, 0, 0]);
  const rawBands = ref<number[]>([0, 0, 0, 0, 0]);
  const interimTranscript = ref('');

  let recognition: SpeechRecognitionInstance | null = null;
  let analyser: VolumeAnalyser | null = null;
  let raf = 0;
  let isCapturing = false;

  const getAudioContext = () => externalAudioContext ?? getDefaultAudioContext();

  function startVolumePolling(): void {
    const poll = () => {
      if (analyser != null) {
        volume.value = analyser.getVolume();
        bands.value = analyser.getBands(5);
        rawBands.value = analyser.getRawBands(5);
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
  }

  function stopVolumePolling(): void {
    cancelAnimationFrame(raf);
    volume.value = 0;
    bands.value = [0, 0, 0, 0, 0];
    rawBands.value = [0, 0, 0, 0, 0];
    analyser?.cleanup();
    analyser = null;
  }

  function start(): void {
    const SpeechRecognitionClass = getSpeechRecognition();
    if (!SpeechRecognitionClass) {
      return;
    }
    abort();
    const instance = new SpeechRecognitionClass();
    instance.lang = lang ?? locale.value;
    instance.continuous = continuous;
    instance.interimResults = interimResults;

    instance.onstart = () => {
      if (recognition !== instance) return;
      isCapturing = true;
      isListening.value = true;
      onStart?.();
      void createVolumeAnalyser(getAudioContext).then(result => {
        if (result != null && (recognition !== instance || !isCapturing)) {
          result.cleanup();
        } else if (result != null) {
          analyser = result;
          startVolumePolling();
        }
      });
    };
    instance.onend = () => {
      if (recognition !== instance) return;
      recognition = null;
      isCapturing = false;
      isListening.value = false;
      isSpeaking.value = false;
      interimTranscript.value = '';
      stopVolumePolling();
      onEnd?.();
    };
    instance.onspeechstart = () => {
      if (recognition !== instance) return;
      isSpeaking.value = true;
    };
    instance.onspeechend = () => {
      if (recognition !== instance) return;
      isSpeaking.value = false;
    };
    instance.onresult = event => {
      if (recognition !== instance) return;
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result == null) {
          continue;
        }
        let transcript = result[0]?.transcript ?? '';
        if (transformTranscript != null) {
          transcript = transformTranscript(transcript);
        }
        if (result.isFinal) {
          onResult?.(transcript);
          onTranscript?.(transcript, true);
          interimTranscript.value = '';
        } else {
          interim += transcript;
        }
      }
      if (interim) {
        interimTranscript.value = interim;
        onTranscript?.(interim, false);
      }
    };
    instance.onerror = event => {
      if (recognition !== instance) return;
      onError?.({error: event.error, message: event.message});
    };
    instance.onnomatch = () => {
      if (recognition !== instance) return;
      onError?.({
        error: 'no-speech',
        message: translate('@astryx.chat.speechRecognition.noSpeechDetected'),
      });
    };

    recognition = instance;
    try {
      instance.start();
    } catch (error) {
      recognition = null;
      isListening.value = false;
      isSpeaking.value = false;
      onError?.({error: 'start-failed', message: error instanceof Error ? error.message : String(error)});
    }
  }

  function stop(): void {
    recognition?.stop();
  }

  function abort(): void {
    if (recognition == null) return;
    isCapturing = false;
    recognition.abort();
    stopVolumePolling();
  }

  function toggle(): void {
    if (isListening.value) {
      stop();
    } else {
      start();
    }
  }

  onMounted(() => {
    isSupported.value = getSpeechRecognition() != null;
  });

  onBeforeUnmount(() => {
    isCapturing = false;
    const instance = recognition;
    recognition = null;
    instance?.abort();
    stopVolumePolling();
  });

  return {
    get isSupported() {
      return isSupported.value;
    },
    get isListening() {
      return isListening.value;
    },
    get isSpeaking() {
      return isSpeaking.value;
    },
    get volume() {
      return volume.value;
    },
    get bands() {
      return bands.value;
    },
    get rawBands() {
      return rawBands.value;
    },
    get interimTranscript() {
      return interimTranscript.value;
    },
    start,
    stop,
    abort,
    toggle,
  };
}
