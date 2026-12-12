<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, inject, nextTick, onBeforeUnmount, ref, useTemplateRef, watch} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {Banner} from '@syntrofic/core/Banner';
import {ChatMessageMetadata} from '@syntrofic/core/Chat';
import CommentAvatarFrame from './CommentAvatarFrame.vue';
import {Badge} from '@syntrofic/core/Badge';
import {DropdownMenu, type DropdownMenuOption} from '@syntrofic/core/DropdownMenu';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {useAnnounce, useClipboardCopy, useContainerReveal} from '@syntrofic/core/composables';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {Text} from '@syntrofic/core/Text';
import {ToggleButton} from '@syntrofic/core/ToggleButton';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {isFocusDetached} from '@syntrofic/core/utils';
import CommentMarkdown from './CommentMarkdown.vue';
import CommentProgress from './CommentProgress.vue';
import {OverflowList, type OverflowItem} from '@syntrofic/core/OverflowList';
import {Popover} from '@syntrofic/core/Popover';
import {useLocale, useTranslator} from '@syntrofic/core/i18n';
import {focusForLastInput} from '@syntrofic/core/internal/touch';
import CommentHistoryDialog from './CommentHistoryDialog.vue';
import {commentIcon} from './icons';
import {reactionDescription} from './i18n';
import {threadLayerClass} from './threadLayer';
import {commentAnchorId, timelineTime} from './utils';
import {DEFAULT_COMMENT_REACTIONS, type CommentData, type CommentReaction, type CommentThreadData, type CommentThreadSharedProps, type CommentVersion} from './types';

const layerClass = inject(threadLayerClass, undefined);
const props = defineProps<{
  comment: CommentData; host: CommentThreadSharedProps; isOpen?: boolean; isRoot?: boolean; isEditing?: boolean; isParentResolved?: boolean; areActionsBusy?: boolean;
  onReply?: () => void; onEdit?: () => void;
  prepareDeleteFocus?: (id: string) => () => void;
}>();
const t = useTranslator();
const locale = useLocale();
const reactionListFormat = computed(() => new Intl.ListFormat(locale.value, {type: 'conjunction'}));
const {getContentRevealProps} = useContainerReveal();
const thread = computed(() => props.isRoot ? props.comment as CommentThreadData : undefined);
const readOnly = computed(() => props.host.mode === 'read-only');
const owned = computed(() => props.host.currentUser?.id === props.comment.author.id);
const isReady = computed(() => (props.comment.status ?? 'sent') === 'sent');
const canMutate = computed(() => !readOnly.value && isReady.value && !props.comment.progress);
const interactive = computed(() => !readOnly.value && props.host.mode !== 'non-editable');
const reactable = computed(() => canMutate.value && props.comment.canReact !== false && props.host.onReact != null);
const options = computed(() => props.host.reactionOptions ?? DEFAULT_COMMENT_REACTIONS);
const status = ref('');
const deleting = ref(false);
const deleteError = ref<string>();
const deleteFailures = ref(0);
const AnnounceDeleteFailure = defineComponent({
  setup() {
    const announce = useAnnounce();
    watch(deleteFailures, () => {
      if (deleteError.value) announce(deleteError.value, 'assertive');
    }, {flush: 'post'});
    return () => null;
  },
});
const busy = ref(false);
const actionsBusy = computed(() => busy.value || props.areActionsBusy || props.host.isSubmitting);
const menuOpen = ref(false);
const pickerOpen = ref(false);
const actionsCluster = useTemplateRef<HTMLElement>('actionsCluster');
const overflowed = ref<ReadonlySet<string>>(new Set());
const deleteFailureStored = ref(false);
const linkTooltipOpen = ref(false);
const {copy, isCopied, isFailed} = useClipboardCopy({announceFailure: () => t('@astryx.comments.linkCopyFailed')});
const linkLabel = computed(() => t(isFailed.value ? '@astryx.comments.linkCopyFailed'
  : isCopied.value ? '@astryx.comments.linkCopied' : '@astryx.comments.copyLink'));
