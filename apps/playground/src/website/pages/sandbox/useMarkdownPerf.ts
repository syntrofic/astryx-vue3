// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {onMounted, onUnmounted, ref, shallowRef} from 'vue';
import {nextStreamOffset} from './markdownPerfFixture';
import type {MarkdownBenchmarkPipeline} from './markdownPerfProfiles';

type Run = {fixture: string; mode: 'complete' | 'streaming'; burst: number; baselineKey: string; pipeline: MarkdownBenchmarkPipeline};
type Metrics = {firstPaintMs: number | null; completeMs: number | null; mutationBatches: number | null; frames: number | null; droppedFrames: number | null};
const empty: Metrics = {firstPaintMs: null, completeMs: null, mutationBatches: null, frames: null, droppedFrames: null};
const SETTLE_MS = 180;
const BURST_MS = 80;

export function useMarkdownPerf() {
  const surface = shallowRef<HTMLElement | null>(null);
  const rendered = ref('');
  const streaming = ref(false);
  const running = ref(false);
  const runKey = ref(0);
  const metrics = shallowRef(empty);
  const baselines = shallowRef<Record<string, Metrics>>({});
  let observer: MutationObserver | undefined;
  let setupFrame = 0;
  let measureFrame = 0;
  let feedTimer: ReturnType<typeof setTimeout> | undefined;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  let active: Run | undefined;
  let startedAt = 0;
  let producerDone = false;
  let frames = 0;
  let drops = 0;
  let previousFrame = 0;

  function stop(): void {
    active = undefined;
    running.value = false;
    streaming.value = false;
    cancelAnimationFrame(setupFrame);
    cancelAnimationFrame(measureFrame);
    clearTimeout(feedTimer);
    clearTimeout(settleTimer);
  }

  function reset(): void {
    stop();
    rendered.value = '';
    metrics.value = empty;
  }

  function finish(): void {
    if (!active) return;
    const result = {...metrics.value, completeMs: performance.now() - startedAt, mutationBatches: metrics.value.mutationBatches ?? 0,
      frames, droppedFrames: drops};
    if (active.pipeline === 'baseline') baselines.value = {...baselines.value, [active.baselineKey]: result};
    metrics.value = result;
    stop();
  }

  function scheduleFinish(): void {
    if (!producerDone || !active) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(finish, SETTLE_MS);
  }

  function measure(now: number): void {
    if (!active) return;
    frames++;
    if (now - previousFrame > 20) drops++;
    previousFrame = now;
    measureFrame = requestAnimationFrame(measure);
  }

  function run(options: Run): void {
    reset();
    runKey.value++;
    running.value = true;
    setupFrame = requestAnimationFrame(() => {
      setupFrame = requestAnimationFrame(() => {
        active = options;
        startedAt = performance.now();
        frames = 0;
        drops = 0;
        previousFrame = startedAt;
        producerDone = options.mode === 'complete';
        streaming.value = !producerDone;
        measureFrame = requestAnimationFrame(measure);

        if (producerDone) {
          rendered.value = options.fixture;
          scheduleFinish();
          return;
        }

        let offset = 0;
        function feed(): void {
          offset = nextStreamOffset(options.fixture.length, offset, options.burst);
          rendered.value = options.fixture.slice(0, offset);
          if (offset < options.fixture.length) feedTimer = setTimeout(feed, BURST_MS);
          else {
            producerDone = true;
            streaming.value = false;
            scheduleFinish();
          }
        }
        feed();
      });
    });
  }

  onMounted(() => {
    if (!surface.value) return;
    observer = new MutationObserver(() => {
      if (!active) return;
      metrics.value = {...metrics.value, firstPaintMs: metrics.value.firstPaintMs ?? performance.now() - startedAt,
        mutationBatches: (metrics.value.mutationBatches ?? 0) + 1};
      scheduleFinish();
    });
    observer.observe(surface.value, {childList: true, subtree: true, characterData: true});
  });
  onUnmounted(() => {
    observer?.disconnect();
    stop();
  });

  return {surface, rendered, streaming, running, runKey, metrics, baselines, stop, reset, run};
}
