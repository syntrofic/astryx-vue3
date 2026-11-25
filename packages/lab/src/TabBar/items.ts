// Copyright (c) Meta Platforms, Inc. and affiliates.

import {Fragment, isVNode, type VNodeChild} from 'vue';
import type {useTranslator} from '@syntrofic/core/i18n';

export interface TabBarItemProps {
  value: string;
  label: string;
  icon: VNodeChild;
  selectedIcon?: VNodeChild;
  badge?: string | number;
  badgeLabel?: string;
  panelId?: string;
  'aria-disabled'?: boolean | 'true' | 'false';
}

/** Describes a tab for TabBar to render. */
export function TabBarItem(_props: TabBarItemProps): null {
  return null;
}

export function readItems(children: VNodeChild): TabBarItemProps[] {
  if (Array.isArray(children)) return children.flatMap(readItems);
  if (!isVNode(children)) return [];
  if (children.type === Fragment && Array.isArray(children.children)) return readItems(children.children);
  if (children.type !== TabBarItem || !children.props) return [];
  const props = children.props as TabBarItemProps & {
    'selected-icon'?: VNodeChild;
    'badge-label'?: string;
    'panel-id'?: string;
  };
  return [{
    ...props,
    selectedIcon: props.selectedIcon ?? props['selected-icon'],
    badgeLabel: props.badgeLabel ?? props['badge-label'],
    panelId: props.panelId ?? props['panel-id'],
  }];
}

export const maxTabs = 5;
export function overflowItems(items: TabBarItemProps[]) {
  return items.length > maxTabs ? items.slice(maxTabs - 1) : [];
}

export function isDisabledItem(item?: TabBarItemProps) {
  return item?.['aria-disabled'] === true || item?.['aria-disabled'] === 'true';
}

export function hasBadge(badge?: string | number) {
  return badge != null && badge !== '';
}

export function badgedName(item: TabBarItemProps, t: ReturnType<typeof useTranslator>) {
  return hasBadge(item.badge)
    ? t('@astryx.tabBar.badgedItem', {label: item.label, badge: item.badgeLabel ?? String(item.badge)})
    : undefined;
}
