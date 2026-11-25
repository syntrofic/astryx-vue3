// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {TreeList} from '@syntrofic/core/TreeList';
import type {TreeListItemData} from '@syntrofic/core/TreeList';
import {Collapsible, CollapsibleGroup} from '@syntrofic/core/Collapsible';
import {useAnimatedLayout} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const card = {
  padding: '12px',
  margin: '0 0 8px',
  borderRadius: '12px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-background-surface)',
  color: 'var(--color-text-primary)',
  fontFamily: 'var(--font-family-body)',
  fontSize: '14px',
} as const;

const plain = {
  ...card,
  borderStyle: 'dashed',
  background: 'var(--color-background-muted)',
} as const;

const label = {
  margin: '0 0 6px',
  fontSize: '12px',
  fontWeight: 600,
  color: 'var(--color-text-secondary)',
  fontFamily: 'var(--font-family-body)',
} as const;

const TREE: TreeListItemData[] = [
  {
    id: 'photos',
    label: 'Photos',
    children: [
      {id: 'beach', label: 'Beach.jpg'},
      {
        id: 'trips',
        label: 'Trips',
        children: [
          {id: 'snow', label: 'Snow.jpg'},
          {id: 'lake', label: 'Lake.jpg'},
        ],
      },
      {id: 'party', label: 'Party.jpg'},
    ],
  },
  {
    id: 'docs',
    label: 'Documents',
    children: [
      {id: 'cv', label: 'Resume.pdf'},
      {id: 'tax', label: 'Taxes.pdf'},
    ],
  },
  {id: 'notes', label: 'Notes.txt'},
];

const Section = defineComponent({
  props: {title: {type: String, required: true}},
  setup:
    (props, {slots}) =>
    () =>
      h('section', {style: {margin: '0 0 12px'}}, [
        h('p', {style: label}, props.title),
        slots.default?.(),
      ]),
});

