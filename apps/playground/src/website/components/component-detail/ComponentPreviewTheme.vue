<script setup lang="ts">
import {Theme} from '@syntrofic/core/theme';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
</script>

<template>
  <Theme :theme="neutralTheme">
    <slot />
  </Theme>
</template>
