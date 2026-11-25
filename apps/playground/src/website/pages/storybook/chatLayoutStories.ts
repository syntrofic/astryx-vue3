// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, onBeforeUnmount, ref, shallowRef, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {
  ChatLayout, ChatLayoutScrollButton, ChatMessageList, ChatMessage, ChatMessageBubble,
  ChatMessageMetadata, ChatSystemMessage, ChatComposer, ChatComposerDrawer, ChatComposerInput,
  ChatTokenizedText, ChatToolCalls, type ChatComposerInputHandle, type ChatComposerToken,
  type ChatComposerTrigger, type ChatToolCallItem,
} from '@syntrofic/core/Chat';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Markdown} from '@syntrofic/core/Markdown';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {Token} from '@syntrofic/core/Token';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {createStaticSource} from '@syntrofic/core/Typeahead';
import {ClipboardDocumentIcon} from './buttonGroupStoryIcons';
import {AFFORDANCE_TURNS, COMMANDS, CONTACTS, seedMessages, type Message} from './chatLayoutStoryData';
import {atSign, mic, paperclip, HandThumbDownIcon, HandThumbUpIcon} from './chatStoryIcons';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const fullHeight = 'calc(100dvh - 32px)';
const fullscreenStyle = {height: fullHeight, display: 'flex', flexDirection: 'column'} as const;
const panelStyle = {
  display: 'flex', flexDirection: 'column', width: '400px', height: '600px',
  border: '1px solid #ccc', borderRadius: '8px', overflow: 'hidden',
} as const;
const noop = () => {};
const cardReviewIntro = "I'll check the Card component for the same issue.";
const cardReviewResult = 'The border radius was hardcoded. I replaced it with the theme token:\n\n```css\n/* before */\nborder-radius: 12px;\n\n/* after */\nborder-radius: var(--radius-element);\n```\n\nCards now adapt across themes. All tests pass.';
const panelIntro = 'Checking the component now.';
const panelResult = 'Found the issue — the border radius was hardcoded. Replaced with the theme token.';
const calls: ChatToolCallItem[] = [
  {key: 'r1', name: 'read', target: 'Card.tsx', status: 'complete', duration: '35ms', node: 'astryx'},
  {key: 'e1', name: 'edit', target: 'Card.tsx', status: 'complete', duration: '90ms', node: 'astryx', additions: 1, deletions: 1},
  {key: 't1', name: 'bash', target: 'yarn test --filter Card', status: 'complete', duration: '3.2s', node: 'astryx'},
];

function box(style: CSSProperties, content: VNodeChild[], testId?: string) {
  return h('div', {style, 'data-testid': testId}, content);
}
function markdown(content: string) {
  return h(Markdown, {density: 'compact'}, {default: () => content});
}
function time(value: Date) { return h(Timestamp, {value: value.toISOString(), format: 'time'}); }
function iconAction(label: string, icon: () => VNode, onClick?: () => void, size: 'sm' | 'md' = 'sm') {
  return h(Button, {label, icon: icon(), variant: 'ghost', size, isIconOnly: true, onClick});
}
function assistantMetadata(message: Message) {
  return h(ChatMessageMetadata, {}, {
    timestamp: () => time(new Date(message.id)),
    footer: () => [
      h('span', 'Claude Opus 4.6'), h('span', '·'),
      iconAction('Thumbs up', () => h(HandThumbUpIcon, {style: {width: '14px', height: '14px'}})),
      iconAction('Thumbs down', () => h(HandThumbDownIcon, {style: {width: '14px', height: '14px'}})),
      iconAction('Copy', () => h(ClipboardDocumentIcon, {style: {width: '14px', height: '14px'}})),
    ],
  });
}
function attachments(files: string[], remove?: (file: string) => void) {
  return h(ChatComposerDrawer, {}, {default: () => files.map(file => h(Token, {
    key: file, label: file, onRemove: remove ? () => remove(file) : undefined,
  }))});
}
function mentionToken(contact: (typeof CONTACTS)[number]): ChatComposerToken {
  return {value: '@' + contact.id, label: '@' + contact.label, variant: 'blue'};
}
const mentionTokens = CONTACTS.map(mentionToken);
const triggers: ChatComposerTrigger[] = [
  {character: '@', searchSource: createStaticSource(CONTACTS),
    onSelect: item => ({value: '@' + item.id, label: '@' + item.label, variant: 'blue'})},
  {character: '/', searchSource: createStaticSource(COMMANDS), onSelect: item => '/' + item.label + ' '},
];

