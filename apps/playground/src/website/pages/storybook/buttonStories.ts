// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, reactive, ref, type CSSProperties, type VNodeChild} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button, type ButtonProps, type ButtonVariant} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Heading} from '@syntrofic/core/Heading';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {TextInput} from '@syntrofic/core/TextInput';
import {DeleteIcon, SettingsIcon} from '../../../templates/shared/templateIcons';
import type {Fixture} from './storyCatalog';
import {storyButton, waitForStoryElement} from './storyInteractions';

const rowStyle: CSSProperties = {display: 'flex', gap: '12px'};
const columnStyle: CSSProperties = {display: 'flex', flexDirection: 'column', gap: '16px'};
const captionStyle: CSSProperties = {fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '8px'};
const iconStyle: CSSProperties = {width: '16px', height: '16px'};
const variants = ['primary', 'secondary', 'ghost', 'destructive'] as const;

const row = (children: VNodeChild[], center = false) =>
  h('div', {style: center ? {...rowStyle, alignItems: 'center'} : rowStyle}, children);
const button = (props: ButtonProps, children?: () => VNodeChild) =>
  h(Button, {...props}, children ? {default: children} : undefined);
const settings = () => h(SettingsIcon, {style: iconStyle});
const trash = () => h(DeleteIcon, {style: iconStyle});
const count = (variant: 'info' | 'neutral' | 'error', label: number | string) =>
  h(Badge, {variant, label});
const sizes = () => row([
  button({label: 'Small', variant: 'primary', size: 'sm'}),
  button({label: 'Medium', variant: 'primary', size: 'md'}),
  button({label: 'Large', variant: 'primary', size: 'lg'}),
], true);

function story(name: string, render: () => VNodeChild): Fixture {
  return {name, view: defineComponent({name: `Button${name}`, setup: () => render})};
}

const buttonArgOptions = {
  variant: ['primary', 'secondary', 'ghost', 'destructive'],
  size: ['sm', 'md', 'lg'],
  elevation: ['none', 'low', 'med', 'high'],
} as const;
function argsStory(name: string, props: ButtonProps): Fixture {
  return {
    name,
    props: {size: 'md', elevation: 'none', isDisabled: false, isLoading: false, ...props},
    argOptions: buttonArgOptions,
    fullscreenArgs: ['label', 'isDisabled', 'isLoading'],
  };
}

const ReviewersCard = defineComponent({
  name: 'ButtonReviewersCard',
  setup() {
    const emails = ref('');
    return () => h(Card, {maxWidth: 560}, {default: () => h(VStack, {gap: 4}, {default: () => [
      h(HStack, {gap: 2, vAlign: 'center'}, {default: () => [
        h(StackItem, {size: 'fill'}, {default: () => h(Heading, {level: 3, maxLines: 1}, () => 'Design review')}),
        button({label: 'Request review from the design team', size: 'sm'}),
        h(IconButton, {
          label: 'More review options', icon: h(Icon, {icon: 'moreHorizontal'}), variant: 'ghost', size: 'sm',
        }),
      ]}),
      h(TextInput, {
        label: 'Reviewer emails', placeholder: 'name@example.com', value: emails.value,
        onChange: (value: string) => { emails.value = value; },
      }),
      h(HStack, {gap: 2, hAlign: 'end'}, {default: () => [
        h(StackItem, {size: 'static'}, {default: () => button({label: 'Cancel', variant: 'secondary'})}),
        button({label: 'Send invitations to all 12 reviewers', variant: 'primary'}),
      ]}),
    ]})});
  },
});

const TouchTargets = defineComponent({
  name: 'ButtonTouchTargets',
  emits: {action: (_label: string, _value: unknown) => true},
  setup(_props, {emit}) {
    const taps = reactive({bold: 0, italic: 0, underline: 0, undo: 0, redo: 0});
    const query = ref('quarterly report');
    const target = (key: keyof typeof taps, label: string, icon: typeof SettingsIcon) =>
      h(IconButton, {
        label, size: 'sm', variant: 'ghost', icon: h(Icon, {icon}),
        onClick: () => {
          taps[key] += 1;
          emit('action', label, taps[key]);
        },
      });
    return () => h(VStack, {gap: 3, hAlign: 'start'}, {default: () => [
      h(HStack, {gap: 1}, {default: () => [
        target('bold', 'Bold', SettingsIcon),
        target('italic', 'Italic', DeleteIcon),
        target('underline', 'Underline', SettingsIcon),
      ]}),
      h('output', {'aria-label': 'Taps'}, `Bold ${taps.bold}, Italic ${taps.italic}, Underline ${taps.underline}`),
      h('div', {style: {display: 'grid', gridTemplateColumns: 'auto auto', gap: '4px'}}, [
        target('undo', 'Undo', SettingsIcon),
        h('span'),
        h('span'),
        target('redo', 'Redo', DeleteIcon),
      ]),
      h('output', {'aria-label': 'Offset taps'}, `Undo ${taps.undo}, Redo ${taps.redo}`),
      h(TextInput, {
        label: 'Search', value: query.value, hasClear: true,
        onChange: (value: string) => { query.value = value; },
      }),
    ]});
  },
});

