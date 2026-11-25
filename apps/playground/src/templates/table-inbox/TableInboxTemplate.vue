<script setup lang="ts">
import {computed, h, ref, shallowRef, watch} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {resolveAnchor} from '@syntrofic/core/Layer';
import {OverflowList, type OverflowItem} from '@syntrofic/core/OverflowList';
import {ResizeHandle, useResizable} from '@syntrofic/core/Resizable';
import {Section} from '@syntrofic/core/Section';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Table, pixel, proportional, useTableRowStatus, useTableSelection, useTableSelectionState, type TableColumn, type TablePlugin} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {Tokenizer} from '@syntrofic/core/Tokenizer';
import {useToast} from '@syntrofic/core/Toast';
import {Token} from '@syntrofic/core/Token';
import type {SearchableItem, SearchSource} from '@syntrofic/core/Typeahead';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {useContainerReveal, useMediaQuery} from '@syntrofic/core/composables';
import {COMPOSER_TOOLS, inboxIcons, THREAD_ACTIONS} from './inboxIcons';
import {useInboxActions} from './useInboxActions';
import InboxRowActions from './InboxRowActions.vue';
import InboxConversation from './InboxConversation.vue';
import {CATEGORIES, CONVERSATIONS, inCategory, unreadByCategory, PRIORITY_COLOR, PRIORITY_LABEL, type Category, type Conversation} from './inboxData';

const toast = useToast();
const {runAction, Confirmation} = useInboxActions();
const category = ref<Category>('inbox');
const chosen = ref<string | null>();
const selected = shallowRef(new Set<string>());
const surface = shallowRef<HTMLElement | null>(null);
const listSurface = shallowRef<HTMLElement | null>(null);
const width = ref(0);
const listWidth = ref(0);
const compose = ref(false);
const recipients = shallowRef<SearchableItem[]>([]);
const subject = ref('');
const message = ref('');
const cc = shallowRef<SearchableItem[]>([]);
const bcc = shallowRef<SearchableItem[]>([]);
const hasCc = ref(false);
const hasBcc = ref(false);
const noHover = useMediaQuery('(hover: none)');
const reveal = useContainerReveal();
let conversationDraftId: string | null = null;
const senderList = CONVERSATIONS.map(item => ({id: item.senderEmail, label: item.sender}));
const source: SearchSource = {
  search: (query: string) => senderList.filter(item => item.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => senderList,
};
const unread = unreadByCategory();
const visible = computed(() => CONVERSATIONS.filter(item => inCategory(item, category.value)));
const selectedCount = computed(() => visible.value.filter(item => selected.value.has(item.id)).length);
const single = computed(() => width.value > 0 && width.value < 900);
const openConversation = computed(() => chosen.value === null ? null :
  visible.value.find(item => item.id === chosen.value) ?? (!single.value ? visible.value[0] ?? null : null));
const paneFull = computed(() => single.value && !!openConversation.value);
const pane = useResizable({
  defaultSize: '58%', minSize: 440,
  get maxSize() { return width.value ? Math.max(440, width.value - 300) : undefined; },
  onSizeChange: () => { if (!placing) userResized = true; },
});
let placing = false;
let userResized = false;
watch(width, value => {
  if (!value || userResized) return;
  placing = true;
  pane.resize(Math.round(value * 2 / 3));
  placing = false;
});
function setSurface(value: unknown): void { surface.value = resolveAnchor(value); }
function setListSurface(value: unknown): void { listSurface.value = resolveAnchor(value); }
for (const [element, size] of [[surface, width], [listSurface, listWidth]] as const) {
  watch(element, (node, _previous, onCleanup) => {
    if (!node) return;
    const style = node.ownerDocument.defaultView?.getComputedStyle(node);
    size.value = node.offsetWidth - (parseFloat(style?.paddingInlineStart ?? '') || 0)
      - (parseFloat(style?.paddingInlineEnd ?? '') || 0);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) size.value = entry.contentRect.width;
    });
    observer.observe(node);
    onCleanup(() => observer.disconnect());
  }, {flush: 'post'});
}
const compactRows = computed(() => listWidth.value > 0 && listWidth.value < 560);
const tight = computed(() => listWidth.value > 0 && listWidth.value < 900);

function demo(body: string, uniqueID: string): void { toast({body, uniqueID}); }

