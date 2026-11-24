<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { useTableColumnSettingsState } from '../../../src'; const state=useTableColumnSettingsState({hidden:[],order:['name','email','role']});</script>
<template><p>Saved column order: {{state.state.value.order?.join(', ')}}</p></template>