const replayTouchTargets: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Expected a button canvas window');
  // Viewport width alone cannot change the browser’s primary pointer.
  if (!view.matchMedia('(pointer: coarse)').matches) return;
  const target = async (label: string) => {
    const button = await waitForStoryElement(canvas, signal, () => {
      const node = storyButton(canvas, label);
      return node?.style.getPropertyValue('--astryx-hit-inset-top') ? node : undefined;
    });
    const inset = (side: string) => parseFloat(button.style.getPropertyValue(`--astryx-hit-inset-${side}`) || '0');
    return {button, rect: button.getBoundingClientRect(), inset};
  };
  const bold = await target('Bold');
  const italic = await target('Italic');
  const gap = italic.rect.left - bold.rect.right;
  if (italic.rect.height >= 44 || italic.inset('left') > gap / 2 + 0.5 ||
      bold.inset('right') > gap / 2 + 0.5 || italic.inset('top') <= 0) {
    throw new Error('Expected the hit bands to grow without claiming the neighboring button');
  }
  const midY = italic.rect.top + italic.rect.height / 2;
  const taps = canvas.querySelector('output[aria-label="Taps"]');
  for (const [x, y, button, expected] of [
    [italic.rect.left - 0.75, midY, italic.button, 'Bold 0, Italic 1, Underline 0'],
    [bold.rect.right + 0.75, midY, bold.button, 'Bold 1, Italic 1, Underline 0'],
    [italic.rect.left + italic.rect.width / 2, italic.rect.top - italic.inset('top') + 1,
      italic.button, 'Bold 1, Italic 2, Underline 0'],
  ] as const) {
    const hit = doc.elementFromPoint(x, y)?.closest('button');
    if (hit !== button) throw new Error('The wrong button owned a hit-band point');
    hit.click();
    await waitForStoryElement(canvas, signal, () => taps?.textContent === expected ? hit : undefined);
  }

  const undo = await target('Undo');
  const redo = await target('Redo');
  const offsetX = Math.ceil(undo.rect.right) + 1;
  const offsetY = Math.floor(redo.rect.top) + 3;
  if (offsetX > undo.rect.right + undo.inset('right') || offsetY > undo.rect.bottom + undo.inset('bottom') ||
      redo.rect.left - offsetX >= offsetY - undo.rect.bottom || doc.elementFromPoint(offsetX, offsetY)?.closest('button') === undo.button) {
    throw new Error('An offset point closer to Redo was claimed by Undo');
  }

  const clear = await target('Clear Search');
  const input = canvas.querySelector<HTMLInputElement>('input[type="text"]');
  if (!input) throw new Error('Expected the Search field');
  const inputBox = input.getBoundingClientRect();
  const y = clear.rect.top + clear.rect.height / 2;
  if (clear.inset('left') > Math.max(0, (clear.rect.left - inputBox.right) / 2) + 0.5 ||
      doc.elementFromPoint(inputBox.right - 2, y) !== input || input.value !== 'quarterly report') {
    throw new Error('The clear button infringed on the text input');
  }
  const hit = doc.elementFromPoint(clear.rect.left + clear.rect.width / 2,
    clear.rect.bottom + clear.inset('bottom') - 1)?.closest('button');
  if (clear.inset('bottom') <= 1 || hit !== clear.button) throw new Error('The clear button lost its lower hit band');
  hit.click();
  await waitForStoryElement(canvas, signal, () => input.value === '' ? input : undefined);
};

function link(label: string, variant: ButtonVariant, props?: Partial<ButtonProps>) {
  return button({label, href: 'https://example.com', variant, ...props});
}

