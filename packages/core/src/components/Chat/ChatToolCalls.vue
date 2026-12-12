<template>
  <div
    v-if="calls.length > 0"
    ref="rootEl"
    v-bind="rootProps"
    :class="props.className"
    :style="[toStyle(props.xstyle), props.style]">
    <!-- 单条：直接内联行，无分组外壳 -->
    <ChatToolCallRow v-if="calls.length === 1" :call="calls[0]!">
      <template #row>
        <CallRowContent :call="calls[0]!" />
      </template>
    </ChatToolCallRow>

    <!-- 多条：最新调用在表层，chevron 展开全部 -->
    <template v-else>
      <div
        role="button"
        :tabindex="0"
        :aria-expanded="isExpanded"
        :aria-controls="contentId"
        class="astryx-chat-tool-calls__group-header"
        @click="toggle"
        @keydown="handleHeaderKeyDown">
        <template v-if="isExpanded">
          <span class="astryx-chat-tool-calls__group-icon">
            <Icon icon="wrench" size="sm" color="inherit" />
          </span>
          <span class="astryx-chat-tool-calls__group-label">{{ resolvedGroupLabel }}</span>
        </template>
        <template v-else>
          <span :class="['astryx-chat-tool-calls__status-icon', latestStatusClass]">
            <Spinner
              v-if="latestStatus === 'running' || latestStatus === 'pending'"
              size="sm"
              shade="subtle"
              aria-hidden="true" />
            <Icon
              v-else
              :icon="STATUS_ICON_NAMES[latestStatus] ?? 'success'"
              size="xsm"
              color="inherit" />
            <VisuallyHidden>{{ latestStatusAnnouncement }}</VisuallyHidden>
          </span>
          <span class="astryx-chat-tool-calls__call-name" v-bind="cutTextProps(latestCall.name)">{{ latestCall.name }}</span>
          <span v-if="latestCall.target != null" class="astryx-chat-tool-calls__call-label" v-bind="cutTextProps(latestCall.target)">
            {{ latestCall.target }}
          </span>
        </template>
        <span class="astryx-chat-tool-calls__call-count">
          <template v-if="!isExpanded">
            <Icon icon="wrench" size="xsm" color="inherit" />
            {{ calls.length }}
          </template>
        </span>
        <span class="astryx-chat-tool-calls__chevron">
          <Icon
            icon="chevronDown"
            size="xsm"
            color="inherit"
            :class="[
              'astryx-chat-tool-calls__chevron-icon',
              {'astryx-chat-tool-calls__chevron-icon--expanded': isExpanded},
            ]" />
        </span>
      </div>

      <div
        :id="contentId"
        :inert="isExpanded ? undefined : true"
        :class="[
          'astryx-chat-tool-calls__group-content',
          {'astryx-chat-tool-calls__group-content--expanded': isExpanded},
        ]">
        <div class="astryx-chat-tool-calls__group-content-inner">
          <div class="astryx-chat-tool-calls__list">
            <ChatToolCallRow
              v-for="(call, index) in calls"
              :key="getToolCallKey(call, index)"
              :call="call"
              has-clipped-focus-ring>
              <template #row>
                <CallRowContent :call="call" />
              </template>
            </ChatToolCallRow>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatToolCalls.tsx（739 行）

/**
 * @file ChatToolCalls.vue
 * @input props: calls / label / isExpanded / defaultIsExpanded / onExpandedChange /
 *   xstyle / className / style
 * @output 工具/函数调用展示：单条内联渲染，多条用可折叠摘要（最新调用 + 计数 +
 *   chevron）。稳定类 `.astryx-chat-tool-calls`。
 * @position Chat 家族组件；一般作为 ChatMessage 的子内容。
 *
 * 关键行为（逐条照抄官方）：
 * - `calls` 为空 → 渲染 null；单条 → 无分组外壳；
 * - 多条：折叠态显示最新调用的状态图标/名称/target + 计数，展开态显示分组
 *   label（默认 "{count} tool calls"）与全部行；
 * - 摘要行 `role="button"` + `aria-expanded` + `aria-controls`，Enter/Space
 *   切换；内容区折叠时 `inert`（grid-template-rows 1fr→0fr 动画）；
 * - 每行：状态图标（running/pending 用装饰性 Spinner + VisuallyHidden 播报，
 *   complete 用 success、error 用 error），name / node Badge / target /
 *   additions/deletions / stats / duration（仅 complete）；
 * - 行有 `resultDetail` 时成为可展开行（Enter/Space、aria-expanded/controls）；
 * - 受控/非受控展开语义 + `expandedChange` 事件。
 */

