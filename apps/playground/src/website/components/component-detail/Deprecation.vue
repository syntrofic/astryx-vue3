<script setup lang="ts">
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import type {ComponentDeprecation} from '../../data/componentLibrary';
import {componentHref} from '../../data/componentLibrary';

defineProps<{deprecation?: ComponentDeprecation | null; badgeOnly?: boolean}>();
</script>

<template>
  <Badge v-if="badgeOnly" variant="neutral" label="Deprecated" />
  <Banner
    v-else-if="deprecation"
    status="warning"
    :title="`Deprecated: use ${deprecation.replacementDisplayName} instead`"
    :description="deprecation.description">
    <template #end-content>
      <Button
        variant="secondary"
        size="sm"
        :label="`View ${deprecation.replacementDisplayName}`"
        :href="componentHref(deprecation.replacement)" />
    </template>
  </Banner>
</template>