function transcript(message: Message, compact: boolean) {
  if (message.role === 'system') {
    return h(ChatSystemMessage, {key: message.id, variant: 'divider'}, {default: () => message.text});
  }
  if (message.role === 'user') {
    return h(ChatMessage, {key: message.id, sender: 'user'}, {default: () => [
      message.files?.length ? attachments(message.files) : null,
      h(ChatMessageBubble, {}, {
        default: () => h(ChatTokenizedText, {tokens: mentionTokens}, {default: () => message.text}),
        ...(!compact ? {metadata: () => h(ChatMessageMetadata, {status: message.isSending ? 'sending' : undefined},
          {timestamp: () => time(message.sentAt ?? new Date(message.id))})} : {}),
      }),
    ]});
  }
  const introEnd = message.introText?.length ?? 0;
  const intro = introEnd > 0 ? message.text.slice(0, introEnd) : '';
  const rest = introEnd > 0 ? message.text.slice(introEnd).replace(/^\n+/, '') : message.text;
  return h(ChatMessage, {key: message.id, sender: 'assistant'}, {default: () => [
    (compact ? message.text : intro) ? markdown(compact ? message.text : intro) : null,
    message.toolCalls?.length ? h(ChatToolCalls, {calls: message.toolCalls}) : null,
    !compact && rest ? markdown(rest) : null,
    !compact && !message.isStreaming && message.text ? assistantMetadata(message) : null,
  ]});
}

function panelStory(name: string, title: string, compact: boolean) {
  return story(name, () => {
    const messages = shallowRef<Message[]>(seedMessages());
    const files = ref<string[]>([]);
    const streamingCount = ref(0);
    const input = ref<ChatComposerInputHandle | null>(null);
    const sendTimers = new Set<ReturnType<typeof setTimeout>>();
    const streamTimers = new Set<ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>>();
    let lastMessageId = 4;

    function nextId() {
      lastMessageId = Math.max(Date.now(), lastMessageId + 1);
      return lastMessageId;
    }
    function later(delay: number, callback: () => void, timeouts: Set<ReturnType<typeof setTimeout>>) {
      const timer = setTimeout(() => {
        timeouts.delete(timer);
        callback();
      }, delay);
      timeouts.add(timer);
    }
    function updateAssistant(id: number, changes: Partial<Extract<Message, {role: 'assistant'}>>) {
      messages.value = messages.value.map(message =>
        message.id === id && message.role === 'assistant' ? {...message, ...changes} : message);
    }
    function streamCharacters(id: number, text: string, min: number, spread: number, complete: () => void, prefix = '') {
      let length = 0;
      const timer = setInterval(() => {
        length += min + Math.floor(Math.random() * spread);
        updateAssistant(id, {text: prefix + text.slice(0, length)});
        if (length < text.length) return;
        clearInterval(timer);
        streamTimers.delete(timer);
        complete();
      }, 30);
      streamTimers.add(timer);
    }
    function stream() {
      const id = nextId();
      streamingCount.value += 1;
      messages.value = [...messages.value, {id, role: 'assistant', text: '',
        introText: compact ? undefined : cardReviewIntro, isStreaming: true}];
      const finish = () => {
        updateAssistant(id, {isStreaming: false});
        streamingCount.value -= 1;
      };
      if (compact) {
        streamCharacters(id, panelIntro + '\n\n' + panelResult, 3, 5, finish);
        return;
      }
      streamCharacters(id, cardReviewIntro, 2, 4, () => later(400, () => {
        updateAssistant(id, {toolCalls: calls.map(call => ({...call, status: 'running', duration: undefined}))});
        later(1800, () => {
          updateAssistant(id, {toolCalls: calls});
          later(300, () => streamCharacters(id, cardReviewResult, 3, 5, finish, cardReviewIntro + '\n\n'), streamTimers);
        }, streamTimers);
      }, streamTimers));
    }
    function submit(text: string) {
      const id = nextId();
      messages.value = [...messages.value, {id, role: 'user', text,
        files: files.value.length ? [...files.value] : undefined,
        tokens: compact ? undefined : CONTACTS.filter(contact => text.includes('@' + contact.id)).map(mentionToken),
        isSending: compact ? undefined : true}];
      files.value = [];
      later(compact ? 800 : 2000, () => {
        if (!compact) {
          messages.value = messages.value.map(message =>
            message.id === id && message.role === 'user' ? {...message, isSending: false, sentAt: new Date()} : message);
        }
        stream();
      }, sendTimers);
    }
    function stop() {
      for (const timer of streamTimers) clearTimeout(timer);
      streamTimers.clear();
      streamingCount.value = 0;
      messages.value = messages.value.map(message => message.role === 'assistant' && message.isStreaming
        ? {...message, isStreaming: false}
        : message);
    }
    onBeforeUnmount(() => {
      for (const timer of sendTimers) clearTimeout(timer);
      for (const timer of streamTimers) clearTimeout(timer);
    });

    function renderComposer() {
      return h(ChatComposer, {onSubmit: submit, onStop: stop, isStopShown: streamingCount.value > 0}, {
        ...(files.value.length ? {drawer: () => attachments(files.value, file => { files.value = files.value.filter(x => x !== file); })} : {}),
        'header-actions': () => [
          iconAction('Mention', atSign, () => { input.value?.focus(); input.value?.insertText('@'); }),
          iconAction('Attach', paperclip, () => { files.value = [...files.value, `file-${files.value.length + 1}.tsx`]; }),
        ],
        input: () => h(ChatComposerInput, {ref: input, triggers, placeholder: compact ? 'Ask something...' : 'Ask about the codebase...'}),
        ...(!compact ? {
          'header-context': () => h(Tooltip, {content: '3k / 100k tokens used', placement: 'above'}, {default: () =>
            h(ProgressBar, {label: 'Context', value: 12, variant: 'neutral', isLabelHidden: true, style: {marginInlineEnd: '8px'}}),
          }),
          'footer-actions': () => h(Button, {label: 'Claude Opus', variant: 'ghost', size: 'md'}),
          'send-actions': () => iconAction('Microphone', mic, undefined, 'md'),
        } : {}),
      });
    }
    return () => box(compact ? panelStyle : fullscreenStyle, [
      h(ChatLayout, {}, {
        composer: renderComposer,
        default: () => h(ChatMessageList, {}, {default: () => messages.value.map(message => transcript(message, compact))}),
      }),
    ], compact ? 'panel-view' : undefined);
  }, {title, layout: 'fullscreen'});
}

