// Adapted from Astryx Sandbox 0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {nextTick, onBeforeUnmount, ref, shallowRef} from 'vue';
import {watchLongTasks} from '../perfReadings';
import type {DiffBenchmarkWorkload} from './benchmark';
import {createDiffFile, type DiffViewerFile, type DiffViewerViewMode} from '@syntrofic/lab';

export type ViewMode = DiffViewerViewMode;
export type Syntax = 'on' | 'off';
export type Mount = 'visible' | 'all';
export interface ViewContext {viewMode: ViewMode; syntax: Syntax}
export interface RunSubject extends ViewContext {
  label: string;
  totalLines: number;
  changedLines: number;
  largestFileChangedLines: number;
  mount: Mount;
}

interface RunMetrics {
  subject: RunSubject;
  prepareMs: number;
  firstFileMs: number | null;
  renderMs: number;
  longTasks: number | null;
  longTaskMs: number | null;
  domNodes: number | null;
  heapBytes: number | null;
}

interface ScrollMetrics extends ViewContext {fps: number; droppedFrames: number; longTasks: number | null}
interface Interaction extends ViewContext {label: string; ms: number}

const SCROLL_DURATION_MS = 4000;
const FIRST_FILE_TIMEOUT_MS = 60_000;
const diffSurfaceSelector = 'table, [role="table"], [data-diff-fold]';

export function filePath(file: DiffViewerFile): string {
  return file.newPath ?? file.oldPath ?? '';
}

export function describeView({viewMode, syntax}: ViewContext): string {
  return `${viewMode}, ${syntax === 'on' ? 'highlighted' : 'plain'}`;
}

function heapBytes(): number | null {
  return (performance as Performance & {memory?: {usedJSHeapSize: number}}).memory?.usedJSHeapSize ?? null;
}

function nextFrame(signal: AbortSignal): Promise<number | null> {
  if (signal.aborted) return Promise.resolve(null);
  return new Promise(resolve => {
    const frame = requestAnimationFrame(now => {
      signal.removeEventListener('abort', cancel);
      resolve(now);
    });
    function cancel() {
      cancelAnimationFrame(frame);
      resolve(null);
    }
    signal.addEventListener('abort', cancel, {once: true});
  });
}

async function afterPaint(signal: AbortSignal): Promise<boolean> {
  if (await nextFrame(signal) === null || signal.aborted) return false;
  return new Promise(resolve => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancel);
      resolve(true);
    }, 0);
    function cancel() {
      clearTimeout(timer);
      resolve(false);
    }
    signal.addEventListener('abort', cancel, {once: true});
  });
}

async function firstFilePaint(viewport: () => HTMLElement | null, start: number, signal: AbortSignal): Promise<number | null> {
  while (!signal.aborted && performance.now() - start <= FIRST_FILE_TIMEOUT_MS) {
    if (viewport()?.querySelector(diffSurfaceSelector)) return await afterPaint(signal) ? performance.now() - start : null;
    if (await nextFrame(signal) === null) break;
  }
  return null;
}

