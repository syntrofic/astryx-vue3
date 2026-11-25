// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/NavigationStack in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, onBeforeUnmount, onMounted, ref, type VNode, type VNodeChild} from 'vue';
import {Button, Icon, List, ListItem, rtlStyles} from '@syntrofic/core';
import {NavigationScreen, NavigationStack, useNavigationStack, type NavigationScreenProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

const sections: Record<string, string[]> = {
  Settings: ['General', 'Accessibility', 'Privacy & Security', 'Display'],
  General: ['About', 'Software Update', 'Storage', 'Language & Region'],
  Accessibility: ['Motion', 'Display & Text Size', 'Touch', 'Spoken Content'],
  'Privacy & Security': ['Location Services', 'Tracking', 'Camera', 'Photos'],
  Display: ['Brightness', 'Text Size', 'Night Shift'],
};
const messages = Array.from({length: 40}, (_, i) => `Message ${i + 1}`);

function row(label: string, onClick?: () => void, description?: string) {
  return h(ListItem, {key: label, label, description, onClick}, onClick ? {
    end: () => h(Icon, {icon: 'chevronRight', color: 'secondary', xstyle: rtlStyles.mirror}),
  } : undefined);
}
function list(content: () => VNode[]) {
  return h(List, null, {default: content});
}
const SettingsRows = defineComponent({
  props: {title: {type: String, required: true}},
  setup(props) {
    const nav = useNavigationStack<string>();
    return () => list(() => {
      const titles = sections[props.title] ?? [];
      return titles.length
        ? titles.map(title => row(title, () => nav.push(title)))
        : [row(`${props.title} has nothing deeper.`), h(ListItem, {label: 'Done', onClick: nav.popToRoot})];
    });
  },
});
const MessageRows = defineComponent({
  setup() {
    const nav = useNavigationStack<string>();
    return () => list(() => messages.map(message =>
      row(message, () => nav.push(message), 'Tap to open; scroll the list under the bar.')));
  },
});
function extraRows(prefix: string, count: number, description?: string) {
  return list(() => Array.from({length: count}, (_, i) => row(`${prefix} ${i + 1}`, undefined, description)));
}
function screen(title: string, content: () => VNodeChild, props: Partial<NavigationScreenProps> = {}) {
  return h(NavigationScreen, {title, ...props}, {default: content});
}
function rows(title: string) {
  return h(SettingsRows, {title});
}

type StackOptions = {
  path?: string[];
  root?: () => VNode;
  renderScreen?: (entry: string) => VNode;
  label?: string;
  declinesPops?: boolean;
};
function stack(path: string[], onPathChange: (next: string[]) => void, options: StackOptions) {
  return h(NavigationStack<string>, {
    root: options.root?.() ?? screen('Settings', () => rows('Settings')),
    path,
    onPathChange,
    renderScreen: options.renderScreen ?? (title => screen(title, () => rows(title))),
    label: options.label ?? 'Settings',
    getKey: (entry: string) => entry,
    'data-testid': 'navigation-stack',
  });
}
function story(name: string, setup: () => () => VNode, title?: string): Fixture {
  return {
    name, title, layout: 'fullscreen',
    view: defineComponent({name: `NavigationStack${name}`, setup}),
  };
}
function regular(name: string, options: StackOptions = {}, title?: string, play?: Fixture['play']): Fixture {
  const fixture = story(name, () => {
    const path = ref(options.path ?? []);
    function change(next: string[]) {
      if (!options.declinesPops || next.length >= path.value.length) path.value = next;
    }
    return () => h('div', {style: {height: '100vh'}}, [stack(path.value, change, options)]);
  }, title);
  return {...fixture, play};
}

type HeavyMode = 'commit' | 'after';
function block(ms: number) {
  const until = performance.now() + ms;
  while (performance.now() < until) {
    // Simulate the pinned main-thread work.
  }
}
const HeavyRows = defineComponent({
  props: {isHeavyCommit: Boolean},
  setup(props) {
    onMounted(() => {if (props.isHeavyCommit) block(300);});
    return () => rows('General');
  },
});
const heavy = story('SettingsHeavyCommit', () => {
  const path = ref<string[]>([]);
  const mode = ref<HeavyMode>('commit');
  const readout = ref<string[]>([]);
  const root = ref<HTMLElement | null>(null);
  let frame = 0;
  onBeforeUnmount(() => {if (frame) cancelAnimationFrame(frame);});

  function push(next: HeavyMode) {
    if (frame) cancelAnimationFrame(frame);
    mode.value = next;
    readout.value = [];
    path.value = ['General'];
    const start = performance.now();
    const lines: string[] = [];
    let held = false;
    function sample(now: number) {
      const card = root.value?.querySelector<HTMLElement>('[data-navigation-screen="screen-General"]');
      const viewport = root.value?.querySelector<HTMLElement>('[data-testid="navigation-stack"]');
      const transform = card ? getComputedStyle(card).transform : 'none';
      const offset = transform === 'none' ? 0 : Math.abs(new DOMMatrixReadOnly(transform).m41);
      const share = card ? 1 - offset / (viewport?.clientWidth || 1) : 0;
      lines.push(`${Math.round(now - start)} ms ${(share * 100).toFixed(1)}%`);
      if (next === 'after' && !held && share > 0.005) {
        held = true;
        block(300);
      }
      if (lines.length < 8) frame = requestAnimationFrame(sample);
      else {
        readout.value = lines;
        frame = 0;
      }
    }
    frame = requestAnimationFrame(sample);
  }

  return () => {
    const standalone = typeof navigator !== 'undefined' && (navigator as Navigator & {standalone?: boolean}).standalone === true;
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return h('div', {ref: root, style: {height: '100vh', position: 'relative'}}, [
      stack(path.value, next => {path.value = next;}, {
        root: () => screen('Settings', () => list(() => [
          h(ListItem, {label: 'General (heavy commit)', onClick: () => push('commit')}),
          h(ListItem, {label: 'General (heavy after)', onClick: () => push('after')}),
        ])),
        renderScreen: entry => screen(entry, () => h(HeavyRows, {isHeavyCommit: mode.value === 'commit'})),
      }),
      h('pre', {style: {
        position: 'fixed', insetInlineStart: '8px', bottom: '8px', margin: 0, padding: '6px',
        font: '11px/1.3 monospace', background: 'rgba(0, 0, 0, 0.75)', color: 'white', pointerEvents: 'none', zIndex: 10,
      }}, `standalone ${standalone} reduce-motion ${reduced} mode ${mode.value}\n${readout.value.join('\n')}`),
    ]);
  };
});

function carousel() {
  return h('div', {'data-testid': 'carousel', style: {display: 'flex', gap: '12px', padding: '16px', overflowX: 'auto'}},
    [...(sections.Settings ?? []), ...(sections.General ?? [])].map(label => h('div', {key: label, style: {
      flex: '0 0 140px', height: '96px', borderRadius: '12px', border: '1px solid currentColor', padding: '8px',
    }}, label)));
}

const backButton = (canvas: HTMLElement) => canvas.querySelector<HTMLButtonElement>(
  '[data-navigation-back]:not([inert] *)',
);
const card = (canvas: HTMLElement, key: string) => canvas.querySelector<HTMLElement>(
  `[data-navigation-screen="${key}"]`,
);
const barTitle = (canvas: HTMLElement, key: string) => canvas.querySelector<HTMLElement>(
  `[data-navigation-bar="${key}"] h2`,
);

const playSettings: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const general = await waitForStoryElement(canvas, signal, () =>
    Array.from(card(canvas, 'root')?.querySelectorAll<HTMLElement>('button, [role="button"]') ?? [])
      .find(control => (control.getAttribute('aria-label') ?? control.closest('li')?.textContent?.trim()) === 'General'),
  );
  for (const activateLabel of [false, true]) {
    general.focus();
    const label = activateLabel
      ? Array.from(general.closest('li')?.querySelectorAll<HTMLElement>('span') ?? []).find(
        element => element.children.length === 0 && element.textContent?.trim() === 'General',
      )
      : general;
    if (!label) throw new Error('Expected the label inside the General row');
    label.click();
    await waitForStoryElement(canvas, signal, () => {
      const title = barTitle(canvas, 'screen-General');
      return canvas.ownerDocument.activeElement === title ? title : undefined;
    });
    const back = await waitForStoryElement(canvas, signal, () => backButton(canvas));
    back.focus();
    back.click();
    await waitForStoryElement(canvas, signal, () =>
      !card(canvas, 'screen-General') && canvas.ownerDocument.activeElement === general ? general : undefined,
    );
  }
};

