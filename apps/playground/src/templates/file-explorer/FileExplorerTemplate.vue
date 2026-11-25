<script setup lang="ts">
import {computed, ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {List, ListItem} from '@syntrofic/core/List';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {Section} from '@syntrofic/core/Section';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {shellIcon} from '../shared/shellIcons';
import {FILESYSTEM, type FileSystemItem} from './data';
import {viewIcons} from './viewIcons';

const path = ref(['applications', 'chrome-apps', 'component-lab']);
const toast = useToast();
const views = [
  {value: 'grid', label: 'Grid', icon: 'GridViewIcon'},
  {value: 'list', label: 'List', icon: 'ListViewIcon'},
  {value: 'column', label: 'Column', icon: 'viewColumns'},
  {value: 'gallery', label: 'Gallery', icon: 'TableIcon'},
];
const actions = [
  {label: 'Group', icon: 'funnel', message: 'grouping options would open here'},
  {label: 'Share', icon: 'ShareIcon', message: 'sharing would start here'},
  {label: 'Tags', icon: 'TagIcon', message: 'tags for the selection would open here'},
  {label: 'More', icon: 'moreHorizontal', message: 'more actions would open here'},
  {label: 'Search', icon: 'search', message: 'search in this folder would open here'},
];

const navigation = computed(() => {
  const columns = [{label: 'Home', items: FILESYSTEM, selectedId: path.value[0]}];
  let folder = 'Home';
  let items = FILESYSTEM;
  let file: FileSystemItem | undefined;
  for (const [index, id] of path.value.entries()) {
    const selected = items.find(item => item.id === id);
    if (!selected) break;
    if (selected.type === 'file') {
      file = selected;
      break;
    }
    folder = selected.name;
    if (!selected.children?.length) break;
    items = selected.children;
    columns.push({label: folder, items, selectedId: path.value[index + 1]});
  }
  return {columns, folder, file};
});

const fileKind = computed(() => {
  const name = navigation.value.file?.name ?? '';
  const dot = name.lastIndexOf('.');
  return `${dot > 0 ? name.slice(dot + 1).toUpperCase() : 'File'} Document`;
});

function toolbarIcon(name: string) {
  return viewIcons[name] ?? (/^[a-z]/.test(name) ? name : shellIcon(name));
}

function select(index: number, id: string) {
  path.value = [...path.value.slice(0, index), id];
}
function demo(message: string, id: string) {
  toast({body: `Demo: ${message}`, uniqueID: id});
}
</script>

<template>
  <Layout height="fill" class="file-explorer">
    <template #header>
      <Toolbar label="File Explorer" size="sm" :dividers="['bottom']">
        <template #start>
          <Button label="Go back" variant="ghost" size="sm" is-icon-only :is-disabled="path.length === 0"
            @click="path = path.slice(0, -1)">
            <template #icon><Icon icon="chevronLeft" size="sm" class="file-explorer__directional" /></template>
          </Button>
          <Button label="Go forward" variant="ghost" size="sm" is-icon-only is-disabled>
            <template #icon><Icon icon="chevronRight" size="sm" class="file-explorer__directional" /></template>
          </Button>
          <Text type="label" :max-lines="1">{{ navigation.folder }}</Text>
        </template>
        <template #center>
          <SegmentedControl label="View mode" value="column" @update:value="view => demo(`the ${view} view would show here`, `view-${view}`)">
            <SegmentedControlItem v-for="view in views" :key="view.value" :value="view.value" :label="view.label" is-label-hidden>
              <template #icon><Icon :icon="toolbarIcon(view.icon)" size="sm" /></template>
            </SegmentedControlItem>
          </SegmentedControl>
        </template>
        <template #end>
          <Button v-for="action in actions" :key="action.label" :label="action.label" variant="ghost" size="sm" is-icon-only
            @click="demo(action.message, action.label.toLowerCase())">
            <template #icon><Icon :icon="toolbarIcon(action.icon)" size="sm" /></template>
          </Button>
        </template>
      </Toolbar>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="0" :is-scrollable="false">
        <VisuallyHidden as="h1">Files</VisuallyHidden>
        <HStack class="file-explorer__columns" height="100%">
          <Section v-for="(column, index) in navigation.columns" :key="column.label" :aria-label="column.label"
            :width="240" height="100%" :padding="2" variant="transparent" class="file-explorer__column"
            :dividers="index < navigation.columns.length - 1 || navigation.file ? ['end'] : undefined">
            <List density="compact" :has-dividers="false">
              <ListItem v-for="item in column.items" :key="item.id" :label="item.name" :is-selected="item.id === column.selectedId"
                @click="select(index, item.id)">
                <template #start>
                  <Icon :icon="shellIcon(item.type === 'folder' ? 'FolderIcon' : 'DocumentIcon')" :color="item.type === 'folder' ? 'accent' : 'secondary'" size="sm" />
                </template>
                <template v-if="item.children?.length" #end><Icon icon="chevronRight" color="secondary" size="xsm" class="file-explorer__directional" /></template>
              </ListItem>
            </List>
          </Section>
          <Section v-if="navigation.file" :aria-label="navigation.file.name" :padding="6" variant="transparent" class="file-explorer__details">
            <VStack :gap="4" h-align="center">
              <Avatar :name="navigation.file.name" :size="96" />
              <VStack :gap="1" h-align="center">
                <Text type="label">{{ navigation.file.name }}</Text>
                <Text type="supporting">{{ fileKind }}</Text>
              </VStack>
              <MetadataList title="Information">
                <MetadataListItem label="Created">March 28, 2026 at 2:15 PM</MetadataListItem>
                <MetadataListItem label="Modified">Yesterday, 10:27 PM</MetadataListItem>
                <MetadataListItem label="Kind">{{ fileKind }}</MetadataListItem>
              </MetadataList>
            </VStack>
          </Section>
        </HStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.file-explorer__columns { overflow: auto; }
.file-explorer__column { flex: 0 0 240px; overflow-y: auto; }
.file-explorer__details { flex: 1 0 320px; overflow-y: auto; }
.file-explorer__directional:dir(rtl) { transform: scaleX(-1); }
</style>