const hasUnreadBadgeFaded = ref(false);
const versions = ref<readonly CommentVersion[]>([]);
const historyOpen = ref(false);
const historyBusy = ref(false);
const historyError = ref<string>();
const historyTrigger = useTemplateRef<InstanceType<typeof Link>>('historyTrigger');
let historyRequest = 0;

watch(() => props.comment.isUnread === true, unread => {
  if (unread) hasUnreadBadgeFaded.value = false;
});
onBeforeUnmount(() => { historyRequest += 1; });

const authorId = computed(() => `${commentAnchorId(props.comment.id)}-author`);
const timeId = computed(() => `${commentAnchorId(props.comment.id)}-time`);
const defaultAnchor = () => thread.value?.anchor ? h('blockquote', {
  class: 'astryx-comment-row__quote', style: {borderInlineStartColor: `var(--color-border-${props.host.highlightColor ?? 'yellow'})`},
}, [thread.value.anchor.quote, thread.value.anchor.status === 'orphaned' ? h(Badge, {label: t('@astryx.comments.outdated')}) : null]) : null;
const Custom = defineComponent({
  props: {kind: String},
  setup(p) { return () => {
    if (p.kind === 'anchor' && thread.value) return props.host.renderAnchor
      ? props.host.renderAnchor(thread.value, defaultAnchor()) : defaultAnchor();
    if (p.kind === 'body') return props.host.renderBody?.(props.comment);
    return props.host.renderAdditionalActions?.(props.comment);
  }; },
});
const ResolvedLabel = () => {
  const label = h(Text, {type: 'body', color: 'secondary',
    className: 'astryx-comment-row__resolved-label', 'data-comment-resolved-label': 'true'},
  () => t('@astryx.comments.resolved'));
  const resolvedBy = thread.value?.resolvedBy;
  return resolvedBy
    ? h(Tooltip, {content: t('@astryx.comments.resolvedBy', {name: resolvedBy.name})}, () => label)
    : label;
};
function link() {
  const view = root.value?.ownerDocument.defaultView;
  if (!view) return '';
  const url = new URL(view.location.href);
  url.hash = commentAnchorId(props.comment.id);
  return url.href;
}
const root = ref<HTMLElement | null>(null);
const announceDelivery = useAnnounce();
const deliveryTitle = computed(() => props.comment.errorMessage ?? t('@astryx.comments.sendFailed'));
const deliveryDescription = computed(() => deleteFailureStored.value ? undefined : status.value || undefined);
const deliveryMessage = computed(() => {
  if (props.comment.status !== 'error' || busy.value) return '';
  const title = deliveryTitle.value;
  const description = deliveryDescription.value;
  return description ? t('@astryx.comments.errorAnnouncement', {title, description}) : title;
});
let announcedDelivery = '';
watch([root, deliveryMessage], ([element, message]) => {
  if (!element || announcedDelivery === message) return;
  announcedDelivery = message;
  if (message && !element.parentElement?.closest('[role="log"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]')) {
    announceDelivery(message, 'assertive');
  }
}, {flush: 'post'});
async function run(action: () => void | Promise<void>, failure: string) {
  if (busy.value) return false;
  busy.value = true;
  status.value = '';
  deleteFailureStored.value = false;
  try { await action(); return true; }
  catch { status.value = failure; return false; }
  finally { busy.value = false; }
}
function retryDelivery() {
  const retry = props.host.onRetryComment;
  if (!retry || actionsBusy.value) return;
  root.value?.focus();
  void run(() => retry(props.comment.id), t('@astryx.comments.retryFailed'));
}
function react(option: typeof options.value[number], includeOption = true) {
  if (reactable.value && !actionsBusy.value) void run(() => props.host.onReact?.(props.comment.id, option.key, includeOption ? option : undefined), t('@astryx.comments.reactionFailed'));
}
function reactionCountLabel(reaction: CommentReaction) {
  return t('@astryx.comments.reactionCount', {reaction: reactionDescription(t, reaction), count: reaction.count});
}
function reactionDetails(reaction: CommentReaction) {
  const names = (reaction.actors ?? []).map(actor => actor.name);
  const others = reaction.count - names.length;
  const people = names.length
    ? reactionListFormat.value.format(others > 0
      ? [...names, t('@astryx.comments.otherReactors', {count: others})] : names)
    : reactionDescription(t, reaction);
  return h(VStack, {gap: 0.5, align: 'start'}, {default: () => [
    h(HStack, {gap: 1, align: 'center'}, {default: () => [
      h(Text, {as: 'span', type: 'body', color: 'inherit'}, () => reaction.label),
      h(Text, {as: 'span', type: 'body', color: 'inherit'}, () => reaction.count),
    ]}),
    h(Text, {type: 'supporting', color: 'inherit'}, () => people),
  ]});
}
async function remove() {
  if (busy.value || !props.host.onDelete) return;
  const restore = props.prepareDeleteFocus?.(props.comment.id);
  deleteError.value = undefined;
  if (await run(() => props.host.onDelete?.(props.comment.id), t('@astryx.comments.deleteFailed'))) {
    deleting.value = false;
    await nextTick();
    restore?.();
  } else {
    deleteFailureStored.value = true;
    deleteError.value = t('@astryx.comments.deleteFailedRetry');
    deleteFailures.value += 1;
  }
}
function cancelDelete(open: boolean) {
  if (open || busy.value) return;
  deleting.value = false;
  deleteError.value = undefined;
  void nextTick(() => {
    const buttons = root.value?.querySelectorAll<HTMLElement>('[data-comment-more-menu] button');
    const target = Array.from(buttons ?? []).find(button => button.getClientRects().length) ?? root.value;
    if (target?.isConnected) focusForLastInput(target, {preventScroll: true});
  });
}
function copyLink() {
  const href = link();
  if (href) void copy(href);
}
async function openHistory() {
  historyOpen.value = true;
  historyError.value = undefined;
  const request = ++historyRequest;
  versions.value = props.comment.previousVersions ?? [];
  if (!props.host.loadVersions) return;
  historyBusy.value = true;
  try {
    const next = await props.host.loadVersions(props.comment.id);
    if (request === historyRequest) versions.value = next;
  } catch {
    if (request === historyRequest) historyError.value = t('@astryx.comments.historyLoadFailed');
  } finally { if (request === historyRequest) historyBusy.value = false; }
}
function closeHistory() {
  historyRequest += 1;
  historyOpen.value = false;
  historyBusy.value = false;
  void nextTick(() => {
    const target = historyTrigger.value?.el ?? root.value;
    if (target?.isConnected) focusForLastInput(target as HTMLElement, {preventScroll: true});
  });
}
// A controlled resolve/reopen update can replace the focused action with
// another button or put the new action in the overflow menu.
watch(() => thread.value?.isResolved, () => {
  const cluster = actionsCluster.value;
  const doc = cluster?.ownerDocument;
  const active = doc?.activeElement;
  if (!cluster || !doc || !active || !cluster.contains(active) ||
      !active.matches('[data-comment-action="resolve"],[data-comment-action="reopen"],[data-comment-more-menu] button')) return;
  void nextTick(() => {
    if (active.isConnected || !isFocusDetached(doc)) return;
    const header = actionsCluster.value;
    const target = header?.querySelector<HTMLElement>(
      '[data-comment-actions-list] :is([data-comment-action="resolve"],[data-comment-action="reopen"])',
    )
      ?? header?.querySelector<HTMLElement>('[data-comment-more-menu] button');
    if (target?.isConnected) focusForLastInput(target, {preventScroll: true});
  });
});