const Demo = defineComponent({
  setup() {
    const containerRef = ref<HTMLElement | null>(null);
    const setViewport = (instance: unknown) => {
      containerRef.value = (instance as {el?: HTMLElement} | null)?.el ?? null;
    };
    const animatedLayout = useAnimatedLayout({containerRef});
    return () =>
      h('div', {style: {maxWidth: '520px'}}, [
        h(
          ScrollableArea,
          {ref: setViewport, height: 560, label: 'Animated layout demo'},
          {
            default: () => [
              h(
                'div',
                {
                  style: {
                    position: 'sticky',
                    top: 0,
                    zIndex: 2,
                    padding: '10px 12px',
                    fontWeight: 600,
                    background: 'var(--color-background-surface)',
                    borderBottom: '1px solid var(--color-border)',
                    fontFamily: 'var(--font-family-body)',
                  },
                },
                ['Sticky header (stays put)'],
              ),
              h('div', {style: {padding: '12px'}}, [
                h(
                  Section,
                  {title: 'A nested tree (TreeList adopts the module)'},
                  {
                    default: () => [
                      h('div', {style: card}, [
                        h(TreeList, {
                          'aria-label': 'Files',
                          items: TREE,
                          animatedLayout: animatedLayout,
                        }),
                      ]),
                    ],
                  },
                ),
                h(
                  Section,
                  {title: 'A Collapsible (adopts the module)'},
                  {
                    default: () => [
                      h('div', {style: card}, [
                        h(
                          Collapsible,
                          {
                            trigger: 'Shipping details',
                            defaultIsOpen: false,
                            animatedLayout: animatedLayout,
                          },
                          {
                            default: () => [
                              h('p', {style: {margin: '4px 0'}}, [
                                'Ships in 2 business days.',
                              ]),
                              h('p', {style: {margin: '4px 0'}}, [
                                'Free returns for 30 days.',
                              ]),
                              h('p', {style: {margin: '4px 0'}}, [
                                'Tracking arrives by email.',
                              ]),
                            ],
                          },
                        ),
                      ]),
                    ],
                  },
                ),
                h('div', {style: {...plain, position: 'relative'}}, [
                  'A plain app div with an absolute badge (the badge rides with it)',
                  h(
                    'span',
                    {
                      style: {
                        position: 'absolute',
                        top: '-8px',
                        insetInlineEnd: '-8px',
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        background: 'var(--color-background-inverted)',
                        color: 'var(--color-background-body)',
                        fontSize: '12px',
                      },
                    },
                    ['New'],
                  ),
                ]),
                h(
                  Section,
                  {
                    title:
                      'A CollapsibleGroup, one open at a time, of unequal heights',
                  },
                  {
                    default: () => [
                      h('div', {style: card}, [
                        h(
                          CollapsibleGroup,
                          {type: 'single'},
                          {
                            default: () => [
                              h(
                                Collapsible,
                                {
                                  trigger: 'Return policy',
                                  value: 'returns',
                                  animatedLayout: animatedLayout,
                                },
                                {
                                  default: () => [
                                    h('p', {style: {margin: '4px 0'}}, [
                                      'Return any item within 30 days.',
                                    ]),
                                    h('p', {style: {margin: '4px 0'}}, [
                                      'Items must be unused.',
                                    ]),
                                    h('p', {style: {margin: '4px 0'}}, [
                                      'Refunds take 5 business days.',
                                    ]),
                                    h('p', {style: {margin: '4px 0'}}, [
                                      'Exchanges ship free.',
                                    ]),
                                    h('p', {style: {margin: '4px 0'}}, [
                                      'Gift returns get store credit.',
                                    ]),
                                  ],
                                },
                              ),
                              h(
                                Collapsible,
                                {
                                  trigger: 'Gift options',
                                  value: 'gifts',
                                  animatedLayout: animatedLayout,
                                },
                                {
                                  default: () => [
                                    h('p', {style: {margin: '4px 0'}}, [
                                      'Add a note at checkout.',
                                    ]),
                                  ],
                                },
                              ),
                              h(
                                Collapsible,
                                {
                                  trigger: 'Delivery windows',
                                  value: 'delivery',
                                  animatedLayout: animatedLayout,
                                },
                                {
                                  default: () => [
                                    h('p', {style: {margin: '4px 0'}}, [
                                      'Choose a two-hour window.',
                                    ]),
                                  ],
                                },
                              ),
                            ],
                          },
                        ),
                      ]),
                    ],
                  },
                ),
                h('div', {style: {display: 'contents'}}, [
                  h('div', {style: plain}, [
                    'Inside a display: contents wrapper (1)',
                  ]),
                  h('div', {style: plain}, [
                    'Inside a display: contents wrapper (2)',
                  ]),
                ]),
                Array.from({length: 8}, (_, i) =>
                  h('div', {key: i, style: plain}, [
                    'Plain app content after the changes (',
                    i + 1,
                    ')',
                  ]),
                ),
              ]),
            ],
          },
        ),
      ]);
  },
});

const renderAnimatedLayout = () => h(Demo, null);

const PanelDemo = defineComponent({
  setup() {
    const containerRef = ref<HTMLElement | null>(null);
    const animatedLayout = useAnimatedLayout({containerRef});
    return () =>
      h(
        'div',
        {
          ref: containerRef,
          style: {
            maxWidth: '520px',
            padding: '12px',
            border: '2px dashed var(--color-border-emphasized)',
            borderRadius: '16px',
          },
        },
        [
          h('div', {style: card}, [
            h(
              Collapsible,
              {
                trigger: 'Advanced settings',
                defaultIsOpen: false,
                animatedLayout: animatedLayout,
              },
              {
                default: () => [
                  h('p', {style: {margin: '4px 0'}}, [
                    'Cache size, retries and timeouts.',
                  ]),
                  h('p', {style: {margin: '4px 0'}}, [
                    'Changes apply on the next sync.',
                  ]),
                ],
              },
            ),
          ]),
          h('div', {style: plain}, ['Content after, in an app panel']),
          h('div', {style: plain}, ['More content']),
        ],
      );
  },
});

const renderAppPanel = () => h(PanelDemo, null);

const COMPARE_TREE: TreeListItemData[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {id: 'app', label: 'App.tsx'},
      {id: 'index', label: 'index.ts'},
      {id: 'styles', label: 'styles.css'},
    ],
  },
  {id: 'readme', label: 'README.md'},
];

