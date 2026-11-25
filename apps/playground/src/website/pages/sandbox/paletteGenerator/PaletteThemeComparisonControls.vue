<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {Button} from '@syntrofic/core/Button';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Selector} from '@syntrofic/core/Selector';
import {Text} from '@syntrofic/core/Text';
import {THEME_REFERENCES} from './themeCorpus';

defineProps<{
  selectedThemeId: string;
  vibrancy: number;
  suggestedVibrancy: number;
}>();

const emit = defineEmits<{
  themeChange: [id: string];
  vibrancyChange: [vibrancy: number];
}>();

const themeOptions = THEME_REFERENCES.map(theme => ({value: theme.id, label: theme.name}));

function changeTheme(id: string | undefined | null) {
  if (id != null) emit('themeChange', id);
}
</script>

<template>
  <VStack :gap="2">
    <Text type="label" weight="semibold">Existing theme</Text>
    <Selector
      label="Existing theme"
      is-label-hidden
      :value="selectedThemeId"
      :options="themeOptions"
      @change="changeTheme" />
    <Text type="supporting" color="secondary">
      Theme comparisons use the full 21-stop reference and each theme's supported mode. Matcha and Chocolate do not yet publish complete tonal ramps.
    </Text>
    <HStack :gap="2" v-align="center" class="best-fit">
      <Text type="supporting" color="secondary">Best-fit starting point: {{ suggestedVibrancy }}%</Text>
      <Button
        v-if="vibrancy !== suggestedVibrancy"
        label="Use best fit"
        size="sm"
        variant="ghost"
        @click="emit('vibrancyChange', suggestedVibrancy)" />
    </HStack>
  </VStack>
</template>

<style scoped>
.best-fit {
  justify-content: space-between;
}
</style>
