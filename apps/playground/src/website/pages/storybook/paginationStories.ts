// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue compositions adapted from Astryx v0.7.17 Core/Pagination stories.

import {computed, defineComponent, h, inject, mergeProps, onBeforeUnmount, provide, ref, type InjectionKey} from 'vue';
import {InternationalizationProvider} from '@syntrofic/core/i18n';
import {Pagination, type PaginationProps} from '@syntrofic/core/Pagination';
import {storyFragmentHref, type Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

const controlled = {onChange: 'page', onPageSizeChange: 'pageSize'};
const defaultProps = {page: 1, totalItems: 100, pageSize: 10};
const pageFragment = (page: number) => storyFragmentHref(`page-${page}`);

function story(name: string, props: PaginationProps, title?: string, play?: Fixture['play']): Fixture {
  return {
    name, title, controlled, play,
    props: {
      pageSize: 10, variant: 'pages', size: 'md', siblingCount: 1, step: 1,
      pageLabel: undefined, hasFirstLast: undefined, isDisabled: false,
      ...props,
    },
    argOptions: {hasFirstLast: [true, false]},
    fullscreenArgs: ['page', 'pageLabel', 'step', 'siblingCount', 'isDisabled'],
  };
}

const RightToLeft = defineComponent({
  name: 'PaginationRightToLeftStory',
  emits: {action: (_label: string, _page: number) => true},
  setup(_, {emit}) {
    const page = ref(1);
    return () => h(InternationalizationProvider, {locale: 'en', dir: 'rtl'}, {default: () =>
      h('div', {dir: 'rtl'}, [h(Pagination, {
        ...defaultProps,
        page: page.value,
        onChange: (value: number) => {
          page.value = value;
          emit('action', 'Change', value);
        },
      })]),
    });
  },
});

const storyRoute: InjectionKey<(path: string) => void> = Symbol('Pagination story route');
const StoryRouterLink = defineComponent({
  name: 'PaginationStoryRouterLink',
  inheritAttrs: false,
  props: {href: String, to: String},
  setup(props, {attrs, slots}) {
    const navigate = inject(storyRoute);
    return () => h('a', mergeProps(attrs, {
      href: props.href,
      onClick(event: MouseEvent) {
        const hasModifier = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
        if (event.defaultPrevented || hasModifier || props.href == null || !navigate) return;
        event.preventDefault();
        navigate(props.href);
      },
    }), slots.default?.());
  },
});

const PageLinksRouter = defineComponent({
  name: 'PaginationPageLinksRouterStory',
  emits: {action: (_label: string, _path: string) => true},
  setup(_, {emit}) {
    const path = ref('#/items/4');
    const isNavigating = ref(false);
    const page = computed(() => Number(path.value.slice(path.value.lastIndexOf('/') + 1)));
    let timer: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(timer));
    provide(storyRoute, next => {
      if (isNavigating.value) return;
      isNavigating.value = true;
      timer = setTimeout(() => {
        path.value = next;
        isNavigating.value = false;
        emit('action', 'Navigate', next);
      }, 150);
    });
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
      h('output', {'aria-label': 'Location'}, path.value),
      h(Pagination, {
        page: page.value,
        totalPages: 5,
        onChange: () => {},
        getPageHref: (next: number) => `#/items/${next}`,
        as: StoryRouterLink,
        isDisabled: isNavigating.value,
      }),
    ]);
  },
});

const variants = [
  {variant: 'pages', totalItems: 100, label: 'Pages variant'},
  {variant: 'count', totalItems: 100, label: 'Count variant'},
  {variant: 'compact', totalPages: 10, label: 'Compact variant'},
  {variant: 'dots', totalPages: 8, label: 'Dots variant'},
  {variant: 'input', totalItems: 100, label: 'Input variant'},
  {variant: 'none', totalPages: 10, label: 'None variant'},
] satisfies PaginationPropsWithoutPage[];
type PaginationPropsWithoutPage = Omit<PaginationProps, 'page'>;

const AllVariants = defineComponent({
  name: 'PaginationAllVariantsStory',
  emits: {action: (_label: string, _page: number) => true},
  setup(_, {emit}) {
    const pages = ref(variants.map(() => 3));
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px'}},
      variants.map((props, index) => h('div', {key: props.variant}, [
        h('p', {style: {marginBlockEnd: '8px', fontWeight: 500}}, props.variant === 'pages' ? 'pages (default)' : props.variant),
        h(Pagination, {
          ...props,
          pageSize: 10,
          page: pages.value[index],
          onChange: (page: number) => {
            pages.value[index] = page;
            emit('action', props.label, page);
          },
        }),
      ])),
    );
  },
});

const nextLabel = 'Go to next page';
const previousLabel = 'Go to previous page';

function control(canvas: HTMLElement, label: string, tag = '') {
  return canvas.querySelector<HTMLElement>(`${tag}[aria-label="${label}"]`);
}

function focusedDisabledButton(canvas: HTMLElement, label: string) {
  const button = control(canvas, label, 'button');
  return button?.getAttribute('aria-disabled') === 'true' &&
    canvas.ownerDocument.activeElement === button ? button : undefined;
}

const playLastPage: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const last = await waitForStoryElement(canvas, signal, () => control(canvas, 'Go to last page', 'button'));
  last.focus();
  last.click();
  await waitForStoryElement(canvas, signal, () =>
    canvas.textContent?.includes('Page 10 of 10') ? focusedDisabledButton(canvas, 'Go to last page') : undefined,
  );
};

