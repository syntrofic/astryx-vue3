<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, ref, shallowRef, watch} from 'vue';
import {
  Button, Dialog, DialogHeader, FileInput, HStack, Layout, LayoutContent, LayoutFooter,
  SegmentedControl, SegmentedControlItem, TextInput, VStack,
} from '@syntrofic/core';
import {IMAGE_SAMPLES, type ImagePayload} from './richTextEditorImageStory';

defineProps<{isOpen: boolean}>();
const emit = defineEmits<{close: []; insert: [image: ImagePayload]}>();
type Source = 'sample' | 'url' | 'file';
const source = ref<Source>('sample');
const sampleKey = ref(IMAGE_SAMPLES[0]!.key);
const url = ref('');
const file = shallowRef<File | null>(null);
const fileSource = ref('');
const altText = ref('');
const sample = computed(() => IMAGE_SAMPLES.find(image => image.key === sampleKey.value) ?? IMAGE_SAMPLES[0]!);
const src = computed(() => source.value === 'sample' ? sample.value.src
  : source.value === 'url' ? url.value.trim() : fileSource.value);
const alt = computed(() => altText.value.trim() || (source.value === 'sample' ? sample.value.altText
  : source.value === 'file' ? file.value?.name ?? '' : ''));

watch(file, (entry, _, cleanup) => {
  fileSource.value = '';
  if (!entry?.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    fileSource.value = typeof reader.result === 'string' ? reader.result : '';
  };
  cleanup(() => {
    reader.onload = null;
    if (reader.readyState === FileReader.LOADING) reader.abort();
  });
  reader.readAsDataURL(entry);
});
function changeSource(value: string) {
  if (value === 'sample' || value === 'url' || value === 'file') source.value = value;
}
function changeFile(value: File | File[] | null) {
  file.value = Array.isArray(value) ? value[0] ?? null : value;
}
function reset() {
  source.value = 'sample';
  sampleKey.value = IMAGE_SAMPLES[0]!.key;
  url.value = '';
  altText.value = '';
  file.value = null;
}
function close() {
  emit('close');
  reset();
}
function insert() {
  if (!src.value) return;
  emit('insert', {src: src.value, altText: alt.value});
  reset();
}
</script>

<template>
  <Dialog :is-open="isOpen" :on-open-change="open => {if (!open) close();}" purpose="form" :width="460">
    <Layout>
      <template #header>
        <DialogHeader title="Insert image" subtitle="A sample, a URL, or a file from this machine." :on-open-change="close" />
      </template>
      <template #content>
        <LayoutContent>
          <VStack :gap="3">
            <SegmentedControl size="sm" label="Image source" :value="source" :on-change="changeSource">
              <SegmentedControlItem value="sample" label="Sample" />
              <SegmentedControlItem value="url" label="URL" />
              <SegmentedControlItem value="file" label="File" />
            </SegmentedControl>
            <VStack v-if="source === 'sample'" :gap="2">
              <SegmentedControl size="sm" label="Sample image" layout="fill" :value="sampleKey"
                :on-change="value => sampleKey = value">
                <SegmentedControlItem v-for="image in IMAGE_SAMPLES" :key="image.key" :value="image.key" :label="image.label" />
              </SegmentedControl>
              <img :alt="sample.altText" :src="sample.src" class="image-preview" />
            </VStack>
            <TextInput v-if="source === 'url'" size="sm" label="Image URL"
              description="Any URL the page can load, including a data URL."
              placeholder="https://example.com/photo.jpg" :value="url" :on-change="value => url = value" has-auto-focus />
            <FileInput v-if="source === 'file'" label="Image file"
              description="Read in the browser as a data URL. Nothing is uploaded."
              accept="image/*" mode="dropzone" :value="file" :on-change="changeFile" />
            <TextInput size="sm" label="Alt text" description="What the image says, for people who cannot see it."
              :placeholder="source === 'sample' ? sample.altText : 'Describe the image'"
              :value="altText" :on-change="value => altText = value" />
          </VStack>
        </LayoutContent>
      </template>
      <template #footer>
        <LayoutFooter>
          <HStack :gap="2" h-align="end">
            <Button label="Cancel" @click="close" />
            <Button variant="primary" label="Insert image" :is-disabled="!src" @click="insert" />
          </HStack>
        </LayoutFooter>
      </template>
    </Layout>
  </Dialog>
</template>

<style scoped>
.image-preview {display: block; max-width: 100%; max-height: 8rem; border-radius: var(--radius-container);}
</style>
