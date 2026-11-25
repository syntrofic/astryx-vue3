// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onBeforeUnmount, onMounted, ref, useId, type PropType, type VNode, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Dialog, type DialogProps} from '@syntrofic/core/Dialog';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutFooter} from '@syntrofic/core/Layout';
import {HStack} from '@syntrofic/core/Stack';
import {Heading} from '@syntrofic/core/Text';
import {DialogHeroHeader, type DialogHeroHeaderMediaMode} from '@syntrofic/lab';
import {dialogActions, dialogState, dialogStory, dialogText} from './dialogStorySupport';
import type {Fixture} from './storyCatalog';

type MediaMode = DialogHeroHeaderMediaMode;
interface HeroOptions {
  title: string | VNode;
  mediaMode?: MediaMode;
  startContent?: VNode;
  isTitleHidden?: boolean;
  maxLines?: number;
  onOpenChange?: (open: boolean) => void;
  showcase?: boolean;
}

const HeroMedia = defineComponent({
  name: 'DialogStoryHeroMedia',
  props: {mode: {type: String as PropType<MediaMode>, default: 'dark'}, showcase: Boolean},
  setup(props) {
    const gradientId = useId();
    return () => {
      const [from, to, accent] = props.mode === 'dark'
        ? ['#1c2340', '#3b2d5e', '#8ba7ff'] : ['#e8ecfb', '#f6e9f2', '#5b74d6'];
      const width = props.showcase ? 480 : 400;
      const height = props.showcase ? 180 : 160;
      const circles = props.showcase ? [[390, 40, 70], [70, 170, 90], [240, 90, 42]]
        : [[330, 40, 52], [70, 140, 70], [200, 80, 34]];
      const opacity = [0.35, 0.25, 0.55];
      return h('svg', {
        viewBox: `0 0 ${width} ${height}`, width: '100%', height, preserveAspectRatio: 'xMidYMid slice',
        'aria-hidden': 'true', style: {display: 'block'},
      }, [
        h('defs', [h('linearGradient', {id: gradientId, x1: '0', y1: '0', x2: '1', y2: '1'}, [
          h('stop', {offset: '0%', 'stop-color': from}), h('stop', {offset: '100%', 'stop-color': to}),
        ])]),
        h('rect', {width, height, fill: `url(#${gradientId})`}),
        ...circles.map(([cx, cy, r], index) => h('circle', {key: cx, cx, cy, r, fill: accent, opacity: opacity[index]})),
      ]);
    };
  },
});

const keepOpen = () => {};
const help = () => h(Icon, {icon: 'info', size: 'sm'});
const primary = (label: string, onClick?: () => void) => h(Button, {label, variant: 'primary', onClick});

function heroLayout({showcase, ...hero}: HeroOptions, content: () => VNodeChild, footer?: () => VNodeChild, dividers = false) {
  return h(Layout, {defaultHasDividers: dividers}, {
    header: () => h(DialogHeroHeader, {...hero}, {media: () => h(HeroMedia, {mode: hero.mediaMode, showcase})}),
    content: () => h(LayoutContent, {}, {default: content}),
    ...(footer ? {footer: () => h(LayoutFooter, {}, {default: footer})} : {}),
  });
}

function inline(
  hero: HeroOptions,
  content: string,
  options: Partial<DialogProps> & Record<string, unknown> = {},
  footer?: () => VNodeChild,
  dividers = false,
) {
  return h(Dialog, {isOpen: true, isInline: true, onOpenChange: keepOpen, ...options}, {
    default: () => heroLayout(hero, () => dialogText(content), footer, dividers),
  });
}
const fixed = (name: string, render: () => VNodeChild) => dialogStory(name, () => render);

const bleedFixtures = [
  {id: 'theme-default', dir: 'ltr'},
  {id: 'padding-0', dir: 'ltr', padding: 0},
  {id: 'padding-2', dir: 'ltr', padding: 2},
  {id: 'padding-8', dir: 'ltr', padding: 8},
  {id: 'theme-override', dir: 'ltr', themePadding: 20},
  {id: 'rtl-padding-8', dir: 'rtl', padding: 8},
  {id: 'rtl-theme-override', dir: 'rtl', themePadding: 20},
] as const;