function reply(conversation: Conversation, all = false): void {
  const names = new Map<string, string>([[conversation.senderEmail, conversation.sender]]);
  if (all) for (const earlier of conversation.replies ?? []) {
    if (!earlier.senderEmail.endsWith('@support.example') && !names.has(earlier.senderEmail)) {
      names.set(earlier.senderEmail, earlier.sender);
    }
  }
  if (conversationDraftId !== conversation.id) {
    cc.value = [];
    bcc.value = [];
    hasCc.value = false;
    hasBcc.value = false;
    message.value = '';
  }
  conversationDraftId = conversation.id;
  recipients.value = [...names].map(([id, label]) => ({id, label}));
  subject.value = conversation.subject.startsWith('Re:') ? conversation.subject : `Re: ${conversation.subject}`;
  compose.value = true;
}
function send(): void {
  demo('Demo: the message would send here', 'compose-send');
}
function discard(): void {
  recipients.value = [];
  cc.value = [];
  bcc.value = [];
  hasCc.value = false;
  hasBcc.value = false;
  subject.value = message.value = '';
  conversationDraftId = null;
  compose.value = false;
}

function text(value: string, color?: 'secondary', weight?: 'semibold') {
  return h(Text, {maxLines: 1, color, weight}, () => value);
}
function sender(item: Conversation) {
  return text(item.sender, undefined, item.isUnread ? 'semibold' : undefined);
}
const columns = computed(() => {
  const actionWidth = compactRows.value ? 58 : 118;
  const dateWidth = 96;
  const trailingWidth = (noHover.value ? actionWidth + 4 + dateWidth : Math.max(actionWidth, dateWidth)) + 24;
  const received: TableColumn<Conversation> = {
    key: 'receivedAt', header: 'Received', width: pixel(trailingWidth), align: 'end',
    renderCell: item => h(InboxRowActions, {
      item, narrow: compactRows.value, noHover: noHover.value,
    }),
  };
  const wide: TableColumn<Conversation>[] = [
    {key: 'sender', header: 'From', width: pixel(190), renderCell: item => h(HStack, {gap: 2, vAlign: 'center'}, () => [
      h(Avatar, {name: item.sender, size: 'sm', tooltip: false}), sender(item),
    ])},
    {key: 'subject', header: 'Subject', width: proportional(3), renderCell: item => h(HStack, {gap: 2, vAlign: 'center'}, () => [
      h(StackItem, {size: 'static'}, () => text(item.subject, undefined, item.isUnread ? 'semibold' : undefined)),
      h(StackItem, {size: 'fill'}, () => text(`— ${item.preview}`, 'secondary')),
    ])},
    ...(!tight.value ? [{key: 'tags', header: 'Tags', width: pixel(200), renderCell: (item: Conversation) =>
      h(OverflowList, {
        gap: 1,
        behavior: 'observeParent',
        overflowRenderer: (hidden: OverflowItem[]) => h(Token, {
          size: 'sm',
          label: `+${hidden.length}`,
          description: hidden.map(entry => entry.child.key).filter(Boolean).join(', '),
        }),
      }, () => [
        item.priority === 'normal' ? null : h(Token, {
          key: PRIORITY_LABEL[item.priority],
          size: 'sm',
          label: PRIORITY_LABEL[item.priority],
          color: PRIORITY_COLOR[item.priority],
        }),
        ...item.tags.map(label => h(Token, {key: label, size: 'sm', label})),
      ])}] : []),
    received,
  ];
  const compact: TableColumn<Conversation>[] = [
    {key: 'conversation', header: 'Conversation', width: proportional(1, {minWidth: 160}),
      renderCell: item => h(VStack, {gap: 0.5}, () => [sender(item), text(item.subject, 'secondary')])},
    received,
  ];
  return (compactRows.value ? compact : wide) as unknown as TableColumn[];
});
const selection = computed(() => useTableSelectionState<Conversation>({
  data: visible.value, idKey: 'id', selectedKeys: selected.value,
  setSelectedKeys: keys => { selected.value = new Set(typeof keys === 'function' ? keys(selected.value) : keys); },
}));
const rowStatus = useTableRowStatus<Conversation>({
  getStatus: item => item.isUnread ? {color: 'accent', label: 'Unread'} : null,
});
function isRowItself(event: MouseEvent | KeyboardEvent): boolean {
  const row = event.currentTarget as HTMLElement;
  const control = (event.target as HTMLElement | null)?.closest?.(
    'button, input, a, label, dialog, [role="checkbox"], [role="button"], [role="menuitem"]',
  );
  return !control || control === row || !row.contains(control);
}
const rows: TablePlugin<Conversation> = {
  rowModel: 'flat',
  transformColumns: list => list.map(column => column.key === '__rowStatus' ? {...column, width: pixel(36)} : column),
  transformBodyRow(props, item) {
    const container = reveal.getContainerProps({hoverDelay: 90});
    const isOpen = openConversation.value?.id === item.id;
    return {...props, htmlProps: {
      ...props.htmlProps, tabindex: 0, 'aria-current': isOpen || undefined,
      style: [props.htmlProps.style, container.style],
      class: [props.htmlProps.class, container.class],
      onClick: (event: MouseEvent) => {
        if (isRowItself(event)) chosen.value = item.id;
      },
      onKeydown: (event: KeyboardEvent) => {
        if ((event.key === 'Enter' || event.key === ' ') && isRowItself(event)) {
          event.preventDefault();
          chosen.value = item.id;
        }
      },
    }};
  },
  transformBodyCell(props, _column, item) {
    if (openConversation.value?.id !== item.id) return props;
    return {...props, xstyle: [...props.xstyle, {backgroundColor: 'var(--color-accent-muted)'}]};
  },
};
const plugins = computed(() => (compactRows.value ? {rowStatus, rows} : {
  selection: useTableSelection<Conversation>({
    ...selection.value.selectionConfig,
    getRowLabel: item => `conversation from ${item.sender}`,
    hasRowHighlight: false,
  }),
  rowStatus,
  rows,
}) as unknown as Record<string, TablePlugin>);
</script>

