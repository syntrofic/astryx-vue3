<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref, watch} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {Markdown} from '@syntrofic/core/Markdown';
import {Section} from '@syntrofic/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {generateMarkdownFixture} from './markdownPerfFixture';
import {
  MARKDOWN_BENCHMARK_PROFILES, getMarkdownBenchmarkPlugins, getMarkdownBenchmarkProfile,
  type MarkdownBenchmarkClaimDensity, type MarkdownBenchmarkPipeline, type MarkdownBenchmarkProfileId,
} from './markdownPerfProfiles';
import {formatBenchmarkChange, formatCount, formatDuration} from './perfReadings';
import {useMarkdownPerf} from './useMarkdownPerf';

const mode = ref<'streaming' | 'complete'>('streaming');
const pipeline = ref<MarkdownBenchmarkPipeline>('baseline');
const profileId = ref<MarkdownBenchmarkProfileId>('soft-breaks');
const density = ref<MarkdownBenchmarkClaimDensity>('sparse');
const count = ref('50');
const burst = ref('256');
const profile = computed(() => getMarkdownBenchmarkProfile(profileId.value));
const plugins = computed(() => getMarkdownBenchmarkPlugins(profile.value, pipeline.value));
const baseFixture = computed(() => generateMarkdownFixture(Number(count.value)));
const fixture = computed(() => profile.value.prepareSource(baseFixture.value, density.value));
const baselineKey = computed(() => `${profileId.value}:${density.value}:${mode.value}:${count.value}:${mode.value === 'streaming' ? burst.value : 'all'}`);
const {surface, rendered, streaming, running, runKey, metrics, baselines, stop, reset, run} = useMarkdownPerf();
const baseline = computed(() => baselines.value[baselineKey.value]);
const progress = computed(() => fixture.value.length ? Math.round(rendered.value.length / fixture.value.length * 100) : 0);
watch([mode, pipeline, profileId, density, count, burst], reset);

function start(): void {
  run({fixture: fixture.value, mode: mode.value, burst: Number(burst.value), baselineKey: baselineKey.value, pipeline: pipeline.value});
}

const badges = computed(() => [
  profile.value.label,
  pipeline.value === 'baseline' ? 'Empty' : 'Plugin',
  `${density.value} claims`,
  mode.value === 'streaming' ? 'Streaming' : 'Complete',
  `${Number(count.value).toLocaleString()} sections`,
  `${fixture.value.length.toLocaleString()} characters`,
  `${progress.value}% received`,
]);
const readings = computed(() => [
  {label: 'First paint', value: formatDuration(metrics.value.firstPaintMs),
    comparison: formatBenchmarkChange(metrics.value.firstPaintMs, baseline.value?.firstPaintMs ?? null)},
  {label: 'Complete', value: formatDuration(metrics.value.completeMs),
    comparison: formatBenchmarkChange(metrics.value.completeMs, baseline.value?.completeMs ?? null)},
  {label: 'DOM mutation batches', value: formatCount(metrics.value.mutationBatches),
    comparison: formatBenchmarkChange(metrics.value.mutationBatches, baseline.value?.mutationBatches ?? null)},
  {label: 'Frames / drops',
    value: metrics.value.frames === null ? '—' : `${formatCount(metrics.value.frames)} / ${formatCount(metrics.value.droppedFrames)}`,
    comparison: formatBenchmarkChange(metrics.value.droppedFrames, baseline.value?.droppedFrames ?? null)},
]);
const sections = ['10', '50', '200', '500'];
const bursts = ['64', '256', '1024'];
</script>

