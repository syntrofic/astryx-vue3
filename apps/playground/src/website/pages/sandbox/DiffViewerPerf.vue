<script setup lang="ts">
// Adapted from Astryx Sandbox 0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, shallowRef, ref} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {Section} from '@syntrofic/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import DiffViewerPerfFile from './diffViewer/DiffViewerPerfFile.vue';
import {
  createMultiFileWorkload, createSingleFileWorkload, formatMegabytes, MULTI_FILE_WORKLOADS, SINGLE_FILE_LINES,
  type MultiFileWorkloadId, type SingleFileChange,
} from './diffViewer/benchmark';
import {describeView, filePath, useDiffViewerPerf, type Mount, type RunSubject, type Syntax, type ViewMode} from './diffViewer/useDiffViewerPerf';
import {formatCount, formatDuration} from './perfReadings';

const scenario = ref<'multi' | 'single'>('multi');
const preset = ref<MultiFileWorkloadId>('large');
const lineCount = ref('5000');
const change = ref<SingleFileChange>('sparse');
const viewMode = ref<ViewMode>('unified');
const syntax = ref<Syntax>('on');
const mount = ref<Mount>('visible');
const surface = shallowRef<InstanceType<typeof ScrollableArea> | null>(null);
const viewport = computed(() => surface.value?.el ?? null);
const {
  files, collapsed, run, scroll, interaction, busy, scrolling, runKey, error,
  runBenchmark, timeInteraction, toggleFile, scrollBenchmark,
} = useDiffViewerPerf(() => viewport.value);

const workload = computed(() => {
  if (scenario.value === 'single') return createSingleFileWorkload(Number(lineCount.value), change.value);
  const entry = MULTI_FILE_WORKLOADS.find(w => w.id === preset.value) ?? MULTI_FILE_WORKLOADS[0];
  const generated = createMultiFileWorkload(entry.files, entry.changedLines);
  return {...generated, label: `${entry.label}, ${generated.label}`};
});
const currentView = computed(() => ({viewMode: viewMode.value, syntax: syntax.value}));
const subject = computed<RunSubject>(() => ({
  label: workload.value.label, totalLines: workload.value.totalLines, changedLines: workload.value.changedLines,
  largestFileChangedLines: workload.value.largestFileChangedLines, ...currentView.value, mount: mount.value,
}));
const shown = computed(() => run.value?.subject ?? subject.value);
const controlsDisabled = computed(() => busy.value || scrolling.value);
const language = computed(() => syntax.value === 'on' ? undefined : 'plaintext');
const diffLines = computed(() => files.value.reduce((fileTotal, file) =>
  fileTotal + file.hunks.reduce((hunkTotal, hunk) => hunkTotal + hunk.lines.length, 0), 0));
const fileRows = computed(() => files.value.map(file => ({path: filePath(file), file})));
const badges = computed(() => [
  shown.value.label, `${shown.value.changedLines.toLocaleString()} changed lines`,
  `largest file ${shown.value.largestFileChangedLines.toLocaleString()} changed`,
  `${shown.value.totalLines.toLocaleString()} file lines`, `${diffLines.value.toLocaleString()} diff lines`,
  shown.value.viewMode, shown.value.syntax === 'on' ? 'highlighted' : 'plain',
  shown.value.mount === 'visible' ? 'mounted on screen' : 'all mounted',
]);
const readings = computed(() => [
  {label: 'Diff model (createDiffFile)', value: formatDuration(run.value?.prepareMs ?? null)},
  {label: 'First file on screen', value: formatDuration(run.value?.firstFileMs ?? null)},
  {label: 'Full render', value: formatDuration(run.value?.renderMs ?? null)},
  {label: 'Long tasks (count / total)', value: run.value?.longTasks == null
    ? '—' : `${run.value.longTasks} / ${formatDuration(run.value.longTaskMs)}`},
  {label: 'DOM nodes', value: formatCount(run.value?.domNodes ?? null)},
  {label: 'Heap growth', value: formatMegabytes(run.value?.heapBytes ?? null)},
  {label: `Scroll (fps / dropped / long tasks)${scroll.value ? `, ${describeView(scroll.value)}` : ''}`,
    value: scroll.value ? `${scroll.value.fps} / ${scroll.value.droppedFrames} / ${scroll.value.longTasks ?? '—'}` : '—'},
  {label: interaction.value ? `${interaction.value.label}, ${describeView(interaction.value)}` : 'Last interaction',
    value: formatDuration(interaction.value?.ms ?? null)},
]);

function changeViewMode(next: string): void {
  if (next !== 'unified' && next !== 'split') return;
  timeInteraction(`Switch to ${next}`, {viewMode: next, syntax: syntax.value}, () => { viewMode.value = next; });
}
function changeSyntax(next: string): void {
  if (next !== 'on' && next !== 'off') return;
  timeInteraction(`Syntax ${next === 'on' ? 'highlighted' : 'plain'}`, {viewMode: viewMode.value, syntax: next},
    () => { syntax.value = next; });
}
function collapseAll(): void {
  timeInteraction('Collapse all', currentView.value, () => { collapsed.value = new Set(fileRows.value.map(row => row.path)); });
}
function expandAll(): void {
  timeInteraction('Expand all', currentView.value, () => { collapsed.value = new Set(); });
}
function changeCollapsed(path: string, next: boolean): void {
  toggleFile(path, next, currentView.value);
}
</script>

