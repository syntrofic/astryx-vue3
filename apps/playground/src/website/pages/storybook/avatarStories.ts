// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h} from 'vue';
import {Avatar, type AvatarProps, type AvatarStatusDotVariant} from '@syntrofic/core/Avatar';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {avatar, column, dot, exampleLink, heading, portrait, row, shapes, sizes, story} from './avatarStoryHelpers';
import {CheckIcon, ClockIcon, XMarkIcon} from './avatarStoryIcons';
import {waitForStoryElement} from './storyInteractions';

const givenNames = ['TY', 'XS', 'SM', 'MD', 'LG'];
const numericSizes = [20, 32, 48, 72, 96, 128] as const;
const longName = 'Maria Fernanda de la Cruz y Villalobos';
const broken = 'https://invalid-url.example/broken.jpg';
const alsoBroken = 'https://also-invalid.example/broken.jpg';
const presence = [
  ['ON', 'success', 'Online'],
  ['OF', 'neutral', 'Offline'],
  ['BU', 'error', 'Busy'],
] as const;

const RouterLink = defineComponent({
  inheritAttrs: false,
  setup(_props, {attrs, slots}) {
    return () => h('a', {...attrs, 'data-router-link': ''}, slots.default?.());
  },
});
const PresenceDot = defineComponent({
  props: {presence: String},
  setup: props => () => dot({variant: 'success', label: props.presence}),
});

const fallbackScale = defineTheme({
  name: 'avatar-fallback-scale',
  components: {'avatar-fallback': {
    base: {fontWeight: 'var(--font-weight-normal)', color: 'var(--color-text-blue)', backgroundColor: 'var(--color-background-blue)'},
    'size:xsm': {fontSize: '8px'},
    'size:sm': {fontSize: '9px'},
    'size:md': {fontSize: '13px'},
    'size:lg': {fontSize: '16px'},
    'size:xl': {fontSize: '40px'},
  }},
});
const fallbackBackground = defineTheme({
  name: 'avatar-fallback-background',
  components: {'avatar-fallback': {
    base: {backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)'},
  }},
});

function single(name: string, props: AvatarProps): Fixture {
  return {
    name,
    view: Avatar,
    props: {src: undefined, fallbackSrc: undefined, alt: undefined, tooltip: undefined, shape: 'circle', ...props, status: false},
    argOptions: {shape: shapes},
    argMappings: {status: value => value === true ? dot({label: 'Online'}) : undefined},
    fullscreenArgs: ['name', 'src', 'fallbackSrc', 'alt', 'tooltip', 'status'],
  };
}

function namedSizes() {
  return row(sizes.map((size, index) => avatar({size, name: givenNames[index]})));
}

function statusDemo(props: AvatarProps, label: string, variant?: AvatarStatusDotVariant, icon?: typeof CheckIcon) {
  return avatar({...props}, () => dot({label, variant}, icon));
}

function defaultBackgroundRow() {
  return row([avatar({name: 'Ada Lovelace', size: 'lg'}), avatar({name: 'Grace Hopper', size: 'lg'}), avatar({size: 'lg'})]);
}

const replayInitials: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const fallbacks = await waitForStoryElement(canvas, signal, () => {
    const initials = Array.from(canvas.querySelectorAll('.astryx-avatar-fallback'))
      .filter(element => !element.querySelector('svg'));
    return initials.length ? initials : undefined;
  });
  if (fallbacks.some(element => {
    const content = getComputedStyle(element, '::before').content;
    return !/\S/.test(content) || ['none', 'normal', '""'].includes(content);
  })) throw new Error('Expected initials to be painted through generated content');
};

const replayInteractive: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const grace = await waitForStoryElement(canvas, signal, () =>
    canvas.querySelector<HTMLAnchorElement>('a[aria-label="Grace Hopper"]'),
  );
  const fallback = grace.querySelector('.astryx-avatar-fallback');
  if (!fallback || grace.textContent?.trim() || !getComputedStyle(fallback, '::before').content.includes('GH') ||
    canvas.querySelector('[data-initials]') ||
    !canvas.querySelector('button[aria-label*="Dorothy Vaughan"]')?.getClientRects().length) {
    throw new Error('Expected named avatar controls and visually generated initials');
  }
  grace.focus();
  await waitForStoryElement(canvas, signal, () =>
    Array.from(canvas.ownerDocument.querySelectorAll<HTMLElement>('[role="tooltip"]'))
      .find(tooltip => (tooltip.getAttribute('aria-label') ?? tooltip.textContent?.trim()) === 'Grace Hopper' &&
        tooltip.getClientRects().length > 0),
  );
};

