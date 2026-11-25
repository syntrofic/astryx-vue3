<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Sample page and open states from Astryx 0.7.17 theme-edit/_catalog.mjs and _preview.mjs.
import {computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watchEffect} from 'vue';
import {
  AppShell, Badge, Banner, Button, Card, CheckboxInput, DateTimeInput, DropdownMenu,
  DropdownMenuItem, DropdownMenuSubMenu, Heading, HStack, LayerProvider, Link, MobileNav, Popover, ProgressBar,
  SegmentedControl, SegmentedControlItem, Selector, SideNav, SideNavItem, SideNavSection,
  StatusDot, Switch, Tab, Table, TabList, Text, TextInput, Theme,
  Tooltip, TopNav, TopNavItem, VStack,
  useTableSelection, useTableSelectionState, useTableSortable, useTableSortableState,
  type DefinedTheme, type ISODateTimeString, type TableColumn, type ThemeMode,
} from '@syntrofic/core';

const props = defineProps<{theme: DefinedTheme; initialMode: ThemeMode; colorModes?: readonly string[]}>();
const mode = ref<ThemeMode>(props.initialMode);
const onlyMode = computed(() => {
  const value = props.colorModes?.length === 1 ? props.colorModes[0] : undefined;
  return value === 'light' || value === 'dark' ? value : undefined;
});
const activeMode = computed(() => onlyMode.value ?? mode.value);
watchEffect(() => {
  document.documentElement.style.colorScheme = activeMode.value === 'system' ? 'light dark' : activeMode.value;
});

function changeMode(next: string | null | undefined) {
  if (next === 'light' || next === 'dark' || next === 'system') mode.value = next;
}

const rows = [
  {id: 1, task: 'Review Q4 roadmap', owner: 'Alex', status: 'In progress'},
  {id: 2, task: 'Ship onboarding flow', owner: 'Sam', status: 'Done'},
  {id: 3, task: 'Fix login timeout', owner: 'Riley', status: 'Blocked'},
];
const columns: TableColumn<(typeof rows)[number]>[] = [
  {key: 'task', header: 'Task'},
  {key: 'owner', header: 'Owner'},
  {key: 'status', header: 'Status'},
];
const badgeSamples = [
  {tone: 'success', name: 'ok', label: '2 done'},
  {tone: 'warning', name: 'risk', label: '1 at risk'},
  {tone: 'error', name: 'blocked', label: '1 blocked'},
] as const;
const ownerOptions = ['Alex', 'Sam', 'Riley'];
const title = ref('Prepare launch notes');
const tab = ref('open');
const notify = ref(true);
const calendar = ref(true);
const filterOwner = ref('Alex');
const onlyOpen = ref(true);
const owner = ref<string | null>('Alex');
const starts = ref<ISODateTimeString | undefined>('2026-11-16T09:30' as ISODateTimeString);

const stateRows = [
  {id: '1', name: 'Alice', role: 'Engineer', status: 'Active'},
  {id: '2', name: 'Bob', role: 'Designer', status: 'Away'},
  {id: '3', name: 'Charlie', role: 'Manager', status: 'Active'},
];
type StateRow = (typeof stateRows)[number];
const stateColumns: TableColumn<StateRow>[] = [
  {key: 'name', header: 'Name', sortable: true},
  {key: 'role', header: 'Role', sortable: true},
  {key: 'status', header: 'Status'},
];
const sortState = useTableSortableState<StateRow>({data: stateRows, defaultSort: [{sortKey: 'name', direction: 'ascending'}]});
const sortedRows = computed(() => sortState.sortedData);
const selectedKeys = shallowRef<ReadonlySet<string>>(new Set(['2']));
const selectionState = useTableSelectionState({
  data: stateRows, idKey: 'id',
  get selectedKeys() { return selectedKeys.value; },
  setSelectedKeys(next) {
    selectedKeys.value = typeof next === 'function' ? next(selectedKeys.value) : next;
  },
});
const tablePlugins = {
  selection: useTableSelection(selectionState.selectionConfig),
  sortable: useTableSortable<StateRow>({
    get sort() {return sortState.sort;},
    onSortChange: sort => sortState.sortConfig.onSortChange(sort),
  }),
};

const firstOverlay = new URLSearchParams(window.location.search).get('overlay');
const popoverOpen = ref(firstOverlay === 'popover');
const menuOpen = ref(firstOverlay === 'menu' || firstOverlay === 'submenu');
const mobileOpen = ref(firstOverlay === 'mobile');
const buttonPressed = ref(true);
const ownerSelect = shallowRef<{open(): void} | null>(null);
const overlayScene = shallowRef<HTMLElement | null>(null);
const timeScene = shallowRef<HTMLElement | null>(null);
const tableScene = shallowRef<HTMLElement | null>(null);
let submenuFrame = 0;