const playPushed: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const back = await waitForStoryElement(canvas, signal, () => backButton(canvas));
  back.click();
  const general = await waitForStoryElement(canvas, signal, () => {
    const screen = card(canvas, 'screen-General');
    return !card(canvas, 'screen-About') && screen?.hasAttribute('data-navigation-top') ? screen : undefined;
  });
  const root = card(canvas, 'root');
  if (!root || getComputedStyle(root).contentVisibility === 'hidden' ||
      !barTitle(canvas, 'root') || !general.textContent?.includes('Software Update')) {
    throw new Error('Back should reveal General with Settings still mounted underneath');
  }
};

const playLargeTitle: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const scroll = await waitForStoryElement(canvas, signal, () =>
    card(canvas, 'root')?.querySelector<HTMLElement>('[data-navigation-scroll]'),
  );
  const title = await waitForStoryElement(canvas, signal, () => barTitle(canvas, 'root'));
  const largeTitle = scroll.querySelector('[data-navigation-large-title]');
  if (largeTitle?.textContent?.trim() !== 'Settings' || title.getAttribute('aria-hidden') !== 'true') {
    throw new Error('Expected the large Settings title before scrolling');
  }
  scroll.scrollTo({top: 300, behavior: 'instant'});
  await waitForStoryElement(canvas, signal, () =>
    getComputedStyle(title).opacity === '1' && title.getAttribute('aria-hidden') !== 'true' ? title : undefined,
  );
  scroll.scrollTo({top: 0, behavior: 'instant'});
  await waitForStoryElement(canvas, signal, () =>
    getComputedStyle(title).opacity === '0' && title.getAttribute('aria-hidden') === 'true' ? title : undefined,
  );
};

