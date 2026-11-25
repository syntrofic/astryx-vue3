<script setup lang="ts">
import {Button} from '@syntrofic/core/Button';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {List, ListItem} from '@syntrofic/core/List';
import {Section} from '@syntrofic/core/Section';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {shellIcon} from '../shared/shellIcons';
import type {Block, BlockType} from './data';

const props = defineProps<{blocks: Block[]; selected?: Block; tab: string}>();
const emit = defineEmits<{
  'update:tab': [tab: string];
  add: [type: BlockType];
  select: [id: string];
  move: [id: string, direction: -1 | 1];
  remove: [id: string];
  edit: [key: string, value: string];
}>();
const types: {type: BlockType; label: string; icon: string}[] = [
  {type: 'hero', label: 'Hero', icon: 'DesktopIcon'},
  {type: 'text', label: 'Text', icon: 'DocumentIcon'},
  {type: 'image', label: 'Image', icon: 'UploadIcon'},
  {type: 'button', label: 'Button', icon: 'PlayIcon'},
  {type: 'cards', label: 'Cards', icon: 'ViewColumnsIcon'},
  {type: 'features', label: 'Features', icon: 'SparklesIcon'},
  {type: 'cta', label: 'CTA', icon: 'NotificationIcon'},
];
function blockIcon(name: string) {
  if (name === 'UploadIcon') return 'upload' as const;
  if (name === 'ViewColumnsIcon') return 'viewColumns' as const;
  return shellIcon(name);
}
const choices = (values: string[]) => values.map(value => ({value, label: value.charAt(0).toUpperCase() + value.slice(1)}));
function field(key: string, fallback = '') {
  const value = props.selected?.props[key];
  return typeof value === 'string' ? value : fallback;
}
</script>

<template>
  <VStack :gap="4">
    <TabList layout="fill" :value="tab" @update:value="emit('update:tab', $event)">
      <Tab value="blocks" label="Blocks" /><Tab value="properties" label="Properties" />
    </TabList>
    <Section variant="transparent" :padding="4">
      <VStack v-if="tab === 'blocks'" :gap="3">
        <Heading :level="4" :accessibility-level="2">Add Block</Heading>
        <List density="balanced" :has-dividers="false">
          <ListItem v-for="type in types" :key="type.type" :label="type.label" @click="emit('add', type.type)">
            <template #start><Icon :icon="blockIcon(type.icon)" color="secondary" /></template>
          </ListItem>
        </List>
        <Heading :level="4" :accessibility-level="2">Layers</Heading>
        <List density="balanced" :has-dividers="false">
          <ListItem v-for="(block, index) in blocks" :key="block.id" :label="block.label"
            :is-selected="selected?.id === block.id" @click="emit('select', block.id)">
            <template #start>
              <Icon :icon="blockIcon(types.find(type => type.type === block.type)?.icon ?? 'DocumentIcon')" color="secondary" />
            </template>
            <template #end>
              <HStack :gap="1" v-align="center">
                <Button :label="`Move ${block.label} up`" icon="arrowUp" is-icon-only variant="ghost"
                  size="sm" :is-disabled="index === 0" @click.stop="emit('move', block.id, -1)" />
                <Button :label="`Move ${block.label} down`" icon="chevronDown" is-icon-only variant="ghost"
                  size="sm" :is-disabled="index === blocks.length - 1" @click.stop="emit('move', block.id, 1)" />
                <Button :label="`Delete ${block.label}`" :icon="shellIcon('DeleteIcon')" is-icon-only
                  variant="ghost" size="sm" @click.stop="emit('remove', block.id)" />
              </HStack>
            </template>
          </ListItem>
        </List>
      </VStack>
      <EmptyState v-else-if="!selected" title="No block selected" description="Select a block to edit its properties" is-compact />
      <VStack v-else-if="selected.type === 'button'" :gap="4">
        <TextInput label="Label" :value="field('label')" @update:value="emit('edit', 'label', $event)" />
        <Selector label="Variant" :value="field('variant', 'primary')" :options="choices(['primary', 'secondary', 'ghost'])" @update:value="emit('edit', 'variant', $event ?? 'primary')" />
        <Selector label="Size" :value="field('size', 'md')" :options="[{label:'Small',value:'sm'},{label:'Medium',value:'md'},{label:'Large',value:'lg'}]" @update:value="emit('edit', 'size', $event ?? 'md')" />
      </VStack>
      <VStack v-else-if="['hero', 'text', 'features', 'cta'].includes(selected.type)" :gap="4">
        <TextInput label="Heading" :value="field('heading')" @update:value="emit('edit', 'heading', $event)" />
        <TextArea v-if="selected.type === 'hero'" label="Subheading" :value="field('subheading')" @update:value="emit('edit', 'subheading', $event)" />
        <TextArea v-else label="Description" :value="field('description')" @update:value="emit('edit', 'description', $event)" />
        <TextArea v-if="selected.type === 'text' && !field('heading')" label="Text content"
          :value="field('content')" @update:value="emit('edit', 'content', $event)" />
        <TextInput v-if="selected.type === 'hero' || selected.type === 'text'" label="Button Label" :value="field('buttonLabel')" @update:value="emit('edit', 'buttonLabel', $event)" />
        <Selector v-if="selected.type === 'hero'" label="Alignment" :value="field('alignment', 'center')" :options="choices(['left', 'center', 'right'])" @update:value="emit('edit', 'alignment', $event ?? 'center')" />
      </VStack>
      <EmptyState v-else title="No configurable properties" is-compact />
    </Section>
  </VStack>
</template>
