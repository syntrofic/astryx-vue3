// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, shallowRef, type CSSProperties, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {resolveAnchor} from '@syntrofic/core/Layer';
import {LayoutHeader} from '@syntrofic/core/Layout';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList, TabMenu, type TabListProps, type TabListSize, type TabMenuOption} from '@syntrofic/core/TabList';
import {Heading} from '@syntrofic/core/Text';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {defineTheme, Theme, useTheme, type DefinedTheme} from '@syntrofic/core/theme';
import {storyFragmentHref, type Fixture} from './storyCatalog';
import {CLAMP_FIXTURE_PADDING, FULL_BLEED_FIXTURE_PADDING, playFullBleedGeometry} from './tabListStoryGeometry';
import {cogIcon, columnsIcon, desktopIcon, funnelIcon, homeIcon, phoneIcon, plusIcon, themeIcon} from './tabListStoryIcons';

type Selection = {value: string; onChange: (value: string) => void};
type Stop = readonly [value: string, label: string];
const sizes = ['sm', 'md', 'lg'] as const;
const basic: readonly Stop[] = [['home', 'Home'], ['projects', 'Projects'], ['settings', 'Settings']];
const overflow: readonly Stop[] = [
  ['overview', 'Overview'], ['activity', 'Activity'], ['members', 'Members'], ['settings', 'Settings'],
  ['integrations', 'Integrations'], ['billing', 'Billing & Plans'], ['security', 'Security'],
  ['notifications', 'Notifications'], ['api', 'API Keys'],
];
const more: TabMenuOption[] = [
  {value: 'analytics', label: 'Analytics'}, {value: 'reports', label: 'Reports'}, {value: 'billing', label: 'Billing'},
];

const tabs = (items: readonly Stop[]) => items.map(([value, label]) => h(Tab, {key: value, value, label}));
const menu = (options: TabMenuOption[]) => h(TabMenu, {label: 'More', options});
const list = (selection: Selection, children: VNodeChild[], props: Partial<TabListProps> & {'aria-label'?: string} = {}) =>
  h(TabList, {...selection, ...props}, {default: () => children});
const panelStyle: CSSProperties = {display: 'grid', gap: '12px', maxWidth: '400px'};
const border = '1px dashed #ccc';

function story(
  name: string,
  initial: string,
  render: (selection: Selection, size: TabListSize) => VNodeChild,
  options: {hasSize?: boolean; title?: string; play?: Fixture['play']} = {},
): Fixture {
  return {
    name,
    ...(options.title ? {title: options.title} : {}),
    ...(options.play ? {play: options.play} : {}),
    ...(options.hasSize ? {props: {size: 'md'}} : {}),
    view: defineComponent({
      name: `TabList${name}`,
      props: {size: {type: String, default: 'md'}},
      emits: {action: (_label: string, _value: string) => true},
      setup(props, {emit}) {
        const value = ref(initial);
        const select = (next: string) => {
          value.value = next;
          emit('action', 'Selection changed', next);
        };
        return () => render({value: value.value, onChange: select}, props.size as TabListSize);
      },
    }),
  };
}

function actions(size: TabListSize) {
  return h('div', {style: {marginInlineStart: 'auto', display: 'flex', alignItems: 'center', gap: '4px'}}, [
    h(Button, {label: 'Filter', variant: 'ghost', size, icon: funnelIcon(), isIconOnly: true}),
    h(Button, {label: 'New item', variant: 'primary', size, icon: plusIcon()}),
  ]);
}

const headerMore = [
  {value: 'customer', label: 'Customer'}, {value: 'analysis', label: 'Analysis'},
];
const headerTabs: readonly Stop[] = [['home', 'Details'], ['projects', 'Invoices']];

