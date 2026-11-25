<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {defineComponent, h, type PropType} from 'vue';
import {Link, LinkProvider, useToast} from '@syntrofic/core';

const RouterLink = defineComponent({
  props: {
    href: String,
    onClick: Function as PropType<(event: MouseEvent) => void>,
  },
  setup(props, {slots}) {
    const showToast = useToast();
    return () => h('a', {
      href: props.href,
      onClick(event: MouseEvent) {
        event.preventDefault();
        props.onClick?.(event);
        showToast({body: `Demo: your router would navigate to ${props.href} here`});
      },
    }, slots.default?.());
  },
});
</script>

<template>
  <LinkProvider :component="RouterLink">
    <Link href="/dashboard" is-standalone>Go to dashboard</Link>
  </LinkProvider>
</template>
