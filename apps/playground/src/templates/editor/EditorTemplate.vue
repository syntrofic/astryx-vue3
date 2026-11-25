<script setup lang="ts">
import {computed, nextTick, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {useMediaQuery} from '../shared/composables';
import {shellIcon} from '../shared/shellIcons';
import {DEFAULT_BLOCKS, VIEWPORT_MAX, defaultProps, type BlockType} from './data';
import EditorBlock from './EditorBlock.vue';
import EditorControls from './EditorControls.vue';

const blocks = ref(structuredClone(DEFAULT_BLOCKS));
const selectedId = ref<string>();
const selected = computed(() => blocks.value.find(block => block.id === selectedId.value));
const tab = ref('blocks');
const title = ref('Page Editor');
const editingTitle = ref(false);
const titleButton = ref<InstanceType<typeof Button> | null>(null);
let titleBeforeEdit = title.value;
const viewport = ref('desktop');
const canvasWidth = computed(() => VIEWPORT_MAX[viewport.value as keyof typeof VIEWPORT_MAX]);
const customize = ref(false);
const mobile = useMediaQuery('(max-width: 768px)', true);
const toast = useToast();
const devices = [
  {value: 'desktop', label: 'Desktop', icon: 'DesktopIcon'},
  {value: 'tablet', label: 'Tablet', icon: 'TabletIcon'},
  {value: 'phone', label: 'Phone', icon: 'MobileIcon'},
];
let nextId = 5;

function add(type: BlockType) {
  const id = String(nextId++);
  const label = type === 'cta' ? 'CTA' : type.charAt(0).toUpperCase() + type.slice(1);
  blocks.value.push({id, type, label, props: defaultProps(type)});
  selectedId.value = id;
  tab.value = 'properties';
}
function select(id: string) {
  selectedId.value = selectedId.value === id ? undefined : id;
  tab.value = 'properties';
  if (mobile.value) customize.value = true;
}
function move(id: string, direction: -1 | 1) {
  const index = blocks.value.findIndex(block => block.id === id);
  const destination = index + direction;
  const block = blocks.value[index];
  if (!block || destination < 0 || destination >= blocks.value.length) return;
  blocks.value.splice(index, 1);
  blocks.value.splice(destination, 0, block);
}
function remove(id: string) {
  blocks.value = blocks.value.filter(block => block.id !== id);
  if (selectedId.value === id) selectedId.value = undefined;
}
function edit(key: string, value: string) {
  if (selected.value) selected.value.props[key] = value;
}
function publish() {
  toast({body: `Demo: ${title.value} would be published here`, uniqueID: 'publish'});
}
function beginTitleEdit(): void {
  titleBeforeEdit = title.value;
  editingTitle.value = true;
}
function finishTitleEdit(event: KeyboardEvent): void {
  if (event.isComposing) return;
  event.preventDefault();
  if (event.key === 'Escape') title.value = titleBeforeEdit;
  editingTitle.value = false;
  void nextTick(() => titleButton.value?.focus());
}
function setCustomize(open: boolean): void {
  customize.value = open;
}
</script>

<template>
  <Layout height="fill" class="page-editor">
    <template v-if="mobile" #header>
      <LayoutHeader has-divider :padding="4">
        <HStack :gap="3" v-align="center" h-align="between">
          <Heading :level="2" :accessibility-level="1">{{ title }}</Heading>
          <HStack :gap="2" v-align="center">
            <Button label="Edit" icon="wrench" variant="ghost" is-icon-only @click="customize = true" />
            <Button label="Publish" variant="primary" @click="publish" />
          </HStack>
        </HStack>
      </LayoutHeader>
    </template>
    <template v-else #start>
      <LayoutPanel :width="320" :padding="0" has-divider is-scrollable>
        <VStack :gap="4">
          <Section variant="transparent" :padding="4">
            <VStack :gap="4">
              <TextInput v-if="editingTitle" v-model:value="title" label="Page title" is-label-hidden has-auto-focus
                @keydown.enter="finishTitleEdit" @keydown.esc="finishTitleEdit" @blur="editingTitle = false" />
              <HStack v-else :gap="1" v-align="center">
                <Heading :level="2" :accessibility-level="1">{{ title }}</Heading>
                <Button ref="titleButton" label="Edit page title" :icon="shellIcon('ComposeIcon')"
                  size="sm" variant="ghost" is-icon-only @click="beginTitleEdit" />
              </HStack>
              <Toolbar label="Viewport and actions">
                <template #start>
                  <SegmentedControl v-model:value="viewport" label="Viewport size">
                    <SegmentedControlItem v-for="device in devices" :key="device.value" :value="device.value" :label="device.label" is-label-hidden>
                      <template #icon><Icon :icon="shellIcon(device.icon)" size="sm" /></template>
                    </SegmentedControlItem>
                  </SegmentedControl>
                </template>
                <template #end>
                  <Button label="Preview" :icon="shellIcon('EyeIcon')" variant="ghost" is-icon-only
                    @click="toast({body:'Demo: a preview of the page would open here',uniqueID:'preview'})" />
                  <Button label="Publish" variant="primary" @click="publish" />
                </template>
              </Toolbar>
            </VStack>
          </Section>
          <EditorControls v-model:tab="tab" :blocks="blocks" :selected="selected"
            @add="add" @select="select" @move="move" @remove="remove" @edit="edit" />
        </VStack>
      </LayoutPanel>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="8">
        <VStack :gap="4" :style="{maxInlineSize: canvasWidth + 'px', inlineSize: '100%', marginInline: 'auto'}">
          <EditorBlock v-for="block in blocks" :key="block.id" :block="block" :selected="block.id === selectedId" @select="select(block.id)" />
          <EmptyState v-if="!blocks.length" title="No blocks yet" description="Add blocks from the sidebar to start building your page">
            <template #icon><Icon :icon="shellIcon('AddIcon')" /></template>
          </EmptyState>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
  <Dialog :is-open="mobile && customize" :on-open-change="setCustomize" variant="fullscreen" purpose="info" :padding="0">
    <Layout height="fill">
      <template #header>
        <DialogHeader title="Customize" has-divider :on-open-change="setCustomize" />
      </template>
      <template #content>
        <LayoutContent :padding="0">
          <EditorControls v-model:tab="tab" :blocks="blocks" :selected="selected"
            @add="add" @select="select" @move="move" @remove="remove" @edit="edit" />
        </LayoutContent>
      </template>
    </Layout>
  </Dialog>
</template>

<style scoped>
.page-editor { height: 100dvh; }
</style>
