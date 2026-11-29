<script setup lang="ts">
/**
 * The site's search palette: the pinned CLI ranker runs client-side and rows
 * follow upstream SearchPalette.tsx exactly (icon + title + destination type).
 */
import {CommandPalette} from '@syntrofic/core/CommandPalette';
import {Icon} from '@syntrofic/core/Icon';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {createCliSearchSource} from '../search/cliSearch';
import {searchResultPresentation} from '../search/presentation';
import {navigate} from '../router';

const isOpen = defineModel<boolean>('isOpen', {required: true});
const searchSource = createCliSearchSource();

function select(id: string): void {
  const result = searchSource.item(id)?.auxiliaryData;
  if (!result) return;
  isOpen.value = false;
  navigate(result.href.startsWith('#') ? result.href.slice(1) : result.href);
}
</script>

<template>
  <CommandPalette
    v-model:is-open="isOpen"
    :search-source="searchSource"
    value=""
    label="Search docs, components, and templates"
    @value-change="select">
    <template #item="{item}">
      <HStack :gap="3" vAlign="center" width="100%" class="site-search-row">
        <Icon :icon="searchResultPresentation(item.auxiliaryData).icon" size="sm" color="secondary" />
        <VStack :gap="0" class="site-search-copy">
          <Text type="label" weight="semibold" :max-lines="1">
            {{ searchResultPresentation(item.auxiliaryData).title }}
          </Text>
          <Text type="supporting" color="secondary" :max-lines="1">
            {{ searchResultPresentation(item.auxiliaryData).context }}
          </Text>
        </VStack>
      </HStack>
    </template>
  </CommandPalette>
</template>
