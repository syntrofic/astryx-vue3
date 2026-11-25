// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, markRaw, ref, type CSSProperties, type VNodeChild} from 'vue';
import {Switch, type SwitchProps} from '@syntrofic/core/Switch';
import {MoonIcon, NotificationIcon, ShieldIcon} from '../../../templates/shared/templateIcons';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

// CloudArrowUpIcon from Heroicons v2.2.0 (MIT; see templates/shared/LICENSE.heroicons).
const CloudArrowUpIcon = markRaw(defineComponent({
  name: 'CloudArrowUpIcon',
  setup: () => () => h('svg', {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5',
    'aria-hidden': 'true', 'data-slot': 'icon',
  }, [
    h('path', {'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      d: 'M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z'}),
  ]),
}));
const bell = markRaw(NotificationIcon);
const moon = markRaw(MoonIcon);
const shield = markRaw(ShieldIcon);
const stack: CSSProperties = {display: 'flex', flexDirection: 'column', gap: '16px'};
const panel: CSSProperties = {...stack, maxWidth: '400px'};
const args = {labelPosition: ['start', 'end'], labelSpacing: ['hug', 'spread']};

const switchInput = (canvas: HTMLElement, signal: AbortSignal) =>
  waitForStoryElement(canvas, signal, () => canvas.querySelector<HTMLInputElement>('input[role="switch"]'));

const playDefault: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const input = await switchInput(canvas, signal);
  let changes = 0;
  const count = () => { changes++; };
  input.addEventListener('change', count);
  try {
    input.click();
    await waitForStoryElement(canvas, signal, () => input.checked ? input : undefined);
    if (changes !== 1) throw new Error('Expected one native change when activating the switch');
  } finally {
    input.removeEventListener('change', count);
  }
};

function playInert(attribute: 'aria-disabled' | 'aria-busy'): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    const input = await switchInput(canvas, signal);
    if (input.getAttribute(attribute) !== 'true') throw new Error(`Expected ${attribute} on the switch`);
    const wasOn = input.checked;
    input.click();
    await waitForStoryElement(canvas, signal, () => input.checked === wasOn ? input : undefined);
  };
}

const playRemote: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const input = await switchInput(canvas, signal);
  const update = await waitForStoryElement(canvas, signal, () =>
    Array.from(canvas.querySelectorAll('button')).find(button => button.textContent?.trim() === 'Turn on remotely'),
  );
  if (input.checked) throw new Error('Expected the switch to start off');
  update.click();
  await waitForStoryElement(canvas, signal, () => input.checked ? input : undefined);
};

const playBesideLink: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const input = await switchInput(canvas, signal);
  const link = await waitForStoryElement(canvas, signal, () => canvas.querySelector<HTMLAnchorElement>('a[href$="#wifi-details"]'));
  link.click();
  await waitForStoryElement(canvas, signal, () =>
    canvas.ownerDocument.defaultView?.location.hash.endsWith('#wifi-details') && !input.checked ? link : undefined,
  );
  input.click();
  await waitForStoryElement(canvas, signal, () => input.checked ? input : undefined);
};

const switchControlArgs = {
  value: false,
  isLabelHidden: false,
  description: undefined,
  isDisabled: false,
  disabledMessage: undefined,
  isOptional: false,
  isRequired: false,
  labelPosition: 'end',
  labelSpacing: 'hug',
} as const;
const fullscreenArgs = ['label', ...Object.keys(switchControlArgs)];

function fixture(name: string, props: SwitchProps, play?: Fixture['play']): Fixture {
  return {
    name, props: {...switchControlArgs, ...props}, argOptions: args, play, fullscreenArgs,
    controlled: {onChange: 'value'},
  };
}

type Action = (label: string, value: boolean) => void;
function story(name: string, setup: (action: Action) => () => VNodeChild, title?: string, play?: Fixture['play']): Fixture {
  return {
    name,
    title,
    play,
    view: defineComponent({
      name: `SwitchStory${name}`,
      emits: {action: (_label: string, _value: boolean) => true},
      setup(_props, {emit}) {
        return setup((label, value) => emit('action', label, value));
      },
    }),
  };
}

function collection(name: string, options: readonly SwitchProps[], style = panel, title?: string): Fixture {
  return story(name, action => {
    const values = ref(options.map(option => option.value ?? false));
    return () => h('div', {style}, options.map((option, index) => h(Switch, {
      ...option, key: option.label, value: values.value[index],
      onChange: (next: boolean) => {
        values.value[index] = next;
        action(option.label, next);
      },
    })));
  }, title);
}

const spread: Fixture = {
  name: 'LabelSpacingSpread',
  props: {...switchControlArgs, label: 'Enable notifications', labelPosition: 'start', labelSpacing: 'spread'},
  argOptions: args,
  fullscreenArgs,
  view: defineComponent({
    name: 'SwitchLabelSpacingSpread',
    inheritAttrs: false,
    emits: {action: (_label: string, _value: boolean, _field: string) => true},
    setup(_props, {attrs, emit}) {
      return () => h('div', {style: {width: '300px', border: '1px solid #ccc', padding: '16px'}}, [
        h(Switch, {
          ...attrs, label: String(attrs.label), value: attrs.value === true,
          onChange: (next: boolean) => emit('action', String(attrs.label), next, 'value'),
        }),
      ]);
    },
  }),
};