const fixtures: readonly Fixture[] = [
  single('Default', {name: 'John Doe', size: 'lg'}),
  single('WithImage', {src: portrait(1), name: 'Jane Smith', size: 'lg'}),
  story('AllSizes', () => column([heading('Named Sizes'), namedSizes()])),
  story('WithImages', () => column([
    heading('With Images (Different Sizes)'),
    row(sizes.map((size, index) => avatar({size, src: portrait(index + 1), name: `User ${index + 1}`}))),
  ])),
  story('InitialsFallback', () => column([
    heading('Initials Fallback'),
    row(['John Doe', 'Alice', 'Bob Smith Johnson', 'Dr. Sarah Connor'].map(name => avatar({name, size: 'lg'}))),
  ]), {play: replayInitials}),
  story('NoImageNoName', () => column([
    heading('Default Icon (No Image or Name)'), row(sizes.map(size => avatar({size}))),
  ])),
  story('FallbackChain', () => column([
    heading('Fallback Chain Demo'),
    row(([
      ['Valid src', {src: portrait(10), name: 'Test User'}],
      ['Invalid src, valid fallbackSrc', {src: broken, fallbackSrc: portrait(11), name: 'Test User'}],
      ['Both invalid, has name', {src: broken, fallbackSrc: alsoBroken, name: 'Test User'}],
      ['All invalid, no name', {src: broken}],
    ] as const).map(([label, props]) => h('div', {key: label}, [heading(label, 'p'), avatar({...props, size: 'xl'})]))),
  ])),
  story('WithStatus', () => column([
    heading('With Status Indicators'),
    row(([
      ['Online User', 'success', 'Online'], ['Offline User', 'neutral', 'Offline'], ['Busy User', 'error', 'Busy'],
    ] as const).map(([name, variant, label], index) => statusDemo({name, src: portrait(20 + index), size: 'xl'}, label, variant))),
  ])),
  story('StatusLabelSources', () => column([
    heading('Every route to a status in the accessible name'),
    row([
      statusDemo({name: 'Ada Lovelace', size: 'xl'}, 'Online', 'success'),
      avatar({name: 'Grace Hopper', size: 'xl'}, () => h(PresenceDot, {presence: 'Online'})),
      statusDemo({name: 'Katherine Johnson', size: 'xl'}, 'On leave', 'neutral'),
    ]),
  ])),
  story('StatusAcrossAllSizes', () => column([
    heading('Status dot scales proportionally with avatar size'),
    heading('Named Sizes'),
    row(sizes.map((size, index) => statusDemo({name: givenNames[index], size}, 'Online', 'success'))),
    heading('Numeric Sizes with Images'),
    row(numericSizes.map((size, index) => {
      const [label, variant] = index === 2 ? ['Busy', 'error'] as const : index === 3 ? ['Offline', 'neutral'] as const : ['Online', 'success'] as const;
      return statusDemo({src: portrait(30 + index), name: `U${index + 1}`, size}, label, variant);
    })),
    heading('All Colors at Medium'),
    row(([
      ['Positive', 'success', 'Online'], ['Neutral', 'neutral', 'Offline'], ['Negative', 'error', 'Busy'],
    ] as const).map(([name, variant, label], index) => statusDemo({name, src: portrait(40 + index), size: 'lg'}, label, variant))),
  ]), {title: 'Status Dot Across All Sizes'}),
  story('StatusWithSizes', () => column([
    heading('Status with Different Sizes'),
    row((['md', 'lg', 'xl', 72] as const).map((size, index) =>
      statusDemo({name: ['AB', 'CD', 'EF', 'GH'][index], size}, 'Online'),
    )),
  ])),
  story('StatusShapesAtSmallSizes', () => column([
    heading('Each variant pairs colour with a distinct shape (filled, ring, minus) so status never relies on colour alone — including the smallest sizes, where icons cannot render'),
    row((['xsm', 'md'] as const).flatMap(size => presence.map(([name, variant, label]) => statusDemo({name, size}, label, variant)))),
  ]), {title: 'Status Shapes at Small Sizes'}),
  story('StatusWithIcon', () => column([
    heading("Icon inside status dot (hidden at tiny sizes where there isn't room)"),
    heading('Named Sizes'),
    row(sizes.map((size, index) => statusDemo({
      name: givenNames[index], size, src: index >= 3 ? portrait(47 + index) : undefined,
    }, 'Verified', 'success', CheckIcon))),
    heading('Numeric Sizes with Images'),
    row(numericSizes.map((size, index) => statusDemo({src: portrait(30 + index), name: `U${index + 1}`, size}, 'Verified', 'success', CheckIcon))),
    heading('All Variants with Icons'),
    row(([
      ['Positive', 'success', 'Verified', CheckIcon],
      ['Neutral', 'neutral', 'Pending', ClockIcon],
      ['Negative', 'error', 'Rejected', XMarkIcon],
    ] as const).map(([name, variant, label, icon], index) => statusDemo({name, src: portrait(52 + index), size: 'xl'}, label, variant, icon))),
  ]), {title: 'Status Dot with Icon'}),
  story('NumericSizes', () => column([
    heading('Numeric Pixel Sizes'), row(([16, 24, 36, 48, 72, 96, 128] as const).map(size => avatar({name: String(size), size}))),
  ])),
  story('ThemedFallbackScale', () => column([
    heading('Default fallback (size × 0.4)'), namedSizes(),
    heading('Themed fallback (per-size scale, regular weight, blue wash)'),
    h(Theme, {theme: fallbackScale, mode: 'light'}, {default: namedSizes}),
  ]), {title: 'Themed Fallback Type Scale'}),
  story('ThemedFallbackBackground', () => column([
    heading('Default fallback background'), defaultBackgroundRow(),
    heading('Themed fallback background (solid accent on initials and icon)'),
    h(Theme, {theme: fallbackBackground, mode: 'light'}, {default: defaultBackgroundRow}),
  ]), {title: 'Themed Fallback Background'}),
  story('Interactive', record => column([
    heading('Link avatars (href) — Tab to reach, focus ring on the avatar'),
    row([
      avatar({name: 'Ada Lovelace', src: portrait(30), size: 'lg', ...exampleLink(record, 'https://example.com/users/ada')}),
      avatar({name: 'Grace Hopper', size: 'lg', target: '_blank', rel: 'noopener noreferrer', ...exampleLink(record, 'https://example.com/users/grace')}),
      avatar({name: 'Katherine Johnson', size: 'lg', as: RouterLink, ...exampleLink(record, 'https://example.com/users/katherine')}),
    ]),
    heading('Button avatars (onClick)'),
    row([
      avatar({name: 'Mary Jackson', src: portrait(31), size: 'lg', onClick: () => record('Mary Jackson')}),
      statusDemo({name: 'Dorothy Vaughan', size: 'lg', onClick: () => record('Dorothy Vaughan')}, 'Online', 'success'),
    ]),
    heading('Interactive at every size — the smallest tiers are the touch-target case'),
    row([
      ...sizes.slice(0, 4).map(size => avatar({name: 'Ada Lovelace', size, ...exampleLink(record, 'https://example.com')})),
      avatar({name: 'Ada Lovelace', size: 16, onClick: () => record('Ada Lovelace')}),
    ]),
  ]), {title: 'Interactive (link and button)', play: replayInteractive}),
  story('LongAndNonLatinNames', () => column([
    heading('Initials are one grapheme from the first and last word, in any script'),
    row(['Bartholomew', longName, 'محمد علي', '李小龍', 'Ἀριστοτέλης Σταγειρίτης', '🇬🇧 Ada'].map(name => avatar({name, size: 'lg', tooltip: false}))),
    heading('A long name in the tooltip, and as the accessible name'),
    row([avatar({name: longName, size: 'lg', tooltip: `${longName}, Principal Engineer, Platform Infrastructure`})]),
  ]), {title: 'Long and Non-Latin Names'}),
  story('TrickyNameInitials', record => row([
    avatar({name: 'Ada "The Countess" Lovelace', size: 'lg', ...exampleLink(record, 'https://example.com')}),
    avatar({name: 'O\\Brien Back\\slash', size: 'lg', onClick: () => record('O\\Brien Back\\slash')}),
    avatar({name: '👩‍💻 Dev Team', size: 'lg'}),
    avatar({name: '🇯🇵 Tanaka', size: 'lg', onClick: () => record('Tanaka')}),
    avatar({name: 'Zoë "Z" Kravitz', size: 'lg'}),
  ]), {title: 'Tricky names (initials)'}),
  story('NarrowContainer', () => h('div', {style: {maxWidth: '320px', width: '100%', border: '1px dashed currentColor', padding: 'var(--spacing-2)'}}, [
    heading('320px container'),
    row([
      avatar({name: 'Ada Lovelace', size: 'lg'}),
      avatar({name: 'Grace Hopper', size: 'lg'}),
      statusDemo({name: 'Katherine Johnson', size: 'lg'}, 'Online', 'success'),
      avatar({name: 'Mary Jackson', size: 'xl'}),
    ], {flexWrap: 'wrap'}),
  ])),
];

export default fixtures;
