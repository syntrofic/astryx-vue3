<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCode, SText } from '../../../src'

</script>

<template>
  <SText type="body" style="max-width: 400px">Use <SCode>useState</SCode>for local state and <SCode>useEffect</SCode>for side effects. If you need shared state across components, consider <SCode>useContext</SCode>or a state management library.</SText>
</template>