const controlledUpdate: Fixture = {
  name: 'ControlledUpdate',
  play: playRemote,
  props: {label: 'Sync photos'},
  view: defineComponent({
    name: 'SwitchControlledUpdate',
    props: {label: {type: String, required: true}},
    emits: {action: (_label: string, _value: boolean) => true},
    setup(props, {emit}) {
      const value = ref(false);
      function update(next: boolean, label: string) {
        value.value = next;
        emit('action', label, next);
      }
      return () => h('div', {style: {...stack, alignItems: 'flex-start', gap: '12px'}}, [
        h(Switch, {label: props.label, value: value.value, onChange: (next: boolean) => update(next, props.label)}),
        h('button', {type: 'button', onClick: () => update(true, 'Turn on remotely')}, 'Turn on remotely'),
      ]);
    },
  }),
};

const error: SwitchProps = {
  label: 'Accept terms and conditions', isRequired: true,
  status: {type: 'error', message: 'You must accept the terms to continue'},
};
const warning: SwitchProps = {
  label: 'Share usage data', description: 'Help us improve by sharing anonymous usage statistics', value: true,
  status: {type: 'warning', message: 'This data may be shared with partners'},
};
const success: SwitchProps = {
  label: 'Two-factor authentication', labelIcon: shield, value: true,
  status: {type: 'success', message: 'Your account is now more secure'},
};

const stories: readonly Fixture[] = [
  fixture('Default', {label: 'Enable notifications'}, playDefault),
  fixture('On', {label: 'Notifications enabled', value: true}),
  fixture('WithDescription', {label: 'Dark mode', description: 'Switch to a darker color scheme for reduced eye strain.'}),
  fixture('WithHiddenLabel', {label: 'Toggle row', isLabelHidden: true}),
  fixture('Disabled', {label: 'Premium feature', description: 'Upgrade to enable this option', isDisabled: true}, playInert('aria-disabled')),
  fixture('DisabledOn', {label: 'Feature enabled', value: true, isDisabled: true}),
  fixture('Required', {label: 'Accept terms and conditions', isRequired: true}),
  fixture('Optional', {label: 'Subscribe to newsletter', isOptional: true}),
  fixture('WithLabelIcon', {label: 'Enable notifications', description: 'Receive alerts when important events occur', labelIcon: bell}),
  fixture('WithLabelTooltip', {label: 'Auto-save', labelTooltip: 'Automatically save your changes as you work', labelIcon: CloudArrowUpIcon}),
  fixture('LabelPositionStart', {label: 'Enable dark mode', labelPosition: 'start', labelIcon: moon}),
  spread,
  collection('AllVariations', [
    {label: 'Off state'}, {label: 'On state', value: true},
    {label: 'Disabled off', isDisabled: true}, {label: 'Disabled on', value: true, isDisabled: true},
    {label: 'With description', description: 'Additional context for this setting'},
  ]),
  collection('LabelIconVariations', [
    {label: 'Notifications', description: 'Receive push notifications', labelIcon: bell},
    {label: 'Dark mode', description: 'Use dark color scheme', labelIcon: moon, value: true},
    {label: 'Two-factor authentication', description: 'Add an extra layer of security', labelIcon: shield, isDisabled: true},
  ]),
  collection('LabelPositionComparison', [
    {label: 'Label at end (default)', labelPosition: 'end'},
    {label: 'Label at start', labelPosition: 'start'},
  ]),
  collection('SpreadSpacingExample', [
    {label: 'Enable notifications', labelPosition: 'start', labelSpacing: 'spread', labelIcon: bell},
    {label: 'Dark mode', value: true, labelPosition: 'start', labelSpacing: 'spread', labelIcon: moon},
    {label: 'Auto-save', labelPosition: 'start', labelSpacing: 'spread', labelIcon: CloudArrowUpIcon,
      labelTooltip: 'Save changes automatically as you work'},
  ], {...stack, width: '350px', border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px'}),
  fixture('WithErrorStatus', error),
  fixture('WithWarningStatus', warning),
  fixture('WithSuccessStatus', success),
  collection('StatusVariations', [error, warning, success], {...panel, gap: '24px'}),
  fixture('DisabledWithMessage', {label: 'Enable notifications', isDisabled: true, disabledMessage: 'Notifications are turned off org-wide'}),
  controlledUpdate,
  fixture('Loading', {label: 'Sync photos', isLoading: true}, playInert('aria-busy')),
  collection('PressedState', [
    {label: 'Off — press and hold'},
    {label: 'On — press and hold', value: true},
    {label: 'Disabled — no pressed state', isDisabled: true},
  ], stack, 'Pressed state'),
  story('BesideALink', action => {
    const value = ref(false);
    const route = typeof window === 'undefined' ? '' : window.location.hash.split('#')[1];
    const details = route ? `#${route}#wifi-details` : '#wifi-details';
    return () => h('div', {style: {display: 'flex', alignItems: 'center', gap: '8px'}}, [
      h(Switch, {label: 'Wi-Fi', isLabelHidden: true, size: 'sm', value: value.value, onChange: (next: boolean) => {
        value.value = next;
        action('Wi-Fi', next);
      }}),
      h('a', {href: details}, 'Details'),
    ]);
  }, 'Beside a link', playBesideLink),
  collection('InScrollingList', Array.from({length: 24}, (_, index) => ({
    label: `Setting ${index + 1}`, value: index % 3 === 0,
  })), {...stack, gap: '20px'}, 'In a scrolling list'),
];

export default stories;
