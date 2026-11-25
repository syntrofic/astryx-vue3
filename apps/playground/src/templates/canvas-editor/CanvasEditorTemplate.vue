<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, onMounted, ref, type CSSProperties} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {Divider} from '@syntrofic/core/Divider';
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuDivider, DropdownMenuItem,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSubMenu,
} from '@syntrofic/core/DropdownMenu';
import {useContainerReveal} from '@syntrofic/core/hooks';
import {Icon} from '@syntrofic/core/Icon';
import {Item} from '@syntrofic/core/Item';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {resolveAnchor} from '@syntrofic/core/Layer';
import {List} from '@syntrofic/core/List';
import {ResizeHandle, useResizable} from '@syntrofic/core/Resizable';
import {Section} from '@syntrofic/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {defineTheme, Theme, type DefinedTheme} from '@syntrofic/core/theme';
import {useToast} from '@syntrofic/core/Toast';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {TreeList, type TreeListItemData} from '@syntrofic/core/TreeList';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import CanvasInspector from './CanvasInspector.vue';
import {
  AddIcon, CloseIcon, ContrastIcon, DownloadIcon, FileIcon, FrameIcon, GroupIcon, HalftoneIcon,
  ImageIcon, LockIcon, MenuIcon, PanelBottomIcon, PanelLeftIcon, PanelRightIcon, PhotoEffectIcon,
  RedoIcon, TextIcon, UndoIcon, UnlockIcon,
} from './canvasIcons';
import {
  EXPORT_FORMATS, FRAME, INITIAL_LAYERS, INITIAL_TABS, NO_FILTERS, PHOTO_LAYER_SRC,
  ZOOM_OPTIONS, filterCss, shadowCss, type DocumentTabData, type Layer,
} from './canvasData';

const neutral: DefinedTheme = {name: 'neutral', tokens: {}, __built: true};
const posterTheme = defineTheme({
  name: 'canvas-editor',
  typography: {
    heading: {
      family: 'Anton',
      fallbacks: 'Haettenschweiler, Impact, "Arial Narrow", sans-serif',
    },
  },
  tokens: {
    '--text-display-1-leading': '1.02',
    '--text-display-1-weight': '400',
    '--spacing-6': '56px',
    '--spacing-3': '24px',
  },
});
const toast = useToast();
const layers = ref(INITIAL_LAYERS.map(layer => ({...layer})));
const headline = computed(() => layers.value.find(layer => layer.id === 'headline')!);
const dateline = computed(() => layers.value.find(layer => layer.id === 'dateline')!);
const photo = computed(() => layers.value.find(layer => layer.id === 'photo')!);
const selectedID = ref('headline');
const selected = computed(() => layers.value.find(layer => layer.id === selectedID.value) ?? layers.value[0]);
const panel = ref('layers');
const zoom = ref('0.4');
const scale = computed(() => Number(zoom.value));
const stage = ref<HTMLElement | null>(null);
const chrome = ref({left: true, right: true, toolbar: true});
const appearance = ref<'system' | 'light' | 'dark'>('system');
const tabs = ref<DocumentTabData[]>(INITIAL_TABS.slice());
const activeTab = ref(INITIAL_TABS[0].id);
let untitledCount = 1;
const rail = useResizable({defaultSize: 216, minSize: 176, maxSize: 320});
const inspector = useResizable({defaultSize: 288, minSize: 264, maxSize: 400});
const reveal = useContainerReveal();

function setStage(value: unknown): void {
  stage.value = resolveAnchor(value);
}

onMounted(() => {
  const el = stage.value;
  if (!el || el.clientWidth === 0) return;
  const style = el.ownerDocument.defaultView?.getComputedStyle(el);
  const available = el.clientWidth - (Number.parseFloat(style?.paddingInlineStart ?? '') || 0) -
    (Number.parseFloat(style?.paddingInlineEnd ?? '') || 0);
  if (scale.value * FRAME.width > available) {
    zoom.value = ZOOM_OPTIONS.filter(option => Number(option.value) * FRAME.width <= available).at(-1)?.value ??
      ZOOM_OPTIONS[0].value;
  }
});

function demo(body: string, uniqueID: string): void {
  toast({body, uniqueID});
}

function chooseZoom(value: unknown): void {
  if (ZOOM_OPTIONS.some(option => option.value === value)) zoom.value = String(value);
}

function chooseMode(value: unknown): void {
  if (value === 'light' || value === 'dark' || value === 'system') appearance.value = value;
}

