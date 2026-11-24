<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  SBadge, SButton, SCard, SIcon, SInfoTip, SMediaTheme, SResizable, SStack, SText,
  SThumbnail, STimestamp, SVisuallyHidden, SToggleButton, SGrid, useImperativeAlertDialog, useToast,
} from '../../../src'

const props = defineProps<{ example: string }>()
const now = ref(Date.UTC(2026, 0, 1) / 1000)
onMounted(() => { now.value = Date.now() / 1000 })
const timestamps = computed(() => props.example === 'TimestampRelativeFormat' ? [5, 120, 3600, 86400, 259200, 7776000] : [300, 7200, 86400])
const attachmentGallery = computed(() => props.example === 'ThumbnailGallery')
const gallery = ref([
  { id: 'night-forest', alt: 'Forest at night under a crescent moon', label: 'forest-night.jpg' },
  { id: 'misty-valley', alt: 'Misty mountain valley', label: 'misty-valley.jpg' },
  { id: 'golden-sunset', alt: 'Golden sunset over mountains', label: 'golden-sunset.jpg' },
  { id: 'snowy-peaks', alt: 'Snowy mountain peaks', label: 'snowy-peaks.jpg' },
])
const selected = ref('')
const tooltipMetric = computed(() => props.example === 'InfoTipMetricDefinitions')
const metrics = [
  { name: 'Active users', value: '48,210', detail: 'People who opened the app at least once in the last 28 days.' },
  { name: 'Retention', value: '62%', detail: 'Share of last month’s active users who returned this month.' },
  { name: 'Median session', value: '6m 40s', detail: 'Half of all sessions this week were shorter than this.' },
]
const fields = [
  { name: 'Owner', value: 'Design Systems', detail: 'Only admins can change the owner.' },
  { name: 'Visibility', value: 'Everyone in the workspace', detail: 'Editors can change this field; viewers cannot.' },
]
const teams = [
  { name: 'Design Systems', members: 8 }, { name: 'Frontend Platform', members: 12 },
  { name: 'Developer Experience', members: 6 }, { name: 'Accessibility', members: 4 },
  { name: 'Performance', members: 7 }, { name: 'Mobile Infrastructure', members: 9 },
]
const columns = ['Backlog', 'In progress', 'Done']
const column = ref(0)
const floating = [
  { label: 'Primary', variant: 'primary' }, { label: 'Secondary', variant: 'secondary' },
  { label: 'Ghost', variant: 'ghost' }, { label: 'Destructive', variant: 'danger' },
] as const
const loadingButtons = [
  { label: 'Copy', icon: 'copy', variant: 'primary' }, { label: 'Search', icon: 'search', variant: 'secondary' },
  { label: 'Close', icon: 'close', variant: 'ghost' },
] as const
const accessibleActions = [{ label: 'Download', icon: 'template:arrow-down-tray' }, { label: 'Share', icon: 'share' }, { label: 'Delete', icon: 'trash' }]
const reactions = [
  { label: 'Star', icon: 'template:star', pressed: 'template:24-solid:star', tone: 'warning' },
  { label: 'Like', icon: 'template:heart', pressed: 'template:24-solid:heart', tone: 'danger' },
  { label: 'Save', icon: 'template:bookmark', pressed: 'template:24-solid:bookmark', tone: 'info' },
  { label: 'Follow', icon: 'template:bell', pressed: 'template:bell', tone: 'accent' },
] as const
const formats = [{ label: 'Bold', icon: 'template:bold' }, { label: 'Italic', icon: 'template:italic' }, { label: 'Underline', icon: 'template:underline' },
  { label: 'Strikethrough', icon: 'template:strikethrough' }, { label: 'Link', icon: 'template:link' }]
const pressed = ref<Record<string, boolean>>({ Bold: true, Underline: true, Save: true })
const loadingId = ref('')
let loadingTimer: ReturnType<typeof setTimeout> | undefined
function startLoading(label: string) {
  clearTimeout(loadingTimer)
  loadingId.value = label
  loadingTimer = setTimeout(() => { loadingId.value = '' }, 1500)
}
onBeforeUnmount(() => clearTimeout(loadingTimer))
const showToast = useToast()
const { show, element: Confirmation } = useImperativeAlertDialog()
function runAction(label: string) {
  const deleting = label === 'Delete'
  if (deleting || label === 'Destructive') {
    show({
      title: deleting ? 'Delete this item?' : 'Run the destructive action?',
      description: deleting ? "This demo won't delete anything." : "This demo won't change anything.",
      confirmLabel: deleting ? 'Delete' : 'Continue',
      onConfirm: () => showToast({ body: deleting ? 'Demo: the item would be deleted here' : 'Demo: the destructive action would run here' }),
    })
    return
  }
  showToast({ body: 'Demo: the ' + label.toLowerCase() + ' action would run here' })
}
</script>

