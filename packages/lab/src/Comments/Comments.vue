<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, nextTick, onMounted, ref, useTemplateRef, watch} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {ChatLayout, ChatMessageList} from '@syntrofic/core/Chat';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {useAnnounce} from '@syntrofic/core/composables';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import {focusForLastInput} from '@syntrofic/core/internal/touch';
import CommentComposer from './CommentComposerBase.vue';
import CommentLoading from './CommentLoading.vue';
import CommentThread from './CommentThreadBase.vue';
import {commentIcon} from './icons';
import {commentAnchorId, eventAnchorId, timelineTime} from './utils';
import type {CommentActivityEvent, CommentComposerContext, CommentsProps, CommentThreadSharedProps} from './types';

const props = withDefaults(defineProps<CommentsProps>(), {composerPosition: 'bottom', layout: 'pane', density: 'balanced', hasEmojiPicker: true});
const t = useTranslator();
const announce = useAnnounce({hasReplace: true});
const el = useTemplateRef<HTMLElement>('el');
const viewport = useTemplateRef<HTMLElement>('viewport');
const pane = useTemplateRef<InstanceType<typeof ChatLayout>>('pane');
const isPane = computed(() => props.layout === 'pane');
const EmbeddedTimeline = defineComponent({
  inheritAttrs: false,
  setup: (_, {slots}) => () => slots.default?.(),
});
const localThread = ref<string | null>(null);
const selected = computed(() => props.selectedThreadId === undefined ? localThread.value : props.selectedThreadId);
const canCompose = computed(() => props.mode !== 'read-only' && props.onSubmit != null && props.composerPosition !== 'none');
const showComposer = computed(() => props.isLoading
  ? props.mode !== 'read-only' && props.composerPosition !== 'none'
  : canCompose.value);
const composerActionCount = computed(() => Number(props.onUploadImages != null) + Number(props.hasEmojiPicker));
const draft = ref('');
const postError = ref<string>();
const olderError = ref<string>();
const olderFailureCount = ref(0);
const loadOlderButton = useTemplateRef<InstanceType<typeof Button>>('loadOlderButton');
const olderRetryButton = useTemplateRef<InstanceType<typeof Button>>('olderRetryButton');
const posting = ref(false);
const pendingReplies = ref(0);
const pendingUploads = ref(0);
const isPanelSubmitting = computed(() => !!props.isSubmitting || posting.value || pendingReplies.value > 0);
function reportReplyPending(pending: boolean) {
  pendingReplies.value = Math.max(0, pendingReplies.value + (pending ? 1 : -1));
}
function reportUploadPending(pending: boolean) {
  pendingUploads.value = Math.max(0, pendingUploads.value + (pending ? 1 : -1));
}
const loadingOlder = ref(false);
const context = computed<CommentComposerContext>(() => props.composerAnchor ? {kind: 'comment', anchor: props.composerAnchor} : {kind: 'comment'});
const mountedAnchorQuote = ref(props.composerAnchor?.quote);
watch(() => props.composerAnchor?.quote, quote => {
  if (quote !== mountedAnchorQuote.value) mountedAnchorQuote.value = undefined;
}, {flush: 'sync'});
const anchorFocusKey = computed(() => {
  const quote = props.composerAnchor?.quote;
  return quote !== undefined && quote !== mountedAnchorQuote.value ? `anchor:${quote}` : undefined;
});
const header = computed(() => props.label ?? t('@astryx.comments.label'));
const timelineLabel = computed(() => t('@astryx.comments.commentsLabel', {label: header.value}));
const loadErrorTitle = computed(() => t('@astryx.comments.loadFailed'));
const loadErrorAnnouncement = computed(() => props.loadError == null ? null :
  t('@astryx.comments.errorAnnouncement', {title: loadErrorTitle.value, description: props.loadError}));
const timeline = computed(() => [
  ...props.comments.map(comment => ({kind: 'comment' as const, comment, id: comment.id, time: timelineTime(comment.createdAt)})),
  ...(props.events ?? []).map(event => ({kind: 'event' as const, event, id: event.id, time: timelineTime(event.createdAt)})),
].sort((a, b) => a.time - b.time));
const hasPaneLog = computed(() => isPane.value &&
  (props.isLoading || timeline.value.length > 0 || props.hasOlderComments));

