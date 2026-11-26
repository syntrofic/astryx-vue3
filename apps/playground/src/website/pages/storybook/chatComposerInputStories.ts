// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/ChatComposerInput in Astryx Storybook v0.7.17 (MIT).
import {h, nextTick, ref, type VNode, type VNodeChild} from 'vue';
import {
  Badge, ChatComposer, ChatComposerInput, createStaticSource, TypeaheadItem,
  type ChatComposerInputHandle, type ChatComposerInputProps, type ChatComposerProps,
  type ChatComposerTrigger, type SearchableItem, type SearchSource,
} from '@syntrofic/core';
import {chatInputColumn, chatInputStory, pressChatStoryControl} from './chatInputStoryHelpers';
import type {Fixture} from './storyCatalog';

const USERS: SearchableItem<{role: string}>[] = [
  {id: 'cindy', label: 'Cindy Zhang', auxiliaryData: {role: 'Design Systems'}},
  {id: 'alex', label: 'Alex Johnson', auxiliaryData: {role: 'Frontend'}},
  {id: 'sam', label: 'Sam Rivera', auxiliaryData: {role: 'Backend'}},
  {id: 'jordan', label: 'Jordan Lee', auxiliaryData: {role: 'Product'}},
  {id: 'taylor', label: 'Taylor Kim', auxiliaryData: {role: 'Design'}},
  {id: 'morgan', label: 'Morgan Chen', auxiliaryData: {role: 'Infrastructure'}},
  {
    id: 'maria',
    label: 'María José García de la Fuente',
    auxiliaryData: {role: 'Research'},
  },
  {
    id: 'rdj',
    label: 'Robert Downey Jr.',
    auxiliaryData: {role: 'Guest Speaker'},
  },
  {id: 'q4_review', label: 'Design Review: Q4', auxiliaryData: {role: 'Topic'}},
];

const COMMANDS: SearchableItem<{description: string}>[] = [
  {
    id: 'summarize',
    label: 'summarize',
    auxiliaryData: {description: 'Summarize the conversation'},
  },
  {
    id: 'translate',
    label: 'translate',
    auxiliaryData: {description: 'Translate text to another language'},
  },
  {
    id: 'search',
    label: 'search',
    auxiliaryData: {description: 'Search the web or documents'},
  },
  {
    id: 'code',
    label: 'code',
    auxiliaryData: {description: 'Generate or explain code'},
  },
  {
    id: 'help',
    label: 'help',
    auxiliaryData: {description: 'Show available commands'},
  },
];

const userSource = createStaticSource(USERS);
const commandSource = createStaticSource(COMMANDS);

const EMOJIS: SearchableItem[] = [
  {id: 'smile', label: 'smile (😄)'},
  {id: 'heart', label: 'heart (❤️)'},
  {id: 'thumbsup', label: 'thumbsup (👍)'},
  {id: 'fire', label: 'fire (🔥)'},
  {id: 'rocket', label: 'rocket (🚀)'},
  {id: 'sparkles', label: 'sparkles (✨)'},
];
const emojiSource = createStaticSource(EMOJIS);

const asyncUserSource: SearchSource = {
  search(query: string) {
    return new Promise(resolve => {
      setTimeout(() => {
        const lower = query.toLowerCase();
        resolve(USERS.filter(u => u.label.toLowerCase().includes(lower)));
      }, 300);
    });
  },
  bootstrap() {
    return USERS;
  },
};

const noSubmit = () => {};
const alertSent = (value: string) => alert(`Sent: ${value}`);
const readout = {fontSize: '12px', fontFamily: 'monospace', color: 'var(--color-text-secondary)'};
function composer(input: () => VNodeChild, props: Partial<ChatComposerProps> = {}) {
  return h(ChatComposer, {onSubmit: alertSent, ...props}, {input});
}
function input(props: ChatComposerInputProps) {
  return h(ChatComposerInput, props);
}
function draft(value: string) {
  return h('div', {style: readout}, `Value: ${JSON.stringify(value)}`);
}
function messages(log: string[]) {
  return log.length ? h('div', {style: readout}, log.map((text, i) => h('div', {key: i}, `→ ${text}`))) : null;
}
function initials(item: SearchableItem, size: 14 | 24, backgroundColor: string, color?: string) {
  return h(size === 14 ? 'span' : 'div', {style: {
    width: `${size}px`, height: `${size}px`, borderRadius: '50%', backgroundColor, display: 'inline-flex',
    alignItems: 'center', justifyContent: 'center', fontSize: size === 14 ? '8px' : '11px',
    fontWeight: size === 14 ? 700 : 600, color,
  }}, item.label.charAt(0));
}
function mention(options: Partial<ChatComposerTrigger> = {}): ChatComposerTrigger {
  return {
    character: '@', searchSource: userSource,
    onSelect: item => ({value: `@${item.id}`, label: item.label, variant: 'blue'}),
    ...options,
  };
}
function command(variant: 'yellow' | 'purple' = 'yellow', showDescription = false): ChatComposerTrigger {
  return {
    character: '/', searchSource: commandSource,
    renderItem: showDescription ? item => h(TypeaheadItem, {item, description: (item.auxiliaryData as {description?: string})?.description}) : undefined,
    onSelect: item => ({value: `/${item.label}`, label: `/${item.label}`, variant}),
  };
}
function mentionItem(item: SearchableItem, icon?: VNode) {
  return h(TypeaheadItem, {item, description: (item.auxiliaryData as {role?: string})?.role, icon});
}
function simple(name: string, placeholder: string, props: ChatComposerInputProps = {}, onSubmit: (value: string) => void = alert) {
  return chatInputStory(name, () => () => composer(() => input({placeholder, ...props}), {onSubmit, isDisabled: props.isDisabled}));
}
function triggerStory(name: string, placeholder: string, triggers: ChatComposerTrigger[]) {
  return simple(name, placeholder, {triggers}, alertSent);
}

