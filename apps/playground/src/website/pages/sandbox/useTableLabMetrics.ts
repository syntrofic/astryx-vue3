// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {onUnmounted, shallowRef} from 'vue';

export type RenderStats = {count: number; lastMs: number | null; totalMs: number};
export type ScrollStats = {fps: number | null; drops: number; frames: number; isScrolling: boolean};
const emptyScroll: ScrollStats = {fps: null, drops: 0, frames: 0, isScrolling: false};
const emptyRenders: RenderStats = {count: 0, lastMs: null, totalMs: 0};

export function useTableLabMetrics() {
  const renders = shallowRef(emptyRenders);
  const scroll = shallowRef(emptyScroll);
  let renderStartedAt: number | undefined;
  let frame = 0;

  function startRender(): void {
    renderStartedAt = performance.now();
  }

  function finishRender(): void {
    if (renderStartedAt === undefined) return;
    const elapsed = performance.now() - renderStartedAt;
    renderStartedAt = undefined;
    renders.value = {count: renders.value.count + 1, lastMs: elapsed, totalMs: renders.value.totalMs + elapsed};
  }

  function resetRenders(): void {
    renderStartedAt = undefined;
    renders.value = emptyRenders;
  }

  function resetScroll(): void {
    cancelAnimationFrame(frame);
    frame = 0;
    scroll.value = emptyScroll;
  }

  function runScrollTest(container: HTMLElement | null): void {
    if (!container || scroll.value.isScrolling) return;
    const viewport = container;
    const distance = viewport.scrollHeight - viewport.clientHeight;
    if (distance <= 0) {
      resetScroll();
      return;
    }

    const startedAt = performance.now();
    let lastAt = startedAt;
    let frames = 0;
    let drops = 0;
    const half = 1200;
    viewport.scrollTop = 0;
    scroll.value = {...emptyScroll, isScrolling: true};

    function tick(now: number): void {
      const elapsed = now - startedAt;
      frames++;
      if (now - lastAt > 20) drops++;
      lastAt = now;
      const progress = elapsed < half ? 1 - (1 - elapsed / half) ** 3 :
        (1 - Math.min((elapsed - half) / half, 1)) ** 3;
      viewport.scrollTop = distance * Math.max(0, Math.min(1, progress));
      if (elapsed < half * 2) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        scroll.value = {fps: elapsed > 0 ? Math.round(frames / elapsed * 1000) : null, drops, frames, isScrolling: false};
      }
    }
    frame = requestAnimationFrame(tick);
  }
  onUnmounted(resetScroll);
  return {renders, scroll, startRender, finishRender, resetRenders, resetScroll, runScrollTest};
}
