<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, toRef, type PropType} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {LinkProvider, useLinkComponent, type LinkComponentType} from '@syntrofic/core/Link';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';

const route = ref('/');

const RouterLink = defineComponent({
  inheritAttrs: false,
  props: {to: {type: String, required: true}, href: String},
  setup(props, {attrs, slots}) {
    return () => h('a', {
      ...attrs,
      href: props.to,
      onClick(event: MouseEvent) {
        event.preventDefault();
        route.value = props.to;
      },
    }, slots.default?.());
  },
});

const ArticleCard = defineComponent({
  props: {
    title: {type: String, required: true},
    href: {type: String, required: true},
    resolvedBy: {type: String, required: true},
    linkAs: [String, Object, Function] as PropType<LinkComponentType>,
  },
  setup(props) {
    const linkComponent = useLinkComponent(toRef(props, 'linkAs'));
    return () => h(Card, {padding: 3}, {default: () => h(VStack, {gap: 1}, {default: () => [
      h(Text, {type: 'body', weight: 'bold'}, {default: () => h(linkComponent.value, {href: props.href}, {default: () => props.title})}),
      h(Text, {type: 'supporting', color: 'secondary'}, {default: () => props.resolvedBy}),
    ]})});
  },
});
</script>

<template>
  <VStack :gap="3">
    <Text type="body">Router location: {{ route }}</Text>
    <LinkProvider :component="RouterLink">
      <ArticleCard title="Getting started" href="/articles/getting-started"
        resolved-by="LinkProvider: the router's link, no page load" />
      <ArticleCard title="Style guide (PDF)" href="#style-guide" link-as="a"
        resolved-by='as="a": a native anchor, even inside the provider' />
    </LinkProvider>
    <ArticleCard title="Release notes" href="#release-notes"
      resolved-by="Outside the provider: the app's LinkProvider, or a native anchor" />
  </VStack>
</template>