function dividersAt(index: number): readonly ('top' | 'bottom')[] {
  if (props.layout !== 'embedded' || props.container !== 'card') return ['top', 'bottom'];
  return [
    ...(index > 0 || props.hasOlderComments ? ['top' as const] : []),
    ...(index < timeline.value.length - 1 ? ['bottom' as const] : []),
  ];
}

const shared = computed<CommentThreadSharedProps>(() => ({
  currentUser: props.currentUser, mode: props.mode, container: props.container,
  composerPlaceholder: props.composerPlaceholder, highlightColor: props.highlightColor,
  reactionOptions: props.reactionOptions, agentCommands: props.agentCommands, composerTriggers: props.composerTriggers,
  markdownPlugins: props.markdownPlugins, markdownInlinePlugins: props.markdownInlinePlugins, getReplyMention: props.getReplyMention,
  hasEmojiPicker: props.hasEmojiPicker, isSubmitting: isPanelSubmitting.value, onComposerDraftChange: props.onComposerDraftChange,
  onSubmit: props.onSubmit, onSaveEdit: props.onSaveEdit, onDelete: props.onDelete, onReact: props.onReact,
  onRetryComment: props.onRetryComment, onResolveThread: props.onResolveThread, onReopenThread: props.onReopenThread,
  loadVersions: props.loadVersions, onUploadImages: props.onUploadImages, renderAnchor: props.renderAnchor,
  renderBody: props.renderBody, renderVersionBody: props.renderVersionBody,
  renderAdditionalActions: props.renderAdditionalActions, renderComposer: props.renderComposer,
}));

function select(id: string | null) {
  localThread.value = id;
  props.onSelectedThreadChange?.(id);
}
function prepareThreadDeleteFocus(id: string) {
  const panel = el.value;
  const threads = timeline.value.filter(item => item.kind === 'comment');
  const index = threads.findIndex(item => item.id === id);
  const neighbor = index >= 0 ? threads[index + 1]?.id ?? threads[index - 1]?.id : undefined;
  return () => {
    if (!panel?.isConnected) return;
    const candidate = neighbor ? panel.ownerDocument.getElementById(commentAnchorId(neighbor)) : null;
    focusForLastInput(candidate && panel.contains(candidate) ? candidate : panel, {preventScroll: true});
  };
}
function setDraft(value: string) {
  draft.value = value;
  props.onComposerDraftChange?.(value, context.value);
}
watch(() => props.composerAnchor, (_, previous) => {
  props.onComposerDraftChange?.('', previous ? {kind: 'comment', anchor: previous} : {kind: 'comment'});
  if (draft.value) props.onComposerDraftChange?.(draft.value, context.value);
});
function reveal(id: string | null | undefined) {
  if (!id) return;
  const thread = Array.from(el.value?.querySelectorAll<HTMLElement>('[data-comment-id]') ?? [])
    .find(node => node.dataset.commentId === id);
  thread?.scrollIntoView({block: 'nearest'});
}
watch(() => props.selectedThreadId, reveal, {flush: 'post'});
function announceLoadError(message: string | null) {
  if (message != null) announce(message, 'assertive');
}
watch(loadErrorAnnouncement, announceLoadError, {flush: 'post'});
onMounted(() => {
  reveal(props.selectedThreadId);
  announceLoadError(loadErrorAnnouncement.value);
});

