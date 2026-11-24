<script setup lang="ts">
// Ported from Astryx's Button examples. Copyright (c) Meta Platforms, Inc. (MIT).
import {
  SBadge, SButton, SIcon, SStack, SText, useImperativeAlertDialog, useToast,
} from '../../src'

const props = defineProps<{ id: string }>()
const toast = useToast()
const confirm = useImperativeAlertDialog()
const variants = [
  { variant: 'primary', label: 'Primary' },
  { variant: 'secondary', label: 'Secondary' },
  { variant: 'ghost', label: 'Ghost' },
  { variant: 'danger', label: 'Destructive' },
] as const
const sizes = [
  { size: 'sm', label: 'Small' },
  { size: 'md', label: 'Medium' },
  { size: 'lg', label: 'Large' },
] as const
const iconActions = [
  { icon: 'template:add', label: 'New item', variant: 'primary', body: 'a new item would be created here' },
  { icon: 'template:compose', label: 'Edit', variant: 'secondary', body: 'the item would open for editing here' },
  { icon: 'template:download', label: 'Download', variant: 'ghost', body: 'the file would download here' },
  { icon: 'template:delete', label: 'Delete', variant: 'danger', body: 'the item would be deleted here' },
] as const
const trailingBadges = [
  { variant: 'primary', label: 'Messages', tone: 'info', badge: 3, body: 'your messages would open here' },
  { variant: 'secondary', label: 'Notifications', tone: 'warning', badge: 12, body: 'your notifications would open here' },
  { variant: 'ghost', label: 'Updates', tone: 'neutral', badge: 'New', body: 'the updates would open here' },
] as const

function notify(body: string) {
  toast({ body: 'Demo: ' + body })
}
function activate(variant: string, body: string) {
  if (variant !== 'danger') {
    notify(body)
    return
  }
  const deleting = props.id === 'ButtonWithIcon'
  confirm.show({
    title: deleting ? 'Delete this item?' : 'Run the destructive action?',
    description: deleting ? "This demo won't delete anything." : "This demo won't change anything.",
    confirmLabel: deleting ? 'Delete' : 'Continue',
    onConfirm: () => notify(body),
  })
}
</script>

<template>
  <SStack v-if="id === 'ButtonSizeVariants'" gap="var(--sy-space-4)">
    <SStack v-for="item in variants.slice(0, 2)" :key="item.variant" gap="var(--sy-space-1)">
      <SText type="supporting" color="secondary">{{ item.label }}</SText>
      <SStack direction="horizontal" gap="var(--sy-space-3)" align="center" wrap>
        <SButton v-for="{ size, label } in sizes" :key="size" :size="size" :variant="item.variant"
          @click="notify('the ' + label.toLowerCase() + ' button’s action would run here')">{{ label }}</SButton>
      </SStack>
    </SStack>
  </SStack>
  <SStack v-else-if="id === 'ButtonWithEndSlot'" gap="var(--sy-space-4)">
    <SText type="supporting" color="secondary">Trailing badges for counts or status</SText>
    <SStack direction="horizontal" gap="var(--sy-space-3)" align="center" wrap>
      <SButton v-for="item in trailingBadges" :key="item.label" :variant="item.variant" @click="notify(item.body)">
        {{ item.label }}
        <template #end><SBadge :tone="item.tone" :label="item.badge" /></template>
      </SButton>
    </SStack>
  </SStack>
  <SStack v-else-if="id === 'ButtonWithIcon'" gap="var(--sy-space-4)">
    <SText type="supporting" color="secondary">Icons reinforce the action</SText>
    <SStack direction="horizontal" gap="var(--sy-space-3)" align="center" wrap>
      <SButton v-for="item in iconActions" :key="item.label" :variant="item.variant" @click="activate(item.variant, item.body)">
        <template #start><SIcon :name="item.icon" /></template>
        {{ item.label }}
      </SButton>
    </SStack>
  </SStack>
  <SStack v-else gap="var(--sy-space-4)">
    <SText v-if="id === 'ButtonFloating'" type="supporting" color="secondary">
      Floating action buttons — raised above content with <code>elevation="med"</code>
    </SText>
    <SStack v-for="state in (id === 'ButtonVariants' ? ['Default', 'Disabled', 'Loading'] : ['Default'])" :key="state" gap="var(--sy-space-1)">
      <SText v-if="id === 'ButtonVariants'" type="supporting" color="secondary">{{ state }}</SText>
      <SStack direction="horizontal" gap="var(--sy-space-3)" align="center" wrap>
        <SButton v-for="{ variant, label } in variants" :key="variant" :variant="variant"
          :elevation="id === 'ButtonFloating' ? 'med' : 'none'" :disabled="state === 'Disabled'" :loading="state === 'Loading'"
          @click="activate(variant, 'the ' + label.toLowerCase() + ' action would run here')">
          <template v-if="id === 'ButtonFloating'" #start><SIcon name="template:add" /></template>
          {{ label }}
        </SButton>
      </SStack>
    </SStack>
  </SStack>
  <component :is="confirm.element" />
</template>
