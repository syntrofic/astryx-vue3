<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, onBeforeUnmount, onMounted, ref} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CommandPalette} from '@syntrofic/core/CommandPalette';
import {DropdownMenu, DropdownMenuDivider, DropdownMenuItem} from '@syntrofic/core/DropdownMenu';
import {Icon} from '@syntrofic/core/Icon';
import {Kbd} from '@syntrofic/core/Kbd';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {SideNav} from '@syntrofic/core/SideNav';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {TopNav} from '@syntrofic/core/TopNav';
import {TreeList, type TreeListItemData} from '@syntrofic/core/TreeList';
import {createStaticSource} from '@syntrofic/core/Typeahead';
import {CODE_LINES, COMMANDS, EDITOR_TABS, MENUS} from '../shared/shellData';
import {shellIcon} from '../shared/shellIcons';

const explorerWidth = {defaultWidth: 240, minWidth: 180, maxWidth: 400};
const selectedFile = ref('AppShell.tsx');
const host = ref<HTMLElement | null>(null);
const isPaletteOpen = ref(false);
const searchSource = createStaticSource(COMMANDS);
const toast = useToast();

function folder(id: string, children: TreeListItemData[], isExpanded = true): TreeListItemData {
  return {id, label: h(Text, {maxLines: 1}, () => id),
    startContent: h(Icon, {icon: shellIcon('FolderIcon'), size: 'xsm'}), isExpanded, children};
}
function file(id: string): TreeListItemData {
  return {id, label: h(Text, {maxLines: 1}, () => id),
    startContent: h(Icon, {icon: shellIcon('DocumentIcon'), size: 'xsm'}),
    isSelected: selectedFile.value === id, onClick: () => { selectedFile.value = id; }};
}
const files = computed(() => [
  folder('src', [
    folder('components', [file('AppShell.tsx'), file('TopNav.tsx'), file('SideNav.tsx')]),
    folder('hooks', [file('useTheme.ts'), file('useResizable.ts')]),
    file('index.tsx'), file('App.tsx'),
  ]),
  folder('public', [file('favicon.ico'), file('robots.txt')], false),
  file('package.json'), file('tsconfig.json'), file('README.md'),
]);

function openPalette(): void {
  isPaletteOpen.value = true;
}

function handleShortcut(event: KeyboardEvent): void {
  if (host.value?.closest('[inert]') != null) return;
  if (!event.defaultPrevented && !event.isComposing && !event.shiftKey && !event.altKey
      && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openPalette();
  }
}

// Resolve the editor's shortcut before the surrounding site's window handler.
onMounted(() => document.addEventListener('keydown', handleShortcut));
onBeforeUnmount(() => document.removeEventListener('keydown', handleShortcut));

function selectCommand(id: string): void {
  isPaletteOpen.value = false;
  const target = COMMANDS.find(command => command.id === id)?.label;
  if (target && /\.(tsx|ts)$/.test(target)) selectedFile.value = target;
}
</script>

<template>
  <div ref="host" class="shell-nav">
    <AppShell :content-padding="0">
      <template #topNav>
        <TopNav label="Astryx Studio menu bar">
          <template #startContent>
            <DropdownMenu
              v-for="menu in MENUS" :key="menu.label"
              :button="{label: menu.label, variant: 'ghost', size: 'sm'}"
              :has-chevron="false" :menu-width="280">
              <template v-for="(group, index) in menu.groups" :key="index">
                <DropdownMenuDivider v-if="index > 0" />
                <DropdownMenuItem v-for="[label, shortcut] in group" :key="label" :label="label"
                  @click="label === 'Command Palette' && openPalette()">
                  <template v-if="shortcut" #end-content><Kbd :keys="shortcut" /></template>
                </DropdownMenuItem>
              </template>
            </DropdownMenu>
          </template>
          <template #endContent>
            <StackItem size="fill" class="shell-nav__search" @click="openPalette">
              <TextInput label="Search files and commands" is-label-hidden size="sm" width="100%"
                placeholder="Search files and commands…" :value="''"
                :on-key-down="event => { if (event.key === 'Enter') openPalette(); }">
                <template #start-icon><Icon icon="search" size="sm" /></template>
              </TextInput>
            </StackItem>
            <Button label="Run project" tooltip="Run" variant="ghost" is-icon-only
              @click="toast({body: 'Demo: the project would run here', uniqueID: 'run'})">
              <template #icon><Icon :icon="shellIcon('PlayIcon')" size="sm" /></template>
            </Button>
            <StackItem>
              <Button label="Share" variant="secondary"
                @click="toast({body: 'Demo: sharing would start here', uniqueID: 'share'})" />
            </StackItem>
          </template>
        </TopNav>
      </template>
      <template #sideNav>
        <SideNav :resizable="explorerWidth">
          <TreeList :items="files" density="compact" />
        </SideNav>
      </template>
      <Layout height="fill">
        <template #header>
          <LayoutHeader has-divider :padding="6">
            <HStack :gap="2">
              <Card v-for="tab in EDITOR_TABS" :key="tab" variant="muted" :padding="0" :width="132" :height="36" />
            </HStack>
          </LayoutHeader>
        </template>
        <template #content>
          <LayoutContent :padding="6">
            <VStack :gap="2">
              <template v-for="(width, index) in CODE_LINES" :key="index">
                <Card v-if="width === '0%'" variant="muted" :padding="0" :width="1" :height="14" />
                <HStack v-else :gap="3" v-align="center">
                  <Card variant="muted" :padding="0" :width="20" :height="14" />
                  <Card variant="muted" :padding="0" :width="width" :height="14" />
                </HStack>
              </template>
            </VStack>
          </LayoutContent>
        </template>
      </Layout>
    </AppShell>
    <CommandPalette
      v-model:is-open="isPaletteOpen" :search-source="searchSource"
      label="Search files and commands" @value-change="selectCommand" />
  </div>
</template>

<style scoped>
.shell-nav { height: 100%; }
.shell-nav__search { inline-size: min(240px, 30vw); }
</style>