function openInitialSubmenu() {
  const deadline = performance.now() + 2000;
  function tryOpen(): void {
    if (!menuOpen.value || performance.now() > deadline) return;
    const item = document.querySelector<HTMLElement>('[data-testid="theme-editor-move-to"]');
    if (!item || item.getClientRects().length === 0) {
      submenuFrame = requestAnimationFrame(tryOpen);
      return;
    }
    item.focus({preventScroll: true});
    const key = getComputedStyle(item).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    item.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
  }
  tryOpen();
}

onMounted(() => {
  void nextTick(() => {
    if (firstOverlay && ['tooltip', 'popover', 'menu', 'submenu', 'selector'].includes(firstOverlay)) {
      overlayScene.value?.scrollIntoView({block: 'nearest'});
    }
    switch (firstOverlay) {
      case 'selector': ownerSelect.value?.open(); break;
      case 'submenu': openInitialSubmenu(); break;
      case 'time': {
        timeScene.value?.scrollIntoView({block: 'nearest'});
        const input = timeScene.value?.querySelector<HTMLInputElement>('input[role="combobox"][aria-autocomplete="list"]');
        input?.focus({preventScroll: true});
        input?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true}));
        break;
      }
      case 'table': tableScene.value?.scrollIntoView({block: 'nearest'}); break;
      case 'button-focus': {
        const button = document.getElementById('theme-editor-button-pressed');
        button?.scrollIntoView({block: 'nearest'});
        const focusOptions: FocusOptions & {focusVisible: boolean} = {preventScroll: true, focusVisible: true};
        button?.focus(focusOptions);
        break;
      }
    }
  });
});
onBeforeUnmount(() => cancelAnimationFrame(submenuFrame));
</script>

