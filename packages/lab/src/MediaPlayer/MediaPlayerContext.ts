// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, inject, shallowRef, watch, type ComputedRef, type InjectionKey, type Ref} from 'vue';
import {useMediaQuery} from '@syntrofic/core/composables';
import type {MediaPlayerActions, MediaPlayerState, MediaStore} from './mediaStore';

export const DEFAULT_PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
export const MARKER_CONTENT_ATTRIBUTE = 'data-media-marker-content';
type Hold = 'focus' | 'scrub' | 'menu';
export interface MediaPlayerContextValue {
  store: MediaStore;
  state: Readonly<Ref<MediaPlayerState>>;
  element: Ref<HTMLMediaElement | null>;
  root: Ref<HTMLElement | null>;
  controlsVisible: Readonly<Ref<boolean>>;
  layerOpen: Readonly<Ref<boolean>>;
  scrubTime: Ref<number | null>;
  toggleControls: () => void;
  wakeControls: () => void;
  holdControls: (hold: Hold, active: boolean) => void;
  holdLayer: (id: string, open: boolean) => void;
  focusPlayer: () => void;
}
export const mediaContext: InjectionKey<MediaPlayerContextValue> = Symbol.for('syntrofic.MediaPlayerContext');
export function useMediaPlayerContext(part: string): MediaPlayerContextValue {
  const context = inject(mediaContext, null);
  if (!context) throw new Error(`${part} must be rendered inside a MediaPlayer.`);
  return context;
}
export interface UseMediaPlayerResult extends MediaPlayerActions {state: MediaPlayerState}
export function useMediaPlayer(): UseMediaPlayerResult {
  const {store, state} = useMediaPlayerContext('useMediaPlayer');
  return {...store.actions, get state() { return state.value; }};
}
export function useMediaPlaybackTime(): ComputedRef<number> {
  const {state, element} = useMediaPlayerContext('useMediaPlaybackTime');
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const currentTime = computed(() => state.value.currentTime);
  const isAdvancing = computed(() => !state.value.isPaused && !state.value.isEnded && !state.value.isWaiting);
  const smooth = shallowRef({from: currentTime.value, time: currentTime.value});
  watch([currentTime, isAdvancing, () => state.value.duration, () => state.value.playbackRate, reduced, element] as const,
  ([time, advancing, duration, rate, reducedMotion, node], _, cleanup) => {
    const view = node?.ownerDocument.defaultView;
    if (!advancing || reducedMotion || typeof view?.requestAnimationFrame !== 'function') return;
    const start = view.performance.now();
    const limit = Number.isFinite(duration) && duration > 0 ? duration : Infinity;
    let frame: number;
    const tick = (now: number) => {
      smooth.value = {from: time, time: Math.min(time + Math.max(now - start, 0) / 1000 * rate, limit)};
      frame = view.requestAnimationFrame(tick);
    };
    frame = view.requestAnimationFrame(tick);
    cleanup(() => view.cancelAnimationFrame(frame));
  }, {immediate: true});
  return computed(() => isAdvancing.value && !reduced.value && smooth.value.from === currentTime.value
    ? smooth.value.time
    : currentTime.value);
}
export function formatClock(seconds: number, hasHours = false): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  if (hasHours || hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(rest)}`;
  }
  return `${minutes}:${pad(rest)}`;
}

interface DurationFormatConstructor {
  new (
    locale: string,
    options: {style: 'long'; secondsDisplay?: 'always' | 'auto'},
  ): {
    format: (duration: {
      hours?: number;
      minutes?: number;
      seconds?: number;
    }) => string;
  };
}

/**
 * Formats seconds as words for assistive technology, such as "1 minute,
 * 5 seconds". Falls back to the clock form where the browser has no
 * Intl.DurationFormat.
 */
export function formatSpokenTime(seconds: number, locale: string): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const DurationFormat = (
    Intl as unknown as {DurationFormat?: DurationFormatConstructor}
  ).DurationFormat;
  if (DurationFormat == null) {
    return formatClock(total);
  }
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  try {
    // DurationFormat leaves out zero units, so zero needs its seconds shown.
    return total === 0
      ? new DurationFormat(locale, {
          style: 'long',
          secondsDisplay: 'always',
        }).format({seconds: 0})
      : new DurationFormat(locale, {style: 'long'}).format({
          hours,
          minutes,
          seconds: rest,
        });
  } catch {
    return formatClock(total);
  }
}

function pad(value: number) { return String(value).padStart(2, '0'); }
