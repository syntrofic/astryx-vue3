<script setup lang="ts">
import { provideNativeUI, type NativeProviderOptions } from '../context'

const props = defineProps<NativeProviderOptions>()
const { theme } = provideNativeUI(props)
</script>

<template>
  <GridLayout :backgroundColor="theme.colors.canvas">
    <slot />
  </GridLayout>
</template>
