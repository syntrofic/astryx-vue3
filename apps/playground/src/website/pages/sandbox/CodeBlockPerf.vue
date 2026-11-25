<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Grid} from '@syntrofic/core/Grid';
import {Section} from '@syntrofic/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import CodeBlockPerfPanel from './CodeBlockPerfPanel.vue';

const lineCount = ref('1000');
const view = ref('both');
const lines = ['100', '500', '1000', '2000', '5000'];
const modes = [{value: 'both', label: 'Side by Side'}, {value: 'ranges', label: 'CSS Highlight Only'},
  {value: 'spans', label: 'Spans Only'}];
</script>

<template>
  <div class="sandbox-codeblock-perf">
    <AppShell :content-padding="4" height="fill">
      <VStack :gap="4">
        <VStack :gap="1">
          <Heading :level="2">CodeBlock Performance</Heading>
          <Text type="body" color="secondary">
            Compare CSS Highlight API (ranges) vs span-based rendering side by side, or run each in isolation.
            Mount and render time measure the interval from the Vue commit to the next animation frame.
          </Text>
        </VStack>
        <Section variant="muted" :padding="3" :dividers="['bottom']">
          <HStack :gap="4" v-align="center" wrap="wrap">
            <SegmentedControl v-model:value="lineCount" label="Line count" size="sm">
              <SegmentedControlItem v-for="count in lines" :key="count" :value="count" :label="Number(count).toLocaleString()" />
            </SegmentedControl>
            <SegmentedControl v-model:value="view" label="View" size="sm">
              <SegmentedControlItem v-for="mode in modes" :key="mode.value" v-bind="mode" />
            </SegmentedControl>
          </HStack>
        </Section>
        <Grid :columns="view === 'both' ? {minWidth: 320, max: 2} : 1" :gap="4">
          <CodeBlockPerfPanel v-if="view === 'both' || view === 'ranges'" :key="`ranges-${lineCount}`"
            label="CSS Highlight API" mode="ranges" :line-count="Number(lineCount)" />
          <CodeBlockPerfPanel v-if="view === 'both' || view === 'spans'" :key="`spans-${lineCount}`"
            label="Span-based" mode="spans" :line-count="Number(lineCount)" />
        </Grid>
      </VStack>
    </AppShell>
  </div>
</template>

<style scoped>
.sandbox-codeblock-perf { block-size: 100dvh; }
</style>