import {cutTextProps} from '../../utils/textDirection';
import {computed, defineComponent, h, ref, useId, useTemplateRef, type PropType} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {Icon} from '../Icon';
import {Spinner} from '../Spinner';
import {VisuallyHidden} from '../VisuallyHidden';
import {Badge} from '../Badge';
import {ChatContentNode} from './ChatContentNode';
import ChatToolCallRow from './ChatToolCallRow.vue';
import {getKey} from './chatInternals';
import {useChatTranslate} from './i18n';
import type {
  ChatToolCallItem,
  ChatToolCallStatus,
  ChatToolCallsProps,
} from './ChatToolCalls.types';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatToolCalls', inheritAttrs: false});

const rootProps = useMergedRootProps(() => themeProps('chat-tool-calls', {}));
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});

const props = withDefaults(defineProps<ChatToolCallsProps>(), {
  label: undefined,
  isExpanded: undefined,
  defaultIsExpanded: false,
  onExpandedChange: undefined,
});

const emit = defineEmits<{
  (event: 'expandedChange', isExpanded: boolean): void;
  (event: 'update:isExpanded', isExpanded: boolean): void;
}>();

/** 官方 STATUS_ICON_NAMES。 */
const STATUS_ICON_NAMES: Record<ChatToolCallStatus, 'success' | 'error' | null> = {
  pending: null,
  running: null,
  complete: 'success',
  error: 'error',
};

const STATUS_CLASS: Record<ChatToolCallStatus, string> = {
  pending: 'astryx-chat-tool-calls__status-icon--pending',
  running: 'astryx-chat-tool-calls__status-icon--running',
  complete: 'astryx-chat-tool-calls__status-icon--complete',
  error: 'astryx-chat-tool-calls__status-icon--error',
};

const callList = computed(() => props.calls ?? []);
const calls = callList;

const contentId = useId();
const isControlled = computed(() => props.isExpanded !== undefined);
const internalExpanded = ref(props.defaultIsExpanded);
const isExpanded = computed(() =>
  isControlled.value ? Boolean(props.isExpanded) : internalExpanded.value,
);

function toggle(): void {
  const next = !isExpanded.value;
  if (!isControlled.value) {
    internalExpanded.value = next;
  }
  emit('expandedChange', next);
  emit('update:isExpanded', next);
}

function handleHeaderKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    toggle();
  }
}

const latestCall = computed<ChatToolCallItem>(() => calls.value[calls.value.length - 1]!);
const latestStatus = computed<ChatToolCallStatus>(
  () => latestCall.value?.status ?? 'complete',
);
const latestStatusAnnouncement = computed(() =>
  getStatusAnnouncement(latestStatus.value, latestCall.value?.errorMessage),
);
const latestStatusClass = computed(() => STATUS_CLASS[latestStatus.value]);

const resolvedGroupLabel = computed(
  () => props.label ?? translate('@astryx.chatToolCalls.groupLabel', {count: calls.value.length}),
);

function getToolCallKey(call: ChatToolCallItem, index: number): string {
  return getKey(call.key, () =>
    [
      call.name,
      call.status ?? 'complete',
      call.target ?? '',
      call.node ?? '',
      call.duration ?? '',
      call.additions?.toString() ?? '',
      call.deletions?.toString() ?? '',
      call.errorMessage ?? '',
      String(index),
    ].join('\u001F'),
  );
}

function getStatusAnnouncement(status: ChatToolCallStatus, errorMessage?: string): string {
  if (status === 'error' && errorMessage != null) {
    return translate('@astryx.chatToolCalls.error', {message: errorMessage});
  }
  switch (status) {
    case 'pending':
      return translate('@astryx.chatToolCalls.status.pending');
    case 'running':
      return translate('@astryx.chatToolCalls.status.running');
    case 'complete':
      return translate('@astryx.chatToolCalls.status.complete');
    case 'error':
      return translate('@astryx.chatToolCalls.status.error');
  }
}