async function submit(value: string) {
  const submitted = value.trim();
  if (!props.onSubmit || !submitted || isPanelSubmitting.value) return;
  posting.value = true;
  postError.value = undefined;
  const current = context.value;
  try {
    await props.onSubmit(submitted);
    if (draft.value.trim() === submitted) {
      draft.value = '';
      props.onComposerDraftChange?.('', current);
    }
  } catch {
    draft.value = submitted;
    props.onComposerDraftChange?.(submitted, current);
    postError.value = t('@astryx.comments.postFailed');
  }
  finally { posting.value = false; }
}
async function loadOlder() {
  if (!props.onLoadOlder || loadingOlder.value || props.isLoadingOlder) return;
  const panel = el.value;
  const doc = panel?.ownerDocument;
  const active = doc?.activeElement;
  const shouldRestore = active != null &&
    (active === loadOlderButton.value?.el || active === olderRetryButton.value?.el);
  loadingOlder.value = true;
  const node = isPane.value ? pane.value?.el : viewport.value;
  const height = node?.scrollHeight ?? 0;
  let succeeded = false;
  try {
    await props.onLoadOlder();
    olderError.value = undefined;
    succeeded = true;
  } catch {
    olderError.value = t('@astryx.comments.olderFailed');
    olderFailureCount.value += 1;
  } finally {
    loadingOlder.value = false;
  }
  await nextTick();
  if (succeeded && node?.isConnected) node.scrollTop += node.scrollHeight - height;
  if (shouldRestore && panel?.isConnected &&
      (doc?.activeElement == null || doc.activeElement === doc.body || doc.activeElement === active)) {
    const replacement = succeeded ? loadOlderButton.value?.el : olderRetryButton.value?.el;
    (replacement ?? panel).focus({preventScroll: true});
  }
}
const Composer = () => h(CommentComposer, {
  context: context.value, anchor: props.composerAnchor, onAnchorDismiss: props.onComposerAnchorDismiss,
  value: draft.value, onChange: setDraft, onSubmit: submit, placeholder: props.composerPlaceholder,
  error: props.composerError ?? postError.value, onRetry: () => void submit(draft.value),
  isSubmitting: isPanelSubmitting.value, highlightColor: props.highlightColor,
  triggers: props.composerTriggers, agentCommands: props.agentCommands, hasEmojiPicker: props.hasEmojiPicker,
  controls: props.composerControls, renderComposer: props.renderComposer,
  focusKey: anchorFocusKey.value,
  onActionPendingChange: reportUploadPending,
  onUploadImages: props.onUploadImages ? files => props.onUploadImages?.(files, context.value) ?? [] : undefined,
});
const Empty = () => props.emptyState === undefined ? h(EmptyState, {
  title: t('@astryx.comments.emptyTitle'),
  description: t(canCompose.value ? '@astryx.comments.emptyDescription' : '@astryx.comments.emptyReadOnlyDescription'),
  isCompact: true,
}) : props.emptyState;
const TimelineEvent = defineComponent({
  props: {event: {type: Object as import('vue').PropType<CommentActivityEvent>, required: true}},
  setup(item) {
    return () => props.renderEvent?.(item.event) ?? h('div', {
      id: eventAnchorId(item.event.id), class: 'astryx-comments__event',
    }, [
      commentIcon('event'),
      h('div', [
        h('strong', item.event.label),
        item.event.description ? h('div', item.event.description) : null,
        h(item.event.href ? 'a' : 'time', {href: item.event.href}, new Date(timelineTime(item.event.createdAt)).toLocaleString()),
      ]),
    ]);
  },
});
defineExpose({el});
</script>

