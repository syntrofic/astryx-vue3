<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, reactive, ref, shallowRef} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Table} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import TableLabHud from './TableLabHud.vue';
import {generateRows, labColumns} from './tableLabData';
import {pluginRegistry, useLabPlugins, type EnabledPlugins, type PluginId} from './tableLabPlugins';
import {useTableLabMetrics} from './useTableLabMetrics';

const rowCount = ref('500');
const presets = [{value: '50', label: '50'}, {value: '500', label: '500'},
  {value: '2000', label: '2k'}, {value: '10000', label: '10k'}];
const enabled = reactive<EnabledPlugins>({
  selection: false, sortable: true, pagination: false, columnResize: false, stickyColumns: false,
  rowExpansion: false, groupedRows: false, rowIndex: false, rowStatus: false,
});
const enabledCount = computed(() => Object.values(enabled).filter(Boolean).length);
const base = computed(() => generateRows(Number(rowCount.value)));
const {data, idKey, plugins, summary} = useLabPlugins(enabled, base);
const {renders, scroll, startRender, finishRender, resetRenders, resetScroll, runScrollTest} = useTableLabMetrics();
const hud = {renderStats: renders};
const viewport = shallowRef<HTMLElement | null>(null);

function chooseSize(value: string): void {
  rowCount.value = value;
  resetRenders();
  resetScroll();
}
function togglePlugin(id: PluginId, value: boolean): void {
  enabled[id] = value;
  resetScroll();
}
</script>

<template>
  <VStack :gap="6" class="sandbox-table-lab">
    <VStack :gap="4">
      <Heading :level="2">Table Lab</Heading>
      <Text color="secondary">
        Toggle any combination of Table plugins and measure scroll FPS, dropped frames, and Vue table updates on datasets up to 10k rows.
      </Text>
    </VStack>
    <Card>
      <VStack :gap="5" class="sandbox-table-lab__controls">
        <HStack :gap="3" v-align="center" justify="between" wrap="wrap">
          <VStack :gap="2">
            <Text type="supporting" color="secondary">Rows</Text>
            <SegmentedControl :value="rowCount" :on-change="chooseSize" label="Row count">
              <SegmentedControlItem v-for="size in presets" :key="size.value" v-bind="size" />
            </SegmentedControl>
          </VStack>
          <HStack :gap="2" wrap="wrap">
            <Button variant="primary" :label="scroll.isScrolling ? 'Scrolling…' : 'Run scroll test'"
              :on-click="() => runScrollTest(viewport)" :is-disabled="scroll.isScrolling" />
            <Button variant="secondary" label="Reset renders" :on-click="resetRenders" />
          </HStack>
        </HStack>
        <Divider />
        <VStack :gap="3">
          <HStack :gap="2" v-align="center">
            <Text weight="medium">Plugins</Text>
            <Badge variant="neutral" :label="`${enabledCount} active`" />
          </HStack>
          <div class="sandbox-table-lab__grid">
            <div v-for="plugin in pluginRegistry" :key="plugin.id" class="sandbox-table-lab__toggle">
              <Switch :label="plugin.label" :description="plugin.description" :value="enabled[plugin.id]"
                :on-change="value => togglePlugin(plugin.id, value)" />
            </div>
          </div>
        </VStack>
        <template v-if="summary.length">
          <Divider />
          <HStack :gap="2" wrap="wrap">
            <Badge v-for="label in summary" :key="label" variant="neutral" :label="label" />
          </HStack>
        </template>
      </VStack>
    </Card>
    <TableLabHud v-bind="hud" :scroll="scroll" :rendered-rows="data.length" />
    <Card>
      <div ref="viewport" class="sandbox-table-lab__viewport">
        <Table :data="data" :columns="labColumns" :id-key="idKey" has-hover is-striped :plugins="plugins"
          @vue:before-mount="startRender" @vue:mounted="finishRender"
          @vue:before-update="startRender" @vue:updated="finishRender" />
      </div>
    </Card>
  </VStack>
</template>

<style scoped>
.sandbox-table-lab { width: 100%; max-width: 1200px; margin-inline: auto; padding: var(--spacing-6); }
.sandbox-table-lab__controls { padding: var(--spacing-4); }
.sandbox-table-lab__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: var(--spacing-3); }
.sandbox-table-lab__toggle { padding: var(--spacing-3); border-radius: var(--radius-element); background: var(--color-background-muted); }
.sandbox-table-lab__viewport { position: relative; height: 480px; overflow: auto; }
@media (max-width: 640px) {
  .sandbox-table-lab { padding-inline: 0; }
}
</style>
