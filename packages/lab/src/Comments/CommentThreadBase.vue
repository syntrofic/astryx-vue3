<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, nextTick, onScopeDispose, provide, ref, shallowRef, useId, useTemplateRef, watch, type FunctionalComponent} from 'vue';
import CommentAvatarFrame from './CommentAvatarFrame.vue';
import {Button} from '@syntrofic/core/Button';
import {useAnnounce, useContainerReveal} from '@syntrofic/core/composables';
import {LayerDepthProvider, useLayerDismissal} from '@syntrofic/core/Layer';
import {useTranslator} from '@syntrofic/core/i18n';
import {useTheme} from '@syntrofic/core/theme';
import {mergeProps, themeProps} from '@syntrofic/core/utils';
import {focusForLastInput} from '@syntrofic/core/internal/touch';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {ChatTypingIndicator} from '../ChatTypingIndicator';
import CommentComposer from './CommentComposerBase.vue';
import CommentRow from './CommentRow.vue';
import {commentAnchorId, replyComposerId} from './utils';
import {threadLayerClass} from './threadLayer';
import type {CommentComposerContext, CommentData, CommentThreadProps} from './types';

const props = withDefaults(defineProps<CommentThreadProps & {
  prepareThreadDeleteFocus?: (id: string) => () => void;
  isPanelUploading?: boolean;
  onReplyPendingChange?: (pending: boolean) => void;
  onUploadPendingChange?: (pending: boolean) => void;
  dividers?: readonly ('top' | 'bottom')[];
}>(), {isSelected: undefined, hasEmojiPicker: true});
const t = useTranslator();
const announce = useAnnounce();
const theme = useTheme();
const {getContainerProps} = useContainerReveal();
const el = useTemplateRef<HTMLElement>('el');
const layerClass = `comment-thread-layer-${useId()}`;
const threadLabelId = computed(() => `${commentAnchorId(props.comment.id)}-thread-label`);
const threadLabelledBy = computed(() => `${threadLabelId.value} ${commentAnchorId(props.comment.id)}-time`);
provide(threadLayerClass, layerClass);
type ComposerHandle = {focus: () => void; getEditableElement: () => HTMLElement | null | undefined};
const composer = shallowRef<ComposerHandle | null>(null);
const setComposer = (node: unknown) => { composer.value = node as ComposerHandle | null; };
const selectButton = useTemplateRef<InstanceType<typeof Button>>('selectButton');
const localOpen = ref(false);
const isOpen = computed(() => (props.isSelected as boolean | undefined) ?? localOpen.value);
const unreadReveal = computed(() => !isOpen.value && props.comment.replies?.some(reply => reply.isUnread));
const draft = ref('');
const initialDraft = ref('');
const context = ref<CommentComposerContext>();
const error = ref<string>();
const submitting = ref(false);
const uploading = ref(false);
const warned = ref(false);
const focusRequest = ref(0);
let focusSerial = 0;
const ThreadContent: FunctionalComponent = (_props, {slots}) => slots.default?.();
const editable = computed(() => props.mode !== 'read-only' && props.onSubmit != null);
const rowActionsBusy = computed(() => submitting.value || uploading.value || props.isSubmitting || props.isPanelUploading);
const hasReplies = computed(() => !!props.comment.replies?.length);
const repliesVisible = computed(() => isOpen.value || unreadReveal.value);
const showDisclosure = computed(() => !unreadReveal.value && !edit.value && hasReplies.value);
const edit = computed(() => context.value?.kind === 'edit' ? context.value.commentId : undefined);
const repliedTo = computed(() => {
  if (context.value?.kind !== 'reply') return props.comment.author.name;
  const id = context.value.repliedToCommentId;
  return props.comment.replies?.find(reply => reply.id === id)?.author.name ?? props.comment.author.name;
});
const typing = computed(() => Array.from(new Map((props.comment.typingUsers ?? [])
  .filter(person => person.id !== props.currentUser?.id).map(person => [person.id, person])).values()));
const focusKey = computed(() => focusRequest.value ? `composer-${focusRequest.value}` : undefined);

