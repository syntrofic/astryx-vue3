<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<template><SInputGroup label="Website"><STextField label="Website" placeholder="example.com" /><template #start>https://</template><template #end>.com</template></SInputGroup></template>
<script setup lang="ts">import { SInputGroup, STextField } from '../../../src'</script>
