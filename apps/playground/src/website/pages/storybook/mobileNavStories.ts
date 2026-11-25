// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type VNode} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {MobileNav, MobileNavToggle, type MobileNavProps} from '@syntrofic/core/MobileNav';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection, type SideNavItemProps} from '@syntrofic/core/SideNav';
import {HStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useMediaQuery} from '@syntrofic/core/hooks';
import {ChartBarIcon, Cog6ToothIcon, CubeIcon, FolderIcon, FolderIconSolid, HomeIcon, HomeIconSolid, UserGroupIcon} from './navigationStoryIcons';
import type {Fixture} from './storyCatalog';

const dashboard = {label: 'Dashboard', icon: HomeIcon, selectedIcon: HomeIconSolid, isSelected: true, href: '/dashboard'};
const projects = {label: 'Projects', icon: FolderIcon, selectedIcon: FolderIconSolid, href: '/projects'};
const analytics = {label: 'Analytics', icon: ChartBarIcon, href: '/analytics'};
const general = {label: 'General', icon: Cog6ToothIcon, href: '/settings'};
const team = {label: 'Team', icon: UserGroupIcon, href: '/team'};

function section(title: string, items: SideNavItemProps[], hideHeader = false): VNode {
  return h(SideNavSection, {title, isHeaderHidden: hideHeader}, {
    default: () => items.map(item => h(SideNavItem, {...item, key: item.label})),
  });
}

const settings = () => section('Settings', [general, team]);
const main = () => section('Main', [dashboard, projects, analytics]);
const compactMain = (selectedIcon: boolean) => section('Main', [
  {...dashboard, selectedIcon: selectedIcon ? HomeIconSolid : undefined},
  {...projects, selectedIcon: undefined},
]);

function opener(label: string, iconOnly: boolean, onClick: () => void) {
  return h(Button, {
    label, onClick,
    ...(iconOnly ? {icon: h(Icon, {icon: 'menu', color: 'inherit'}), variant: 'ghost', isIconOnly: true} : {}),
  });
}

function drawer(
  name: string,
  title: string | undefined,
  label: string,
  nav: Pick<MobileNavProps, 'header' | 'side' | 'width'>,
  renderSections: () => VNode[],
  iconOnly = false,
): Fixture {
  return {
    name, title, layout: 'centered',
    view: defineComponent({
      setup() {
        const open = ref(false);
        return () => [
          opener(label, iconOnly, () => {open.value = true;}),
          h(MobileNav, {...nav, isOpen: open.value, onOpenChange: value => {open.value = value;}}, {default: renderSections}),
        ];
      },
    }),
  };
}

const ResponsivePattern = defineComponent({
  setup() {
    const isMobile = useMediaQuery('(max-width: 768px)');
    const open = ref(false);
    const sections = () => [section('Main', [{...dashboard, href: '/'}, projects, analytics]), settings()];
    return () => isMobile.value ? [
      opener('Menu', true, () => {open.value = true;}),
      h(MobileNav, {isOpen: open.value, onOpenChange: value => {open.value = value;}, header: 'My App'}, {default: sections}),
    ] : h('div', {style: {width: '280px', height: '600px', border: '1px solid #e5e7eb'}}, [
      h(SideNav, null, {
        header: () => h(SideNavHeading, {heading: 'My App', headingHref: '/', icon: h(NavIcon, null, {
          default: () => h(CubeIcon, {style: {width: '16px', height: '16px'}}),
        })}),
        default: sections,
      }),
    ]);
  },
});

const TallHeader = defineComponent({
  setup() {
    const open = ref(false);
    const query = ref('');
    return () => [
      opener('Open Navigation', true, () => {open.value = true;}),
      h(MobileNav, {isOpen: open.value, onOpenChange: value => {open.value = value;}, label: 'Workspace navigation'}, {
        header: () => h('div', [
          h(Text, {weight: 'bold'}, {default: () => 'Workspace'}),
          h(TextInput, {
            label: 'Search', isLabelHidden: true, value: query.value,
            onChange: (value: string) => {query.value = value;},
          }),
        ]),
        default: () => compactMain(false),
      }),
    ];
  },
});

const ToggleInAppShell = defineComponent({
  setup: () => () => h(AppShell, {contentPadding: 4, mobileNav: {breakpoint: 'xl', hasToggle: false}}, {
    sideNav: () => h(SideNav, null, {default: () => section('Main', [
      {...dashboard, href: '#', selectedIcon: undefined},
      {...projects, href: '#', selectedIcon: undefined},
      {label: 'Settings', icon: Cog6ToothIcon, href: '#'},
    ], true)}),
    default: () => h(HStack, {gap: 3, vAlign: 'center'}, {default: () => [
      h(MobileNavToggle, {label: 'Open menu'}, {
        default: () => h(Icon, {icon: 'viewColumns', 'data-testid': 'custom-toggle-icon'}),
      }),
      h(Text, {type: 'body', weight: 'bold'}, {default: () => 'Page title'}),
    ]}),
  }),
});

const stories: readonly Fixture[] = [
  drawer('Default', undefined, 'Open Navigation', {header: 'Navigation'}, () => [main(), settings()], true),
  drawer('WithSideNavChildren', 'With SideNav Children', 'Open Drawer', {header: 'My App'}, () => [main(), section('Settings', [general])]),
  {name: 'ResponsivePattern', title: 'Responsive Pattern', layout: 'centered', view: ResponsivePattern},
  drawer('EndSide', 'End Side', 'Open from Right', {header: 'Settings', side: 'end'}, () => [settings()]),
  drawer('CustomWidth', 'Custom Width', 'Open Wide Drawer', {header: 'Wide Navigation', width: 360}, () => [compactMain(true)]),
  drawer('WithoutTitle', 'Without Title', 'Open Navigation', {}, () => [compactMain(false)], true),
  {name: 'TallHeader', title: 'Tall Header', layout: 'centered', view: TallHeader},
  {name: 'ToggleInAppShell', title: 'Toggle In App Shell', layout: 'fullscreen', view: ToggleInAppShell},
];

export default stories;