<template>
  <Theme :theme="theme" :mode="activeMode">
    <LayerProvider>
      <div class="preview-editor">
        <div class="preview-editor__controls">
          <Text weight="semibold">{{ theme.name }}: sample page</Text>
          <SegmentedControl v-if="!onlyMode" label="Color mode" size="sm" :value="mode" @change="changeMode">
            <SegmentedControlItem value="system" label="System" />
            <SegmentedControlItem value="light" label="Light" />
            <SegmentedControlItem value="dark" label="Dark" />
          </SegmentedControl>
          <Text v-else type="supporting" color="secondary">{{ onlyMode === 'light' ? 'Light' : 'Dark' }}</Text>
        </div>

        <AppShell height="auto" :content-padding="4">
          <template #topNav>
            <TopNav label="Main">
              <template #heading><Text weight="bold">Open Items</Text></template>
              <template #startContent>
                <HStack :gap="1">
                  <TopNavItem label="Inbox" href="#" is-selected />
                  <TopNavItem label="Projects" href="#" />
                  <TopNavItem label="Reports" href="#" />
                </HStack>
              </template>
              <template #endContent><Button label="New item" variant="primary" size="sm" /></template>
            </TopNav>
          </template>
          <template #sideNav>
            <SideNav label="Sections">
              <SideNavItem label="My tasks" href="#" is-selected />
              <SideNavItem label="Team" href="#" />
              <SideNavItem label="Archive" href="#" />
            </SideNav>
          </template>
          <VStack :gap="4">
            <VStack :gap="1">
              <Heading :level="1" type="display-2">Plan the week ahead</Heading>
              <Text type="supporting">
                Everything your team is working on, in one place. <Link href="#">See the plan</Link>
              </Text>
            </VStack>
            <Heading :level="2">My tasks</Heading>
            <Banner status="info" title="Weekly sync moved to Thursday" description="The agenda doc is updated."
              :collapsible="false" />
            <TabList v-model:value="tab" aria-label="Tasks by status">
              <Tab value="open" label="Open" />
              <Tab value="done" label="Done" />
              <Tab value="all" label="All" />
            </TabList>
            <HStack :gap="4" align="start" wrap="wrap">
              <Card :width="340" class="preview-editor__card">
                <VStack :gap="3">
                  <HStack :gap="2" align="center" wrap="wrap">
                    <Heading :level="3">New task</Heading>
                    <Badge variant="info" label="Draft" />
                    <Badge variant="neutral" label="Personal" />
                  </HStack>
                  <Text type="body">Shared with your team. <Link href="#">Change who sees it</Link></Text>
                  <TextInput label="Title" v-model:value="title" />
                  <Switch label="Notify my team" v-model:value="notify" />
                  <CheckboxInput label="Add to calendar" v-model:value="calendar" />
                  <ProgressBar label="Progress" :value="60" has-value-label />
                  <HStack :gap="2" wrap="wrap">
                    <Button label="Save" variant="primary" />
                    <Button label="Preview" variant="secondary" />
                    <Button label="Cancel" variant="ghost" />
                    <Button label="Delete" variant="destructive" />
                  </HStack>
                </VStack>
              </Card>
              <Card :width="400" class="preview-editor__card">
                <VStack :gap="3">
                  <Heading :level="3">This week</Heading>
                  <Table :data="rows" id-key="id" :columns="columns" />
                  <HStack :gap="2" align="center" wrap="wrap">
                    <template v-for="sample in badgeSamples" :key="sample.tone">
                      <StatusDot :variant="sample.tone" :label="sample.name" />
                      <Badge :variant="sample.tone" :label="sample.label" />
                    </template>
                  </HStack>
                </VStack>
              </Card>
            </HStack>
          </VStack>
        </AppShell>

        <section ref="overlayScene" aria-label="Overlays" class="preview-editor__overlays">
          <HStack :gap="3" align="center" wrap="wrap">
            <Tooltip content="Filter tasks" :is-default-open="firstOverlay === 'tooltip'">
              <Button label="Tooltip" variant="secondary" />
            </Tooltip>
            <Popover label="Filter tasks" :width="280" :has-auto-focus="false" :is-open="popoverOpen"
              @open-change="popoverOpen = $event">
              <Button label="Filter" variant="secondary" />
              <template #content>
                <VStack :gap="3">
                  <TextInput label="Owner" v-model:value="filterOwner" />
                  <CheckboxInput label="Only open items" v-model:value="onlyOpen" />
                  <HStack :gap="2">
                    <Button label="Apply" variant="primary" @click="popoverOpen = false" />
                    <Button label="Reset" variant="ghost" @click="filterOwner = 'Alex'; onlyOpen = true" />
                  </HStack>
                </VStack>
              </template>
            </Popover>
            <DropdownMenu :button="{label: 'Move'}" :is-menu-open="menuOpen" @open-change="menuOpen = $event">
              <DropdownMenuItem label="Rename" />
              <DropdownMenuSubMenu label="Move to" data-testid="theme-editor-move-to">
                <DropdownMenuItem label="Inbox" />
                <DropdownMenuItem label="Archive" />
                <DropdownMenuItem label="Trash" />
              </DropdownMenuSubMenu>
              <DropdownMenuItem label="Delete" />
            </DropdownMenu>
            <Selector ref="ownerSelect" label="Owner" is-label-hidden :options="ownerOptions" v-model:value="owner" />
          </HStack>
        </section>
        <section aria-label="Additional states" class="preview-editor__states">
          <VStack :gap="4">
            <HStack role="group" aria-label="Button states" :gap="2" wrap="wrap">
              <Button id="theme-editor-button-pressed" label="Follow task" variant="primary"
                :aria-pressed="buttonPressed" @click="buttonPressed = !buttonPressed" />
              <Button label="Delete task" variant="destructive" is-disabled />
            </HStack>
            <div ref="timeScene">
              <DateTimeInput label="Starts" presentation="popover" :time-option-interval="30"
                :value="starts" @update:value="starts = $event as ISODateTimeString | undefined" />
            </div>
            <div ref="tableScene">
              <Table :data="sortedRows" id-key="id" :columns="stateColumns" :plugins="tablePlugins" />
            </div>
            <div><Button label="Navigation" variant="secondary" @click="mobileOpen = true" /></div>
            <MobileNav :is-open="mobileOpen" header="Navigation" @open-change="mobileOpen = $event">
              <SideNavSection title="Main">
                <SideNavItem label="Inbox" href="#" is-selected />
                <SideNavItem label="Projects" href="#" />
                <SideNavItem label="Reports" href="#" />
              </SideNavSection>
            </MobileNav>
          </VStack>
        </section>
      </div>
    </LayerProvider>
  </Theme>
</template>

<style scoped>
.preview-editor {
  min-block-size: 100dvh;
  background: var(--color-background-body);
  color: var(--color-text-primary);
  font-family: var(--font-family-body);
}
.preview-editor__controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--spacing-2);
  padding: var(--spacing-3) var(--spacing-4);
  background: var(--color-background-card);
  border-block-end: var(--border-width) solid var(--color-border);
}
.preview-editor__card { max-inline-size: 100%; }
.preview-editor__overlays, .preview-editor__states { padding: var(--spacing-4); }
.preview-editor__states { max-inline-size: 48rem; }
</style>
