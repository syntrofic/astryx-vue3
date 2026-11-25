// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type Component, type VNode, type VNodeChild} from 'vue';
import {AppShell, type AppShellProps} from '@syntrofic/core/AppShell';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import type {SideNavProps} from '@syntrofic/core/SideNav';
import {Text} from '@syntrofic/core/Text';
import {ChartBarIconSolid, Cog6ToothIconSolid, DocumentTextIconSolid, ShieldCheckIconSolid, UserGroupIconSolid} from './appShellStoryIcons';
import {ChartBarIcon, Cog6ToothIcon, CubeIcon, DocumentTextIcon, FolderIcon, FolderIconSolid, HomeIcon, HomeIconSolid, ShieldCheckIcon, UserGroupIcon} from './navigationStoryIcons';
import {sideHeading, sideItem, sideNav, sideSection} from './sideNavStorySupport';
import {QuestionMarkCircleIcon} from './sideNavStoryIcons';
import type {Fixture} from './storyCatalog';
import {navBar, navHeading, navItems, sizedIcon, utilityButton} from './topNavStorySupport';

const paragraph =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.';
export const text = (value: string, type: 'body' | 'large' = 'body') => h(Text, {type}, {default: () => value});
export const shellStack = {display: 'flex', flexDirection: 'column', gap: '16px'} as const;

export function mockContent(paragraphs = 3) {
  return [
    text('Page Content', 'large'),
    h('div', {style: shellStack}, Array.from({length: paragraphs}, (_, index) =>
      h(Text, {type: 'body', key: index}, {default: () => paragraph}))),
  ];
}

export function appTopNav({
  heading = 'Acme App', headingHref, endContent,
}: {heading?: string; headingHref?: string; endContent?: VNodeChild} = {}) {
  return navBar('Main navigation', {
    heading: navHeading(heading, CubeIcon, {headingHref}),
    startContent: navItems(['Home', 'Products', 'Docs']),
    endContent: endContent ?? utilityButton('Profile'),
  });
}

export function appNavSections(featured = false) {
  const settings = {
    label: 'Settings', icon: Cog6ToothIcon, selectedIcon: Cog6ToothIconSolid, href: '#',
  };
  return [
    sideSection('Main', [
      sideItem({label: 'Dashboard', icon: HomeIcon, selectedIcon: HomeIconSolid, isSelected: true, href: '#'}),
      sideItem({label: 'Analytics', icon: ChartBarIcon, selectedIcon: ChartBarIconSolid, href: '#',
        endContent: featured ? h(Badge, {variant: 'info', label: 'New'}) : undefined}),
      sideItem({label: 'Projects', icon: FolderIcon, selectedIcon: FolderIconSolid, href: '#', endContent: h(Badge, {label: 12})}),
    ], {isHeaderHidden: true}),
    sideSection('Organization', [
      sideItem({label: 'Team', icon: UserGroupIcon, selectedIcon: UserGroupIconSolid, href: '#'}),
      sideItem(settings, featured ? ['General', 'Security', 'Integrations'].map(label => sideItem({label, href: '#'})) : undefined),
    ]),
    ...(featured ? [sideSection('Resources', [
      sideItem({label: 'Documentation', icon: DocumentTextIcon, selectedIcon: DocumentTextIconSolid, href: '#'}),
      sideItem({label: 'Compliance', icon: ShieldCheckIcon, selectedIcon: ShieldCheckIconSolid, href: '#', isDisabled: true}),
    ])] : []),
  ];
}

export function appSideNav(withHeading = false, collapsible?: SideNavProps['collapsible'], featured = false) {
  return sideNav(appNavSections(featured), withHeading ? sideHeading('Acme App', {headingHref: '#'}) : undefined, {collapsible},
    featured ? [
      h(Button, {label: 'Help', variant: 'ghost', isIconOnly: true, icon: sizedIcon(QuestionMarkCircleIcon)}),
      utilityButton('Notifications'),
      utilityButton('Profile'),
    ] : undefined);
}

export function maintenanceBanner(isDismissable = true) {
  return h(Banner, {
    status: 'info', container: 'section', title: 'System maintenance scheduled',
    description: 'The system will undergo maintenance tonight at 10pm UTC.', isDismissable,
  });
}

interface ShellSlots {
  topNav?: () => VNode;
  sideNav?: () => VNode;
  mobileNav?: () => VNode;
  banner?: () => VNode;
  default?: () => VNodeChild;
}

export function shell(props: AppShellProps & {'data-testid'?: string} = {}, slots: ShellSlots = {}) {
  return h(AppShell, {contentPadding: 6, ...props}, {default: () => mockContent(), ...slots});
}

export function shellStory(name: string, render: (() => VNodeChild) | Component, options: Omit<Fixture, 'name' | 'view' | 'layout'> = {}): Fixture {
  return {
    name, layout: 'fullscreen', ...options,
    view: typeof render === 'function' ? defineComponent({setup: () => render as () => VNodeChild}) : render,
  };
}