function select(open: boolean) {
  localOpen.value = open;
  props.onSelectedChange?.(open);
}
function setDraft(value: string) {
  draft.value = value;
  warned.value = false;
  if (context.value) props.onComposerDraftChange?.(value, context.value);
}
function closeDraft(restore = false) {
  if (context.value) props.onComposerDraftChange?.('', context.value);
  draft.value = '';
  initialDraft.value = '';
  context.value = undefined;
  focusRequest.value = 0;
  error.value = undefined;
  warned.value = false;
  if (restore) void nextTick(() => {
    const node = selectButton.value?.el;
    if (node?.nodeType === 1) focusForLastInput(node as HTMLElement, {preventScroll: true});
  });
}
function start(next: CommentComposerContext, value = '', focus = true) {
  if (rowActionsBusy.value) return;
  closeDraft();
  context.value = next;
  initialDraft.value = value;
  setDraft(value);
  focusRequest.value = focus ? ++focusSerial : 0;
  select(true);
}
function reply(comment: CommentData, focus = true) {
  start({kind: 'reply', parentCommentId: props.comment.id, repliedToCommentId: comment.id},
    comment.id === props.comment.id ? '' : props.getReplyMention?.(comment.author) ?? '', focus);
}
function toggleThread(source: 'pointer' | 'keyboard') {
  if (edit.value || rowActionsBusy.value) return;
  if (isOpen.value) select(false);
  else if (editable.value && (props.comment.status ?? 'sent') === 'sent' && !props.comment.progress && props.comment.canReply !== false) {
    reply(props.comment, source === 'pointer');
  } else select(true);
}
function onThreadClick(event: MouseEvent) {
  const target = event.target as Element | null;
  if (!target?.closest || target.closest('button, a, [contenteditable], input')) return;
  const layer = target.closest('[data-astryx-layer-root]');
  if (layer && el.value?.contains(layer)) return;
  toggleThread(event.detail ? 'pointer' : 'keyboard');
}
function prepareDeleteFocus(id: string) {
  const section = el.value;
  const parentId = props.comment.id;
  if (id === parentId && props.prepareThreadDeleteFocus) return props.prepareThreadDeleteFocus(id);
  return () => {
    if (!section?.isConnected) return;
    const article = id === parentId ? null : section.ownerDocument.getElementById(commentAnchorId(parentId));
    focusForLastInput(article && section.contains(article) ? article : section, {preventScroll: true});
  };
}
async function submit(value: string) {
  const target = context.value;
  const submitted = value.trim();
  if (!target || target.kind === 'comment' || !submitted ||
      props.isSubmitting || submitting.value || uploading.value) return;
  const isReply = target.kind === 'reply';
  const commentId = isReply ? target.parentCommentId : target.commentId;
  const submitReply = props.onSubmit;
  const saveEdit = props.onSaveEdit;
  if (isReply ? !submitReply : !saveEdit) return;
  submitting.value = true;
  error.value = undefined;
  const reportReplyPending = isReply ? props.onReplyPendingChange : undefined;
  reportReplyPending?.(true);
  try {
    if (isReply) await submitReply?.(submitted, commentId);
    else await saveEdit?.(commentId, submitted);
    if (context.value !== target) return;
    const section = el.value;
    const doc = section?.ownerDocument;
    const active = doc?.activeElement;
    const region = doc?.getElementById(isReply ? replyComposerId(commentId) : commentAnchorId(commentId));
    const restore = active == null || active === doc?.body || region?.contains(active);
    closeDraft();
    if (restore && section && doc) void nextTick(() => {
      if (!section.isConnected) return;
      const focused = doc.activeElement;
      if (focused != null && focused !== doc.body && !region?.contains(focused)) return;
      const article = doc.getElementById(commentAnchorId(commentId));
      const row = section.contains(article) ? article : null;
      const replyButton = isReply
        ? row?.querySelector<HTMLElement>('[data-comment-actions-list] [data-comment-action="reply"]')
        : null;
      const destination = replyButton ?? row?.querySelector<HTMLElement>('[data-comment-more-menu] button')
        ?? row ?? section;
      focusForLastInput(destination, {preventScroll: true});
    });
  } catch {
    if (context.value === target) {
      setDraft(submitted);
      error.value = t(isReply ? '@astryx.comments.replyFailed' : '@astryx.comments.editFailed');
    }
  } finally {
    submitting.value = false;
    reportReplyPending?.(false);
  }
}
const composerProps = computed(() => ({
  context: context.value, value: draft.value, onChange: setDraft, onSubmit: submit,
  placeholder: edit.value ? t('@astryx.comments.editPlaceholder') :
    props.composerPlaceholder ?? t('@astryx.comments.replyPlaceholder', {name: repliedTo.value}),
  contextLabel: edit.value ? t('@astryx.comments.editingContext') :
    context.value?.kind === 'reply' ? t('@astryx.comments.replyingContext', {name: repliedTo.value}) : undefined,
  isSubmitting: submitting.value || props.isSubmitting, error: error.value,
  onRetry: () => void submit(draft.value), onCancel: () => closeDraft(true),
  highlightColor: props.highlightColor, hasEmojiPicker: props.hasEmojiPicker, triggers: props.composerTriggers,
  agentCommands: props.agentCommands, renderComposer: props.renderComposer, focusKey: focusKey.value,
  onActionPendingChange: (busy: boolean) => {
    if (uploading.value === busy) return;
    uploading.value = busy;
    props.onUploadPendingChange?.(busy);
  },
  onUploadImages: props.onUploadImages && context.value
    ? (files: readonly File[]) => context.value ? props.onUploadImages?.(files, context.value) ?? [] : [] : undefined,
}));
const hasUnsavedDraft = computed(() => {
  const value = draft.value.trim();
  return context.value != null && value !== initialDraft.value.trim() &&
    (context.value.kind === 'edit' || value !== '');
});
const wouldGuard = () => submitting.value || uploading.value || (!warned.value && hasUnsavedDraft.value);
let shake: Animation | undefined;
onScopeDispose(() => shake?.cancel());