const playPageLinks: NonNullable<Fixture['play']> = async (canvas, signal) => {
  for (const [label, page] of [[nextLabel, 2], [nextLabel, 3], [nextLabel, 4], [previousLabel, 3], [previousLabel, 2]] as const) {
    const href = storyFragmentHref(`page-${page}`);
    const link = await waitForStoryElement(canvas, signal, () => {
      const anchor = control(canvas, label, 'a');
      return anchor?.getAttribute('href') === href ? anchor : undefined;
    });
    link.click();
    await waitForStoryElement(canvas, signal, () => {
      const current = control(canvas, `Go to page ${page}`, 'a');
      return canvas.ownerDocument.defaultView?.location.hash === href &&
        current?.getAttribute('aria-current') === 'page' ? current : undefined;
    });
  }
};

const playPageLinksDots: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const firstNext = await waitForStoryElement(canvas, signal, () => control(canvas, nextLabel, 'a'));
  firstNext.focus();
  for (let page = 2; page <= 8; page++) {
    const href = storyFragmentHref(`page-${page}`);
    const next = await waitForStoryElement(canvas, signal, () => {
      const link = control(canvas, nextLabel, 'a');
      return link?.getAttribute('href') === href ? link : undefined;
    });
    if (canvas.ownerDocument.activeElement !== next) throw new Error('Next link lost focus');
    next.click();
    await waitForStoryElement(canvas, signal, () => {
      const dot = control(canvas, `Page ${page}`);
      return dot?.getAttribute('aria-checked') === 'true' &&
        canvas.ownerDocument.defaultView?.location.hash === href ? dot : undefined;
    });
  }
  await waitForStoryElement(canvas, signal, () => focusedDisabledButton(canvas, nextLabel));
};

const playPageLinksRouter: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const location = await waitForStoryElement(canvas, signal, () => control(canvas, 'Location', 'output'));
  for (const [label, page] of [[previousLabel, 3], ['Go to page 2', 2], ['Go to page 4', 4], [nextLabel, 5]] as const) {
    const link = await waitForStoryElement(canvas, signal, () => control(canvas, label, 'a'));
    link.focus();
    link.click();
    await waitForStoryElement(canvas, signal, () => {
      const pending = control(canvas, label, 'button');
      return pending?.getAttribute('aria-disabled') === 'true' &&
        canvas.ownerDocument.activeElement === pending ? pending : undefined;
    });
    await waitForStoryElement(canvas, signal, () => {
      if (location.textContent !== `#/items/${page}`) return undefined;
      if (page === 5) {
        return control(canvas, previousLabel, 'a') ? focusedDisabledButton(canvas, nextLabel) : undefined;
      }
      const restored = control(canvas, label, 'a');
      return canvas.ownerDocument.activeElement === restored &&
        (label === previousLabel || restored?.getAttribute('aria-current') === 'page') ? restored : undefined;
    });
  }
};

const stories: readonly Fixture[] = [
  story('Default', defaultProps),
  {name: 'RightToLeft', title: 'Right to Left (RTL)', view: RightToLeft},
  story('PagesVariant', {page: 1, totalItems: 200, variant: 'pages'}, 'Variant: Pages'),
  story('CountVariant', {page: 1, totalItems: 200, pageSize: 20, variant: 'count'}, 'Variant: Count'),
  story('CompactVariant', {page: 1, totalPages: 10, variant: 'compact'}, 'Variant: Compact'),
  story('CompactVariantFirstLast', {page: 5, totalPages: 10, variant: 'compact', hasFirstLast: true}, 'Variant: Compact (first/last)', playLastPage),
  story('DotsVariant', {page: 1, totalPages: 8, variant: 'dots'}, 'Variant: Dots'),
  story('NoneVariant', {page: 1, totalPages: 5, variant: 'none'}, 'Variant: None'),
  story('InputVariant', {page: 3, totalItems: 200, pageSize: 20, variant: 'input'}, 'Variant: Input'),
  story('InputVariantCustomLabel', {page: 3, totalItems: 200, variant: 'input', pageLabel: 'Row'}, 'Variant: Input (custom pageLabel)'),
  story('InputVariantNoFirstLast', {page: 3, totalItems: 200, variant: 'input', hasFirstLast: false}, 'Variant: Input (no first/last)'),
  story('InputVariantStep', {page: 6, totalItems: 500, pageSize: 25, variant: 'input', step: 5}, 'Variant: Input (step by 5)'),
  story('WithPageSizeSelector', {page: 1, totalItems: 200, pageSizeOptions: [10, 20, 50], variant: 'count'}, 'With Page Size Selector'),
  story('CursorBased', {page: 1, hasMore: true}, 'Cursor-Based (hasMore)'),
  story('PageLinks', {page: 1, totalItems: 200, variant: 'pages', getPageHref: pageFragment}, 'Page links', playPageLinks),
  story('PageLinksDots', {page: 1, totalPages: 8, variant: 'dots', getPageHref: pageFragment}, 'Page links (dots)', playPageLinksDots),
  {name: 'PageLinksRouter', title: 'Page links (client-side router)', view: PageLinksRouter, play: playPageLinksRouter},
  story('SmallSize', {...defaultProps, size: 'sm'}, 'Small Size'),
  story('ManyPages', {page: 5, totalItems: 500}, 'Many Pages (Ellipsis)'),
  story('ManyPagesLargeSiblings', {page: 10, totalItems: 500, siblingCount: 2}, 'Many Pages (siblingCount=2)'),
  story('SinglePage', {page: 1, totalPages: 1}, 'Single Page'),
  story('Disabled', {page: 3, totalPages: 10, isDisabled: true}),
  {name: 'AllVariants', title: 'All Variants', view: AllVariants},
];

export default stories;