<template>
  <div class="diffviewer-perf">
    <AppShell :content-padding="4" height="fill">
      <VStack :gap="4">
        <VStack :gap="1">
          <Heading :level="2">DiffViewer Performance</Heading>
          <Text type="body" color="secondary">
            Render a whole change set, one DiffViewer per file, while observing the first file on screen, the full render,
            long tasks, DOM size, heap, scroll frames, and collapse, expand and view switches.
          </Text>
        </VStack>
        <Section variant="muted" :padding="3" :dividers="['bottom']">
          <HStack :gap="4" v-align="center" wrap="wrap">
            <SegmentedControl label="Workload" :value="scenario" :is-disabled="controlsDisabled" size="sm"
              :on-change="value => { if (value === 'multi' || value === 'single') scenario = value; }">
              <SegmentedControlItem value="multi" label="Many files" />
              <SegmentedControlItem value="single" label="One file" />
            </SegmentedControl>
            <SegmentedControl v-if="scenario === 'multi'" label="Size" :value="preset" :is-disabled="controlsDisabled" size="sm"
              :on-change="value => { preset = value as MultiFileWorkloadId; }">
              <SegmentedControlItem v-for="entry in MULTI_FILE_WORKLOADS" :key="entry.id" :value="entry.id" :label="entry.label" />
            </SegmentedControl>
            <template v-else>
              <SegmentedControl label="Lines" :value="lineCount" :is-disabled="controlsDisabled" size="sm"
                :on-change="value => { lineCount = value; }">
                <SegmentedControlItem v-for="lines in SINGLE_FILE_LINES" :key="lines" :value="String(lines)" :label="lines.toLocaleString()" />
              </SegmentedControl>
              <SegmentedControl label="Change" :value="change" :is-disabled="controlsDisabled" size="sm"
                :on-change="value => { if (value === 'sparse' || value === 'rewrite') change = value; }">
                <SegmentedControlItem value="sparse" label="Sparse edits" />
                <SegmentedControlItem value="rewrite" label="Full rewrite" />
              </SegmentedControl>
            </template>
            <SegmentedControl label="View" :value="viewMode" :is-disabled="controlsDisabled" size="sm" :on-change="changeViewMode">
              <SegmentedControlItem value="unified" label="Unified" />
              <SegmentedControlItem value="split" label="Split" />
            </SegmentedControl>
            <SegmentedControl label="Syntax" :value="syntax" :is-disabled="controlsDisabled" size="sm" :on-change="changeSyntax">
              <SegmentedControlItem value="on" label="Highlighted" />
              <SegmentedControlItem value="off" label="Plain" />
            </SegmentedControl>
            <SegmentedControl label="Mount" :value="mount" :is-disabled="controlsDisabled" size="sm"
              :on-change="value => { if (value === 'visible' || value === 'all') mount = value; }">
              <SegmentedControlItem value="visible" label="On screen" />
              <SegmentedControlItem value="all" label="All" />
            </SegmentedControl>
            <Button label="Run benchmark" :is-disabled="controlsDisabled" :on-click="() => runBenchmark(workload, subject)" />
            <Button label="Scroll test" variant="secondary" :is-disabled="!files.length || controlsDisabled"
              :on-click="() => scrollBenchmark(currentView)" />
            <Button label="Collapse all" variant="secondary" :is-disabled="!files.length || controlsDisabled" :on-click="collapseAll" />
            <Button label="Expand all" variant="secondary" :is-disabled="!files.length || controlsDisabled" :on-click="expandAll" />
          </HStack>
        </Section>
        <Text v-if="error" role="alert" class="diffviewer-perf__error">{{ error }}</Text>
        <Grid :columns="{minWidth: 360, max: 2}" :gap="4">
          <Card :padding="3">
            <VStack :gap="3">
              <Heading :level="3">Run metrics</Heading>
              <HStack :gap="2" wrap="wrap">
                <Badge v-for="(badge, index) in badges" :key="index" :label="badge" />
              </HStack>
              <Grid :columns="2" :gap="3">
                <VStack v-for="reading in readings" :key="reading.label" :gap="0.5">
                  <Text type="label">{{ reading.label }}</Text>
                  <Text type="code">{{ reading.value }}</Text>
                </VStack>
              </Grid>
              <Text type="body" color="secondary">
                Full render runs from scheduling the Vue update to the next painted frame. First file on screen waits for a rendered diff
                to appear and paint. Long tasks exceed 50 ms and dropped frames have gaps over 20 ms. Unsupported browser readings show a dash.
                The scroll test moves the list from top to bottom over four seconds. On-screen mounting includes nearby files and their cost
                as the view scrolls. Mounting all files renders the entire change set and can exhaust a phone’s memory.
              </Text>
            </VStack>
          </Card>
          <Card :padding="3">
            <ScrollableArea :key="runKey" ref="surface" label="Rendered change set" :height="616">
              <VStack :gap="3">
                <DiffViewerPerfFile v-for="{path, file} in fileRows" :key="path" :mount="shown.mount" :viewport="viewport"
                  :file="file" :view-mode="viewMode" :language="language" :is-collapsed="collapsed.has(path)"
                  @collapsed-change="changeCollapsed" />
              </VStack>
            </ScrollableArea>
          </Card>
        </Grid>
      </VStack>
    </AppShell>
  </div>
</template>

<style scoped>
.diffviewer-perf { block-size: 100dvh; }
.diffviewer-perf__error { color: var(--color-text-red); }
</style>