function resolution() {
  const reopen = thread.value?.isResolved;
  void run(() => (reopen ? props.host.onReopenThread : props.host.onResolveThread)?.(props.comment.id),
    t(reopen ? '@astryx.comments.reopenFailed' : '@astryx.comments.resolveFailed'));
}
const quickActions = computed(() => [
  canMutate.value && thread.value?.canResolve !== false && thread.value &&
    (thread.value.isResolved ? props.host.onReopenThread : props.host.onResolveThread)
    ? {label: t(thread.value.isResolved ? '@astryx.comments.reopen' : '@astryx.comments.resolve'),
      run: resolution, id: thread.value.isResolved ? 'reopen' : 'resolve', icon: 'resolve' as const} : null,
  canMutate.value && props.onReply && props.comment.canReply !== false
    ? {label: t('@astryx.comments.reply'), run: props.onReply, id: 'reply', icon: 'reply' as const} : null,
].filter(action => action != null));

const managementActions = computed<DropdownMenuOption[]>(() => [
  interactive.value && canMutate.value && (props.comment.canEdit ?? owned.value) && props.onEdit
    ? {id: 'edit', label: t('@astryx.comments.edit'), onClick: props.onEdit, icon: commentIcon('edit')} : null,
  interactive.value && props.comment.status !== 'sending' && !props.comment.progress &&
    (props.comment.canDelete ?? owned.value) && props.host.onDelete
    ? {id: 'delete', label: t('@astryx.comments.delete'), onClick: () => { deleting.value = true; }, icon: commentIcon('delete')} : null,
].filter(action => action != null));
const linkInMenu = computed(() => managementActions.value.length > 0);
const canCopyLink = computed(() => isReady.value && !props.comment.progress);
const copyIcon = computed(() => isFailed.value ? h(Icon, {icon: 'close', color: 'secondary'})
  : isCopied.value ? h(Icon, {icon: 'check', color: 'secondary'}) : commentIcon('copyLink'));
