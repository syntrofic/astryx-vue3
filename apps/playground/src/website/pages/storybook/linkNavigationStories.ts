// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type PropType} from 'vue';
import {Link, LinkProvider, useLinkComponent} from '@syntrofic/core/Link';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Citation} from '@syntrofic/core/Citation';
import {Markdown} from '@syntrofic/core/Markdown';
import {useClickableContainer} from '@syntrofic/core/hooks';
import type {Fixture} from './storyCatalog';

type Destination = string | {protocol?: string; pathname: string};
const destinationType = [String, Object] as PropType<Destination>;

const RouterLink = defineComponent({
  inheritAttrs: false,
  props: {href: destinationType, to: destinationType},
  setup(props, {attrs, slots}) {
    return () => {
      const destination = props.to ?? props.href;
      const href = typeof destination === 'string' ? destination
        : destination ? `${destination.protocol ?? ''}${destination.pathname}` : undefined;
      return h('a', {...attrs, href, 'data-router': 'true'}, slots.default?.());
    };
  },
});

const StructuredLink = defineComponent({
  props: {href: {type: String, required: true}},
  setup(props) {
    const LinkComponent = useLinkComponent(RouterLink);
    return () => {
      const colon = props.href.indexOf(':');
      const to = colon === -1 ? {pathname: props.href}
        : {protocol: props.href.slice(0, colon + 1), pathname: props.href.slice(colon + 1)};
      return h(LinkComponent.value, {to, 'data-testid': 'structured'}, {
        default: () => 'Structured router',
      });
    };
  },
});

const ImperativeSurface = defineComponent({
  props: {href: {type: String, required: true}, target: String},
  emits: ['navigate'],
  setup(props, {emit}) {
    const containerRef = ref<HTMLDivElement | null>(null);
    function navigate(event: MouseEvent) {
      event.preventDefault();
      emit('navigate', props.href, props.target);
    }
    const handlers = useClickableContainer(() => ({
      containerRef, href: props.href, target: props.target, onClick: navigate,
    }));
    return () => h('div', {
      ref: containerRef,
      ...handlers,
      role: 'presentation',
      'data-testid': props.target ? 'imperative-blank' : 'imperative',
      onMouseupCapture(event: MouseEvent) {
        if (event.button !== 1) return;
        event.stopPropagation();
        navigate(event);
      },
    }, 'Imperative navigation surface');
  },
});

const Destinations = defineComponent({
  props: {href: {type: String, default: '#destination'}},
  emits: ['action'],
  setup(props, {emit}) {
    function captureAnchor(event: MouseEvent) {
      const anchor = (event.target as Element | null)?.closest?.('a[href]');
      if (!anchor) return;
      event.preventDefault();
      emit('action', 'Navigate', anchor.getAttribute('href'));
    }

    function plainLink(label: string, testId: string, options: Record<string, unknown> = {}) {
      return h(Link, {href: props.href, 'data-testid': testId, ...options}, {default: () => label});
    }

    function imperative(target?: string) {
      return h(ImperativeSurface, {
        href: props.href,
        target,
        onNavigate: (href: string, linkTarget: string | undefined) =>
          emit('action', linkTarget === '_blank' ? 'Open in new tab' : 'Navigate', href),
      });
    }

    return () => h('div', {
      'data-testid': 'navigation-fixture',
      'data-destination': props.href,
      onClickCapture: captureAnchor,
      onAuxclickCapture: captureAnchor,
      onMouseupCapture(event: MouseEvent) {
        if (event.button !== 1) return;
        const card = (event.target as Element | null)?.closest?.('[data-testid="delegated"]');
        if (!card) return;
        event.preventDefault();
        event.stopPropagation();
        emit('action', 'Open in new tab', props.href);
      },
    }, [
      h('div', [plainLink('Native anchor', 'native')]),
      h(LinkProvider, {component: RouterLink}, {default: () => [
        h('div', [plainLink('Provider router', 'provider')]),
        h(ClickableCard, {
          href: props.href,
          label: 'Delegated card surface',
          'data-testid': 'delegated',
          onClick(event: MouseEvent) {
            event.preventDefault();
            emit('action', 'Navigate', props.href);
          },
        }, {default: () => h('span', 'Delegated card surface')}),
      ]}),
      h('div', [plainLink('Per-link router', 'as', {as: RouterLink})]),
      h('div', [h(StructuredLink, {href: props.href})]),
      h('div', [h(Citation, {
        source: {title: 'Citation', url: props.href},
        number: 1,
        'data-testid': 'citation',
      })]),
      h('div', {'data-testid': 'markdown'}, [
        h(Markdown, {}, {default: () => `[Markdown link](${props.href})`}),
      ]),
      h('div', [plainLink('Download', 'download', {download: 'note.txt'})]),
      imperative(),
      imperative('_blank'),
    ]);
  },
});

const fixtures: readonly Fixture[] = [{
  name: 'Destinations', view: Destinations, props: {href: '#destination'},
  fullscreenArgs: ['href'],
}];

export default fixtures;