function closeTab(id: string): void {
  const index = tabs.value.findIndex(tab => tab.id === id);
  if (index < 0) return;
  tabs.value = tabs.value.filter(tab => tab.id !== id);
  if (activeTab.value === id) activeTab.value = (tabs.value[index] ?? tabs.value[index - 1])?.id ?? '';
}

function addTab(): void {
  untitledCount += 1;
  const tab = {id: `untitled-${untitledCount}`, name: `Untitled ${untitledCount}`};
  tabs.value = [...tabs.value, tab];
  activeTab.value = tab.id;
}

function patchLayer(patch: Partial<Layer>, id = selectedID.value): void {
  layers.value = layers.value.map(layer => layer.id === id ? {...layer, ...patch} : layer);
}

const layerTree = computed<TreeListItemData[]>(() => [
  {id: 'group-text', label: 'Text', kind: 'text'},
  {id: 'group-images', label: 'Images', kind: 'image'},
].map(group => ({
  id: group.id,
  label: group.label,
  isExpanded: true,
  startContent: h(Icon, {icon: FrameIcon, size: 'sm', color: 'secondary'}),
  children: layers.value.filter(layer => layer.kind === group.kind).map(layer => ({
    id: layer.id,
    label: layer.name,
    isSelected: layer.id === selectedID.value,
    onClick: () => { selectedID.value = layer.id; },
    ...reveal.getContainerProps(),
    startContent: h(Icon, {
      icon: layer.kind === 'text' ? TextIcon : ImageIcon, size: 'sm', color: 'secondary',
    }),
    endContent: h(Button, {
      ...reveal.getContentRevealProps({forceVisibility: layer.isLocked ? 'shown' : undefined}),
      label: `${layer.isLocked ? 'Unlock' : 'Lock'} ${layer.name}`,
      icon: h(Icon, {icon: layer.isLocked ? LockIcon : UnlockIcon, size: 'sm'}),
      variant: 'ghost',
      size: 'sm',
      isIconOnly: true,
      class: 'canvas-editor__item-action',
      onClick: (event: MouseEvent) => {
        event.stopPropagation();
        patchLayer({isLocked: !layer.isLocked}, layer.id);
      },
    }),
  })),
})).filter(group => group.children.length > 0));
const exports = EXPORT_FORMATS.map(label => ({
  label,
  onClick: () => demo(`Demo: Export ${label}`, `export-${label.split(' ')[0]}`),
}));
const tools = [
  {label: 'Undo', icon: UndoIcon, body: 'Demo: the last change would be undone here', id: 'undo'},
  {label: 'Redo', icon: RedoIcon, body: 'Demo: the change would be redone here', id: 'redo'},
  {label: 'Add frame', icon: FrameIcon, body: 'Demo: a new frame would be added here', id: 'add-frame'},
  {label: 'Add text', icon: TextIcon, body: 'Demo: a new text layer would be added here', id: 'add-text'},
  {label: 'Add image', icon: ImageIcon, body: 'Demo: an image picker would open here', id: 'add-image'},
] as const;
const insertItems = [
  {label: 'Frame', icon: FrameIcon}, {label: 'Group', icon: GroupIcon},
  {label: 'Text', icon: TextIcon}, {label: 'Image', icon: ImageIcon},
];
const presets = [
  {label: 'Grain overlay', icon: PhotoEffectIcon}, {label: 'Halftone', icon: HalftoneIcon},
  {label: 'Duotone teal', icon: ContrastIcon},
];

function letters(layer: Layer): CSSProperties {
  const color = layer.color ?? '#111111';
  const stroke = layer.stroke ?? 0;
  return {
    color,
    fontSize: `${layer.size ?? 0}px`,
    lineHeight: `${layer.line ?? 100}%`,
    letterSpacing: `${(layer.tracking ?? 0) / 100}em`,
    textAlign: layer.alignX ?? 'start',
    fontStyle: layer.isItalic ? 'italic' : 'normal',
    textDecorationLine: layer.decoration ?? 'none',
    textTransform: layer.transform ?? 'none',
    textShadow: shadowCss(layer.textShadow),
    WebkitTextStrokeWidth: stroke > 0 ? `${stroke}px` : undefined,
    WebkitTextStrokeColor: stroke > 0 ? color : undefined,
  };
}
</script>