const stories: readonly Fixture[] = [
  argsStory('Primary', {label: 'Primary Button', variant: 'primary'}),
  argsStory('Secondary', {label: 'Secondary Button', variant: 'secondary'}),
  argsStory('Ghost', {label: 'Ghost Button', variant: 'ghost'}),
  argsStory('Destructive', {label: 'Delete', variant: 'destructive'}),
  argsStory('Loading', {label: 'Loading...', variant: 'primary', isLoading: true}),
  argsStory('Disabled', {label: 'Disabled', variant: 'primary', isDisabled: true}),
  story('SizeVariants', sizes),
  story('IconOnly', () => row([
    button({label: 'Settings', variant: 'ghost', icon: settings(), isIconOnly: true}),
    button({label: 'Delete', variant: 'destructive', icon: trash(), isIconOnly: true}),
  ])),
  story('IconWithText', () => row([
    button({
      label: 'Settings',
      variant: 'secondary',
      icon: h(SettingsIcon, {'data-testid': 'button-leading-icon', style: iconStyle}),
    }, () => h('span', {'data-testid': 'button-label'}, 'Settings')),
    button({label: 'Delete', variant: 'destructive', icon: trash()}),
  ])),
  story('WithEndSlot', () => row([
    button({label: 'Messages', variant: 'primary', endContent: count('info', 3)}),
    button({label: 'Notifications', variant: 'secondary', endContent: count('neutral', 'New')}),
  ], true)),
  story('IconAndEndSlot', () => row([
    button({label: 'Settings', variant: 'secondary', icon: settings(), endContent: count('info', 'New')}),
    button({label: 'Delete', variant: 'destructive', icon: trash(), endContent: count('error', 5)}),
  ], true)),
  story('AllVariants', () => h('div', {style: {...columnStyle, gap: '12px', maxWidth: '600px'}}, [
    row(variants.map(variant => button({variant, label: variant[0].toUpperCase() + variant.slice(1)}))),
    row(variants.map(variant => button({variant, label: 'Loading...', isLoading: true}))),
    row(variants.map(variant => button({variant, label: 'Disabled', isDisabled: true}))),
    row([
      button({label: 'Settings', variant: 'ghost', icon: settings(), isIconOnly: true}),
      button({label: 'Settings', variant: 'secondary', icon: settings()}),
      button({label: 'Delete', variant: 'destructive', icon: trash(), isIconOnly: true}),
    ]),
    sizes(),
    row([
      button({label: 'With Badge', variant: 'primary', endContent: count('info', 3)}),
      button({label: 'With Badge', variant: 'secondary', endContent: count('neutral', 'New')}),
      button({label: 'Icon + Badge', variant: 'ghost', icon: settings(), endContent: count('info', 5)}, () => 'Settings'),
    ]),
  ])),
  story('LinkButton', () => h('div', {style: columnStyle}, [
    row([
      link('Visit Example', 'primary'),
      link('Open in new tab', 'secondary', {target: '_blank', rel: 'noopener noreferrer'}),
      link('Ghost link', 'ghost'),
    ], true),
    row([
      link('Disabled link', 'primary', {isDisabled: true}),
      link('Loading link', 'primary', {isLoading: true}),
    ], true),
    row([
      link('Settings', 'secondary', {icon: settings()}),
      link('Icon-only link', 'ghost', {icon: settings(), isIconOnly: true}),
    ], true),
  ])),
  story('Truncation', () => h('div', {style: columnStyle}, [
    h('div', [
      h('p', {style: captionStyle}, '200px container — label truncates with ellipsis'),
      h('div', {style: {width: '200px', border: '1px dashed #ccc', padding: '4px'}}, [
        button({label: 'A very long button label that overflows', variant: 'primary', icon: settings()}),
      ]),
    ]),
    h('div', [
      h('p', {style: captionStyle}, 'Flex row with limited space — button shrinks gracefully'),
      h('div', {style: {...rowStyle, gap: '8px', maxWidth: '320px'}}, [
        h('div', {style: {flex: 1, minWidth: 0}}, [
          button({label: 'Submit this extremely long form action', variant: 'primary', width: '100%'}),
        ]),
        button({label: 'Cancel', variant: 'secondary'}),
      ]),
    ]),
    h('div', [
      h('p', {style: captionStyle}, 'Unconstrained — renders at natural width'),
      button({label: 'A very long button label that shows fully', variant: 'primary', icon: settings()}),
    ]),
  ])),
  story('NarrowRows', () => h('div', {
    style: {display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'flex-start'},
  }, [320, 390, 600].map(width => h('div', {key: width, style: {width: `${width}px`}}, [
    h('p', {style: captionStyle}, `${width}px`),
    h(ReviewersCard),
  ])))),
  story('Elevations', () => h('div', {
    style: {...rowStyle, gap: '24px', alignItems: 'center'},
  }, (['none', 'low', 'med', 'high'] as const).map(elevation =>
    h('div', {key: elevation, style: {textAlign: 'center'}}, [
      h('p', {style: captionStyle}, `elevation="${elevation}"`),
      button({label: elevation, variant: 'primary', elevation}),
    ]),
  ))),
  {name: 'TouchTargets', view: TouchTargets, play: replayTouchTargets},
];

export default stories;