const copyItem = computed(() => ({id: 'copy-link', label: linkLabel.value, icon: copyIcon.value, onClick: copyLink}));
const menuItems = computed<DropdownMenuOption[]>(() => [
  ...(canCopyLink.value && linkInMenu.value ? [copyItem.value] : []),
  ...managementActions.value,
]);
const collapsedItems = computed<DropdownMenuOption[]>(() => [
  ...quickActions.value.filter(action => overflowed.value.has(action.id)).map(action => ({
    id: action.id, label: action.label, isDisabled: !!actionsBusy.value,
    icon: action.id === 'reopen' ? undefined : commentIcon(action.icon),
    onClick: action.run,
  })),
  ...(!linkInMenu.value && canCopyLink.value && overflowed.value.has('link') ? [copyItem.value] : []),
  ...(reactable.value && overflowed.value.has('react') ? [{
    type: 'section' as const, id: 'react', title: t('@astryx.comments.addReaction'),
    items: options.value.map(option => ({id: `react-${option.key}`, label: reactionDescription(t, option),
      isDisabled: !!actionsBusy.value, icon: h(Text, {as: 'span', type: 'body'}, () => option.label), onClick: () => react(option)})),
  }] : []),
]);
const allMenuItems = computed<DropdownMenuOption[]>(() => [
  ...collapsedItems.value,
  ...(collapsedItems.value.length && menuItems.value.length ? [{type: 'divider' as const}] : []),
  ...menuItems.value,
]);
function changeOverflow(items: OverflowItem[]) {
  overflowed.value = new Set(items.flatMap(({child}) => {
    // Copy link is wrapped by its controlled Tooltip, which owns the item key.
    const action = child.props?.['data-comment-action'] ?? child.key;
    return typeof action === 'string' ? [action] : [];
  }));
}
function togglePicker() {
  pickerOpen.value = !pickerOpen.value;
}
const menuLabel = computed(() => t('@astryx.comments.actionsLabel', {name: props.comment.author.name}));
const menuButton = computed(() => ({label: menuLabel.value, isIconOnly: true, icon: h(Icon, {icon: 'moreHorizontal', color: 'secondary'}),
  size: 'sm' as const, variant: 'ghost' as const, tooltip: menuLabel.value, isDisabled: !!actionsBusy.value}));
function pickReaction(option: typeof options.value[number]) {
  react(option);
  pickerOpen.value = false;
  void nextTick(() => {
    const target = actionsCluster.value?.querySelector<HTMLElement>('[data-comment-actions-list] [data-comment-action="react"]')
      ?? actionsCluster.value?.querySelector<HTMLElement>('[data-comment-more-menu] button');
    if (target?.isConnected) focusForLastInput(target, {preventScroll: true});
  });
}
</script>

