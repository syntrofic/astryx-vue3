// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, nextTick, type VNodeChild} from 'vue';
import {
  ChatComposerDrawer,
  type ChatComposerDrawerProps,
} from '@syntrofic/core/Chat';
import {Token} from '@syntrofic/core/Token';
import type {Fixture} from './storyCatalog';
import {advanceChatStoryTab, pressChatStoryControl} from './chatInputStoryHelpers';

function attachments() {
  return [
    h(Token, {label: 'design-spec.pdf', onRemove: () => {}}),
    h(Token, {label: 'api-schema.json', onRemove: () => {}}),
  ];
}

function example(
  name: string,
  props: ChatComposerDrawerProps,
  children: () => VNodeChild = attachments,
  after?: () => VNodeChild,
  play?: Fixture['play'],
): Fixture {
  return {
    name,
    layout: 'centered',
    props: {defaultIsCollapsed: false, ...props},
    fullscreenArgs: ['label', 'count', 'defaultIsCollapsed'],
    play,
    view: defineComponent({
      inheritAttrs: false,
      setup: (_, {attrs}) => () =>
        h('div', {style: {width: '480px', maxWidth: '100%'}}, [
          h(ChatComposerDrawer, {...props, ...attrs, key: String(attrs.defaultIsCollapsed)}, {default: children}),
          after?.(),
        ]),
    }),
  };
}

function requireValue<T>(value: T | null | undefined, message: string): T {
  if (value == null) throw new Error(message);
  return value;
}

function check(test: unknown, message: string) {
  if (!test) throw new Error(message);
}

async function replayCollapsed(canvas: HTMLElement, signal: AbortSignal) {
  if (signal.aborted) return;
  const toggle = requireValue(
    canvas.querySelector<HTMLElement>('[role="button"][aria-controls]'),
    'Drawer toggle missing',
  );
  const id = requireValue(
    toggle.getAttribute('aria-controls'),
    'Drawer control relation missing',
  );
  const region = requireValue(
    canvas.ownerDocument.getElementById(id),
    'Drawer region missing',
  );
  const child = requireValue(
    canvas.querySelector<HTMLElement>('[data-audit-child]'),
    'Drawer child missing',
  );
  const after = requireValue(
    canvas.querySelector<HTMLElement>('[data-audit-after]'),
    'After drawer control missing',
  );

  check(
    toggle.getAttribute('aria-expanded') === 'false' &&
      region.hasAttribute('inert'),
    'Collapsed drawer is interactive',
  );
  advanceChatStoryTab(canvas);
  check(
    canvas.ownerDocument.activeElement === toggle,
    'Drawer toggle did not receive focus',
  );
  advanceChatStoryTab(canvas);
  check(
    canvas.ownerDocument.activeElement === after,
    'Next focus after a collapsed drawer is wrong',
  );

  pressChatStoryControl(toggle);
  await nextTick();
  if (signal.aborted) return;
  check(
    toggle.getAttribute('aria-expanded') === 'true' &&
      !region.hasAttribute('inert'),
    'Drawer did not expand',
  );
  advanceChatStoryTab(canvas);
  check(
    canvas.ownerDocument.activeElement === child,
    'Expanded drawer child did not receive focus',
  );
}

function replayKeyboardFocus(canvas: HTMLElement, signal: AbortSignal) {
  if (signal.aborted) return;
  const toggle = requireValue(
    canvas.querySelector<HTMLElement>('[role="button"][aria-controls]'),
    'Drawer toggle missing',
  );
  const win = requireValue(
    canvas.ownerDocument.defaultView,
    'Drawer window missing',
  );
  advanceChatStoryTab(canvas);
  check(
    canvas.ownerDocument.activeElement === toggle,
    'Drawer toggle did not receive focus',
  );
  const style = win.getComputedStyle(toggle);
  check(
    Number.parseFloat(style.outlineWidth) >= 2 && style.outlineStyle !== 'none',
    'Keyboard focus ring missing',
  );
}

const stories: readonly Fixture[] = [
  example('Expanded', {count: 2, label: 'Attachments'}),
  example(
    'Collapsed',
    {count: 1, label: 'Attachment', defaultIsCollapsed: true},
    () =>
      h(
        'button',
        {type: 'button', 'data-audit-child': ''},
        'Remove attachment',
      ),
    () => h('button', {type: 'button', 'data-audit-after': ''}, 'After drawer'),
    replayCollapsed,
  ),
  example('CustomCollapsedSummary', {
    count: 2,
    label: 'Attachments',
    collapsedSummary: h('span', '2 files ready'),
    defaultIsCollapsed: true,
  }),
  example(
    'KeyboardFocus',
    {count: 2, label: 'Attachments'},
    attachments,
    undefined,
    replayKeyboardFocus,
  ),
];
export default stories;
