<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { defineComponent, h } from 'vue'
import { SSyntaxTheme, githubLight, useSyntaxTheme } from '../../../src'

const Keyword = defineComponent({
  setup() {
    const syntax = useSyntaxTheme()
    return () => h('svg', { width: 120, height: 40, role: 'img', 'aria-label': 'Keyword color' },
      [h('text', { x: 0, y: 28, direction: 'ltr', fill: syntax.token('keyword'), 'font-size': 24 }, 'const')])
  },
})
</script>

<template>
  <SSyntaxTheme :theme="githubLight"><Keyword /></SSyntaxTheme>
</template>
