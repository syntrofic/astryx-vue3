<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {ROLES, getSampleText, readableName, roleWeight} from './mobileTypeScale';

const props = defineProps<{label: string; sizes: Record<string, number>; baseline?: Record<string, number>;
  formula?: {floor: string; formula: string; note: string; title: string}}>();
const rows = computed(() => ROLES.map(({name}) => {
  const size = props.sizes[name]!;
  return {name, size, delta: props.baseline ? size - props.baseline[name]! : 0};
}));
</script>

<template>
  <Card>
    <VStack :gap="3">
      <HStack :gap="2" v-align="center" justify="between" wrap="wrap">
        <HStack :gap="2" v-align="center">
          <Text type="label" weight="semibold">{{ label }}</Text>
          <Text v-if="formula" type="supporting" color="secondary">{{ formula.floor }}</Text>
        </HStack>
        <span v-if="formula" class="mobile-type-specimen__formula" :title="formula.note">{{ formula.formula }}</span>
      </HStack>
      <VStack :gap="0.5">
        <div v-for="row in rows" :key="row.name" class="mobile-type-specimen__row">
          <span class="mobile-type-specimen__name" :title="readableName(row.name)">{{ readableName(row.name) }}</span>
          <span class="mobile-type-specimen__pixels">
            {{ row.size }}<span v-if="row.delta" class="mobile-type-specimen__delta">
              {{ row.delta > 0 ? ` +${row.delta}` : ` −${Math.abs(row.delta)}` }}
            </span>
          </span>
          <div class="mobile-type-specimen__sample" :style="{fontSize: `${row.size}px`, fontWeight: roleWeight(row.name),
            fontFamily: row.name === 'code' ? 'monospace' : undefined}">
            {{ getSampleText(row.name) }}
          </div>
        </div>
      </VStack>
    </VStack>
  </Card>
</template>

<style scoped>
.mobile-type-specimen__row { display: grid; grid-template-columns: 96px 72px minmax(0, 1fr); gap: 16px; align-items: baseline; padding-block: 4px; }
.mobile-type-specimen__name { color: var(--color-text-secondary); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mobile-type-specimen__pixels, .mobile-type-specimen__formula, .mobile-type-specimen__delta { color: var(--color-text-secondary); font: 12px monospace; }
.mobile-type-specimen__pixels, .mobile-type-specimen__delta { white-space: nowrap; }
.mobile-type-specimen__delta { color: var(--color-icon-blue); font-weight: 600; }
.mobile-type-specimen__sample { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.2; min-width: 0; padding-inline-start: 48px; }
@media (max-width: 1260px) {
  .mobile-type-specimen__row { grid-template-columns: minmax(74px, 96px) 52px minmax(0, 1fr); gap: var(--spacing-2); }
  .mobile-type-specimen__sample { padding-inline-start: 0; }
}
</style>