function plainMessage(sender: 'user' | 'assistant', text: string) {
  return h(ChatMessage, {key: text, sender}, {default: () => h(ChatMessageBubble, {}, {default: () => text})});
}
function composer(placeholder: string) { return h(ChatComposer, {onSubmit: noop, placeholder}); }
function fixed(name: string, title: string, render: () => VNode, layout: Fixture['layout'] = 'fullscreen') {
  return story(name, () => render, {title, layout});
}
const densities = ['compact', 'balanced', 'spacious'] as const;
export default [
  panelStory('FullAIChat', 'Full AI Chat', false),
  panelStory('PanelView', 'Panel View', true),
  fixed('WithEmptyState', 'Empty State', () => box(fullscreenStyle, [
    h(ChatLayout, {}, {
      composer: () => composer('Start a conversation…'),
      'empty-state': () => h(EmptyState, {title: 'No messages yet', description: 'Start a conversation by typing below.'}),
      default: () => [],
    }),
  ])),
  fixed('Densities', 'Densities', () => box({display: 'flex', gap: '16px', height: fullHeight, padding: '16px', boxSizing: 'border-box'},
    densities.map(density => h('div', {key: density, style: {
      flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}, [
      h('strong', {style: {paddingBlockEnd: '8px'}}, density),
      h(ChatLayout, {density}, {
        composer: () => composer('Reply…'),
        default: () => h(ChatMessageList, {density}, {default: () => [
          h(ChatSystemMessage, {variant: 'divider'}, {default: () => 'Today'}),
          plainMessage('user', 'How does density change the layout?'),
          plainMessage('assistant', 'It sets the dock padding, the message column width, and the height of the blur behind the composer.'),
        ]}),
      }),
    ])))),
  fixed('ScrollAffordanceStates', 'Scroll Affordance States', () => box({padding: '16px'}, [
    h('button', {type: 'button'}, 'Before chat'),
    box({height: '420px', marginBlockStart: '12px', display: 'flex', flexDirection: 'column', overflow: 'hidden'}, [
      h(ChatLayout, {}, {
        composer: () => composer('Reply…'),
        default: () => h(ChatMessageList, {}, {default: () => AFFORDANCE_TURNS.map((text, index) =>
          plainMessage(index % 2 === 0 ? 'user' : 'assistant', text),
        )}),
      }),
    ]),
  ])),
  fixed('ScrollButtonStates', 'Scroll Button States', () => box({
    display: 'flex', flexDirection: 'column', gap: '12px', padding: '24px', width: '360px',
  }, [
    {id: 'hidden', isVisible: false},
    {id: 'visible-collapsed', isVisible: true},
    {id: 'visible-labelled', isVisible: true, label: 'New messages'},
    {id: 'visible-long-label', isVisible: true, label: 'Neue Nachrichten unterhalb dieser Stelle'},
  ].map(({id, ...props}) => h('div', {key: id, 'data-scroll-button-state': id}, [
    h(ChatLayoutScrollButton, {...props, onClick: noop}),
  ]))), 'centered'),
] satisfies readonly Fixture[];
