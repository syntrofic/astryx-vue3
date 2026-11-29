<script setup lang="ts">
import {Theme} from '@syntrofic/core/theme';
import {neutralTheme} from '@syntrofic/theme-neutral/built';
import Dashboard from './Dashboard.vue';
</script>

<template>
  <Theme :theme="neutralTheme" mode="system">
    <Dashboard />
  </Theme>
</template>
