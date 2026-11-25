<script lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab v0.7.17 (MIT).
import {Text, defineComponent, h, mergeProps, ref, useId, type PropType} from 'vue';
import {themeProps, toStyle} from '@syntrofic/core/utils';
import type {ChatReasoningProps} from './ChatReasoning.types';

const part = (name: string) => `astryx-chat-reasoning__${name}`;

function thinkingIcon() {
  return h('svg', {width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none'}, [
    h('circle', {cx: 7, cy: 7, r: 5.5, stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-dasharray': '3 2'}),
    h('circle', {cx: 5.5, cy: 7, r: 0.75, fill: 'currentColor'}),
    h('circle', {cx: 8.5, cy: 7, r: 0.75, fill: 'currentColor'}),
  ]);
}

function chevronIcon() {
  return h('svg', {width: 12, height: 12, viewBox: '0 0 12 12', fill: 'none'}, [
    h('path', {d: 'M3 4.5L6 7.5L9 4.5', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}),
  ]);
}

export default defineComponent({
  name: 'ChatReasoning',
  inheritAttrs: false,
  props: {
    children: null as unknown as PropType<ChatReasoningProps['children']>,
    label: {type: String, default: 'Thinking'},
    duration: String,
    isStreaming: Boolean,
    isExpanded: {type: Boolean, default: undefined},
    defaultIsExpanded: Boolean,
    onExpandedChange: Function as PropType<ChatReasoningProps['onExpandedChange']>,
    xstyle: null as unknown as PropType<ChatReasoningProps['xstyle']>,
    className: String,
    style: Object as PropType<ChatReasoningProps['style']>,
  },
  emits: {
    expandedChange: (_isExpanded: boolean) => true,
    'update:isExpanded': (_isExpanded: boolean) => true,
  },
  setup(props, {attrs, emit, expose, slots}) {
    const el = ref<HTMLDivElement | null>(null);
    const internalExpanded = ref(props.defaultIsExpanded);
    const contentId = useId();
    expose({el});

    function toggle() {
      const next = !(props.isExpanded ?? internalExpanded.value);
      if (props.isExpanded === undefined) internalExpanded.value = next;
      emit('update:isExpanded', next);
      emit('expandedChange', next);
    }

    function onKeydown(event: KeyboardEvent) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggle();
      }
    }

    return () => {
      const expanded = props.isExpanded ?? internalExpanded.value;
      const slot = slots.default?.();
      const node = slot?.[0];
      const preview = slot == null
        ? (typeof props.children === 'string' ? props.children : null)
        : (slot.length === 1 && node?.type === Text && typeof node.children === 'string' ? node.children : null);
      const showPreview = !expanded && preview && !props.isStreaming;
      const showDuration = props.duration != null && !props.isStreaming;
      return h('div', mergeProps(themeProps('chat-reasoning', {
        expanded: expanded ? 'expanded' : null,
        streaming: props.isStreaming ? 'streaming' : null,
      }), {ref: el, class: props.className, style: [toStyle(props.xstyle), props.style]}, attrs), [
        h('div', {class: part('header'), role: 'button', tabindex: 0, 'aria-expanded': expanded, 'aria-controls': contentId,
          onClick: toggle, onKeydown}, [
          h('span', {class: part('icon')}, [thinkingIcon()]),
          h('div', {class: part('label-row')}, [
            h('span', {class: part('label')}, props.label),
            showDuration ? h('span', {class: part('separator')}, '·') : null,
            showDuration ? h('span', {class: part('duration')}, props.duration) : null,
            showPreview ? h('span', {class: part('separator')}, '—') : null,
            showPreview ? h('span', {class: part('preview')}, preview) : null,
          ]),
          h('span', {class: part('chevron')}, [chevronIcon()]),
        ]),
        h('div', {id: contentId, class: part('content'), inert: !expanded}, [
          h('div', {class: part('content-inner')}, [
            h('div', {class: part('content-padding')}, slot ?? [props.children]),
          ]),
        ]),
      ]);
    };
  },
});
</script>

<style>
@layer astryx-base {
  .astryx-chat-reasoning {
    display: flex;
    flex-direction: column;
    margin-block-start: var(--spacing-2);
  }
  .astryx-chat-reasoning__header {
    display: flex;
    align-items: center;
    gap: var(--spacing-1-5);
    cursor: pointer;
    user-select: none;
    min-height: 24px;
    padding-block: var(--spacing-0-5);
  }
  .astryx-chat-reasoning__header:is(:disabled, [aria-disabled="true"]) { cursor: default; }
  .astryx-chat-reasoning__icon,
  .astryx-chat-reasoning__chevron {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .astryx-chat-reasoning__icon {
    width: 16px;
    height: 16px;
    color: var(--color-text-secondary);
  }
  .astryx-chat-reasoning__label-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    min-width: 0;
    overflow: hidden;
  }
  .astryx-chat-reasoning__label,
  .astryx-chat-reasoning__duration,
  .astryx-chat-reasoning__preview,
  .astryx-chat-reasoning__content-padding {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-family: var(--font-family-body);
  }
  .astryx-chat-reasoning__label,
  .astryx-chat-reasoning__duration,
  .astryx-chat-reasoning__preview { white-space: nowrap; }
  .astryx-chat-reasoning__label,
  .astryx-chat-reasoning__duration,
  .astryx-chat-reasoning__separator { flex-shrink: 0; }
  .astryx-chat-reasoning__label {
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
  }
  .astryx-chat-reasoning__duration,
  .astryx-chat-reasoning__separator,
  .astryx-chat-reasoning__preview,
  .astryx-chat-reasoning__chevron { color: var(--color-text-disabled); }
  .astryx-chat-reasoning__separator { font-size: var(--text-supporting-size); }
  .astryx-chat-reasoning__preview {
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }
  .astryx-chat-reasoning__chevron {
    width: 14px;
    height: 14px;
    transition: transform var(--duration-fast) var(--ease-standard);
  }
  .astryx-chat-reasoning[data-expanded="expanded"] .astryx-chat-reasoning__chevron { transform: rotate(180deg); }
  .astryx-chat-reasoning[data-streaming="streaming"] .astryx-chat-reasoning__label {
    background-image: linear-gradient(90deg, var(--color-text-secondary) 0%, var(--color-text-disabled) 50%, var(--color-text-secondary) 100%);
    background-size: 200% 100%;
    background-clip: text;
    color: transparent;
    animation: astryx-chat-reasoning-shimmer 4s linear infinite;
  }
  @keyframes astryx-chat-reasoning-shimmer {
    from { background-position: 200% 0; }
    to { background-position: -200% 0; }
  }
  .astryx-chat-reasoning__content {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--duration-medium) var(--ease-standard);
  }
  .astryx-chat-reasoning[data-expanded="expanded"] .astryx-chat-reasoning__content { grid-template-rows: 1fr; }
  .astryx-chat-reasoning__content-inner {
    overflow: hidden;
    min-height: 0;
  }
  .astryx-chat-reasoning__content-padding {
    padding-block-start: var(--spacing-2);
    padding-inline-start: calc(16px + var(--spacing-1-5));
    color: var(--color-text-secondary);
  }
}
</style>