function shakeThread() {
  const root = el.value;
  shake?.cancel();
  shake = undefined;
  const view = root?.ownerDocument.defaultView;
  if (!root || typeof root.animate !== 'function' ||
    view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const token = theme.tokens['--duration-medium']?.trim();
  const value = Number.parseFloat(token ?? '');
  const duration = Number.isFinite(value) && token?.endsWith('ms') ? value
    : Number.isFinite(value) && token?.endsWith('s') ? value * 1000 : 410;
  if (duration <= 0) return;
  const distance = theme.tokens['--spacing-1'] ?? '4px';
  const frames = [0, -1, 1, -0.5, 0.5, 0].map(factor => ({
    transform: `translateX(calc(${distance} * ${factor}))`,
  }));
  try {
    const animation = root.animate(frames, {duration, easing: 'ease-in-out', composite: 'add'});
    shake = animation;
    const clearShake = () => {
      if (shake === animation) shake = undefined;
    };
    animation.addEventListener('finish', clearShake, {once: true});
    animation.addEventListener('cancel', clearShake, {once: true});
  } catch {
    // Focus and the status announcement are still available without WAAPI.
  }
}
function focusDraft() {
  const node = composer.value?.getEditableElement();
  if (!node) {
    el.value?.focus();
    return;
  }
  const doc = node?.ownerDocument;
  const selection = doc?.getSelection();
  const current = selection?.rangeCount ? selection.getRangeAt(0) : null;
  const existing = current && node?.contains(current.commonAncestorContainer) ? current.cloneRange() : null;
  composer.value?.focus();
  if (!node || !doc || !selection || !node.isContentEditable) return;
  const range = existing ?? doc.createRange();
  if (!existing) { range.selectNodeContents(node); range.collapse(false); }
  selection.removeAllRanges();
  selection.addRange(range);
}
function dismiss(): boolean {
  if (submitting.value || uploading.value) return true;
  if (wouldGuard()) {
    warned.value = true;
    shakeThread();
    focusDraft();
    announce(t('@astryx.comments.unsavedDraft'), 'polite');
    return true;
  }
  props.onDismiss?.();
  return false;
}
const {shouldDismissOnCloseRequest} = useLayerDismissal({
  isActive: () => props.onDismiss != null && el.value != null,
  getContainer: () => el.value,
  onDismiss: dismiss,
});
watch([el, () => props.onDismiss != null], ([node, enabled], _, cleanup) => {
  if (!node || !enabled) return;
  const doc = node.ownerDocument;
  const isOwnedLayerPress = (event: PointerEvent) => event.composedPath().some(target =>
    (target as Element).classList?.contains(layerClass) === true);
  const rearmLayerPress = (event: PointerEvent) => {
    if (isOwnedLayerPress(event)) warned.value = false;
  };
  let pending: {id: number; trigger: Element | undefined} | undefined;
  let releaseClaim: (() => void) | undefined;
  function claimNext(type: 'mousedown' | 'click', owns: (target: EventTarget | null) => boolean) {
    releaseClaim?.();
    const clear = () => {
      releaseClaim = undefined;
      doc.removeEventListener(type, claim, true);
      doc.removeEventListener('pointerdown', clear, true);
      doc.removeEventListener('keydown', clear, true);
    };
    const claim = (event: Event) => {
      clear();
      if (owns(event.target)) { event.preventDefault(); event.stopPropagation(); }
    };
    releaseClaim = clear;
    doc.addEventListener(type, claim, true);
    doc.addEventListener('pointerdown', clear, true);
    doc.addEventListener('keydown', clear, true);
  }
  const down = (event: PointerEvent) => {
    pending = undefined;
    const target = event.composedPath()[0] as Node;
    const host = node.parentElement?.closest<HTMLElement>('[popover], dialog');
    if (!event.isPrimary || event.button !== 0 || event.defaultPrevented ||
      node.contains(target) || host?.contains(target) || isOwnedLayerPress(event) || !shouldDismissOnCloseRequest()) return;
    const trigger = host?.id ? Array.from(doc.querySelectorAll('[aria-controls]')).find(candidate =>
      candidate.getAttribute('aria-controls')?.split(/\s+/).includes(host.id) && candidate.contains(target)) : undefined;
    pending = {id: event.pointerId, trigger};
    if (wouldGuard()) claimNext('mousedown', () => true);
  };
  const up = (event: PointerEvent) => {
    if (pending?.id !== event.pointerId) return;
    const {trigger} = pending;
    pending = undefined;
    if (dismiss()) claimNext('click', () => true);
    else if (trigger) claimNext('click', target => !!target && trigger.contains(target as Node));
  };
  const cancel = (event: PointerEvent) => {
    if (pending?.id === event.pointerId) pending = undefined;
  };
  doc.addEventListener('pointerdown', rearmLayerPress, true);
  doc.addEventListener('pointerdown', down);
  doc.addEventListener('pointerup', up, true);
  doc.addEventListener('pointercancel', cancel, true);
  cleanup(() => {
    doc.removeEventListener('pointerdown', rearmLayerPress, true);
    doc.removeEventListener('pointerdown', down);
    doc.removeEventListener('pointerup', up, true);
    doc.removeEventListener('pointercancel', cancel, true);
    // A close triggered by the pointer's release must still suppress a matching
    // click on the anchor after Vue removes the thread.
    if (releaseClaim) doc.defaultView?.setTimeout(releaseClaim, 0);
  });
}, {flush: 'post'});
watch(isOpen, open => {
  if (!open && context.value && !submitting.value) closeDraft();
});
defineExpose({el});
</script>

<template>
  <section ref="el" tabindex="-1" v-bind="mergeProps(themeProps('comment-thread', {container: container ?? 'section'}), {...getContainerProps()})" :class="[className, {
    'astryx-comment-thread--card': container !== 'card',
    'astryx-comment-thread--top-rule': container === 'card' && dividers?.includes('top'),
    'astryx-comment-thread--bottom-rule': container === 'card' && dividers?.includes('bottom'),
    'astryx-comment-thread--highlight': isOpen || comment.isHighlighted,
  }]" :style="[xstyle, style]" :aria-labelledby="threadLabelledBy"
    :data-comment-id="comment.id" :data-comment-selected="isOpen || undefined"
    @pointerdown.capture="warned = false" @keydown.enter.self.prevent="toggleThread('keyboard')"
    @keydown.space.self.prevent="toggleThread('keyboard')" @click="onThreadClick">
    <VisuallyHidden :id="threadLabelId">{{ t('@astryx.comments.threadLabel', {name: comment.author.name}) }}</VisuallyHidden>
    <component :is="onDismiss ? LayerDepthProvider : ThreadContent">
      <div class="astryx-comment-thread__rows">
        <div v-if="hasReplies && !repliesVisible" class="astryx-comment-thread__rail"
          data-thread-rail-segment="collapsed" aria-hidden="true" />
        <div class="astryx-comment-thread__row">
          <div v-if="hasReplies && repliesVisible" class="astryx-comment-thread__rail"
            :data-thread-rail-segment="showDisclosure ? 'avatar-row' : 'avatar-avatar'" aria-hidden="true" />
          <CommentRow :comment="comment" :host="props" is-root :is-open="isOpen"
            :is-editing="edit === comment.id" :are-actions-busy="rowActionsBusy"
            :prepare-delete-focus="prepareDeleteFocus" :onReply="editable ? () => reply(comment) : undefined"
            :onEdit="onSaveEdit ? () => start({kind: 'edit', commentId: comment.id}, comment.body) : undefined">
            <template v-if="edit === comment.id" #default><CommentComposer :ref="setComposer" v-bind="composerProps" /></template>
          </CommentRow>
        </div>
        <div v-if="hasReplies" :id="`${replyComposerId(comment.id)}-region`" class="astryx-comment-thread__replies"
          :data-unread-replies-revealed="unreadReveal || undefined">
          <div v-if="showDisclosure" class="astryx-comment-thread__disclosure">
            <div v-if="repliesVisible" class="astryx-comment-thread__rail" data-thread-rail-segment="row-avatar" aria-hidden="true" />
            <Button ref="selectButton" size="sm" variant="ghost" :aria-expanded="repliesVisible"
              :is-disabled="rowActionsBusy" data-reply-disclosure="true"
              :aria-controls="`${replyComposerId(comment.id)}-entries`"
              :label="isOpen ? t('@astryx.comments.hideReplies') : t('@astryx.comments.viewReplies', {count: comment.replies?.length ?? 0})"
              :onClick="event => toggleThread(event.detail ? 'pointer' : 'keyboard')" />
          </div>
          <div v-show="repliesVisible" :id="`${replyComposerId(comment.id)}-entries`" class="astryx-comment-thread__replies">
            <template v-if="repliesVisible">
              <div v-for="(entry, index) in comment.replies" :key="entry.id" class="astryx-comment-thread__row">
                <div v-if="index < (comment.replies?.length ?? 0) - 1" class="astryx-comment-thread__rail"
                  data-thread-rail-segment="avatar-avatar" aria-hidden="true" />
                <CommentRow :comment="entry" :host="props" :is-open="isOpen" :is-editing="edit === entry.id"
                  :is-parent-resolved="comment.isResolved" :are-actions-busy="rowActionsBusy"
                  :prepare-delete-focus="prepareDeleteFocus" :onReply="editable ? () => reply(entry) : undefined"
                  :onEdit="onSaveEdit ? () => start({kind: 'edit', commentId: entry.id}, entry.body) : undefined">
                  <template v-if="edit === entry.id" #default><CommentComposer :ref="setComposer" v-bind="composerProps" /></template>
                </CommentRow>
              </div>
            </template>
          </div>
        </div>
        <ChatTypingIndicator v-if="isOpen && typing.length" data-thread-typing-indicator="true" :names="typing.map(person => person.name)" />
      </div>
      <div v-if="isOpen && context?.kind === 'reply'" :id="replyComposerId(comment.id)" data-reply-composer="true"
        class="astryx-comment-thread__reply-composer">
        <CommentAvatarFrame :user="currentUser" />
        <CommentComposer :ref="setComposer" v-bind="composerProps" />
      </div>
    </component>
  </section>