<template>
  <article :id="commentAnchorId(comment.id)" ref="root" tabindex="-1" class="astryx-comment-row"
    :aria-labelledby="authorId" :data-comment-depth="isRoot ? '0' : '1'"
    :data-author-kind="comment.author.kind ?? 'person'" :data-comment-muted="thread?.isResolved || isParentResolved || undefined"
    :data-comment-resolved="thread?.isResolved || undefined">
    <CommentAvatarFrame :user="comment.author" />
    <div class="astryx-comment-row__detail">
      <div class="astryx-comment-row__header">
        <div class="astryx-comment-row__metadata">
          <Text :id="authorId" type="label" color="primary" weight="medium" :max-lines="1"
            class-name="astryx-comment-row__author" :data-author-name="comment.author.name">
            <Link v-if="comment.author.href != null" :href="comment.author.href" type="inherit" color="inherit">{{ comment.author.name }}</Link>
            <template v-else>{{ comment.author.name }}</template>
          </Text>
          <Badge v-if="comment.author.kind === 'agent'" variant="neutral" :label="t('@astryx.comments.agentBadge')" />
          <span aria-hidden="true">·</span>
          <Timestamp :id="timeId" :value="timelineTime(comment.createdAt)" format="relative_short" type="body" color="secondary" is-live />
          <span v-if="comment.isEdited" aria-hidden="true">·</span>
          <Link v-if="comment.isEdited && (host.loadVersions || comment.previousVersions?.length)" ref="historyTrigger"
            :label="t('@astryx.comments.viewHistory')" type="body" color="secondary"
            class-name="astryx-comment-row__metadata-label" data-metadata-action="history" @click.prevent="openHistory">
            {{ t('@astryx.comments.edited') }}
          </Link>
          <Text v-else-if="comment.isEdited" type="body" color="secondary"
            class-name="astryx-comment-row__metadata-label">{{ t('@astryx.comments.edited') }}</Text>
          <template v-if="thread?.isResolved">
            <span aria-hidden="true">·</span>
            <ResolvedLabel />
          </template>
        </div>
        <div v-if="!isEditing && (!comment.progress && isReady || managementActions.length || host.renderAdditionalActions)"
          ref="actionsCluster" class="astryx-comment-row__actions" data-comment-actions="header"
          v-bind="getContentRevealProps({isLayoutPreserved: true, forceVisibility: menuOpen || pickerOpen ? 'shown' : undefined})" @click.stop>
          <OverflowList v-if="quickActions.length || reactable || (canCopyLink && !linkInMenu)"
            :gap="0.5" collapse-from="end" class-name="astryx-comment-row__direct" data-comment-actions-list="true"
            :onOverflowChange="changeOverflow">
            <template v-for="action in quickActions.filter(item => item.id !== 'reply')" :key="action.id">
              <Button v-if="action.id === 'reopen'" :label="action.label" size="sm" variant="ghost"
                :data-comment-action="action.id" :is-disabled="actionsBusy" :onClick="action.run" />
              <IconButton v-else :label="action.label" :tooltip="action.label" size="sm" variant="ghost"
                :data-comment-action="action.id" :icon="commentIcon(action.icon)" :is-disabled="actionsBusy" :onClick="action.run" />
            </template>
            <IconButton v-if="reactable" key="react" :label="t('@astryx.comments.addReaction')" size="sm" variant="ghost" data-comment-action="react"
              aria-haspopup="dialog" :aria-expanded="pickerOpen" :tooltip="pickerOpen ? undefined : t('@astryx.comments.addReaction')"
              :is-disabled="actionsBusy" :icon="commentIcon('addReaction')" :onClick="togglePicker" />
            <IconButton v-for="action in quickActions.filter(item => item.id === 'reply')" :key="action.id"
              :label="action.label" :tooltip="action.label" size="sm" variant="ghost"
              :data-comment-action="action.id" :icon="commentIcon(action.icon)" :is-disabled="actionsBusy" :onClick="action.run" />
            <Tooltip v-if="canCopyLink && !linkInMenu" key="link" :content="linkLabel"
              :is-open="isCopied || isFailed || linkTooltipOpen" @open-change="linkTooltipOpen = $event">
              <IconButton :label="linkLabel" size="sm" variant="ghost"
                :icon="copyIcon" data-comment-action="link" :data-link-copied="(isCopied && !isFailed) || undefined" :onClick="copyLink" />
            </Tooltip>
          </OverflowList>
          <Popover v-if="reactable && actionsCluster" :anchor="actionsCluster" :is-open="pickerOpen" :class-name="layerClass"
            @open-change="open => { pickerOpen = open; }" width="fit-content"
            :label="t('@astryx.comments.chooseReaction')" placement="above" alignment="end">
            <template #content>
              <HStack v-if="pickerOpen" :gap="0.5" align="center" data-reaction-picker="true">
                <IconButton v-for="option in options" :key="option.key" :label="reactionDescription(t, option)"
                  :tooltip="reactionDescription(t, option)" variant="ghost" :data-reaction-option="option.key"
                  :icon="h(Text, {as: 'span', type: 'large'}, () => option.label)" :is-disabled="actionsBusy"
                  :onClick="() => pickReaction(option)" />
              </HStack>
            </template>
          </Popover>
          <Custom kind="actions" />
          <div v-if="allMenuItems.length" class="astryx-comment-row__more" data-comment-more-menu="true">
            <DropdownMenu :items="allMenuItems" :button="menuButton" :has-chevron="false" :class-name="layerClass" alignment="end" presentation="adaptive" menu-width="calc(var(--spacing-8) * 5)"
              :onOpenChange="open => { menuOpen = open; }" />
          </div>
        </div>
        <HStack v-if="comment.isUnread === true && !hasUnreadBadgeFaded" align="center"
          class-name="astryx-comment-row__unread" data-comment-unread-badge="true"
          @animationend.self="hasUnreadBadgeFaded = true">
          <Badge variant="info" :label="t('@astryx.comments.unread')" />
        </HStack>
      </div>
      <Custom v-if="thread?.anchor" kind="anchor" />
      <slot>
        <div class="astryx-comment-row__body" :class="{'astryx-comment-row__body--clamped': !isOpen}"
          :data-comment-body-clamp="isOpen ? 'expanded' : '3'">
          <CommentProgress v-if="comment.progress" :progress="comment.progress" />
          <Custom v-else-if="host.renderBody" kind="body" />
          <CommentMarkdown v-else :body="comment.body" :agents="host.agentCommands" :plugins="host.markdownPlugins"
            :inline-plugins="host.markdownInlinePlugins" />
        </div>
      </slot>
      <HStack v-if="comment.status !== 'error' && comment.reactions?.length" :gap="1" align="center" data-comment-reactions="true">
        <Tooltip v-for="reaction in comment.reactions" :key="reaction.key" :content="reactionDetails(reaction)">
          <ToggleButton :label="reactionCountLabel(reaction)" :aria-label="reactionCountLabel(reaction)"
            size="sm" :is-pressed="reaction.reactedByViewer === true" :is-disabled="!reactable"
            :data-comment-reaction="reaction.key" class-name="astryx-comment-row__reaction-toggle"
            :onPressedChange="() => react(reaction, false)">
            <HStack :gap="1" align="center">
              <Text as="span" type="body" color="primary" weight="normal">{{ reaction.label }}</Text>
              <Text as="span" type="body" color="primary" weight="normal">{{ reaction.count }}</Text>
            </HStack>
          </ToggleButton>
        </Tooltip>
      </HStack>
      <ChatMessageMetadata v-if="comment.status === 'sending'" status="sending" />
      <Banner v-if="comment.status === 'error'" status="error" container="card"
        :title="deliveryTitle" :description="deliveryDescription" data-comment-delivery-error="banner">
        <template v-if="host.onRetryComment && !readOnly" #end-content>
          <Button :label="t('@astryx.comments.retry')" size="sm" variant="ghost"
            :is-disabled="actionsBusy" :onClick="retryDelivery" />
        </template>
      </Banner>
      <div v-if="status && (comment.status !== 'error' || deleteFailureStored)" :role="deleteFailureStored ? undefined : 'status'">
        {{ status }}
        <Button v-if="deleteFailureStored && !deleting" :label="t('@astryx.comments.retry')" size="sm" variant="ghost"
          :onClick="() => { deleting = true; }" />
      </div>
    </div>
    <AlertDialog v-if="deleting" :is-open="deleting" :onOpenChange="cancelDelete" :class-name="layerClass"
      :title="t('@astryx.comments.deleteTitle')" :description="deleteError ?? t('@astryx.comments.deleteDescription', {name: comment.author.name})"
      :action-label="t('@astryx.comments.delete')" :is-action-loading="busy" :onAction="remove">
      <template #description>
        <AnnounceDeleteFailure />
        {{ deleteError ?? t('@astryx.comments.deleteDescription', {name: comment.author.name}) }}
      </template>
    </AlertDialog>
    <CommentHistoryDialog v-if="historyOpen" :comment="comment" :host="host" :versions="versions"
      :is-loading="historyBusy" :error="historyError" :onClose="closeHistory" />
  </article>