<template>
  <SStack v-if="example.startsWith('Timestamp')" direction="vertical" :gap="example === 'TimestampRelativeFormat' ? 12 : 16">
    <SStack direction="vertical" :gap="4">
      <SText type="supporting">{{ example === 'TimestampRelativeFormat' ? 'Relative timestamps (hover for full date)' : 'Recent — renders as relative' }}</SText>
      <SStack :direction="example === 'TimestampRelativeFormat' ? 'vertical' : 'horizontal'" :gap="example === 'TimestampRelativeFormat' ? 8 : 16" wrap>
        <STimestamp v-for="offset in timestamps" :key="offset" :value="now - offset" :format="example === 'TimestampRelativeFormat' ? 'relative' : 'auto'" color="primary" />
      </SStack>
    </SStack>
    <SStack v-if="example === 'TimestampAutoFormat'" direction="vertical" :gap="4">
      <SText type="supporting">Older than 7 days — renders as date_time</SText>
      <SStack direction="horizontal" :gap="16" wrap>
        <STimestamp value="2025-01-15T09:30:00Z" format="auto" color="primary" />
        <STimestamp value="2024-06-01T14:00:00Z" format="auto" color="primary" />
      </SStack>
    </SStack>
  </SStack>
  <SStack v-else-if="example.startsWith('Thumbnail')" direction="vertical" :gap="attachmentGallery ? 12 : 16">
    <SText type="supporting">{{ attachmentGallery ? 'Click to preview, dismiss to remove' : 'Remove button adapts contrast to image luminance' }}</SText>
    <SStack direction="horizontal" :gap="attachmentGallery ? 8 : 12" align="center" wrap>
      <SThumbnail v-for="item in gallery" :key="item.id" :src="'/astryx-assets/' + item.id + '.png'" :alt="item.alt" :label="item.label"
        :actionable="attachmentGallery" removable show-remove-on="always" @activate="selected = item.label"
        @remove="gallery = gallery.filter(image => image.id !== item.id)" />
      <SText v-if="!attachmentGallery && !gallery.length" type="supporting">All removed.</SText>
    </SStack>
    <SText v-if="attachmentGallery && selected" type="supporting">Selected: {{ selected }}</SText>
  </SStack>
  <SStack v-else-if="example.startsWith('InfoTip')" :direction="tooltipMetric ? 'horizontal' : 'vertical'" :gap="tooltipMetric ? 24 : 16" wrap>
    <SStack v-for="item in tooltipMetric ? metrics : fields" :key="item.name" direction="vertical" :gap="4">
      <SStack direction="horizontal" align="center" :gap="4">
        <SText type="label" :color="tooltipMetric ? 'secondary' : undefined">{{ item.name }}</SText>
        <SInfoTip :text="item.detail" :label="(tooltipMetric ? 'About ' : 'Who can change ') + item.name.toLowerCase()" />
      </SStack>
      <SText :type="tooltipMetric ? 'large' : 'body'" :color="tooltipMetric ? undefined : 'secondary'">{{ item.value }}</SText>
    </SStack>
  </SStack>
  <SCard v-else-if="example === 'GridResponsiveAutoFit'" variant="muted" :padding="0" :height="400" width="100%" :max-width="500">
    <SResizable label="Teams" height="400px" :handle-size="12"
      :panels="[{ id: 'teams', defaultSize: 480, minSize: 100, maxSize: 480, resizeBehavior: 'pixel' }, { id: 'empty', minSize: 0 }]"
      :resize-label="() => 'Resize grid'">
      <template #default="{ panel }">
        <SGrid v-if="panel.id === 'teams'" :min-column-width="180" :gap="16" style="padding: 16px;">
          <SCard v-for="team in teams" :key="team.name">
            <SStack direction="vertical" :gap="4">
              <SText type="label" display="block">{{ team.name }}</SText>
              <SText type="supporting" display="block">{{ team.members }} members</SText>
            </SStack>
          </SCard>
        </SGrid>
      </template>
    </SResizable>
  </SCard>
  <div v-else-if="example === 'MediaThemeShowcase'" class="media-example">
    <SMediaTheme mode="dark">
      <SStack direction="vertical" :gap="12">
        <SStack direction="horizontal" :gap="8" align="center">
          <SIcon name="info" size="md" /><SText type="body" weight="bold">Media overlay</SText><SBadge>Live</SBadge>
        </SStack>
        <SText type="supporting" color="secondary">Text, icons, badges, and button variants inherit legible colors on top of the dark image treatment.</SText>
        <SStack direction="horizontal" :gap="8" wrap>
          <SButton v-for="action in floating.slice(0, 3)" :key="action.label" :variant="action.variant" size="sm" @click="runAction(action.label)">{{ action.label }}</SButton>
        </SStack>
      </SStack>
    </SMediaTheme>
  </div>
  <SStack v-else-if="example === 'IconButtonFloating'" direction="vertical" :gap="16">
    <SText type="supporting">FABs are usually icon-only — raise one with `elevation="high"`</SText>
    <SStack direction="horizontal" :gap="12" align="center">
      <SButton v-for="action in floating" :key="action.label" :label="action.label" :variant="action.variant" icon="plus" icon-only elevation="high" @click="runAction(action.label)" />
    </SStack>
    <Confirmation />
  </SStack>
  <SStack v-else-if="example === 'IconButtonLoadingToggle'" direction="horizontal" :gap="8">
    <SButton v-for="action in loadingButtons" :key="action.label" :label="action.label" :variant="action.variant" :icon="action.icon"
      icon-only :loading="loadingId === action.label" @click="startLoading(action.label)" />
  </SStack>
  <SStack v-else-if="example === 'ToggleButtonColor'" direction="vertical" :gap="16">
    <SStack direction="vertical" :gap="4">
      <SText type="supporting">Toolbar</SText>
      <SStack direction="horizontal" :gap="4">
        <SToggleButton v-for="action in formats" :key="action.label" v-model="pressed[action.label]" :label="action.label" :icon="action.icon" icon-only />
      </SStack>
    </SStack>
    <SStack direction="vertical" :gap="4">
      <SText type="supporting">Reactions</SText>
      <SStack direction="horizontal" :gap="8">
        <SToggleButton v-for="reaction in reactions" :key="reaction.label" v-model="pressed[reaction.label]" :label="reaction.label" :icon="reaction.icon"
          :pressed-icon="reaction.pressed" :pressed-tone="reaction.tone" icon-only />
      </SStack>
    </SStack>
  </SStack>
  <SStack v-else-if="example === 'VisuallyHiddenLiveRegion'" direction="vertical" :gap="16">
    <SText type="supporting">Drag-and-drop and other visual-only changes are silent to screen readers. A live region narrates them.</SText>
    <SStack direction="horizontal" :gap="12" align="center">
      <SButton variant="secondary" @click="column = (column + 1) % columns.length">Move task</SButton>
      <SText type="body">Task is in <SText as="span" weight="bold">{{ columns[column] }}</SText></SText>
    </SStack>
    <SVisuallyHidden as="div" aria-live="polite">Task moved to {{ columns[column] }}</SVisuallyHidden>
  </SStack>
  <SStack v-else direction="vertical" :gap="20" align="center">
    <SStack direction="horizontal" :gap="24" wrap>
      <SCard variant="muted">
        <SStack direction="vertical" :gap="16" align="center">
          <SText type="supporting">What you see</SText>
          <SStack direction="horizontal" :gap="8">
            <SButton v-for="action in accessibleActions" :key="action.label" :label="action.label" :icon="action.icon" variant="ghost" icon-only @click="runAction(action.label)" />
          </SStack>
        </SStack>
      </SCard>
      <SCard variant="muted">
        <SStack direction="vertical" :gap="16">
          <SStack direction="horizontal" :gap="8" align="center"><SIcon name="template:24-solid:speaker-wave" size="sm" /><SText type="supporting">What a screen reader hears</SText></SStack>
          <SStack direction="vertical" :gap="8"><SText v-for="action in accessibleActions" :key="action.label" type="body">{{ action.label }}, button</SText></SStack>
        </SStack>
      </SCard>
    </SStack>
    <SVisuallyHidden as="div" aria-live="polite">Actions available: Download, Share, Delete.</SVisuallyHidden>
    <Confirmation />
  </SStack>
</template>

<style scoped>
.media-example {
  display: flex;
  align-items: flex-end;
  width: min(100%, 360px);
  min-height: 230px;
  padding: var(--sy-astryx-spacing-4);
  border-radius: var(--sy-astryx-radius-container);
  box-shadow: var(--sy-astryx-shadow-med);
  background: linear-gradient(180deg, #0a13170d, #0a1317d1), url('/astryx-assets/light-scene-horizontal-1.png') center/cover;
}
</style>