<template>
  <section ref="el" tabindex="-1" v-bind="themeProps('comments', {layout, density, container: container ?? 'section'})" :class="[className, {
    'astryx-comments--embedded': layout === 'embedded', 'astryx-comments--card': container === 'card', 'astryx-comments--compact': density === 'compact',
  }]" :style="[xstyle, style]" :aria-label="header" :aria-busy="isLoading || undefined">
    <Banner v-if="loadError != null" status="error" container="section" :title="loadErrorTitle" :description="loadError">
      <template v-if="onRetryLoad" #end-content>
        <Button :label="t('@astryx.comments.retry')" size="sm" variant="ghost" :click-action="onRetryLoad" />
      </template>
    </Banner>
    <div v-if="showComposer && composerPosition === 'top'" class="astryx-comments__dock">
      <CommentLoading v-if="isLoading" kind="composer" :action-count="composerActionCount" /><Composer v-else />
    </div>
    <component :is="isPane ? ChatLayout : EmbeddedTimeline" :ref="isPane ? 'pane' : undefined"
      :density="density" class="astryx-comments__pane">
      <component v-if="!isPane || hasPaneLog" :is="hasPaneLog ? ChatMessageList : EmbeddedTimeline"
        v-bind="hasPaneLog
          ? {align: 'top', density, gap: 0, isStreaming: isLoading, 'aria-label': timelineLabel} : {}">
        <div ref="viewport" class="astryx-comments__timeline">
          <div v-if="!isLoading && hasOlderComments" class="astryx-comments__older">
            <Banner v-if="olderError" :key="olderFailureCount" status="error" container="section"
              role="alert" :title="olderError" data-comments-older-error="banner">
              <template #end-content>
                <Button ref="olderRetryButton" :label="t('@astryx.comments.retry')" size="sm"
                  variant="ghost" :is-loading="isLoadingOlder || loadingOlder" :on-click="loadOlder" />
              </template>
            </Banner>
            <Button v-else ref="loadOlderButton" :label="t('@astryx.comments.loadOlder')" size="sm"
              variant="ghost" :is-loading="isLoadingOlder || loadingOlder" :is-disabled="!onLoadOlder" :on-click="loadOlder" />
          </div>
          <CommentLoading v-if="isLoading" kind="threads" :container="container" />
          <div v-else-if="!isPane && !timeline.length && !hasOlderComments && loadError == null && emptyState !== null && emptyState !== false"
            class="astryx-comments__empty"><Empty /></div>
          <template v-else>
            <template v-for="(entry, index) in timeline" :key="`${entry.kind}-${entry.id}`">
              <TimelineEvent v-if="entry.kind === 'event'" :event="entry.event" />
              <CommentThread v-else v-bind="shared" :comment="entry.comment" :dividers="dividersAt(index)" :is-selected="selected === entry.id"
                :is-panel-uploading="pendingUploads > 0" :on-reply-pending-change="reportReplyPending" :on-upload-pending-change="reportUploadPending"
                :on-selected-change="open => select(open ? entry.id : null)" :prepare-thread-delete-focus="prepareThreadDeleteFocus" />
            </template>
          </template>
        </div>
      </component>
      <template v-if="isPane && loadError == null && (emptyState === undefined || emptyState)" #empty-state>
        <Empty />
      </template>
      <template #composer>
        <div v-if="isPane && showComposer && composerPosition === 'bottom'" class="astryx-comments__pane-dock">
          <CommentLoading v-if="isLoading" kind="composer" :action-count="composerActionCount" /><Composer v-else />
        </div>
      </template>
    </component>
    <div v-if="!isPane && showComposer && composerPosition === 'bottom'" class="astryx-comments__dock">
      <CommentLoading v-if="isLoading" kind="composer" :action-count="composerActionCount" /><Composer v-else />
    </div>
  </section>
</template>

<style>
@layer astryx-base {
  .astryx-comments { display:flex; flex-direction:column; flex:1; width:100%; min-width:0; min-height:0; height:100%; overflow:hidden; --comments-list-inset:var(--spacing-4); }
  .astryx-comments--embedded { height:auto; overflow:visible; }
  .astryx-comments--compact { --comments-list-inset:var(--spacing-3); }
  .astryx-comments__pane { flex:1; min-height:0; }
  .astryx-comments__timeline { display:flex; flex-direction:column; flex:1; min-height:0; gap:var(--spacing-4); }
  .astryx-comments__pane-dock { width:100%; padding-block:var(--spacing-3); }
  .astryx-comments--compact .astryx-comments__timeline { gap:var(--spacing-2); }
  .astryx-comments--card .astryx-comments__timeline { gap:0; }
  .astryx-comments--embedded .astryx-comments__timeline { overflow:visible; padding:0; }
  .astryx-comments--card:not(.astryx-comments--embedded) .astryx-comment-thread {
    margin-inline:calc(-1 * var(--comments-list-inset)); padding-inline:var(--comments-list-inset);
  }
  .astryx-comments__dock { flex-shrink:0; padding-inline:var(--comments-list-inset); padding-block:var(--spacing-3); }
  .astryx-comments--embedded .astryx-comments__dock { padding-inline:0; }
  .astryx-comments__event { display:flex; gap:var(--spacing-2); align-items:start; color:var(--color-text-secondary); }
  .astryx-comments__empty { padding:var(--spacing-6); text-align:center; }
}
</style>