<template>
  <Layout :ref="setSurface" height="fill">
    <template #header>
      <LayoutHeader :padding="0" :has-divider="paneFull">
        <VStack :gap="0">
          <HStack :gap="3" v-align="center" wrap="wrap" :padding="4">
            <StackItem size="fill"><VStack :gap="0.5">
              <Heading :level="1">Inbox</Heading>
              <Text type="supporting">{{ unread.inbox }} unread of {{ CONVERSATIONS.length }} conversations</Text>
            </VStack></StackItem>
            <Button label="Refresh" variant="ghost" @click="demo('Demo: the inbox would refresh here', 'refresh')">
              <template #icon><Icon :icon="inboxIcons.refresh" size="sm" /></template>
            </Button>
            <Button label="Compose" variant="primary" @click="compose = true">
              <template #icon><Icon :icon="inboxIcons.compose" size="sm" /></template>
            </Button>
          </HStack>
          <template v-if="!paneFull">
            <VStack v-if="selectedCount > 0 && !compactRows" :height="37" v-align="end" :padding-block-end="0.5">
              <Section variant="muted" :padding-inline="3" :padding-block="2" class="inbox-bulk">
                <HStack :gap="3" :min-height="28" v-align="center">
                  <StackItem size="fill">
                    <HStack :gap="1" v-align="center">
                      <Button v-for="action in THREAD_ACTIONS" :key="action.id" :label="action.label"
                        size="sm" variant="ghost" @click="runAction(action.id)">
                        <template #icon><Icon :icon="action.icon" size="sm" /></template>
                      </Button>
                    </HStack>
                  </StackItem>
                  <HStack :gap="3" v-align="center">
                    <Text type="body">{{ selectedCount }} {{ selectedCount === 1 ? 'conversation' : 'conversations' }} selected</Text>
                    <Text type="supporting" color="secondary">•</Text>
                    <Button label="Unselect All" size="sm" variant="ghost" @click="selected = new Set()" />
                  </HStack>
                </HStack>
              </Section>
            </VStack>
            <VStack v-else :padding-inline="1">
              <TabList has-divider :value="category" :on-change="value => {category = value as Category}">
                <Tab v-for="option in CATEGORIES" :key="option.value" v-bind="option">
                  <template v-if="unread[option.value]" #end-content>
                    <Badge variant="neutral">
                      {{ unread[option.value] }}<VisuallyHidden> unread</VisuallyHidden>
                    </Badge>
                  </template>
                </Tab>
              </TabList>
            </VStack>
          </template>
        </VStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent :ref="setListSurface" role="main" :padding="4" is-scrollable>
        <InboxConversation v-if="paneFull && openConversation" :item="openConversation"
          full-width @close="chosen = null" @reply="reply(openConversation, $event)" />
        <VStack v-else-if="!visible.length" :padding="6">
          <EmptyState title="Nothing here" description="No conversations in this category.">
            <template #icon><Icon :icon="inboxIcons.inbox" size="lg" /></template>
            <template #actions><Button label="Go to Inbox" variant="secondary" @click="category = 'inbox'" /></template>
          </EmptyState>
        </VStack>
        <Table v-else :data="visible" :columns="columns" :plugins="plugins" id-key="id"
          density="balanced" dividers="none" has-hover text-overflow="truncate" />
      </LayoutContent>
    </template>
    <template v-if="!single && openConversation" #end>
      <ResizeHandle direction="horizontal" is-reversed has-divider pill-placement="end"
        :resizable="pane.props" label="Resize conversation pane" />
      <LayoutPanel :resizable="pane.props" :padding="0" role="complementary" label="Conversation">
        <InboxConversation :item="openConversation" @close="chosen = null"
          @reply="reply(openConversation, $event)" />
      </LayoutPanel>
    </template>
  </Layout>
  <BottomSheet :is-open="compose" :has-scrim="false" purpose="form" label="New message" height="hug" :padding="0" @open-change="compose = $event">
    <Layout height="auto" :padding="4" default-has-dividers>
      <template #header>
        <Toolbar label="Message">
          <template #start><Heading :level="2">New message</Heading></template>
          <template #end><IconButton label="Close composer" tooltip="Close" :icon="inboxIcons.close" variant="ghost" @click="compose = false" /></template>
        </Toolbar>
      </template>
      <template #content>
        <LayoutContent :padding="3">
          <VStack :gap="2">
            <Tokenizer label="Recipient" is-label-hidden placeholder="Recipient" :value="recipients"
              :search-source="source" has-create has-auto-focus @update:value="recipients = $event">
              <template #end-content>
                <Button v-if="!hasCc" label="Cc" variant="ghost" size="sm" @click="hasCc = true" />
                <Button v-if="!hasBcc" label="Bcc" variant="ghost" size="sm" @click="hasBcc = true" />
              </template>
            </Tokenizer>
            <Tokenizer v-if="hasCc" v-model:value="cc" label="Cc" is-label-hidden placeholder="Cc" :search-source="source" has-create />
            <Tokenizer v-if="hasBcc" v-model:value="bcc" label="Bcc" is-label-hidden placeholder="Bcc" :search-source="source" has-create />
            <TextInput v-model:value="subject" label="Subject" is-label-hidden placeholder="Subject" />
            <TextArea v-model:value="message" label="Message" is-label-hidden placeholder="Write your message…" :rows="8" width="100%" />
          </VStack>
        </LayoutContent>
      </template>
      <template #footer>
        <Toolbar label="Message actions" :dividers="['top']">
          <template #start>
            <Button label="Send" variant="primary" @click="send">
              <template #icon><Icon :icon="inboxIcons.send" size="sm" class="inbox-directional-icon" /></template>
            </Button>
            <IconButton v-for="tool in COMPOSER_TOOLS" :key="tool.id" :label="tool.label" :icon="tool.icon"
              :tooltip="tool.label" variant="ghost"
              @click="demo('Demo: ' + tool.label + ' would open here', 'compose-' + tool.id)" />
          </template>
          <template #end>
            <IconButton label="Discard draft" :icon="inboxIcons.delete" tooltip="Discard draft" variant="ghost" @click="discard" />
          </template>
        </Toolbar>
      </template>
    </Layout>
  </BottomSheet>
  <Confirmation />
</template>
<style>
.inbox-bulk {
  flex-shrink: 0;
  border-radius: var(--radius-element);
  opacity: 1;
  transform: translateY(0);
  transition: opacity var(--duration-medium) var(--ease-standard), transform var(--duration-medium) var(--ease-standard);
}
.inbox-bulk > .astryx-section {border-radius: inherit;}
@starting-style {
  .inbox-bulk {opacity: 0; transform: translateY(var(--spacing-3));}
}
@media (prefers-reduced-motion: reduce) {
  .inbox-bulk {transition-duration: 0s;}
}
.inbox-directional-icon:dir(rtl) { transform: scaleX(-1); }
</style>