<template>
  <div class="sandbox-markdown-perf">
    <AppShell :content-padding="4" height="fill">
      <VStack :gap="4">
        <VStack :gap="1">
          <Heading :level="2">Markdown Performance</Heading>
          <Text type="body" color="secondary">
            Compare a complete render with bursty streamed input while observing first paint, total completion,
            DOM mutation batches, and dropped animation frames.
          </Text>
        </VStack>
        <Section variant="muted" :padding="3" :dividers="['bottom']">
          <HStack :gap="4" v-align="center" wrap="wrap">
            <SegmentedControl :value="profileId" label="Plugin profile" :is-disabled="running"
              disabled-message="Stop the active run before changing profiles." size="sm"
              :on-change="value => { if (value === 'soft-breaks') profileId = value; }">
              <SegmentedControlItem v-for="item in MARKDOWN_BENCHMARK_PROFILES" :key="item.id" :value="item.id" :label="item.label" />
            </SegmentedControl>
            <SegmentedControl :value="pipeline" label="Pipeline" :is-disabled="running" size="sm"
              disabled-message="Stop the active run before changing pipelines."
              :on-change="value => { if (value === 'baseline' || value === 'plugin') pipeline = value; }">
              <SegmentedControlItem value="baseline" label="Empty" />
              <SegmentedControlItem value="plugin" label="Plugin" />
            </SegmentedControl>
            <SegmentedControl :value="density" label="Claim density" :is-disabled="running" size="sm"
              disabled-message="Stop the active run before changing claim density."
              :on-change="value => { if (value === 'none' || value === 'sparse' || value === 'dense') density = value; }">
              <SegmentedControlItem value="none" label="No claims" />
              <SegmentedControlItem value="sparse" label="Sparse" />
              <SegmentedControlItem value="dense" label="Dense" />
            </SegmentedControl>
            <SegmentedControl :value="mode" label="Render mode" :is-disabled="running" size="sm"
              disabled-message="Stop the active run before changing render mode."
              :on-change="value => { if (value === 'complete' || value === 'streaming') mode = value; }">
              <SegmentedControlItem value="complete" label="Complete" />
              <SegmentedControlItem value="streaming" label="Streaming" />
            </SegmentedControl>
            <SegmentedControl v-model:value="count" label="Section count" :is-disabled="running" size="sm"
              disabled-message="Stop the active run before changing section count.">
              <SegmentedControlItem v-for="value in sections" :key="value" :value="value" :label="value" />
            </SegmentedControl>
            <SegmentedControl v-model:value="burst" label="Burst size" :is-disabled="mode !== 'streaming' || running" size="sm"
              :disabled-message="running ? 'Stop the active run before changing burst size.' : 'Burst size applies only to streaming runs.'">
              <SegmentedControlItem v-for="value in bursts" :key="value" :value="value" :label="`${value} chars`" />
            </SegmentedControl>
            <Button :label="running ? 'Restart benchmark' : 'Run benchmark'" :on-click="start" />
            <Button label="Stop" variant="secondary" :is-disabled="!running" :on-click="stop" />
          </HStack>
        </Section>
        <Grid :columns="{minWidth: 360, max: 2}" :gap="4">
          <Card :padding="3">
            <VStack :gap="3">
              <Heading :level="3">Run metrics</Heading>
              <HStack :gap="2" wrap="wrap"><Badge v-for="label in badges" :key="label" :label="label" /></HStack>
              <Grid :columns="2" :gap="3">
                <VStack v-for="reading in readings" :key="reading.label" :gap="0.5">
                  <Text type="label">{{ reading.label }}</Text>
                  <Text type="code">{{ reading.value }} · {{ reading.comparison }}</Text>
                </VStack>
              </Grid>
              <Text type="body" color="secondary">
                Each metric includes its change from the latest matching baseline. Run the Empty pipeline before the Plugin pipeline.
                First paint is recorded at the first DOM mutation batch. A dropped frame is a measured animation-frame gap over 20 ms.
                Completion waits for the rendered subtree to stay unchanged for 180 ms after the final source burst.
              </Text>
            </VStack>
          </Card>
          <Card :height="560" :padding="4" class="sandbox-markdown-perf__card">
            <div ref="surface" class="sandbox-markdown-perf__surface">
              <Markdown :key="runKey" :children="rendered" :is-streaming="streaming" :content-width="760"
                :plugins="plugins.length ? plugins : undefined" />
            </div>
          </Card>
        </Grid>
      </VStack>
    </AppShell>
  </div>
</template>

<style scoped>
.sandbox-markdown-perf { block-size: 100dvh; }
.sandbox-markdown-perf__card { overflow: auto; }
.sandbox-markdown-perf__surface { min-inline-size: 0; }
</style>