<template>
  <Theme :theme="neutral" :mode="appearance">
    <Section variant="section" :padding="0" height="100%" class="canvas-editor">
      <Layout height="fill" :padding="0">
        <template #header>
          <LayoutHeader has-divider :padding="1">
            <HStack :gap="1" v-align="center" h-align="between" class="canvas-editor__header">
              <HStack :gap="0.5" v-align="center" class="canvas-editor__lead">
                <DropdownMenu :button="{label: 'Menu', tooltip: 'Menu', variant: 'ghost', size: 'sm', isIconOnly: true, icon: MenuIcon}"
                  :has-chevron="false" :menu-width="280">
                  <DropdownMenuSubMenu label="File">
                    <DropdownMenuItem label="New poster" end-content="⌘N" @click="addTab" />
                    <DropdownMenuItem label="Open…" end-content="⌘O" @click="demo('Demo: select a poster to open', 'open')" />
                    <DropdownMenuDivider />
                    <DropdownMenuItem label="Save" end-content="⌘S" @click="demo('Demo: the poster would be saved here', 'save')" />
                    <DropdownMenuItem label="Save as…" end-content="⇧⌘S" @click="demo('Demo: choose a new name', 'save-as')" />
                    <DropdownMenuSubMenu label="Export">
                      <DropdownMenuItem v-for="item in exports" :key="item.label" :label="item.label" @click="item.onClick" />
                    </DropdownMenuSubMenu>
                    <DropdownMenuDivider />
                    <DropdownMenuItem label="Close" end-content="⌘W" :is-disabled="!activeTab" @click="closeTab(activeTab)" />
                  </DropdownMenuSubMenu>
                  <DropdownMenuSubMenu label="Edit">
                    <DropdownMenuItem v-for="action in ['Undo', 'Redo', 'Cut', 'Copy', 'Paste', 'Duplicate']" :key="action"
                      :label="action" @click="demo(`Demo: ${action}`, action)" />
                    <DropdownMenuItem :label="`Delete ${selected.name}`" variant="destructive"
                      @click="demo(`Demo: ${selected.name} would be deleted here`, 'delete')" />
                  </DropdownMenuSubMenu>
                  <DropdownMenuSubMenu label="View">
                    <DropdownMenuCheckboxItem label="Left panel" :icon="PanelLeftIcon" :value="chrome.left" end-content="⌘B"
                      @change="value => chrome.left = !!value" />
                    <DropdownMenuCheckboxItem label="Right panel" :icon="PanelRightIcon" :value="chrome.right" end-content="⇧⌘B"
                      @change="value => chrome.right = !!value" />
                    <DropdownMenuCheckboxItem label="Canvas tools" :icon="PanelBottomIcon" :value="chrome.toolbar" end-content="⌘."
                      @change="value => chrome.toolbar = !!value" />
                    <DropdownMenuDivider />
                    <DropdownMenuSubMenu label="Zoom">
                      <DropdownMenuRadioGroup label="Zoom" :value="zoom" @change="chooseZoom">
                        <DropdownMenuRadioItem v-for="item in ZOOM_OPTIONS" :key="item.value" v-bind="item" />
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubMenu>
                    <DropdownMenuSubMenu label="Appearance">
                      <DropdownMenuRadioGroup label="Appearance" :value="appearance" @change="chooseMode">
                        <DropdownMenuRadioItem value="light" label="Light" />
                        <DropdownMenuRadioItem value="dark" label="Dark" />
                        <DropdownMenuRadioItem value="system" label="System" />
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubMenu>
                  </DropdownMenuSubMenu>
                  <DropdownMenuSubMenu label="Object">
                    <DropdownMenuSubMenu label="Insert">
                      <DropdownMenuItem v-for="item in insertItems" :key="item.label" :icon="item.icon"
                        :label="item.label" @click="demo(`Demo: add ${item.label.toLowerCase()}`, item.label)" />
                    </DropdownMenuSubMenu>
                    <DropdownMenuDivider />
                    <DropdownMenuItem label="Bring forward" @click="demo('Demo: the layer would move forward here', 'forward')" />
                    <DropdownMenuItem label="Send backward" @click="demo('Demo: the layer would move backward here', 'backward')" />
                    <DropdownMenuDivider />
                    <DropdownMenuCheckboxItem :label="`Lock ${selected.name}`" :value="selected.isLocked" end-content="⇧⌘L"
                      @change="value => patchLayer({isLocked: !!value})" />
                  </DropdownMenuSubMenu>
                  <DropdownMenuSubMenu label="Help">
                    <DropdownMenuItem v-for="action in ['Keyboard shortcuts', 'Documentation', 'About this editor']"
                      :key="action" :label="action" @click="demo(`Demo: ${action}`, action)" />
                  </DropdownMenuSubMenu>
                </DropdownMenu>
                <div class="canvas-editor__tabs" role="group" aria-label="Open documents">
                  <template v-for="(tab, index) in tabs" :key="tab.id">
                    <Divider v-if="index > 0" orientation="vertical" class="canvas-editor__tab-rule"
                      :class="{'canvas-editor__tab-rule--hidden': activeTab === tab.id || activeTab === tabs[index - 1]?.id}" />
                    <Item v-bind="reveal.getContainerProps()"
                      class="canvas-editor__tab" :label="tab.name" :label-lines="1" density="compact" :is-selected="tab.id === activeTab"
                      :aria-current="tab.id === activeTab ? 'true' : undefined" @click="activeTab = tab.id">
                      <template #startContent><Icon :icon="FileIcon" size="sm" :color="tab.id === activeTab ? 'primary' : 'secondary'" /></template>
                      <template #endContent>
                        <Button
                          v-bind="reveal.getContentRevealProps({forceVisibility: tab.id === activeTab ? 'shown' : undefined})"
                          class="canvas-editor__item-action"
                          :label="`Close ${tab.name}`" size="sm" variant="ghost" is-icon-only @click.stop="closeTab(tab.id)">
                          <template #icon><Icon :icon="CloseIcon" size="sm" /></template>
                        </Button>
                      </template>
                    </Item>
                  </template>
                </div>
                <Button label="New document" size="sm" variant="ghost" is-icon-only tooltip="New document" @click="addTab">
                  <template #icon><Icon :icon="AddIcon" size="sm" /></template>
                </Button>
              </HStack>
              <HStack :gap="3" v-align="center">
                <Text type="supporting" color="secondary" class="canvas-editor__saved">Saved · 2 min ago</Text>
                <DropdownMenu :button="{label: 'Export', variant: 'ghost', size: 'sm', icon: DownloadIcon}"
                  alignment="end" :items="exports" />
              </HStack>
            </HStack>
          </LayoutHeader>
        </template>
        <template #content>
          <LayoutContent role="main" :padding="0">
            <VisuallyHidden as="h1">Canvas editor</VisuallyHidden>
            <Layout height="fill">
              <template v-if="chrome.left" #start>
                <LayoutPanel :resizable="rail.props" :padding="2" has-divider label="Layers and assets" class="canvas-editor__left">
                  <VStack :gap="3">
                    <SegmentedControl label="Left panel" size="sm" layout="fill" :value="panel"
                      @change="value => { if (value) panel = value }">
                      <SegmentedControlItem label="Layers" value="layers" />
                      <SegmentedControlItem label="Library" value="library" />
                    </SegmentedControl>
                    <TreeList v-if="panel === 'layers'" density="compact" :items="layerTree" />
                    <List v-else>
                      <Item v-for="preset in presets"
                        :key="preset.label" as="li" density="compact" :label="preset.label">
                        <template #startContent><Icon :icon="preset.icon" size="sm" color="secondary" /></template>
                      </Item>
                    </List>
                  </VStack>
                </LayoutPanel>
                <ResizeHandle :resizable="rail.props" :is-always-visible="false" pill-placement="center"
                  label="Resize layers panel" class="canvas-editor__left" />
              </template>
              <template #content>
                <LayoutContent :padding="0">
                  <Section variant="muted" :padding="0" height="100%">
                    <Layout height="fill" :padding="4">
                      <template #content>
                        <LayoutContent :ref="setStage" :padding="6" is-scrollable>
                          <div class="canvas-editor__stage">
                            <Card dir="ltr" :padding="0" elevation="med" :width="FRAME.width * scale"
                              :height="FRAME.height * scale" class="canvas-editor__frame">
                              <Theme :theme="posterTheme" mode="light">
                                <AspectRatio :ratio="FRAME.width / FRAME.height" fit="cover" class="canvas-editor__poster"
                                  :style="{width: `${FRAME.width}px`, transform: `scale(${scale})`}">
                                  <img :src="PHOTO_LAYER_SRC" :alt="photo.content"
                                    :style="{filter: filterCss(photo.filters ?? NO_FILTERS)}" />
                                  <VStack :padding="6" :gap="3" :v-align="headline.alignY ?? 'start'"
                                    class="canvas-editor__poster-type">
                                    <Text type="supporting" display="block" :style="letters(dateline)">
                                      {{ dateline.content }}
                                    </Text>
                                    <Heading :level="2" type="display-1" text-wrap="balance" :style="letters(headline)">
                                      {{ headline.content }}
                                    </Heading>
                                  </VStack>
                                </AspectRatio>
                              </Theme>
                            </Card>
                          </div>
                        </LayoutContent>
                      </template>
                      <template v-if="chrome.toolbar" #footer>
                        <LayoutFooter>
                          <Center>
                            <Card :padding="1" elevation="high">
                              <Toolbar label="Canvas tools" size="sm">
                                <template #start>
                                  <template v-for="(tool, index) in tools" :key="tool.id">
                                    <Divider v-if="index === 2" orientation="vertical" class="canvas-editor__tool-rule" />
                                    <Button :label="tool.label" :tooltip="tool.label" is-icon-only size="sm" variant="ghost"
                                      class="canvas-editor__tool"
                                      @click="demo(tool.body, tool.id)">
                                      <template #icon>
                                        <Icon :icon="tool.icon" size="sm"
                                          :class="{'canvas-editor__directional-icon': tool.id === 'undo' || tool.id === 'redo'}" />
                                      </template>
                                    </Button>
                                  </template>
                                  <Divider orientation="vertical" class="canvas-editor__tool-rule" />
                                  <Selector label="Zoom" is-label-hidden variant="ghost" :value="zoom" :options="ZOOM_OPTIONS"
                                    :control-style="{borderRadius: 'calc(var(--radius-container) - var(--spacing-1))', marginInlineEnd: 'var(--spacing-2)'}"
                                    placement="above" :width="92" @change="chooseZoom" />
                                </template>
                              </Toolbar>
                            </Card>
                          </Center>
                        </LayoutFooter>
                      </template>
                    </Layout>
                  </Section>
                </LayoutContent>
              </template>
              <template v-if="chrome.right" #end>
                <ResizeHandle :resizable="inspector.props" is-reversed :is-always-visible="false" pill-placement="center"
                  label="Resize properties panel" class="canvas-editor__right" />
                <LayoutPanel :resizable="inspector.props" :padding="0" has-divider is-scrollable
                  :label="`${selected.name} properties`" class="canvas-editor__right">
                  <CanvasInspector :layer="selected" @patch="patchLayer" @demo="demo" />
                </LayoutPanel>
              </template>
            </Layout>
          </LayoutContent>
        </template>
      </Layout>
    </Section>
  </Theme>