async function afterLayout(doc: Document) {
  const view = doc.defaultView;
  if (!view) return;
  await new Promise<void>(resolve => view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())));
}

function assertClose(label: string, actual: number, expected: number) {
  if (!Number.isFinite(actual) || Math.abs(actual - expected) > 0.5) {
    throw new Error(`${label}: expected ${expected.toFixed(2)}px, received ${actual.toFixed(2)}px`);
  }
}

const playMediaBleed: Fixture['play'] = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  await doc.fonts?.ready;
  await afterLayout(doc);
  if (signal.aborted) return;
  const insets = new Map<string, number>();
  for (const {id, dir, ...config} of bleedFixtures) {
    const fixture = canvas.querySelector<HTMLElement>(`[data-media-bleed-fixture="${id}"]`);
    const surface = fixture?.querySelector<HTMLElement>('[data-media-bleed-surface]');
    const media = fixture?.querySelector('svg')?.parentElement;
    const header = media?.parentElement;
    const title = fixture?.querySelector<HTMLElement>('h2');
    if (!surface || !media || !header || !title) throw new Error(`${id}: media bleed fixture did not render`);
    const outer = surface.getBoundingClientRect();
    const fromStart = (rect: DOMRect) => dir === 'rtl' ? outer.right - rect.right : rect.left - outer.left;
    const fromEnd = (rect: DOMRect) => dir === 'rtl' ? rect.left - outer.left : outer.right - rect.right;
    const mediaRect = media.getBoundingClientRect();
    const headerRect = header.getBoundingClientRect();
    const style = view.getComputedStyle(header);
    const inset = fromStart(headerRect) + Number.parseFloat(style.paddingInlineStart);
    const endInset = fromEnd(headerRect) + Number.parseFloat(style.paddingInlineEnd);
    const blockInset = headerRect.top - outer.top + Number.parseFloat(style.paddingBlockStart);
    assertClose(id + ' media inline-start', fromStart(mediaRect), 0);
    assertClose(id + ' media inline-end', fromEnd(mediaRect), 0);
    assertClose(id + ' media block-start', mediaRect.top - outer.top, 0);
    assertClose(id + ' title inline-start', fromStart(title.getBoundingClientRect()), inset);
    if (id !== 'padding-0' && (inset <= 0 || endInset <= 0 || blockInset <= 0)) {
      throw new Error(`${id}: expected padding to cancel on all three media edges`);
    }
    if ('themePadding' in config) assertClose(id + ' theme inset', inset, config.themePadding);
    insets.set(id, inset);
  }
  const zero = insets.get('padding-0') ?? Number.NaN;
  const small = insets.get('padding-2') ?? Number.NaN;
  const large = insets.get('padding-8') ?? Number.NaN;
  assertClose('padding-0 inset', zero, 0);
  if (!(small > zero && large > small)) throw new Error('Expected inset to increase with padding');
  assertClose('rtl padding-8 mirrors ltr', insets.get('rtl-padding-8') ?? Number.NaN, large);
};

const playCustomHeading: Fixture['play'] = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  const deadline = view.performance.now() + 5000;
  while (!signal.aborted && !doc.querySelector('[data-rerender-count="3"]')) {
    if (view.performance.now() > deadline) throw new Error('The header did not re-render three times');
    await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
  }
  await afterLayout(doc);
  if (signal.aborted) return;
  const heading = doc.querySelector<HTMLElement>('dialog[open] h1');
  if (!heading || doc.activeElement !== heading) throw new Error('Initial focus did not stay on the custom heading');
  if (!heading.id || heading.closest('dialog')?.getAttribute('aria-labelledby') !== heading.id) {
    throw new Error('The custom heading no longer names its dialog');
  }
};

