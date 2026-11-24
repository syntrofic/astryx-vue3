<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SStack, SText, SToggleButton, SToggleButtonGroup } from '../../../src'

const isVisible = ref(true)
const filters = ref([])

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Standalone with label and icon</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
        <SToggleButton label="Visible" icon="template:eye" pressed-icon="template:eye-slash" v-model="isVisible">{{ isVisible ? &quot;Visible&quot; : &quot;Hidden&quot; }}</SToggleButton>
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Labeled group — filter toolbar</SText>
      <SToggleButtonGroup :multiple="true" label="Filters" v-model="filters">
        <SToggleButton value="filter" label="Filter" icon="template:funnel">Filter</SToggleButton>
        <SToggleButton value="nearby" label="Nearby" icon="template:location">Nearby</SToggleButton>
      </SToggleButtonGroup>
    </SStack>
  </SStack>
</template>
