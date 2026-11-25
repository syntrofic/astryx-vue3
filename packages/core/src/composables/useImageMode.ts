// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, getCurrentInstance, onMounted, shallowRef, toValue, watch, type ComputedRef, type MaybeRefOrGetter} from 'vue';

/**
 * Region to sample within the image (normalized 0-1 coordinates).
 * Useful for detecting luminance where text will be overlaid,
 * rather than the full image average.
 */
export interface ImageSampleRegion {
  /** Left edge (0 = left, 1 = right) */
  x: number;
  /** Top edge (0 = top, 1 = bottom) */
  y: number;
  /** Width as fraction of image width */
  width: number;
  /** Height as fraction of image height */
  height: number;
}

export interface UseImageModeOptions {
  /**
   * Region to sample. Defaults to the full image.
   * Use normalized coordinates (0-1).
   */
  region?: ImageSampleRegion;
  /**
   * Luminance threshold for the dark/light split.
   * Below this = 'dark', above = 'light'.
   * @default 0.5
   */
  threshold?: number;
  /**
   * Fallback value while loading or on error.
   * @default null
   */
  fallback?: 'dark' | 'light' | null;
}

/**
 * APCA perceptual lightness from sRGB values (0-255), from 0 (black) to 1
 * (white). It handles saturated colors better than BT.709 gamma-luma or WCAG
 * 2 relative luminance, which overestimate the brightness of reds and blues.
 */
function perceptualLightness(r: number, g: number, b: number): number {
  const lin = (c: number) => Math.pow(c / 255, 2.4);
  const y = 0.2126729 * lin(r) + 0.7151522 * lin(g) + 0.072175 * lin(b);
  return Math.pow(y, 0.56);
}
type Mode = 'dark' | 'light' | null;

/** Sample an image and report whether its perceptual lightness exceeds the threshold. */
export function useImageMode(
  src: MaybeRefOrGetter<string | null | undefined>,
  options: MaybeRefOrGetter<UseImageModeOptions> = {},
): ComputedRef<Mode> {
  const result = shallowRef<{src: string; mode: Mode}>();
  const fallback = computed(() => toValue(options).fallback ?? null);
  const mounted = shallowRef(getCurrentInstance() == null);
  if (!mounted.value) {
    onMounted(() => { mounted.value = true; });
  }
  watch(
    [
      mounted,
      () => toValue(src),
      () => toValue(options).region?.x,
      () => toValue(options).region?.y,
      () => toValue(options).region?.width,
      () => toValue(options).region?.height,
      () => toValue(options).threshold ?? 0.5,
      fallback,
    ],
    ([isMounted, url, x, y, width, height, threshold, requestFallback], _previous, onCleanup) => {
      if (!isMounted || !url || typeof window === 'undefined') return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());

      async function detect(srcUrl: string) {
        try {
          const response = await fetch(srcUrl, {mode: 'cors', signal: controller.signal});
          const bitmap = await createImageBitmap(await response.blob());
          try {
            if (controller.signal.aborted) return;
            const size = 10;
            const canvas = new OffscreenCanvas(size, size);
            const context = canvas.getContext('2d');
            if (!context) return;
            const hasRegion = x !== undefined && y !== undefined &&
              width !== undefined && height !== undefined;
            context.drawImage(
              bitmap,
              hasRegion ? Math.round(x * bitmap.width) : 0,
              hasRegion ? Math.round(y * bitmap.height) : 0,
              hasRegion ? Math.round(width * bitmap.width) : bitmap.width,
              hasRegion ? Math.round(height * bitmap.height) : bitmap.height,
              0, 0, size, size,
            );
            const data = context.getImageData(0, 0, size, size).data;
            let r = 0;
            let g = 0;
            let b = 0;
            for (let i = 0; i < data.length; i += 4) {
              r += data[i]!;
              g += data[i + 1]!;
              b += data[i + 2]!;
            }
            const count = size * size;
            const lightness = perceptualLightness(r / count, g / count, b / count);
            result.value = {src: srcUrl, mode: lightness > threshold ? 'light' : 'dark'};
          } finally {
            bitmap.close();
          }
        } catch {
          if (!controller.signal.aborted) result.value = {src: srcUrl, mode: requestFallback};
        }
      }

      void detect(url);
    },
    {immediate: true, flush: 'post'},
  );
  return computed(() => {
    const detected = result.value;
    return detected && detected.src === toValue(src) ? detected.mode : fallback.value;
  });
}