const stories: readonly Fixture[] = [
  fixed('Showcase', () => inline(
    {title: 'Make room for your next idea', mediaMode: 'dark', showcase: true, onOpenChange: keepOpen},
    'Bring your notes, projects, and collaborators together in one workspace. You can make it your own as you go.',
    {}, () => primary('Get started'),
  )),
  fixed('Basic', () => inline(
    {title: 'Welcome aboard', mediaMode: 'dark', onOpenChange: keepOpen},
    'Set up your workspace in three quick steps. You can change any of this later in Settings.',
    {}, () => dialogActions(h(Button, {label: 'Skip', variant: 'secondary'}), primary('Get started')),
  )),
  fixed('LightMedia', () => inline(
    {title: 'New in this release', mediaMode: 'light', onOpenChange: keepOpen},
    'Charts now support streaming data, and the command palette learned fuzzy matching.',
  )),
  fixed('StartContentAndTruncation', () => inline({
    title: 'A launch announcement with a title long enough to need truncation in a narrow dialog',
    mediaMode: 'dark', startContent: help(), maxLines: 1, onOpenChange: keepOpen,
  }, 'The full title stays available to screen readers and in the truncation tooltip.')),
  fixed('HiddenTitleAndCustomHeading', () => h(HStack, {gap: 4, wrap: 'wrap'}, {default: () => [
    inline({title: 'Spring theme refresh', mediaMode: 'light', isTitleHidden: true, onOpenChange: keepOpen},
      'The media speaks for itself; the hidden title still names the dialog.', {width: 320}),
    inline({title: h(Heading, {level: 2, type: 'display-3'}, () => 'Big moment'), mediaMode: 'dark', onOpenChange: keepOpen},
      'A caller-provided Heading element renders as-is for custom treatments.', {width: 320}),
  ]})),
  dialogStory('Modal', action => {
    const state = dialogState(action);
    return () => [
      state.opener('Open hero dialog', 'secondary'),
      state.render(() => heroLayout({title: 'Welcome aboard', mediaMode: 'dark', onOpenChange: state.set},
        () => dialogText('Set up your workspace in three quick steps.'),
        () => dialogActions(primary('Get started', state.close)))),
    ];
  }),
  fixed('WithoutCloseButton', () => inline({title: 'A new view of your workspace'},
    'Close controls are supplied only when needed.', {}, undefined, true)),
  fixed('RightToLeft', () => h('div', {dir: 'rtl'}, [
    inline({title: 'مرحبًا بك', mediaMode: 'light', startContent: help(), onOpenChange: keepOpen},
      'جهّز مساحة عملك في ثلاث خطوات بسيطة.', {padding: 8}),
  ])),
  {...fixed('MediaBleedGeometry', () => h('div', {style: {display: 'flex', flexWrap: 'wrap', gap: '24px'}},
    bleedFixtures.map(fixture => h('div', {
      key: fixture.id, dir: fixture.dir,
      'data-media-bleed-fixture': fixture.id,
      style: 'themePadding' in fixture ? {'--astryx-dialog-padding': `${fixture.themePadding}px`} : undefined,
    }, [
      inline({title: fixture.id, mediaMode: 'dark', onOpenChange: keepOpen}, 'Media bleed fixture', {
        width: 320, padding: 'padding' in fixture ? fixture.padding : undefined, 'data-media-bleed-surface': '',
      }),
    ])),
  )), play: playMediaBleed},
  {...dialogStory('CustomHeadingFocusAfterRerender', () => {
    const count = ref(0);
    let timer: ReturnType<typeof setInterval> | undefined;
    onMounted(() => {
      timer = setInterval(() => {
        count.value += 1;
        if (count.value >= 3) clearInterval(timer);
      }, 50);
    });
    onBeforeUnmount(() => clearInterval(timer));
    return () => {
      const current = count.value;
      return h(Dialog, {isOpen: true, onOpenChange: keepOpen}, {default: () => heroLayout({
        title: h(Heading, {level: 1, type: 'display-3'}, () => 'Big moment'), mediaMode: 'dark', onOpenChange: keepOpen,
      }, () => h('span', {'data-rerender-count': current}, `Re-renders after opening: ${current}`))});
    };
  }), play: playCustomHeading},
];

export default stories;
