// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import {BreadcrumbItem, Breadcrumbs, type BreadcrumbItemProps, type BreadcrumbsProps} from '@syntrofic/core/Breadcrumbs';
import type {Fixture} from './storyCatalog';

type RecordAction = (label: string) => void;

export function crumb(label: VNodeChild, props: BreadcrumbItemProps = {}, menu?: () => VNode[]) {
  return h(BreadcrumbItem, props, {default: () => label, ...(menu && {menu})});
}

export function trail(
  items: VNode[],
  props: BreadcrumbsProps & {'data-a11y-breadcrumb'?: boolean} = {},
  separator?: () => VNode,
) {
  return h(Breadcrumbs, props, {default: () => items, ...(separator && {separator})});
}

export function breadcrumbStory(
  name: string,
  render: (record: RecordAction) => VNode,
  options: Pick<Fixture, 'title' | 'play'> = {},
): Fixture {
  return {
    name,
    ...options,
    view: defineComponent({
      name,
      emits: ['action'],
      setup(_props, {emit}) {
        const record: RecordAction = label => emit('action', label);
        return () => render(record);
      },
    }),
  };
}