export function useDiffViewerPerf(viewport: () => HTMLElement | null) {
  const files = shallowRef<readonly DiffViewerFile[]>([]);
  const collapsed = shallowRef<ReadonlySet<string>>(new Set());
  const run = shallowRef<RunMetrics | null>(null);
  const scroll = shallowRef<ScrollMetrics | null>(null);
  const interaction = shallowRef<Interaction | null>(null);
  const busy = ref(false);
  const scrolling = ref(false);
  const runKey = ref(0);
  const error = ref('');
  let runController: AbortController | undefined;
  let scrollController: AbortController | undefined;
  let interactionController: AbortController | undefined;

  async function runBenchmark(workload: DiffBenchmarkWorkload, subject: RunSubject): Promise<void> {
    if (busy.value || scrolling.value) return;
    const controller = new AbortController();
    const {signal} = controller;
    runController = controller;
    interactionController?.abort();
    busy.value = true;
    error.value = '';
    run.value = null;
    scroll.value = null;
    interaction.value = null;
    files.value = [];
    collapsed.value = new Set();
    try {
      // Paint the empty viewport before measuring the next workload.
      await nextTick();
      if (!await afterPaint(signal)) return;
      const heapBefore = heapBytes();
      const prepareStart = performance.now();
      const prepared = workload.files.map(file => createDiffFile({
        oldValue: file.oldContents ?? '', newValue: file.newContents ?? '',
        oldPath: file.oldContents == null ? null : file.path, newPath: file.newContents == null ? null : file.path,
      }));
      const prepareMs = performance.now() - prepareStart;
      const stopLongTasks = watchLongTasks();
      const tasks: {reading?: ReturnType<typeof stopLongTasks>} = {};
      const stop = () => { if (tasks.reading === undefined) tasks.reading = stopLongTasks(); };
      signal.addEventListener('abort', stop, {once: true});
      const start = performance.now();
      let renderMs: number;
      let firstFileMs: number | null;
      try {
        files.value = prepared;
        runKey.value++;
        await nextTick();
        if (subject.mount === 'visible') {
          firstFileMs = await firstFilePaint(viewport, start, signal);
          renderMs = firstFileMs ?? performance.now() - start;
        } else {
          const fullRender = afterPaint(signal).then(() => {
            stop();
            return performance.now() - start;
          });
          [firstFileMs, renderMs] = await Promise.all([firstFilePaint(viewport, start, signal), fullRender]);
        }
      } finally {
        stop();
        signal.removeEventListener('abort', stop);
      }
      if (signal.aborted) return;
      const heapAfter = heapBytes();
      run.value = {
        subject, prepareMs, firstFileMs, renderMs, longTasks: tasks.reading?.count ?? null,
        longTaskMs: tasks.reading?.totalMs ?? null, domNodes: viewport()?.querySelectorAll('*').length ?? null,
        heapBytes: heapBefore === null || heapAfter === null || heapAfter === heapBefore ? null : heapAfter - heapBefore,
      };
    } catch (problem) {
      if (!signal.aborted) error.value = problem instanceof Error ? problem.message : String(problem);
    } finally {
      if (runController === controller) {
        runController = undefined;
        busy.value = false;
      }
    }
  }

  function timeInteraction(label: string, view: ViewContext, update: () => void): void {
    interactionController?.abort();
    const controller = new AbortController();
    interactionController = controller;
    const start = performance.now();
    update();
    void nextTick().then(() => afterPaint(controller.signal)).then(painted => {
      if (painted && !controller.signal.aborted) interaction.value = {label, ...view, ms: performance.now() - start};
      if (interactionController === controller) interactionController = undefined;
    });
  }

  function toggleFile(path: string, isCollapsed: boolean, view: ViewContext): void {
    timeInteraction(isCollapsed ? 'Collapse one file' : 'Expand one file', view, () => {
      const next = new Set(collapsed.value);
      if (isCollapsed) next.add(path);
      else next.delete(path);
      collapsed.value = next;
    });
  }

  async function scrollBenchmark(view: ViewContext): Promise<void> {
    const target = viewport();
    if (!target || busy.value || scrolling.value) return;
    const controller = new AbortController();
    const {signal} = controller;
    scrollController = controller;
    target.scrollTop = 0;
    scrolling.value = true;
    const stopLongTasks = watchLongTasks();
    const distance = target.scrollHeight - target.clientHeight;
    const start = performance.now();
    let previous = start;
    let frames = 0;
    let droppedFrames = 0;
    let last = start;
    try {
      while (last - start < SCROLL_DURATION_MS) {
        const now = await nextFrame(signal);
        if (now === null || signal.aborted) return;
        frames++;
        if (now - previous > 20) droppedFrames++;
        previous = last = now;
        target.scrollTop = distance * Math.min((now - start) / SCROLL_DURATION_MS, 1);
      }
    } finally {
      const tasks = stopLongTasks();
      if (!signal.aborted) scroll.value = {
        ...view, fps: Math.round(frames * 1000 / (last - start)), droppedFrames, longTasks: tasks?.count ?? null,
      };
      if (scrollController === controller) {
        scrollController = undefined;
        scrolling.value = false;
      }
    }
  }

  onBeforeUnmount(() => {
    runController?.abort();
    scrollController?.abort();
    interactionController?.abort();
  });
  return {files, collapsed, run, scroll, interaction, busy, scrolling, runKey, error, runBenchmark, timeInteraction, toggleFile, scrollBenchmark};
}