</template>

<style>
@layer astryx-base {
  .astryx-comment-thread { --comment-avatar-size:calc(var(--spacing-6) + var(--spacing-1)); display: flex; flex-direction: column; align-items: stretch; min-width: 0;
    gap: var(--spacing-4); padding: var(--spacing-3);
    container-type: inline-size; }
  .astryx-comment-thread--card { border: 1px solid var(--color-border); border-radius: var(--radius-container); }
  .astryx-comment-thread--top-rule { border-block-start:1px solid var(--color-border); }
  .astryx-comment-thread--bottom-rule { border-block-end:1px solid var(--color-border); }
  .astryx-comment-thread--highlight { background: var(--color-background-muted); }
  .astryx-comment-thread__rows, .astryx-comment-thread__replies {
    position:relative; display:flex; flex-direction:column; min-width:0; gap:var(--spacing-2);
  }
  .astryx-comment-thread__rows { isolation:isolate; }
  .astryx-comment-thread__row, .astryx-comment-thread__disclosure { position:relative; }
  .astryx-comment-thread__disclosure { padding-inline-start:calc(var(--comment-avatar-size) + var(--spacing-2)); }
  .astryx-comment-thread__rail {
    position:absolute; inset-inline-start:calc(var(--spacing-3) + var(--border-width));
    inset-block-start:calc(var(--comment-avatar-size) + var(--spacing-1)); inset-block-end:calc(-1 * var(--spacing-2));
    width:var(--spacing-0-5); background:var(--color-border-emphasized); pointer-events:none;
  }
  .astryx-comment-thread__rail[data-thread-rail-segment='row-avatar'] { inset-block-start:0; }
  .astryx-comment-thread__rail:is([data-thread-rail-segment='row-avatar'], [data-thread-rail-segment='avatar-avatar']) {
    inset-block-end:calc(var(--spacing-1) - var(--spacing-2));
  }
  .astryx-comment-thread__rail[data-thread-rail-segment='collapsed'] {
    z-index:-1; inset-block-end:0; background:linear-gradient(to bottom, var(--color-border-emphasized), transparent);
  }
  .astryx-comment-thread__reply-composer { display:grid; grid-template-columns:var(--comment-avatar-size) minmax(0,1fr); gap:var(--spacing-2); }
  .astryx-comment-thread__typing { color: var(--color-text-secondary); font-size: var(--text-supporting-size); }
}
</style>
