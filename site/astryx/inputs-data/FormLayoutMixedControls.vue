<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<template><SFormLayout><STextField label="Name"/><SSelect label="Role" :options="[{label:'Member',value:'member'},{label:'Admin',value:'admin'}]"/><SSwitch label="Send updates"/></SFormLayout></template><script setup lang="ts">import { SFormLayout, STextField, SSelect, SSwitch } from '../../../src'</script>
