// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import {Link, type LinkProps} from '@syntrofic/core/Link';
import type {Fixture} from './storyCatalog';

type RecordAction = (label: string, value?: unknown) => void;
type PreviewLinkProps = LinkProps & Record<string, unknown>;

export function link(label: VNodeChild, props: PreviewLinkProps = {}, record?: RecordAction) {
  const {href, onClick} = props;
  return h(Link, {
    ...props,
    onClick(event: MouseEvent) {
      onClick?.(event);
      if (href != null && !href.startsWith('#') && !event.defaultPrevented) {
        event.preventDefault();
        record?.('Navigate', href);
      }
    },
    onAuxclick(event: MouseEvent) {
      if (href != null && !href.startsWith('#')) event.preventDefault();
    },
  }, {default: () => label});
}

export function linkStory(name: string, render: (record: RecordAction) => VNode, title?: string): Fixture {
  return {
    name,
    title,
    view: defineComponent({
      name,
      emits: ['action'],
      setup(_props, {emit}) {
        return () => render((label, value) => emit('action', label, value));
      },
    }),
  };
}

const linkControls = {
  label: undefined, href: undefined, color: 'accent', hasUnderline: false, isDisabled: false,
  isExternalLink: false, tooltip: undefined, isStandalone: false,
} satisfies LinkProps;

export function linkArgs(name: string, label: string, props: PreviewLinkProps, action?: string): Fixture {
  return {
    name,
    props: {...linkControls, ...props},
    fullscreenArgs: Object.keys(linkControls),
    slots: {default: label},
    view: defineComponent({
      name,
      inheritAttrs: false,
      emits: ['action'],
      setup(_props, {attrs, emit, slots}) {
        return () => link(slots.default?.() ?? label, {
          ...attrs,
          ...(action && {onClick: () => emit('action', action)}),
        }, (label, value) => emit('action', label, value));
      },
    }),
  };
}
