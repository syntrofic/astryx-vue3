<script setup lang="ts">
import {computed, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutPanel} from '@syntrofic/core/Layout';
import {List, ListItem} from '@syntrofic/core/List';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {ResizeHandle, useResizable} from '@syntrofic/core/Resizable';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {TreeList, type TreeListItemData} from '@syntrofic/core/TreeList';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {useMediaQuery} from '../shared/composables';
import {shellIcon} from '../shared/shellIcons';
import {EDITOR_CODE, HISTORY_ITEMS, PROPERTIES, TERMINAL_OUTPUT} from './data';

interface FileNode {name: string; children?: FileNode[]}
const nodes: FileNode[] = [
  {name: 'src', children: [
    {name: 'components', children: [{name: 'Counter.tsx'}, {name: 'Header.tsx'}, {name: 'Layout.tsx'}]},
    {name: 'pages', children: [{name: 'index.tsx'}, {name: 'about.tsx'}]},
    {name: 'styles', children: [{name: 'tokens.ts'}, {name: 'theme.ts'}]},
  ]},
  {name: 'package.json'}, {name: 'tsconfig.json'}, {name: 'next.config.mjs'},
];
const activeFile = ref('src/components/Counter.tsx');
const fileName = computed(() => activeFile.value.split('/').at(-1) ?? '');
const terminal = ref('terminal');
const properties = ref('properties');
const query = ref('');
const mobile = useMediaQuery('(max-width: 768px)', true);
const toast = useToast();
const startPanel = useResizable({defaultSize: 256, minSize: 160, maxSize: 400, collapsible: true, collapsedSize: 50});
const endPanel = useResizable({defaultSize: 320, minSize: 180, maxSize: 500, collapsible: true, collapsedSize: 50});
const bottomPanel = useResizable({defaultSize: 300, minSize: 80, maxSize: Infinity, direction: 'vertical', collapsible: true, collapsedSize: 40});

function buildTree(nodes: FileNode[], parent: string, filter: string): TreeListItemData[] {
  return nodes.flatMap(node => {
    const id = parent ? `${parent}/${node.name}` : node.name;
    const children = node.children ? buildTree(node.children, id, filter) : undefined;
    if (!id.toLowerCase().includes(filter) && !children?.length) return [];
    return [{
      id,
      label: h(Text, {maxLines: 1}, () => node.name),
      startContent: h(Icon, {icon: shellIcon(children ? 'FolderIcon' : 'DocumentIcon'), size: 'xsm'}),
      children,
      isExpanded: !!children,
      isSelected: activeFile.value === id,
      onClick: children ? undefined : () => { activeFile.value = id; },
    }];
  });
}
const items = computed(() => buildTree(nodes, '', query.value.trim().toLowerCase()));

function demo(message: string, id: string) {
  toast({body: `Demo: ${message}`, uniqueID: id});
}
</script>