const stories: readonly Fixture[] = [
  regular('Settings', {}, undefined, playSettings),
  heavy,
  regular('EndContent', {
    root: () => screen('Settings', () => rows('Settings'), {endContent: h(Button, {label: 'Edit', variant: 'ghost', size: 'sm'})}),
  }, 'End content'),
  regular('Pushed', {path: ['General', 'About']}, 'Pushed two levels', playPushed),
  regular('Carousel', {
    path: ['General'],
    renderScreen: title => screen(title, () => [carousel(), rows(title)]),
  }, 'Pushed screen with a carousel'),
  regular('DeclinesPops', {path: ['General'], declinesPops: true}, 'Declines pops'),
  regular('LargeTitle', {
    root: () => screen('Settings', () => [rows('Settings'), extraRows('Setting', 24)], {titleDisplayMode: 'large'}),
    renderScreen: title => title === 'Display'
      ? screen(title, () => [rows(title), extraRows('Display option', 24)], {titleDisplayMode: 'large'})
      : screen(title, () => rows(title)),
  }, 'Large title', playLargeTitle),
  regular('Scrolling', {
    label: 'Mail',
    root: () => screen('Inbox', () => h(MessageRows)),
    renderScreen: title => screen(title, () => extraRows(`${title}, line`, 30, 'Long content scrolls under the bar.')),
  }),
  regular('RaisedContent', {
    path: ['General'],
    renderScreen: title => screen(title, () => [
      h('div', {'data-testid': 'raised-content', style: {
        position: 'absolute', insetInline: 0, top: 0, height: '160px', zIndex: 2, background: 'rgb(255 214 0 / 0.9)',
      }}),
      rows(title),
    ]),
  }, 'Raised content under the bar'),
];
export default stories;
