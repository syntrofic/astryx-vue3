<script setup lang="ts">
import { nativeTextFont, provideNativeUI, type NativeProviderOptions } from '../context'

const props = defineProps<NativeProviderOptions>()
const { theme, fontFamily } = provideNativeUI(props)
</script>

<template>
  <GridLayout :backgroundColor="theme.colors.canvas" :fontFamily="nativeTextFont('中文', fontFamily)">
    <slot />
  </GridLayout>
</template>
