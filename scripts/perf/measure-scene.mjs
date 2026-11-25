// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.

const scriptEvents = new Set([
  'EventDispatch', 'FunctionCall', 'TimerFire', 'FireAnimationFrame', 'FireIdleCallback',
]);

export const EVENT_TIMING_LOG = `(() => {
  window.__perfInteractions = [];
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      if (entry.interactionId > 0) window.__perfInteractions.push(entry.duration);
    }
  }).observe({type: 'event', durationThreshold: 16, buffered: true});
})();`;

export async function frames(page, count = 2) {
  await page.evaluate(n => new Promise(resolve => {
    let left = n;
    const tick = () => (--left <= 0 ? resolve() : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
  }), count);
}

function longTaskMs(events) {
  let duration = 0;
  for (const task of events) {
    if (task.name !== 'RunTask' || (task.dur ?? 0) <= 50_000 ||
        Math.min(task.tdur ?? task.dur, task.dur) <= 50_000) continue;
    const end = task.ts + task.dur;
    const inside = events.filter(event => event !== task && event.ts >= task.ts && event.ts <= end);
    const command = inside.some(event => event.name === 'Receive mojo message' &&
      event.args?.chrome_mojo_event_info?.mojo_interface_tag === 'blink.mojom.DevToolsSession');
    const harnessRead = inside.some(event => event.name === 'TimeStamp' &&
      event.args?.data?.message === 'harness-read');
    if (command && harnessRead && !inside.some(event => scriptEvents.has(event.name))) continue;
    duration += task.dur / 1000;
  }
  return duration;
}

async function traceRendering(page, body) {
  const cdp = await page.context().newCDPSession(page);
  const events = [];
  cdp.on('Tracing.dataCollected', ({value}) => events.push(...value));
  const complete = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
  const tag = `syntrofic-perf-${Math.random().toString(36).slice(2, 8)}`;
  const mark = name => page.evaluate(key => { performance.mark(key); }, name);
  try {
    await cdp.send('Tracing.start', {
      transferMode: 'ReportEvents',
      traceConfig: {
        includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing', 'toplevel'],
        excludedCategories: ['*'],
      },
    });
    try {
      await frames(page, 1);
      await mark(`${tag}:start`);
      await body();
      await mark(`${tag}:end`);
    } catch (error) {
      await cdp.send('Tracing.end').catch(() => {});
      throw error;
    }
    await cdp.send('Tracing.end');
    await complete;
  } finally {
    await cdp.detach().catch(() => {});
  }
  const start = events.find(event => event.name === `${tag}:start`);
  const end = events.find(event => event.name === `${tag}:end`);
  if (!start || !end) throw new Error('Chromium did not record the performance trace marks');
  const main = events.filter(event => event.pid === start.pid && event.tid === start.tid &&
    event.ts >= start.ts && event.ts <= end.ts && event.ph !== 'E');
  return {layouts: main.filter(event => event.name === 'Layout').length, longTaskMs: longTaskMs(main)};
}

async function collectedCounts(cdp) {
  // The first collection can leave objects a finalizer only just released.
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.collectGarbage');
  const {metrics} = await cdp.send('Performance.getMetrics');
  const heap = metrics.find(metric => metric.name === 'JSHeapUsedSize');
  if (!heap) throw new Error('Performance.getMetrics reported no JSHeapUsedSize');
  const {jsEventListeners} = await cdp.send('Memory.getDOMCounters');
  return {heapBytes: heap.value, listeners: jsEventListeners};
}

async function takeInteractions(page) {
  // Chromium queues Event Timing entries after the presenting frame.
  await frames(page, 3);
  return page.evaluate(() => window.__perfInteractions.splice(0));
}

async function mount(page) {
  await page.getByRole('button', {name: 'Mount scene', exact: true}).click();
  await page.locator('html[data-perf-scene="ready"]').waitFor({state: 'attached'});
  await frames(page);
}

async function unmount(page) {
  await page.getByRole('button', {name: 'Unmount scene', exact: true}).click();
  await page.locator('html[data-perf-scene]').waitFor({state: 'detached'});
  await frames(page);
}

function round(value) {
  return Math.round(value * 10) / 10;
}

export async function measureScene(page, interact) {
  await mount(page);
  await interact(page);
  await unmount(page);

  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Performance.enable');
    const before = await collectedCounts(cdp);
    const mounted = await traceRendering(page, () => mount(page));
    await takeInteractions(page);
    const interaction = await traceRendering(page, () => interact(page));
    const durations = await takeInteractions(page);
    await unmount(page);
    const after = await collectedCounts(cdp);
    return {
      mountLongTaskMs: round(mounted.longTaskMs),
      mountLayouts: mounted.layouts,
      interactionLayouts: interaction.layouts,
      interactionMs: Math.max(0, ...durations),
      heapDeltaKb: round((after.heapBytes - before.heapBytes) / 1024),
      listenerDelta: after.listeners - before.listeners,
    };
  } finally {
    await cdp.detach().catch(() => {});
  }
}