const CompareColumn = defineComponent({
  props: {title: {type: String, required: true}, isAnimated: Boolean},
  setup(props) {
    const containerRef = ref<HTMLElement | null>(null);
    const handle = useAnimatedLayout({containerRef});
    return () => {
      const {title, isAnimated} = props;
      const animatedLayout = isAnimated ? handle : undefined;
      return h('div', {style: {flex: '1 1 0', minWidth: 0}}, [
        h('div', {style: {fontWeight: 600, marginBottom: '8px'}}, [title]),
        h(
          'div',
          {
            ref: containerRef,
            'data-compare': isAnimated ? 'after' : 'before',
            style: {
              padding: '12px',
              border: '2px dashed var(--color-border-emphasized)',
              borderRadius: '16px',
            },
          },
          [
            h('div', {style: card}, [
              h(
                Collapsible,
                {
                  trigger: 'Advanced settings',
                  defaultIsOpen: false,
                  animatedLayout: animatedLayout,
                },
                {
                  default: () => [
                    h('p', {style: {margin: '4px 0'}}, [
                      'Cache size, retries and timeouts.',
                    ]),
                    h('p', {style: {margin: '4px 0'}}, [
                      'Changes apply on the next sync.',
                    ]),
                  ],
                },
              ),
            ]),
            h('div', {style: plain}, ['Content after the Collapsible']),
            h('div', {style: card}, [
              h(TreeList, {
                items: COMPARE_TREE,
                animatedLayout: animatedLayout,
              }),
            ]),
            h('div', {style: plain}, ['Content after the tree']),
            h('div', {style: plain}, ['More content']),
          ],
        ),
      ]);
    };
  },
});

const renderBeforeAndAfter = () =>
  h('div', {style: {display: 'flex', gap: '24px', maxWidth: '880px'}}, [
    h(CompareColumn, {title: 'Without animatedLayout', isAnimated: false}),
    h(CompareColumn, {title: 'With animatedLayout', isAnimated: true}),
  ]);

const CenteredDemo = defineComponent({
  setup() {
    const containerRef = ref<HTMLElement | null>(null);
    const setViewport = (instance: unknown) => {
      containerRef.value = (instance as {el?: HTMLElement} | null)?.el ?? null;
    };
    const animatedLayout = useAnimatedLayout({containerRef});
    return () =>
      h('div', {style: {maxWidth: '520px'}}, [
        h(
          ScrollableArea,
          {ref: setViewport, height: 420, label: 'Centered column'},
          {
            default: () => [
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    minHeight: '400px',
                    padding: '12px',
                    boxSizing: 'border-box',
                  },
                },
                [
                  h('div', {style: plain}, ['Before the change (moves up)']),
                  h('div', {style: card}, [
                    h(
                      Collapsible,
                      {
                        trigger: 'Shipping details',
                        defaultIsOpen: false,
                        animatedLayout: animatedLayout,
                      },
                      {
                        default: () => [
                          h('p', {style: {margin: '4px 0'}}, [
                            'Ships in 2 business days.',
                          ]),
                          h('p', {style: {margin: '4px 0'}}, [
                            'Free returns for 30 days.',
                          ]),
                          h('p', {style: {margin: '4px 0'}}, [
                            'Tracking arrives by email.',
                          ]),
                        ],
                      },
                    ),
                  ]),
                  h('div', {style: plain}, ['After the change (moves down)']),
                ],
              ),
            ],
          },
        ),
      ]);
  },
});

const renderCenteredColumn = () => h(CenteredDemo, null);

const stories: readonly Fixture[] = [
  {
    name: 'AnimatedLayout',
    title: 'Animated layout',
    layout: 'padded',
    view: storyView(renderAnimatedLayout),
  },
  {
    name: 'AppPanel',
    title: 'App panel',
    layout: 'padded',
    view: storyView(renderAppPanel),
  },
  {
    name: 'BeforeAndAfter',
    title: 'Before and after',
    layout: 'padded',
    view: storyView(renderBeforeAndAfter),
  },
  {
    name: 'CenteredColumn',
    title: 'Centered column',
    layout: 'padded',
    view: storyView(renderCenteredColumn),
  },
];
export default stories;