// ---------------------------------------------------------------------------
// 内部行内容（官方 CallRow 的渲染部分）
// ---------------------------------------------------------------------------
const CallRowContent = defineComponent({
  name: 'ChatToolCallRowContent',
  props: {
    call: {type: Object as PropType<ChatToolCallItem>, required: true},
  },
  setup(rowProps) {
    return () => renderCallRow(rowProps.call);
  },
});

function renderCallRow(call: ChatToolCallItem): unknown[] {
  const status: ChatToolCallStatus = call.status ?? 'complete';
  const hasDetail = call.resultDetail != null;
  const announcement = getStatusAnnouncement(status, call.errorMessage);
  return [
    h(
      'span',
      {
        title: status === 'error' ? call.errorMessage : undefined,
        class: ['astryx-chat-tool-calls__status-icon', STATUS_CLASS[status]],
      },
      [
        status === 'running' || status === 'pending'
          ? h(Spinner, {size: 'sm', shade: 'subtle', 'aria-hidden': 'true'})
          : h(Icon, {
              icon: STATUS_ICON_NAMES[status] ?? 'success',
              size: 'xsm',
              color: 'inherit',
            }),
        h(VisuallyHidden, null, {default: () => announcement}),
      ],
    ),
    h('span', {class: ['astryx-chat-tool-calls__call-name', cutTextProps(call.name).class], dir: cutTextProps(call.name).dir}, call.name),
    call.node != null
      ? h(Badge, {
          label: call.node,
          variant: 'neutral',
          class: 'astryx-chat-tool-calls__node-pill',
        })
      : null,
    call.target != null
      ? h('span', {class: ['astryx-chat-tool-calls__call-label', cutTextProps(call.target).class], dir: cutTextProps(call.target).dir}, call.target)
      : null,
    call.additions != null || call.deletions != null || call.stats != null
      ? h('span', {class: 'astryx-chat-tool-calls__stats'}, [
          call.additions != null
            ? h('span', {class: 'astryx-chat-tool-calls__stats-additions'}, `+${call.additions}`)
            : null,
          call.deletions != null
            ? h('span', {class: 'astryx-chat-tool-calls__stats-deletions'}, `-${call.deletions}`)
            : null,
          h(ChatContentNode, {content: call.stats}),
        ])
      : null,
    call.duration != null && status === 'complete'
      ? h('span', {class: 'astryx-chat-tool-calls__call-duration'}, call.duration)
      : null,
    hasDetail
      ? h('span', {class: 'astryx-chat-tool-calls__call-detail-chevron'}, [
          h(Icon, {
            icon: 'chevronDown',
            size: 'xsm',
            color: 'inherit',
            class: 'astryx-chat-tool-calls__chevron-icon',
          }),
        ])
      : null,
  ];
}

</script>

