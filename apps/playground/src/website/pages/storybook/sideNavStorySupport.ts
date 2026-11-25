// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection, type SideNavHeadingProps, type SideNavItemProps, type SideNavProps, type SideNavSectionProps} from '@syntrofic/core/SideNav';
import {BellIcon, ChartBarIcon, CubeIcon, DocumentTextIcon, FolderIcon, FolderIconSolid, HomeIcon, HomeIconSolid, UserGroupIcon} from './navigationStoryIcons';
import {QuestionMarkCircleIcon} from './sideNavStoryIcons';
import type {Fixture} from './storyCatalog';

export const dashboard = {label: 'Dashboard', icon: HomeIcon, selectedIcon: HomeIconSolid, isSelected: true, href: '/dashboard'};
export const projects = {label: 'Projects', icon: FolderIcon, selectedIcon: FolderIconSolid, href: '/projects'};
export const analytics = {label: 'Analytics', icon: ChartBarIcon, href: '/analytics'};
export const team = {label: 'Team', icon: UserGroupIcon, href: '/team'};
export const documents = {label: 'Documents', icon: DocumentTextIcon, href: '/documents'};

export function sideHeading(heading = 'My App', props: Omit<SideNavHeadingProps, 'heading'> = {}, withIcon = true) {
  return h(SideNavHeading, {
    heading, ...props,
    icon: withIcon ? h(NavIcon, null, {default: () => h(CubeIcon, {style: {width: '16px', height: '16px'}})}) : undefined,
  });
}

export function sideItem(props: SideNavItemProps, children?: VNode[]) {
  return h(SideNavItem, {...props, key: props.label}, children ? {default: () => children} : undefined);
}

export function linkedItems(items: readonly (readonly [string, string])[]) {
  return items.map(([label, href]) => sideItem({label, href}));
}

export function sideSection(
  title: string, contents: VNode[], {endContent, ...props}: Omit<SideNavSectionProps, 'title' | 'endContent'> & {endContent?: VNode} = {},
) {
  return h(SideNavSection, {title, ...props}, {
    default: () => contents,
    ...(endContent ? {endContent: () => endContent} : {}),
  });
}

export function sideNav(
  contents: VNode[], header?: VNode, props: SideNavProps = {}, footerIcons?: VNode[],
) {
  return h(SideNav, props, {
    default: () => contents,
    ...(header ? {header: () => header} : {}),
    ...(footerIcons ? {footerIcons: () => footerIcons} : {}),
  });
}

export function sideFooterIcons() {
  return [
    h(Button, {label: 'Help', variant: 'ghost', size: 'sm', isIconOnly: true, icon: h(Icon, {icon: QuestionMarkCircleIcon, size: 'md'})}),
    h(Button, {label: 'Notifications', variant: 'ghost', size: 'sm', isIconOnly: true, icon: h(Icon, {icon: BellIcon, size: 'md'})}),
  ];
}

export type StoryAction = (label: string, value: unknown) => void;

export function navStory(name: string, title: string | undefined, render: (log: StoryAction) => VNodeChild): Fixture {
  return {
    name, title, layout: 'centered',
    view: defineComponent({
      emits: {action: (_label: string, _value: unknown) => true},
      setup(_, {emit}) {
        return () => h('div', {style: {height: '480px'}}, [render((label, value) => emit('action', label, value))]);
      },
    }),
  };
}
