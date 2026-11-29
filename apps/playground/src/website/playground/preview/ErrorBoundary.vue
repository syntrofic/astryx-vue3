<script lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/preview/ErrorBoundary.tsx.

/**
 * @file ErrorBoundary.vue
 * @input The rendered user component (default slot) + a reset key
 * @output Catches render errors and shows a stark fallback instead of crashing
 * @position Playground preview iframe — isolates user-code render failures.
 *
 * Vue's error propagation already routes child render/lifecycle/handler errors
 * to the nearest `onErrorCaptured`, which is exactly the boundary semantics
 * upstream implements with a React class component.
 */
import {
  defineComponent,
  h,
  onErrorCaptured,
  ref,
  watch,
  type PropType,
} from 'vue';

export const ErrorDisplay = defineComponent({
  name: 'PlaygroundErrorDisplay',
  props: {message: {type: String, required: true}},
  setup(props) {
    const expanded = ref(false);
    return () => {
      const preview =
        props.message.length > 120 && !expanded.value
          ? `${props.message.slice(0, 120)}…`
          : props.message;
      return h('div', {style: CONTAINER_STYLE}, [
        h(
          'div',
          {
            style: HEADER_STYLE,
            onClick: () => {
              expanded.value = !expanded.value;
            },
          },
          `⚠ Render Error ${
            props.message.length > 120 ? (expanded.value ? '▾' : '▸') : ''
          }`,
        ),
        h('pre', {style: MESSAGE_STYLE}, preview),
      ]);
    };
  },
});

const CONTAINER_STYLE = {
  padding: '16px',
  fontFamily: 'ui-monospace, monospace',
  fontSize: '13px',
  color: '#ef4444',
  lineHeight: '1.5',
} as const;
const HEADER_STYLE = {fontWeight: '600', marginBottom: '8px', cursor: 'pointer'} as const;
const MESSAGE_STYLE = {whiteSpace: 'pre-wrap', margin: '0'} as const;

export default defineComponent({
  name: 'PlaygroundErrorBoundary',
  props: {
    resetKey: {type: [Number, String] as PropType<number | string>, required: true},
    onError: {type: Function as PropType<(error: Error) => void>, required: true},
  },
  setup(props, {slots}) {
    const error = ref<Error | null>(null);

    onErrorCaptured((e: unknown) => {
      const err = e instanceof Error ? e : new Error(String(e));
      error.value = err;
      props.onError(err);
      // Stop propagation — the boundary owns the failure.
      return false;
    });

    watch(
      () => props.resetKey,
      () => {
        error.value = null;
      },
    );

    return () => {
      if (error.value) {
        return h(ErrorDisplay, {message: error.value.message});
      }
      return slots.default?.();
    };
  },
});
</script>
