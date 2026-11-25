<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {Divider} from '@syntrofic/core/Divider';
import {Heading, Text} from '@syntrofic/core/Text';
import {Token} from '@syntrofic/core/Token';
import {Tooltip} from '@syntrofic/core/Tooltip';

defineProps<{componentKey: string}>();
const dialogOpen = ref(false);
const buttonVariants = ['primary', 'secondary', 'ghost'] as const;
const buttonSizes = [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] as const;
const badgeVariants = [
  {label: 'Default'}, {label: 'Info', variant: 'info'}, {label: 'Success', variant: 'success'},
  {label: 'Warning', variant: 'warning'}, {label: 'Error', variant: 'error'},
] as const;
const banners = [
  {status: 'info', title: 'Information', content: 'This is an informational banner message.'},
  {status: 'success', title: 'Success', content: 'Operation completed successfully.'},
  {status: 'warning', title: 'Warning', content: 'Please review before continuing.'},
] as const;
</script>

<template>
  <div v-if="componentKey === 'button'">
    <div class="documentation-preview__heading"><Heading :level="3">Variants</Heading></div>
    <div class="documentation-preview__row documentation-preview__button-variants">
      <Button v-for="variant in buttonVariants" :key="variant" :label="variant.charAt(0).toUpperCase() + variant.slice(1)" :variant="variant" />
    </div>
    <div class="documentation-preview__heading"><Heading :level="3">Sizes</Heading></div>
    <div class="documentation-preview__row documentation-preview__row--center">
      <Button v-for="[size, label] in buttonSizes" :key="size" :label="label" variant="primary" :size="size" />
    </div>
  </div>
  <div v-else-if="componentKey === 'avatar'">
    <div class="documentation-preview__heading"><Heading :level="3">Sizes</Heading></div>
    <div class="documentation-preview__row documentation-preview__row--center documentation-preview__row--avatar">
      <Avatar name="Alice" size="md" />
      <Avatar name="Bob" size="lg" />
      <Avatar name="Charlie" size="xl" />
    </div>
  </div>
  <div v-else-if="componentKey === 'badge'">
    <div class="documentation-preview__heading"><Heading :level="3">Variants</Heading></div>
    <div class="documentation-preview__row">
      <Badge v-for="badge in badgeVariants" :key="badge.label" v-bind="badge" />
    </div>
  </div>
  <div v-else-if="componentKey === 'card'">
    <div class="documentation-preview__heading"><Heading :level="3">Card</Heading></div>
    <div class="documentation-preview__card">
      <Card>
        <div class="documentation-preview__padded">
          <Heading :level="4">Card Title</Heading>
          <div class="documentation-preview__secondary">
            <Text type="body" color="secondary">
              Cards are containers for grouping related content and actions. They provide a flexible surface for displaying information.
            </Text>
          </div>
        </div>
      </Card>
    </div>
  </div>
  <div v-else-if="componentKey === 'banner'">
    <div class="documentation-preview__heading"><Heading :level="3">Status Variants</Heading></div>
    <div class="documentation-preview__column">
      <Banner v-for="banner in banners" :key="banner.status" :status="banner.status" :title="banner.title">
        <Text type="body">{{ banner.content }}</Text>
      </Banner>
    </div>
  </div>
  <div v-else-if="componentKey === 'dialog'">
    <div class="documentation-preview__heading"><Heading :level="3">Dialog</Heading></div>
    <Button label="Open Dialog" variant="primary" @click="dialogOpen = true" />
    <Dialog :is-open="dialogOpen" @open-change="dialogOpen = $event">
      <DialogHeader title="Example Dialog" @open-change="dialogOpen = $event" />
      <div class="documentation-preview__padded">
        <Text type="body">
          This is an example dialog. Dialogs are used to require user action or display important information that needs acknowledgment.
        </Text>
      </div>
    </Dialog>
  </div>
  <div v-else-if="componentKey === 'text'">
    <div class="documentation-preview__heading"><Heading :level="3">Typography Scale</Heading></div>
    <div class="documentation-preview__column">
      <Text type="display-1">Display 1</Text>
      <Text type="display-2">Display 2</Text>
      <Text type="display-3">Display 3</Text>
      <Heading :level="1">Heading 1</Heading>
      <Heading :level="2">Heading 2</Heading>
      <Heading :level="3">Heading 3</Heading>
      <Heading :level="4">Heading 4</Heading>
      <Text type="body">Body text</Text>
      <Text type="supporting">Supporting text</Text>
    </div>
  </div>
  <div v-else-if="componentKey === 'divider'">
    <div class="documentation-preview__heading"><Heading :level="3">Divider</Heading></div>
    <div class="documentation-preview__column documentation-preview__dividers">
      <div>
        <Text type="supporting" color="secondary">Subtle (default)</Text>
        <div class="documentation-preview__secondary"><Divider /></div>
      </div>
      <div>
        <Text type="supporting" color="secondary">Strong</Text>
        <div class="documentation-preview__secondary"><Divider variant="strong" /></div>
      </div>
      <div>
        <Text type="supporting" color="secondary">With label</Text>
        <div class="documentation-preview__secondary"><Divider label="Section" /></div>
      </div>
    </div>
  </div>
  <div v-else-if="componentKey === 'token'">
    <div class="documentation-preview__heading"><Heading :level="3">Tokens</Heading></div>
    <div class="documentation-preview__row documentation-preview__row--token">
      <Token v-for="label in ['Design', 'Engineering', 'Product', 'Research']" :key="label" :label="label" />
    </div>
  </div>
  <div v-else-if="componentKey === 'tooltip'">
    <div class="documentation-preview__heading"><Heading :level="3">Tooltip</Heading></div>
    <div class="documentation-preview__row">
      <Tooltip content="Primary action"><Button label="Hover me" variant="primary" /></Tooltip>
      <Tooltip content="Secondary action"><Button label="Or me" variant="secondary" /></Tooltip>
      <Tooltip content="Ghost action"><Button label="Or me" variant="ghost" /></Tooltip>
    </div>
  </div>
  <Text v-else type="supporting" color="secondary">Preview coming soon</Text>
</template>

<style scoped>
.documentation-preview__heading { margin-block-end: 16px; }
.documentation-preview__row { display: flex; flex-wrap: wrap; gap: 12px; }
.documentation-preview__row--center { align-items: center; }
.documentation-preview__row--avatar { gap: 16px; }
.documentation-preview__row--token { gap: 8px; }
.documentation-preview__button-variants { margin-block-end: 32px; }
.documentation-preview__card { max-width: 400px; }
.documentation-preview__padded { padding: 16px; }
.documentation-preview__secondary { margin-block-start: 8px; }
.documentation-preview__column { display: flex; flex-direction: column; gap: 12px; }
.documentation-preview__dividers { gap: 24px; }
</style>