function fullBleed(selection: Selection) {
  const fixtures = [
    {id: 'hug', label: 'Hug full-bleed geometry', pad: FULL_BLEED_FIXTURE_PADDING},
    {id: 'fill', label: 'Fill full-bleed geometry', pad: FULL_BLEED_FIXTURE_PADDING},
    {id: 'clamp', label: 'Clamp full-bleed geometry', pad: CLAMP_FIXTURE_PADDING},
    {id: 'noop', label: 'No-op full-bleed geometry'},
    {id: 'noop-control', label: 'No-op control geometry'},
  ] as const;
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '24px'}}, [
    ...fixtures.map(fixture => {
      const fill = fixture.id === 'fill';
      const padding = 'pad' in fixture ? `${fixture.pad}px` : undefined;
      return h('div', {
        key: fixture.id,
        'data-full-bleed-fixture': fixture.id,
        style: {
          boxSizing: 'border-box', width: '480px', paddingInline: padding,
          '--container-padding-inline-start': padding, '--container-padding-inline-end': padding,
        },
      }, [
        list(selection, [
          ...tabs(basic.slice(0, 2)),
          fill ? menu([{value: 'settings', label: 'Settings'}, {value: 'billing', label: 'Billing'}]) : null,
        ], {'aria-label': fixture.label, isFullBleed: fixture.id !== 'noop-control', layout: fill ? 'fill' : 'hug'}),
      ]);
    }),
    h('div', {'data-full-bleed-fixture': 'header-dock', style: {boxSizing: 'border-box', width: '640px'}}, [
      h(LayoutHeader, {hasDivider: true, padding: 4, paddingBlockEnd: 0}, {default: () => h(VStack, {gap: 3}, {
        default: () => [
          h(Heading, {level: 2, maxLines: 1}, () => 'Order #1001'),
          h(HStack, {vAlign: 'center'}, {default: () => [
            h(StackItem, {size: 'fill'}, {default: () => list(selection, [
              ...tabs([...headerTabs, ['timeline', 'Timeline']]),
              menu(headerMore),
            ], {size: 'lg', 'aria-label': 'Header dock full-bleed geometry', isFullBleed: true})}),
            h(Button, {label: 'Show panel', variant: 'ghost', size: 'md', icon: columnsIcon(), isIconOnly: true}),
          ]}),
        ],
      })}),
    ]),
    h('div', {'data-full-bleed-fixture': 'header-fill', style: {boxSizing: 'border-box', width: '640px'}}, [
      h(LayoutHeader, {hasDivider: true, padding: 6, paddingBlockEnd: 0}, {default: () => list(selection, [
        ...tabs(headerTabs), menu(headerMore),
      ], {size: 'lg', layout: 'fill', 'aria-label': 'Header fill full-bleed geometry', isFullBleed: true})}),
    ]),
  ]);
}

const DescribedTabs = defineComponent({
  name: 'TabListDescribedTabs',
  emits: {action: (_label: string, _value: string) => true},
  setup(_props, {emit}) {
    const value = ref('general');
    const general = shallowRef<HTMLElement | null>(null);
    const members = shallowRef<HTMLElement | null>(null);
    const setGeneral = (element: unknown) => { general.value = resolveAnchor(element); };
    const setMembers = (element: unknown) => { members.value = resolveAnchor(element); };
    const panels = {
      general: 'Workspace name, language, and time zone.',
      members: 'People with access to this workspace.',
      advanced: 'Export, archive, and delete.',
    };
    const onChange = (next: string) => {
      value.value = next;
      emit('action', 'Selection changed', next);
    };
    return () => h('div', {style: {...panelStyle, maxWidth: '420px'}}, [
      list({value: value.value, onChange}, [
        h(Tab, {ref: setGeneral, value: 'general', label: 'General', panelId: 'panel-help-general',
          endContent: h(Icon, {icon: 'info', size: 'sm'})}),
        h(Tab, {ref: setMembers, value: 'members', label: 'Members', panelId: 'panel-help-members',
          endContent: h(Icon, {icon: 'info', size: 'sm'})}),
        h(Tab, {value: 'advanced', label: 'Advanced', panelId: 'panel-help-advanced'}),
      ], {role: 'tablist', 'aria-label': 'Settings'}),
      h(Tooltip, {anchorRef: general, content: 'Name, language, and time zone for this workspace.'}),
      h(Tooltip, {anchorRef: members, content: 'Who can open this workspace, and what they can change.'}),
      ...Object.entries(panels).map(([key, text]) => h('div', {
        key, id: `panel-help-${key}`, role: 'tabpanel', tabindex: 0, hidden: key !== value.value,
      }, text)),
    ]);
  },
});

