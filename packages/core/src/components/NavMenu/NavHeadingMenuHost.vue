<script setup lang="ts">
import {provide} from 'vue';
import {NavHeadingCloseContext, NavHeadingDismissContext, NavHeadingMenuHostContext} from './NavMenuContext';

const props = defineProps<{close: () => void; closesOnSelect: boolean}>();

provide(NavHeadingMenuHostContext, true);
provide(NavHeadingCloseContext, props.closesOnSelect ? {closeMenu: () => props.close()} : null);
provide(NavHeadingDismissContext, props.closesOnSelect ? null : {dismiss: () => props.close()});
</script>

<template><slot /></template>
