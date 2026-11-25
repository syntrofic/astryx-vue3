// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {nextTick, onBeforeUnmount, ref, shallowRef} from 'vue';
import {watchLongTasks} from './perfReadings';

export type LayoutMetrics = {
  walkMs: number | null; rectsRead: number | null; animated: number | null; longTasks: number | null;
  longTaskMs: number | null; frames: number | null; droppedFrames: number | null; firstFrameMs: number | null;
};
export const ROW_HEIGHT = 36;
export const VIEWPORT_HEIGHT = 560;
export const TOGGLES = 6;
const SETTLE_MS = 900;
const EMPTY_METRICS: LayoutMetrics = {
  walkMs: null, rectsRead: null, animated: null, longTasks: null,
  longTaskMs: null, frames: null, droppedFrames: null, firstFrameMs: null,
};
const nextFrame = () => new Promise<number>(resolve => requestAnimationFrame(resolve));
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

function median(values: number[]): number | null {
  if (!values.length) return null;
  values.sort((a, b) => a - b);
  const half = Math.floor(values.length / 2);
  return values.length % 2 ? values[half]! : (values[half - 1]! + values[half]!) / 2;
}

export function useAnimatedLayoutPerf() {
  const metrics = shallowRef(EMPTY_METRICS);
  const running = ref(false);
  let runToken = 0;
  let disposeMeasurement: (() => void) | undefined;

  function stop(): void {
    runToken++;
    disposeMeasurement?.();
    disposeMeasurement = undefined;
    running.value = false;
  }

  async function measure(
    viewport: HTMLElement, index: number, toggle: (value?: boolean) => boolean, setScroll: (top: number) => void,
  ): Promise<void> {
    if (running.value) return;
    const token = ++runToken;
    running.value = true;
    metrics.value = EMPTY_METRICS;
    toggle(false);
    await nextTick();
    if (token !== runToken) return;
    viewport.scrollTop = Math.max(0, index * ROW_HEIGHT - VIEWPORT_HEIGHT / 2 + ROW_HEIGHT);
    setScroll(viewport.scrollTop);
    await wait(SETTLE_MS);
    if (token !== runToken) return;

    const prototype = viewport.ownerDocument.defaultView?.Element.prototype ?? Element.prototype;
    const original = prototype.getBoundingClientRect;
    let rects = 0;
    const countRect = function(this: Element) {
      rects++;
      return original.call(this);
    };
    const finishLongTasks = watchLongTasks();
    let longTasks: ReturnType<typeof finishLongTasks> = null;
    let frames = 0;
    let dropped = 0;
    let previous = performance.now();
    let frame = 0;
    function onFrame(now: number): void {
      frames++;
      if (now - previous > 20) dropped++;
      previous = now;
      frame = requestAnimationFrame(onFrame);
    }
    const dispose = () => {
      if (prototype.getBoundingClientRect === countRect) prototype.getBoundingClientRect = original;
      longTasks = finishLongTasks();
      cancelAnimationFrame(frame);
    };
    disposeMeasurement = dispose;
    const walks: number[] = [], reads: number[] = [], animations: number[] = [], firstFrames: number[] = [];
    try {
      prototype.getBoundingClientRect = countRect;
      frame = requestAnimationFrame(onFrame);
      for (let turn = 0; turn < TOGGLES && runToken === token; turn++) {
        rects = 0;
        const start = performance.now();
        if (!toggle()) break;
        await nextTick();
        if (runToken !== token) break;
        void original.call(viewport);
        walks.push(performance.now() - start);
        reads.push(rects);
        if (typeof viewport.getAnimations === 'function') {
          animations.push(viewport.getAnimations({subtree: true}).filter(animation =>
            (animation.effect as KeyframeEffect | null)?.getKeyframes?.()?.some(keyframe => 'translate' in keyframe)).length);
        }
        const now = await nextFrame();
        firstFrames.push(now - start);
        await wait(SETTLE_MS);
      }
    } finally {
      if (disposeMeasurement === dispose) {
        dispose();
        disposeMeasurement = undefined;
        running.value = false;
      }
    }

    if (runToken !== token || walks.length !== TOGGLES) return;
    const tasks = longTasks as {count: number; totalMs: number} | null;
    metrics.value = {
      walkMs: median(walks), rectsRead: median(reads), animated: median(animations), firstFrameMs: median(firstFrames),
      longTasks: tasks?.count ?? null, longTaskMs: tasks?.totalMs ?? null, frames, droppedFrames: dropped,
    };
  }

  function reset(): void {
    if (!running.value) metrics.value = EMPTY_METRICS;
  }

  onBeforeUnmount(stop);
  return {metrics, running, measure, stop, reset};
}
