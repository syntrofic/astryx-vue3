// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {Button, Card, CheckboxInput, HStack, StackItem, Text, VStack} from '@syntrofic/core';
import {DiffViewer, type DiffViewerLineRef, type DiffViewerProps} from '@syntrofic/lab';
import {createLargeChange, FILES, flagsFile, LONG_LINE_FILE, TOTAL_FILE} from './diffViewerStoryData';
import type {Fixture} from './storyCatalog';

function padded(children: VNodeChild, maxWidth?: number, dir?: 'rtl') {
  return h('div', {style: {maxWidth: '1080px', padding: '16px'}}, [
    maxWidth == null ? children : h('div', {dir, style: {maxWidth: `${maxWidth}px`}}, [children]),
  ]);
}

function story(name: string, setup: (args: Record<string, unknown>) => () => VNodeChild): Fixture {
  return {
    name,
    layout: 'padded',
    view: defineComponent({
      inheritAttrs: false,
      setup(_props, {attrs}) {
        const render = setup(attrs);
        return () => padded(render());
      },
    }),
  };
}

const displayControls = {
  viewMode: ['unified', 'split'],
  changeIndicator: ['classic', 'bars', 'none'],
  inlineHighlight: ['word', 'char', 'none'],
} as const;
const displayDefaults = {
  viewMode: 'unified', changeIndicator: 'classic', inlineHighlight: 'word',
  hasChangeBackground: true, hasLineNumbers: true, isWrapped: false,
} satisfies Partial<DiffViewerProps>;

function diff(name: string, props: Partial<DiffViewerProps> = {}, maxWidth?: number, dir?: 'rtl'): Fixture {
  const defaults = {...displayDefaults, ...props};
  return {
    name,
    layout: 'padded',
    props: Object.fromEntries(Object.entries(defaults).filter(([key, value]) => key !== 'file' && typeof value !== 'function')),
    argOptions: displayControls,
    fullscreenArgs: ['hasChangeBackground', 'hasLineNumbers', 'isWrapped',
      ...(props.maxHeight === undefined ? [] : ['maxHeight'])],
    view: defineComponent({
      inheritAttrs: false,
      setup(_props, {attrs}) {
        return () => padded(h(DiffViewer, {file: TOTAL_FILE, ...defaults, ...attrs}), maxWidth, dir);
      },
    }),
  };
}

const ViewedToggle = story('ViewedToggle', args => {
  const isViewed = ref(false);
  const isCollapsed = ref(false);
  return () => h(DiffViewer, {
    file: TOTAL_FILE,
    ...args,
    isCollapsed: isCollapsed.value,
    onCollapsedChange: (collapsed: boolean) => { isCollapsed.value = collapsed; },
    headerEnd: h(CheckboxInput, {
      label: 'Viewed',
      value: isViewed.value,
      onChange: (checked: boolean) => {
        isViewed.value = checked;
        isCollapsed.value = checked;
      },
    }),
  });
});

type Comment = Pick<DiffViewerLineRef, 'side' | 'lineNumber'> & {id: number};

const ReviewComments = story('ReviewComments', args => {
  const mode = ref<'unified' | 'split'>('unified');
  const comments = ref<Comment[]>([{id: 1, side: 'new', lineNumber: 13}]);
  let nextId = 2;
  function addComment(line: DiffViewerLineRef) {
    comments.value.push({id: nextId++, side: line.side, lineNumber: line.lineNumber});
  }
  function renderLineAnnotation(line: DiffViewerLineRef) {
    const matches = comments.value.filter(comment => comment.side === line.side && comment.lineNumber === line.lineNumber);
    return matches.length === 0 ? null : h(VStack, {gap: 2}, {default: () =>
      matches.map(comment => h(Card, {key: comment.id}, {default: () =>
        h(HStack, {gap: 2, vAlign: 'center'}, {default: () => [
          h(StackItem, {size: 'fill'}, {default: () =>
            h(Text, null, () => `Comment on ${comment.side} line ${comment.lineNumber}`),
          }),
          h(Button, {
            label: 'Resolve', variant: 'ghost', size: 'sm',
            onClick: () => { comments.value = comments.value.filter(item => item.id !== comment.id); },
          }),
        ]}),
      })),
    });
  }
  return () => h(VStack, {gap: 3}, {default: () => [
    h(HStack, {gap: 2, vAlign: 'center'}, {default: () => [
      h(StackItem, {size: 'fill'}, {default: () =>
        h(Text, {type: 'supporting', color: 'secondary'}, () => 'Click a line number to add a comment.'),
      }),
      h(Button, {
        label: mode.value === 'unified' ? 'Split view' : 'Unified view',
        variant: 'secondary',
        onClick: () => { mode.value = mode.value === 'unified' ? 'split' : 'unified'; },
      }),
    ]}),
    h(DiffViewer, {
      file: TOTAL_FILE, ...args, viewMode: mode.value, onLineNumberClick: addComment, renderLineAnnotation,
    }),
  ]});
});

const DisplayOptions = diff('DisplayOptions', {
  viewMode: 'split',
  changeIndicator: 'bars',
  inlineHighlight: 'word',
  hasChangeBackground: true,
  isWrapped: false,
  hasLineNumbers: true,
});

const stories: readonly Fixture[] = [
  diff('Default'),
  diff('Split', {viewMode: 'split'}),
  diff('SplitIndependentScroll', {file: LONG_LINE_FILE, viewMode: 'split', changeIndicator: 'bars'}, 960),
  DisplayOptions,
  diff('NoBackground', {changeIndicator: 'bars', hasChangeBackground: false}),
  diff('CharacterHighlight', {inlineHighlight: 'char'}),
  diff('Wrapped', {viewMode: 'split', isWrapped: true}, 720),
  diff('RightToLeft', {
    file: LONG_LINE_FILE,
    viewMode: 'split',
    renderLineAnnotation: line => line.lineNumber === 2
      ? h(Text, {type: 'body'}, () => line.side === 'old'
        ? 'كان الخصم لا يتحقق من تاريخ الانتهاء.'
        : 'تحقق من تاريخ انتهاء الخصم قبل الدمج.')
      : null,
  }, 960, 'rtl'),
  story('MultiFilePatch', args => () => h(VStack, {gap: 3}, {default: () =>
    FILES.map(file => h(DiffViewer, {...args, file, key: file.newPath ?? file.oldPath})),
  })),
  diff('FromTwoTexts', {file: flagsFile}),
  story('LargeChange', args => {
    const file = createLargeChange();
    return () => h(DiffViewer, {...args, file});
  }),
  ViewedToggle,
  ReviewComments,
  diff('LongComment', {
    renderLineAnnotation: line => line.side === 'new' && line.lineNumber === 13
      ? h(Text, {type: 'body'}, () =>
        'Rounding once after the subtotal fixes the drift we saw on large carts, but it changes totals for carts that relied on per-item rounding. Before this lands, check the receipt snapshots, confirm the discount still applies to gift cards, and add a test with a 33% discount on three items so the rounding rule is pinned. If any partner integrations read the per-item totals, they need a heads-up as well.')
      : null,
  }),
  diff('Compact', {hasLineNumbers: false, maxHeight: 240}),
];

export default stories;