</template>

<style scoped>
.canvas-editor__header {
  container: editor-header / inline-size;
}

.canvas-editor__lead {
  min-inline-size: 0;
}

.canvas-editor__tabs {
  display: flex;
  align-items: center;
  padding: var(--spacing-1) var(--spacing-2);
  box-sizing: border-box;
  max-inline-size: max(112px, calc(100cqw - 320px));
  overflow: auto;
  scrollbar-width: none;
}

.canvas-editor__tabs > .canvas-editor__tab {
  flex: 0 1 auto;
  inline-size: 164px;
  min-inline-size: 96px;
  gap: var(--spacing-1-5);
  padding-inline-end: var(--spacing-1);
}

.canvas-editor__tab[aria-current='true'],
.canvas-editor__tab:hover {
  background-color: var(--color-background-muted);
}

.canvas-editor :deep(.canvas-editor__item-action) {
  margin: calc(-1 * var(--spacing-1));
  color: var(--color-icon-secondary);
}

.canvas-editor :deep(.canvas-editor__item-action:hover) {
  color: var(--color-icon-primary);
}

.canvas-editor__tool {
  border-radius: calc(var(--radius-container) - var(--spacing-1));
}

.canvas-editor__tool-rule {
  align-self: stretch;
  block-size: auto;
  margin-block: var(--spacing-1);
}

.canvas-editor__tab-rule {
  flex: none;
  block-size: 16px;
}

.canvas-editor__tab-rule--hidden {
  visibility: hidden;
}

.canvas-editor__stage {
  display: flex;
  inline-size: max-content;
  block-size: max-content;
  min-inline-size: 100%;
  min-block-size: 100%;
}

.canvas-editor__frame {
  margin: auto;
  flex: none;
  overflow: clip;
}

.canvas-editor__poster {
  transform-origin: top left;
}

.canvas-editor__poster-type {
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  font-family: var(--font-family-body);
}

.canvas-editor__poster-type :deep(.astryx-heading) {
  font-family: var(--font-family-heading);
}

.canvas-editor__directional-icon:dir(rtl) {
  transform: scaleX(-1);
}

@container editor-header (max-width: 431.98px) {
  .canvas-editor__saved {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

@media (max-width: 1099.98px) {
  .canvas-editor__right {
    display: none;
  }
}

@media (max-width: 839.98px) {
  .canvas-editor__left {
    display: none;
  }
}
</style>