</template>

<style>
@layer astryx-base {
  .astryx-comment-row { display: grid; grid-template-columns: var(--comment-avatar-size) minmax(0, 1fr); gap: var(--spacing-2); }
  .astryx-comment-row__detail { min-width: 0; overflow-wrap: anywhere; display: flex; flex-direction: column; gap: var(--spacing-1); }
  .astryx-comment-row__header { display:flex; align-items:center; gap:var(--spacing-1); min-width:0; height:var(--comment-avatar-size); }
  .astryx-comment-row__metadata, .astryx-comment-row__actions, .astryx-comment-row__direct { display:flex; align-items:center; flex-wrap:wrap; gap: var(--spacing-1); }
  .astryx-comment-row__metadata { min-width:0; font-size:var(--text-body-size); }
  .astryx-comment-row__header > .astryx-comment-row__metadata { flex:0 1 auto; flex-wrap:nowrap; white-space:nowrap; }
  .astryx-comment-row__header > .astryx-comment-row__metadata:has(+ .astryx-comment-row__actions) {
    max-width:calc(100% - var(--spacing-6) - var(--spacing-1));
  }
  .astryx-comment-row__header > .astryx-comment-row__metadata > .astryx-comment-row__author {
    min-width:0; overflow:hidden; text-overflow:ellipsis;
  }
  .astryx-comment-row__actions { flex:1 1 0; flex-wrap:nowrap; min-width:0; justify-content:flex-end; }
  .astryx-comment-row__direct { flex:1 1 0; min-width:0; flex-wrap:nowrap; justify-content:flex-end; }
  .astryx-comment-row__more { flex-shrink:0; }
  .astryx-comment-row__reaction-toggle { aspect-ratio: auto; padding-inline: var(--spacing-2); }
  .astryx-comment-row__unread {
    animation: astryx-comment-unread-fade var(--duration-slow-max) var(--ease-standard) 5s forwards;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-comment-row__unread { animation-duration: 1ms; }
  }
  @keyframes astryx-comment-unread-fade {
    from { opacity: 1; visibility: visible; }
    to { opacity: 0; visibility: hidden; }
  }
  .astryx-comment-row__metadata time { color: var(--color-text-secondary); }
  .astryx-comment-row__body--clamped { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
  .astryx-comment-row__resolved-label,
  .astryx-comment-row__metadata-label { white-space: nowrap; }
  .astryx-comment-row__quote { margin: 0; border-inline-start: 2px solid; padding-inline-start: var(--spacing-2); color: var(--color-text-secondary); }
  .astryx-comment-row[data-comment-muted] :is(.astryx-comment-row__header > .astryx-comment-row__metadata, .astryx-comment-row__body) {
    --color-text-primary: var(--color-text-secondary);
    color: var(--color-text-primary);
  }

}
</style>