<template>
  <Layout height="fill">
    <template v-if="!mobile" #start>
      <LayoutPanel v-if="!startPanel.isCollapsed" :width="startPanel.size" :has-divider="false" :padding="0" role="navigation" label="File explorer">
        <VStack :padding="4" :gap="2">
          <TextInput v-model:value="query" label="Search files" is-label-hidden placeholder="Search" size="md" start-icon="search" />
          <TreeList :items="items" density="compact" aria-label="Workspace files" />
          <Text v-if="items.length === 0" type="supporting" color="secondary">No matching files.</Text>
        </VStack>
      </LayoutPanel>
      <ResizeHandle direction="horizontal" has-divider :is-always-visible="false" :resizable="startPanel.props" label="Resize file explorer" />
    </template>

    <template #content>
      <LayoutContent role="main" :padding="0" :is-scrollable="false">
        <VisuallyHidden as="h1">Code editor</VisuallyHidden>
        <VStack height="100%" class="ide__workspace">
          <StackItem size="fill" class="ide__editor" :class="{'ide__beside-end': !mobile}">
            <CodeBlock :code="EDITOR_CODE" language="typescript" container="section" :has-language-label="false"
              has-line-numbers :highlight-lines="[21]" :has-copy-button="false" size="sm" class="ide__code" />
          </StackItem>
          <ResizeHandle direction="vertical" has-divider is-reversed :is-always-visible="false" :resizable="bottomPanel.props" label="Resize terminal" />
          <VStack v-if="!bottomPanel.isCollapsed" :height="bottomPanel.size" class="ide__terminal">
            <TabList v-model:value="terminal" size="sm" :has-divider="false" class="ide__terminal-tabs" aria-label="Terminal panel">
              <Tab label="Terminal" value="terminal" /><Tab label="Problems" value="problems" />
              <Tab label="Output" value="output" /><Tab label="Debug" value="debug" />
            </TabList>
            <StackItem size="fill" class="ide__editor" :class="{'ide__beside-end': !mobile}">
              <CodeBlock :code="TERMINAL_OUTPUT" language="bash" container="section" :has-language-label="false"
                :has-copy-button="false" size="sm" class="ide__code" />
            </StackItem>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>

    <template v-if="!mobile" #end>
      <ResizeHandle direction="horizontal" has-divider is-reversed :is-always-visible="false" :resizable="endPanel.props" label="Resize properties panel" />
      <LayoutPanel v-if="!endPanel.isCollapsed" :width="endPanel.size" :has-divider="false" :padding="4" role="complementary" label="File properties">
        <VStack :gap="3" height="100%">
          <SegmentedControl v-model:value="properties" label="Properties panel sections" size="sm" layout="fill">
            <SegmentedControlItem label="Properties" value="properties" />
            <SegmentedControlItem label="History" value="history" />
          </SegmentedControl>

          <VStack v-if="properties === 'properties'" :gap="3" class="ide__properties">
            <VStack :gap="1">
              <Heading :level="3" :accessibility-level="2" :max-lines="1">{{ fileName }}</Heading>
              <Text type="supporting" color="secondary" :max-lines="1">{{ activeFile }}</Text>
            </VStack>
            <MetadataList class="ide__metadata">
              <MetadataListItem v-for="item in PROPERTIES" :key="item.label" :label="item.label">{{ item.value }}</MetadataListItem>
            </MetadataList>
            <VStack :gap="2" class="ide__property-actions">
              <Button size="sm" variant="secondary" label="Format Document" @click="demo(`${fileName} would be formatted here`, 'format')" />
              <Button size="sm" variant="secondary" label="Go to Definition" @click="demo('the definition would open here', 'go-to-definition')" />
              <Button size="sm" variant="secondary" label="Find References" @click="demo('references would be listed here', 'find-references')" />
            </VStack>
          </VStack>

          <List v-else>
            <ListItem v-for="item in HISTORY_ITEMS" :key="item.label" :label="item.label">
              <template #start><span class="ide__history-dot" /></template>
              <template #end><Text type="supporting" color="secondary" :max-lines="1">{{ item.time }}</Text></template>
            </ListItem>
          </List>
        </VStack>
      </LayoutPanel>
    </template>
  </Layout>
</template>

<style scoped>
.ide__workspace { min-block-size: 0; }
.ide__editor { overflow: auto; min-block-size: 0; }
.ide__beside-end { padding-inline-end: var(--spacing-2); }
.ide__code {
  inline-size: 100%;
  min-block-size: 100%;
  border-width: 0;
  border-radius: 0;
}
.ide__terminal { flex-shrink: 0; overflow: hidden; }
.ide__terminal-tabs { padding-block-start: var(--spacing-2); }
.ide__properties { flex: 1; min-block-size: 0; }
.ide__metadata { gap: var(--spacing-1) var(--spacing-3); }
.ide__property-actions { margin-block-start: auto; }
.ide__history-dot {
  inline-size: 8px;
  block-size: 8px;
  border-radius: 50%;
  background: var(--color-border-emphasized);
}
</style>
