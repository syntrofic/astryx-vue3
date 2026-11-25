<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, isRef, onBeforeUnmount, onUpdated, toRaw, useTemplateRef, watch} from 'vue';
import {parse, View} from 'vega';
import {compile} from 'vega-lite';
import {parseSchema} from './schema';
import {latchIsCurrent, latchViewInputs, type ViewInputs, type ViewInputsLatch} from './viewInputs';
import type {VegaChartProps, VegaLiteSpec, VegaSpec} from './types';

defineOptions({name: 'VegaChart'});
const props = defineProps<VegaChartProps>();
const container = useTemplateRef<HTMLDivElement>('container');
defineExpose({el: container});

type ViewSession = {
  element: HTMLDivElement;
  latch: ViewInputsLatch;
  view: View | null;
};
let session: ViewSession | null = null;

function readViewInputs(): ViewInputs {
  return {
    spec: props.spec,
    compileOptions: props.compileOptions,
    parseConfig: props.parseConfig,
    parseOptions: props.parseOptions,
    viewOptions: props.viewOptions,
  };
}

// Track reactive edits through the same bounded plain-object comparison that
// governs a View rebuild. Logger and loader instances remain opaque.
const observedInputs = computed<ViewInputsLatch>(previous => {
  const inputs = readViewInputs();
  return previous && latchIsCurrent(previous, inputs) ? previous : latchViewInputs(inputs);
});

function dispose() {
  const previous = session;
  session = null;
  previous?.view?.finalize();
}

function synchronize() {
  const element = container.value;
  if (!element) {
    dispose();
    return;
  }

  const inputs = readViewInputs();
  if (session?.element === element && latchIsCurrent(session.latch, inputs)) return;
  dispose();
  const next: ViewSession = {element, latch: latchViewInputs(inputs), view: null};
  session = next;

  const fail = (error: unknown) => {
    if (session !== next) return;
    props.onError?.(error instanceof Error ? error : new Error(String(error)));
  };

  try {
    const spec = toRaw(inputs.spec);
    const schema = parseSchema(spec?.$schema);
    if (!schema.ok) {
      fail(new Error(schema.error));
      return;
    }
    const vegaSpec = schema.library === 'vega-lite'
      ? compile(spec as VegaLiteSpec, toRaw(inputs.compileOptions)).spec : spec as VegaSpec;
    const runtime = parse(vegaSpec, toRaw(inputs.parseConfig), toRaw(inputs.parseOptions));
    const view = new View(runtime, {hover: true, ...toRaw(inputs.viewOptions), container: element});
    next.view = view;
    for (const [name, tuples] of Object.entries(toRaw(props.data) ?? {})) view.data(name, toRaw(tuples));
    void view.runAsync().then(() => {
      if (session === next) props.onReady?.(view);
      else view.finalize();
    }).catch(fail);
  } catch (error) {
    fail(error);
  }
}

watch([container, () => props.containerRef], ([element, target], _previous, cleanup) => {
  if (!element || !target) return;
  if (typeof target === 'function') {
    const detach = target(element);
    cleanup(typeof detach === 'function' ? detach : () => { target(null); });
  } else if (isRef(target)) {
    target.value = element;
    cleanup(() => { target.value = null; });
  } else {
    target.current = element;
    cleanup(() => { target.current = null; });
  }
}, {flush: 'post'});
watch([container, observedInputs], synchronize, {flush: 'post'});
// Recheck plain objects if the component updated without a reactive edit.
onUpdated(synchronize);
onBeforeUnmount(dispose);
</script>

<template>
  <div ref="container" :class="className" />
</template>
