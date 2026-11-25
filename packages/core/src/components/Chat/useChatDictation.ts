// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/useChatDictation.ts（495 行）

/**
 * @file useChatDictation.ts
 * @output useChatDictation —— ChatComposer 语音输入的「一个 hook」
 * @position 工具 hook：包装 useSpeechRecognition，补充音量/频段可视化。
 *
 */

import {onBeforeUnmount, watch, type Ref} from 'vue';
import {getDefaultAudioContext} from './speechAnalyser';
import {useSpeechRecognition} from './useSpeechRecognition';
import type {ChatComposerInputHandle} from './ChatComposerInput.types';

export interface UseChatDictationOptions {
  /** BCP-47 language tag. */
  lang?: string;
  /** Whether recognition continues until explicitly stopped. @default true */
  continuous?: boolean;
  /** Whether interim results are reported. @default true */
  interimResults?: boolean;
  /** Transform transcript text before it's reported. */
  transformTranscript?: (transcript: string) => string;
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
  /** Play subtle audio cues on start/stop. @default false */
  hasSounds?: boolean;
  /** Shared AudioContext. */
  audioContext?: AudioContext;
  /** Ref to ChatComposerInput handle. */
  inputRef?: Readonly<Ref<ChatComposerInputHandle | null>>;
}

export type UseChatDictationReturn = {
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
  /** Stop speech recognition gracefully (waits for final result). */
  stop: () => void;
  /** Abort speech recognition immediately. */
  abort: () => void;
  /** Toggle between start and stop. */
  toggle: () => void;
};

const isIOS =
  typeof navigator !== 'undefined' &&
  /iPad|iPhone|iPod/.test(navigator.userAgent);

function playPlop(
  freq: number,
  delay: number,
  getCtx: () => AudioContext,
  volume: number = 0.25,
) {
  try {
    const ctx = getCtx();
    const now = ctx.currentTime;
    const dur = freq < 200 ? 0.18 : 0.06;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.3, now + delay);
    osc.frequency.exponentialRampToValueAtTime(freq, now + delay + 0.01);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.93, now + delay + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.setValueAtTime(volume, now + delay);
    gain.gain.exponentialRampToValueAtTime(
      volume * 0.2,
      now + delay + dur * 0.12,
    );
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur);
  } catch {
    // Audio playback is best-effort
  }
}

function playStartSound(getCtx: () => AudioContext) {
  if (isIOS) {
    return;
  }
  playPlop(392, 0, getCtx);
  playPlop(523, 0.07, getCtx);
}

function playStopSound(getCtx: () => AudioContext) {
  if (isIOS) {
    return;
  }
  playPlop(523, 0, getCtx);
  playPlop(392, 0.07, getCtx);
}

export function useChatDictation(
  options: UseChatDictationOptions = {},
): UseChatDictationReturn {
  const getAudioContext = () => options.audioContext ?? getDefaultAudioContext();
  let interimSpan: HTMLSpanElement | null = null;
  let volumeHistory: number[] = [];

  function removeInterim(notify = false): void {
    const parent = interimSpan?.parentElement;
    interimSpan?.remove();
    interimSpan = null;
    if (notify && parent) dispatchInput(parent);
  }

  function dispatchInput(element: HTMLElement) {
    const EventClass = element.ownerDocument.defaultView?.Event;
    if (EventClass) element.dispatchEvent(new EventClass('input', {bubbles: true}));
  }

  function setInterim(text: string): void {
    const editable = options.inputRef?.value?.getEditableElement?.();
    if (interimSpan?.parentElement === editable && editable?.isConnected && interimSpan) {
      interimSpan.textContent = text;
      return;
    }
    removeInterim();
    if (editable == null || editable.getAttribute('contenteditable') !== 'true') return;
    const span = editable.ownerDocument.createElement('span');
    span.setAttribute('data-astryx-dictation-interim', '');
    span.setAttribute('aria-hidden', 'true');
    span.contentEditable = 'false';
    span.style.color = 'var(--color-text-disabled, #999)';
    span.style.fontStyle = 'italic';
    span.style.opacity = '0.7';
    span.style.pointerEvents = 'none';
    span.textContent = text;
    editable.appendChild(span);
    interimSpan = span;
    dispatchInput(editable);
  }

  const speech = useSpeechRecognition({
    lang: options.lang,
    continuous: options.continuous,
    interimResults: options.interimResults,
    audioContext: options.audioContext,
    onError: error => options.onError?.(error),
    transformTranscript(text) {
      const transcript = options.transformTranscript?.(text) ?? text;
      const average = volumeHistory.reduce((sum, volume) => sum + volume, 0) / volumeHistory.length;
      return volumeHistory.length >= 10 && average >= 0.15 ? transcript.toUpperCase() : transcript;
    },
    onTranscript(transcript, isFinal) {
      const inputRef = options.inputRef;
      if (inputRef != null) {
        if (isFinal) {
          removeInterim();
          inputRef.value?.focus();
          inputRef.value?.insertText(`${transcript} `);
          options.onResult?.(transcript);
          setInterim('');
        } else {
          setInterim(transcript);
        }
      }
      options.onTranscript?.(transcript, isFinal);
      if (isFinal && inputRef == null) options.onResult?.(transcript);
    },
    onStart() {
      volumeHistory = [];
      if (options.hasSounds) playStartSound(getAudioContext);
      if (options.inputRef != null) setInterim('');
      options.onStart?.();
    },
    onEnd() {
      volumeHistory = [];
      if (options.hasSounds) playStopSound(getAudioContext);
      removeInterim(true);
      options.onEnd?.();
    },
  });

  watch(() => speech.bands, () => {
    if (!speech.isListening) return;
    volumeHistory.push(speech.volume);
    if (volumeHistory.length > 30) volumeHistory.shift();
  }, {flush: 'sync'});

  const abort = speech.abort;
  speech.abort = () => {
    removeInterim(true);
    volumeHistory = [];
    abort();
  };
  onBeforeUnmount(removeInterim.bind(null, false));

  return speech;
}