const neutralTheme: DefinedTheme = {name: 'neutral', tokens: {}, __built: true};
const indicatorTheme = defineTheme({
  name: 'full-width-tab-indicator',
  extends: neutralTheme,
  components: {'tab-indicator': {base: {insetInline: '0'}}},
});

const FullWidthIndicator = defineComponent({
  name: 'TabListFullWidthIndicator',
  emits: {action: (_label: string, _value: string) => true},
  setup(_props, {emit}) {
    const value = ref('app');
    const theme = useTheme();
    const files: readonly Stop[] = [['app', 'App.tsx'], ['styles', 'styles.css'], ['readme', 'README.md']];
    const onChange = (next: string) => {
      value.value = next;
      emit('action', 'Selection changed', next);
    };
    return () => h(VStack, {gap: 4}, {default: () => [
      h(Theme, {theme: indicatorTheme, mode: theme.mode}, {default: () =>
        list({value: value.value, onChange}, tabs(files), {size: 'sm', hasDivider: true, 'aria-label': 'Open files'}),
      }),
      list({value: value.value, onChange}, tabs(files), {
        size: 'sm', hasDivider: true, 'aria-label': 'Default indicator, for comparison',
      }),
    ]});
  },
});

const stories: readonly Fixture[] = [
  story('Default', 'home', (selection, size) => list(selection, tabs(basic), {size}), {hasSize: true}),
  story('FullBleedGeometry', 'home', fullBleed, {play: playFullBleedGeometry}),
  story('WithMenu', 'home', (selection, size) =>
    list(selection, [...tabs(basic.slice(0, 2)), menu(more)], {size}), {hasSize: true}),
  story('MenuWithSelectedChild', 'analytics', (selection, size) =>
    list(selection, [...tabs(basic.slice(0, 2)), menu(more.slice(0, 2))], {size}), {hasSize: true}),
  story('SizeVariants', 'home', selection => h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: '24px'},
  }, sizes.map(size => h('div', {key: size}, [
    h('div', {style: {marginBottom: '8px', fontSize: '12px', color: 'var(--color-text-secondary)', fontFamily: 'monospace'}},
      `size="${size}"`),
    h('div', {style: {border, display: 'inline-flex'}}, [
      list(selection, tabs(basic), {size, 'aria-label': `Tabs (${size})`}),
    ]),
  ])))),
  story('WithIcons', 'home', (selection, size) => list(selection, [
    h(Tab, {value: 'home', label: 'Home', icon: homeIcon()}),
    h(Tab, {value: 'settings', label: 'Settings', icon: cogIcon()}),
  ], {size}), {hasSize: true}),
  story('IconOnly', 'desktop', (selection, size) => list(selection, [
    h(Tab, {value: 'desktop', label: 'Desktop preview', icon: desktopIcon(), isLabelHidden: true}),
    h(Tab, {value: 'phone', label: 'Phone preview', icon: phoneIcon(), isLabelHidden: true}),
    h(Tab, {value: 'theme', label: 'Theme', icon: themeIcon(), isLabelHidden: true}),
  ], {size}), {hasSize: true}),
  story('WithActions', 'all', selection => list(selection, [
    ...tabs([['all', 'All items'], ['active', 'Active'], ['archived', 'Archived']]),
    actions('lg'),
  ], {size: 'lg', hasDivider: true})),
  story('DividerGap', 'overview', selection => h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: '32px'},
  }, sizes.map(size => h('div', {key: size, style: {display: 'flex', flexDirection: 'column', gap: '8px'}}, [
    h('span', {style: {font: '600 12px system-ui', color: 'var(--color-text-secondary)'}},
      `size="${size}" · hasDivider · matched Button size`),
    list(selection, [...tabs([['overview', 'Overview'], ['activity', 'Activity'], ['settings', 'Settings']]), actions(size)],
      {size, hasDivider: true, 'aria-label': `Tabs (${size})`}),
  ]))), {title: 'Divider Gap (sm / md / lg)'}),
  story('FillLayout', 'home', selection => h('div', {style: {width: '500px'}}, [
    list(selection, tabs(basic), {layout: 'fill', hasDivider: true}),
  ])),
  story('Overflow', 'overview', selection => h('div', {style: {maxWidth: '400px', border}}, [
    list(selection, tabs(overflow)),
  ])),
  story('OverflowWithDivider', 'dashboard', selection => h('div', {style: {maxWidth: '350px'}}, [
    list(selection, tabs([
      ['dashboard', 'Dashboard'], ['analytics', 'Analytics'], ['reports', 'Reports'],
      ['customers', 'Customers'], ['products', 'Products'], ['orders', 'Orders'],
    ]), {hasDivider: true, size: 'lg'}),
  ])),
  story('OverflowSelectedOffscreen', 'api', selection => h('div', {
    style: {display: 'grid', gap: '8px', maxWidth: '400px', minWidth: 0},
  }, [
    h('div', {style: {border, minWidth: 0}}, [list(selection, tabs(overflow))]),
    h('div', {style: {display: 'flex', gap: '4px'}}, [
      h(Button, {label: 'Select first', variant: 'secondary', size: 'sm', onClick: () => selection.onChange('overview')}),
      h(Button, {label: 'Select last', variant: 'secondary', size: 'sm', onClick: () => selection.onChange('api')}),
    ]),
  ])),
  story('OverflowVisible', 'overview', selection => h('div', {style: {maxWidth: '400px', border}}, [
    list(selection, tabs(overflow), {overflow: 'visible'}),
  ])),
  story('TabsPattern', 'overview', selection => h('div', {style: panelStyle}, [
    list(selection, overflow.slice(0, 3).map(([value, label]) =>
      h(Tab, {key: value, value, label, id: `tab-${value}`, panelId: `panel-${value}`}),
    ), {role: 'tablist', 'aria-label': 'Project views', hasDivider: true}),
    ...Object.entries({
      overview: 'Everything at a glance.',
      activity: 'What happened recently.',
      members: 'Who has access.',
    }).map(([key, text]) => h('div', {
      key, id: `panel-${key}`, role: 'tabpanel', 'aria-labelledby': `tab-${key}`, tabindex: 0,
      hidden: key !== selection.value,
    }, text)),
  ])),
  {name: 'DescribedTabs', title: 'Tab With Help Text', view: DescribedTabs},
  {name: 'FullWidthIndicator', title: 'Full-Width Indicator (Nested Theme)', view: FullWidthIndicator},
  story('PressedState', 'home', selection => list(selection, [
    ...tabs([['home', 'Home'], ['projects', 'Projects — press and hold'], ['settings', 'Settings']]),
    h(Tab, {value: 'unavailable', label: 'Unavailable — no pressed state', 'aria-disabled': 'true'}),
  ]), {title: 'Pressed state'}),
  story('WrappedLabel', 'overview', selection => list(selection, ([
    ['overview', 'Overview'],
    ['eligibility', 'Eligibility and registration requirements'],
    ['documents', 'Supporting documents to upload'],
    ['contacts', 'Emergency contact information'],
    ['review', 'Review and submit your application'],
  ] as const).map(([value, label]) => h(Tab, {
    key: value, value, label, xstyle: {whiteSpace: 'normal', flexShrink: 1, height: 'auto'},
  }))), {title: 'Wrapped label'}),
  story('LinkTabs', 'overview', selection => list(selection, ([
    ['overview', 'Overview'], ['activity', 'Activity'], ['settings', 'Settings'],
  ] as const).map(([value, label]) => h(Tab, {key: value, value, label, href: storyFragmentHref(value)}))), {title: 'Link tabs'}),
];

export default stories;