const stories: readonly Fixture[] = [
  chatInputStory('Controlled', () => {
    const value = ref('');
    const write = (next: string) => {value.value = next;};
    return () => chatInputColumn([
      composer(() => input({value: value.value, onChange: write, placeholder: 'Type a message...'}), {
        value: value.value, onChange: write, onSubmit: text => {alert(`Submitted: ${text}`); write('');},
      }),
      draft(value.value),
    ]);
  }),
  simple('CustomPlaceholder', 'Ask me anything about Astryx...'),
  chatInputStory('Disabled', () => () => h('div', {role: 'group', 'aria-disabled': 'true'}, [
    composer(() => input({placeholder: 'Input is disabled', isDisabled: true}), {onSubmit: noSubmit, isDisabled: true}),
  ])),
  chatInputStory('DisabledHeightToggle', () => {
    const disabled = ref(false);
    return () => h('div', [
      h('button', {type: 'button', onClick: () => {disabled.value = !disabled.value;}}, `Toggle disabled: ${disabled.value}`),
      h('div', {style: {display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto',
        alignItems: 'end', gap: '12px', padding: '12px', border: '1px solid gray', width: '360px'}}, [
        input({value: '', onChange: () => {}, placeholder: 'Type a message…', label: 'Reproduction input', isDisabled: disabled.value}),
        h('button', {type: 'button', style: {width: '36px', height: '36px'}}, '↑'),
      ]),
    ]);
  }),
  simple('MaxRows', 'Type a long message — scrolls after 3 lines...', {maxRows: 3}),
  chatInputStory('MessageHistory', () => {
    const log = ref<string[]>([]);
    return () => chatInputColumn([
      composer(() => input({placeholder: 'Submit messages, then ArrowUp to recall...'}), {onSubmit: value => {log.value.push(value);}}),
      messages(log.value),
    ]);
  }),
  chatInputStory('FilePaste', () => {
    const files = ref<string[]>([]);
    return () => chatInputColumn([
      composer(() => input({placeholder: 'Paste files here (Ctrl+V)...', onFiles: next => {files.value.push(...next.map(file => file.name));}}), {onSubmit: alert}),
      files.value.length ? h('div', {style: {fontSize: '12px', color: 'var(--color-text-secondary)'}}, `Files: ${files.value.join(', ')}`) : null,
    ]);
  }),
  chatInputStory('ImperativeInsertion', () => {
    const handle = ref<ChatComposerInputHandle | null>(null);
    const value = ref('');
    return () => chatInputColumn([
      composer(() => h(ChatComposerInput, {ref: handle, placeholder: 'Waiting for dictated text'}), {
        value: value.value, onChange: next => {value.value = next;}, onSubmit: noSubmit,
      }),
      h('button', {type: 'button', onClick: () => {handle.value?.focus(); handle.value?.insertText('Dictated text');}}, 'Insert dictated text'),
      h('output', {'aria-label': 'Serialized draft'}, value.value || 'Empty'),
    ]);
  }, async (canvas, signal) => {
    if (signal.aborted) return;
    const button = [...canvas.querySelectorAll<HTMLButtonElement>('button')]
      .find(element => element.textContent?.trim() === 'Insert dictated text');
    if (!button) throw new Error('Missing dictated text insertion button');
    pressChatStoryControl(button);
    await nextTick();
    if (signal.aborted) return;
    const textbox = canvas.querySelector('[role="textbox"]');
    const draft = canvas.querySelector('output[aria-label="Serialized draft"]');
    if (!textbox?.textContent?.includes('Dictated text')) {
      throw new Error('Imperative insertion did not update the textbox');
    }
    if (canvas.ownerDocument.activeElement !== textbox) {
      throw new Error('The imperative focus handle did not focus the textbox');
    }
    if (!draft?.textContent?.includes('Dictated text')) {
      throw new Error('Imperative insertion did not update the serialized draft');
    }
    if (canvas.textContent?.includes('Waiting for dictated text')) {
      throw new Error('The empty placeholder remained after imperative insertion');
    }
  }),
  chatInputStory('FileDrop', () => {
    const files = ref<string[]>([]);
    return () => chatInputColumn([
      composer(() => input({placeholder: 'Drop a file here', onFiles: next => {files.value = next.map(file => file.name);}}), {onSubmit: noSubmit}),
      h('output', {'aria-label': 'Received files'}, files.value.length ? files.value.join(', ') : 'No files'),
    ]);
  }, async (canvas, signal) => {
    if (signal.aborted) return;
    const textbox = canvas.querySelector('[role="textbox"]');
    if (!textbox) throw new Error('Missing file drop textbox');
    const view = canvas.ownerDocument.defaultView as (Window & typeof globalThis) | null;
    if (!view) throw new Error('Missing file drop canvas window');
    const transfer = new view.DataTransfer();
    transfer.items.add(new view.File(['audit'], 'dropped.txt', {type: 'text/plain'}));
    for (const type of ['dragover', 'drop']) {
      textbox.dispatchEvent(new view.DragEvent(type, {bubbles: true, cancelable: true, dataTransfer: transfer}));
    }
    await nextTick();
    if (signal.aborted) return;
    const received = canvas.querySelector('output[aria-label="Received files"]');
    if (!received?.textContent?.includes('dropped.txt')) {
      throw new Error('The dropped file did not reach the attachment callback');
    }
  }),
  chatInputStory('MentionTrigger', () => {
    const value = ref('');
    const log = ref<string[]>([]);
    const triggers = [mention({hasMultiWordQuery: true, renderItem: item => mentionItem(item)})];
    return () => chatInputColumn([
      composer(() => input({value: value.value, onChange: next => {value.value = next;}, triggers, placeholder: 'Type @ to mention someone...'}), {
        onSubmit: text => {log.value.push(text); value.value = '';},
      }),
      draft(value.value), messages(log.value),
    ], 16);
  }),
  triggerStory('SlashCommands', 'Type / for commands...', [command('yellow', true)]),
  triggerStory('AsyncSearch', 'Type @ for async user search (300ms delay)...', [
    mention({searchSource: asyncUserSource, loadingText: 'Searching users…', emptySearchText: 'No users found'}),
  ]),
  chatInputStory('MultipleTriggers', () => {
    const value = ref('');
    const triggers = [mention({hasMultiWordQuery: true}), command()];
    return () => chatInputColumn([
      composer(() => input({value: value.value, onChange: next => {value.value = next;}, triggers, placeholder: 'Type @ or / ...'}), {
        onSubmit: next => {alertSent(next); value.value = '';},
      }),
      draft(value.value),
    ]);
  }),
  triggerStory('CustomRenderItem', 'Type @ — tokens have icons via badge config...', [mention({
    renderItem: item => mentionItem(item, initials(item, 24, '#e8d5f5', '#7c3aed')),
    onSelect: item => ({value: `@${item.id}`, label: item.label, variant: 'purple', icon: initials(item, 14, '#e8d5f5', '#7c3aed')}),
  })]),
  triggerStory('TokenVariants', '@ for blue mentions, / for purple commands...', [mention(), command('purple')]),
  triggerStory('CustomRender', 'Type @ — tokens are clickable with avatars...', [mention({
    renderItem: item => h('div', {style: {display: 'flex', alignItems: 'center', gap: '8px'}}, [
      initials(item, 24, '#e0e0e0'), h('span', item.label),
    ]),
    onSelect: item => ({
      value: `@${item.id}`,
      render: () => h('span', {title: `Click to view ${item.label}'s profile`, style: {cursor: 'pointer'},
        onClick: () => alert(`Profile: ${item.label}`)}, [
        h(Badge, {variant: 'blue', label: item.label}, {icon: () => initials(item, 14, '#c4d4f0')}),
      ]),
    }),
  })]),
  triggerStory('GroupedItems', 'Type @ to see grouped mentions...', [mention({
    searchSource: createStaticSource([
      {id: 'cindy', label: 'Cindy Zhang', auxiliaryData: {group: 'Design', role: 'Design Systems'}},
      {id: 'taylor', label: 'Taylor Kim', auxiliaryData: {group: 'Design', role: 'Product Design'}},
      {id: 'alex', label: 'Alex Johnson', auxiliaryData: {group: 'Engineering', role: 'Frontend'}},
      {id: 'sam', label: 'Sam Rivera', auxiliaryData: {group: 'Engineering', role: 'Backend'}},
      {id: 'morgan', label: 'Morgan Chen', auxiliaryData: {group: 'Engineering', role: 'Infrastructure'}},
      {id: 'jordan', label: 'Jordan Lee', auxiliaryData: {group: 'Product', role: 'Product Manager'}},
    ]),
    renderItem: item => mentionItem(item),
  })]),
  triggerStory('PunctuationTrigger', 'Type : to see emoji suggestions...', [{
    character: ':', searchSource: emojiSource, renderItem: item => h(TypeaheadItem, {item}), onSelect: item => `:${item.id}: `,
  }]),
];
export default stories;