<style>
@layer astryx-base {
  .astryx-chat-tool-calls {
    display: flex;
    flex-direction: column;
    max-width: 100%;
    margin-top: var(--spacing-2);
  }
  .astryx-chat-tool-calls__group-header {
    display: flex;
    align-items: center;
    gap: var(--spacing-1-5);
    cursor: pointer;
    user-select: none;
    min-height: 24px;
    padding-block: var(--spacing-0-5);
  }
  .astryx-chat-tool-calls__group-header:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-chat-tool-calls__group-header:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-chat-tool-calls__group-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    color: var(--color-text-secondary);
  }
  .astryx-chat-tool-calls__group-label {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-family: var(--font-family-body);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
  }
  .astryx-chat-tool-calls__chevron {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 14px;
    height: 14px;
    color: var(--color-text-secondary);
  }
  .astryx-chat-tool-calls__chevron-icon {
    transition: transform calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0))) var(--ease-standard);
  }
  .astryx-chat-tool-calls__chevron-icon--expanded {
    transform: rotate(180deg);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-chat-tool-calls__chevron-icon {
      transition: none;
    }
  }
  .astryx-chat-tool-calls__group-content {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--duration-medium) var(--ease-standard);
  }
  .astryx-chat-tool-calls__group-content--expanded {
    grid-template-rows: 1fr;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-chat-tool-calls__group-content {
      transition: none;
    }
  }
  .astryx-chat-tool-calls__group-content-inner {
    overflow: hidden;
    min-height: 0;
    padding-inline: var(--spacing-1);
    margin-inline: calc(-1 * var(--spacing-1));
  }
  .astryx-chat-tool-calls__list {
    display: flex;
    flex-direction: column;
    padding-inline: var(--spacing-1);
    margin-inline: calc(-1 * var(--spacing-1));
  }
  .astryx-chat-tool-calls__list--indented {
    padding-inline-start: 0;
  }
  .astryx-chat-tool-calls__call-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-1-5);
    min-height: 24px;
    padding-block: var(--spacing-0-5);
  }
  .astryx-chat-tool-calls__call-row--clickable {
    cursor: pointer;
    border-radius: var(--radius-element);
    padding-inline: var(--spacing-1);
    margin-inline: calc(-1 * var(--spacing-1));
  }
  .astryx-chat-tool-calls__call-row--clickable:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-chat-tool-calls__call-row--clickable:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-chat-tool-calls__call-row--focus-inset:focus-visible {
    outline-offset: calc(-1 * var(--focus-outline-width));
  }
  @media (hover: hover) {
    .astryx-chat-tool-calls__call-row--clickable:hover:where(:not(:disabled, [aria-disabled='true'])) {
      background-color: var(--color-overlay-hover);
    }
  }
  .astryx-chat-tool-calls__call-row--toggle {
    cursor: pointer;
  }
  .astryx-chat-tool-calls__call-row--toggle:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-chat-tool-calls__status-icon {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    border-radius: var(--radius-full);
  }
  .astryx-chat-tool-calls__status-icon--pending {
    color: var(--color-text-disabled);
  }
  .astryx-chat-tool-calls__status-icon--running {
    color: var(--color-accent);
  }
  .astryx-chat-tool-calls__status-icon--complete {
    color: var(--color-icon-success);
  }
  .astryx-chat-tool-calls__status-icon--error {
    color: var(--color-icon-error);
  }
  .astryx-chat-tool-calls__call-name {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-family: var(--font-family-code);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex-shrink: 1;
    min-width: 4ch;
  }
  .astryx-chat-tool-calls__call-label {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-family: var(--font-family-body);
    color: var(--color-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex-shrink: 10;
    min-width: 0;
  }
  .astryx-chat-tool-calls__call-duration {
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-family: var(--font-family-body);
    color: var(--color-text-secondary);
    white-space: nowrap;
    flex-shrink: 0;
  }
  .astryx-chat-tool-calls__node-pill {
    flex-shrink: 0;
  }
  .astryx-chat-tool-calls__stats {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-family: var(--font-family-body);
    color: var(--color-text-secondary);
    flex-shrink: 0;
  }
  .astryx-chat-tool-calls__stats-additions {
    color: var(--color-text-success);
  }
  .astryx-chat-tool-calls__stats-deletions {
    color: var(--color-text-error);
  }
  .astryx-chat-tool-calls__error-text {
    color: var(--color-text-error);
  }
  .astryx-chat-tool-calls__call-detail-chevron {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 14px;
    height: 14px;
    color: var(--color-text-secondary);
    margin-inline-start: auto;
  }
  .astryx-chat-tool-calls__detail-content {
    padding-inline-start: calc(16px + var(--spacing-1-5));
    padding-bottom: var(--spacing-2);
  }
  .astryx-chat-tool-calls__call-count {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-0-5);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-family: var(--font-family-body);
    color: var(--color-text-secondary);
    flex-shrink: 0;
  }
  .astryx-chat-tool-calls__pile-wrapper {
    position: relative;
  }
  .astryx-chat-tool-calls__pile-card {
    position: absolute;
    inset-inline: 0;
    top: 0;
    height: 100%;
    border-radius: var(--radius-element);
    background-color: var(--color-background-muted);
    opacity: 0.5;
  }
  .astryx-chat-tool-calls__pile-card-1 {
    transform: translateY(-3px) scale(0.985);
    opacity: 0.3;
  }
  .astryx-chat-tool-calls__pile-card-2 {
    transform: translateY(-6px) scale(0.97);
    opacity: 0.15;
  }
  .astryx-chat-tool-calls__color-pending {
    color: var(--color-text-disabled);
  }
  .astryx-chat-tool-calls__color-running {
    color: var(--color-accent);
  }
  .astryx-chat-tool-calls__color-complete {
    color: var(--color-icon-success);
  }
  .astryx-chat-tool-calls__color-error {
    color: var(--color-icon-error);
  }
}
</style>
