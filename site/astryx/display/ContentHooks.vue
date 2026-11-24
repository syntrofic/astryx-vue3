<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, defineComponent, h, onBeforeUnmount, ref, useId, useTemplateRef } from 'vue'
import {
  SAspectRatio, SButton, SCard, SIcon, SInternationalizationProvider, SList, SListItem, SMediaTheme, SSegment, SStack,
  SSwitch, SText, useCollator, useIcon, useImageMode, useInputContainer, useInputStatusIcon, useLocale, useStreamingText, useTranslator,
  provideIcons,
} from '../../../src'

const props = defineProps<{ example: string }>()
const language = ref('en')
const people = ['Zoë', 'emma', 'Örjan', 'Ana', 'Émile', 'oscar', 'Åsa']
const sorting = computed(() => props.example === 'useCollatorHookUsage')
const billing = computed(() => props.example === 'useLocaleHookUsage')
const languages = computed(() => [{ value: 'en', label: 'English' },
  sorting.value ? { value: 'sv-SE', label: 'Swedish' } : billing.value ? { value: 'de-DE', label: 'German' } : { value: 'fr', label: 'Français' },
])
const messages = {
  en: { '@myapp.invoices.loadMore': 'Load more', '@myapp.invoices.showing': 'Showing {shown} of {total}' },
  fr: { '@myapp.invoices.loadMore': 'Charger plus', '@myapp.invoices.showing': '{shown} sur {total} affichées' },
}
const PeopleList = defineComponent({
  setup() {
    const collator = useCollator()
    const names = computed(() => [...people].sort(collator.value.compare))
    return () => h(SList, { label: 'People', density: 'compact', dividers: true }, () => names.value.map(label => h(SListItem, { key: label, label })))
  },
})
const BillingSummary = defineComponent({
  setup() {
    const { locale } = useLocale()
    const items = computed(() => [
      ['Issued', new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(2026, 10, 2))],
      ['Amount due', new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'USD' }).format(1234.5)],
    ])
    return () => h(SStack, { direction: 'vertical', gap: 4 }, () => items.value.map(([label, value], index) =>
      h(SStack, { key: label, direction: 'horizontal', justify: 'between' }, () => [
        h(SText, { type: 'body', color: 'secondary' }, () => label),
        h(SText, { type: 'body', weight: index ? 'bold' : undefined }, () => value),
      ])))
  },
})
const InvoiceList = defineComponent({
  setup() {
    const translate = useTranslator()
    const invoices = Array.from({ length: 9 }, (_, index) => 'INV-' + (1001 + index))
    const shown = ref(3)
    return () => h(SStack, { direction: 'vertical', gap: 12 }, () => [
      h(SList, { label: 'Invoices', density: 'compact', dividers: true }, () =>
        invoices.slice(0, shown.value).map(label => h(SListItem, { key: label, label }))),
      h(SStack, { direction: 'horizontal', gap: 8, justify: 'between', align: 'center' }, () => [
        h(SText, { type: 'supporting' }, () => translate('@myapp.invoices.showing', { shown: shown.value, total: invoices.length })),
        h(SButton, { label: translate('@myapp.invoices.loadMore'), disabled: shown.value >= invoices.length, size: 'sm',
          onClick: () => { shown.value = Math.min(invoices.length, shown.value + 3) } }),
      ]),
    ])
  },
})
const beach = ref(false)
const photo = computed(() => beach.value ? '/astryx-assets/light-scene-horizontal-1.png' : '/astryx-assets/moody-scene-horizontal-1.png')
const imageMode = useImageMode(() => props.example === 'useImageModeHookUsage' ? photo.value : undefined,
  { region: { x: 0, y: 0, width: 1, height: .3 }, threshold: .4, fallback: 'dark' })
const query = ref('')
const field = useTemplateRef<HTMLDivElement>('field')
const input = useTemplateRef<HTMLInputElement>('input')
const inputBehavior = useInputContainer({ containerRef: field, inputRef: input })
const coupon = ref('SAVE10')
const statusVariant = ref<'attached' | 'detached' | 'tooltip'>('attached')
const placements = [{ value: 'attached', label: 'Attached' }, { value: 'detached', label: 'Detached' }, { value: 'tooltip', label: 'Tooltip' }]
const couponStatus = computed(() => !coupon.value ? undefined : coupon.value.toUpperCase() === 'SAVE20'
  ? { type: 'success' as const, message: 'Code applied: 20% off.' } : { type: 'error' as const, message: 'This code is not valid.' })
const messageId = useId()
const statusIcon = useInputStatusIcon(() => ({ status: couponStatus.value, statusVariant: statusVariant.value }))
const StatusIcon = defineComponent(() => () => statusIcon.statusIcon.value)
const description = computed(() => statusVariant.value === 'tooltip' ? statusIcon.describedBy.value : couponStatus.value ? messageId : undefined)

const chunks = ['Astryx hooks keep behavior reusable ', 'while components keep visuals consistent. ',
  'Streaming text arrives in bursts; ', 'the hook smooths it into a steady reveal.']
const response = ref('')
const streaming = ref(false)
const shown = useStreamingText(response, streaming, { speed: 'fast' })
let streamTimer: ReturnType<typeof setTimeout> | undefined
function regenerate() {
  clearTimeout(streamTimer)
  response.value = ''
  streaming.value = true
  let index = 0
  function append() {
    response.value += chunks[index++]
    if (index === chunks.length) streaming.value = false
    else streamTimer = setTimeout(append, 350)
  }
  streamTimer = setTimeout(append, 350)
}
onBeforeUnmount(() => clearTimeout(streamTimer))
const StatusRow = defineComponent({
  setup() {
    const statuses = [
      { icon: useIcon('success'), label: 'Passed', name: 'success' },
      { icon: useIcon('warning'), label: 'Flaky', name: 'warning' },
      { icon: useIcon('error'), label: 'Failed', name: 'error' },
    ]
    return () => h(SStack, { direction: 'horizontal', gap: 16, wrap: true }, () => statuses.map(status =>
      h(SStack, { key: status.name, direction: 'horizontal', gap: 4, align: 'center' }, () => [
        status.icon.component.value ? h(status.icon.component.value) : h(SIcon, { name: status.name }),
        h(SText, { type: 'body' }, () => status.label),
      ])))
  },
})
const CustomIcons = defineComponent({
  setup(_, { slots }) {
    const createIcon = (name: string) => ({
      component: defineComponent(() => () => h(SIcon, { name: 'template:24-solid:' + name, size: '1em' })),
    })
    provideIcons({ success: createIcon('check-badge'), warning: createIcon('exclamation-triangle'), error: createIcon('no-symbol') })
    return () => slots.default?.()
  },
})
</script>

<template>
  <SInternationalizationProvider v-if="sorting || billing || example === 'useTranslatorHookUsage'" :locale="language" :messages="messages">
    <SCard :width="sorting || billing ? 320 : 360" max-width="100%" :padding="16">
      <SStack direction="vertical" :gap="12">
        <SSegment :model-value="language" :items="languages" :label="sorting ? 'Sort order' : 'Language'" size="sm"
          @update:model-value="language = $event ?? 'en'" />
        <PeopleList v-if="sorting" />
        <BillingSummary v-else-if="billing" />
        <InvoiceList v-else />
      </SStack>
    </SCard>
  </SInternationalizationProvider>
  <SStack v-else-if="example === 'useImageModeHookUsage'" direction="vertical" :gap="12">
    <SAspectRatio class="image-caption-example" :ratio="3 / 2">
      <img :src="photo" :alt="beach ? 'A beach under a pale sky' : 'Snowy peaks at night'" />
      <div class="image-caption">
        <SMediaTheme :mode="imageMode ?? 'off'">
          <SStack direction="vertical" :gap="4">
            <SText type="body" weight="bold">{{ beach ? 'Afternoon at the beach' : 'Night in the mountains' }}</SText>
            <SText type="supporting">Sky behind the caption: {{ imageMode }}</SText>
          </SStack>
        </SMediaTheme>
      </div>
    </SAspectRatio>
    <SSwitch v-model="beach" label="Beach photo" />
  </SStack>
  <div v-else-if="example === 'useInputContainerHookUsage'" ref="field" class="custom-field" v-bind="inputBehavior">
    <SIcon name="search" color="secondary" />
    <input ref="input" v-model="query" type="text" aria-label="Search" placeholder="Search" />
    <SButton v-if="query" label="Clear search" icon="close" icon-only variant="ghost" size="sm" @click="query = ''; input?.focus()" />
  </div>
  <SCard v-else-if="example === 'useInputStatusIconHookUsage'" :width="360" max-width="100%" :padding="16">
    <SStack direction="vertical" :gap="12">
      <SSegment :model-value="statusVariant" :items="placements" label="Status variant" size="sm"
        @update:model-value="statusVariant = $event === 'detached' || $event === 'tooltip' ? $event : 'attached'" />
      <div>
        <div class="custom-field" :data-status="couponStatus?.type">
          <input v-model="coupon" aria-label="Coupon code" placeholder="Enter a coupon code"
            :aria-invalid="couponStatus?.type === 'error' || undefined" :aria-describedby="description" />
          <StatusIcon />
        </div>
        <SText v-if="couponStatus && statusVariant !== 'tooltip'" :id="messageId" type="supporting" display="block" class="coupon-state" :data-status="couponStatus.type">
          {{ couponStatus.message }}
        </SText>
      </div>
      <SText type="supporting">Type SAVE20 to see the success status.</SText>
    </SStack>
  </SCard>
  <SCard v-else-if="example === 'useStreamingTextHookUsage'" :width="420" max-width="100%" :padding="16">
    <SStack direction="vertical" :gap="12" align="start">
      <SText type="body" weight="bold">Assistant response</SText>
      <SText v-if="shown" type="body">{{ shown }}</SText>
      <SButton variant="secondary" size="sm" @click="regenerate">{{ streaming ? 'Streaming…' : 'Regenerate' }}</SButton>
    </SStack>
  </SCard>
  <SStack v-else direction="vertical" :gap="16">
    <SStack direction="vertical" :gap="8">
      <SText type="supporting">Current theme</SText><StatusRow />
    </SStack>
    <CustomIcons>
      <SStack direction="vertical" :gap="8">
        <SText type="supporting">Theme with its own status icons</SText><StatusRow />
      </SStack>
    </CustomIcons>
  </SStack>
</template>

<style scoped>
.image-caption-example { width: min(360px, 100%); overflow: hidden; border-radius: var(--sy-astryx-radius-container); }
.image-caption-example img { width: 100%; height: 100%; object-fit: cover; display: block; }
.image-caption { position: absolute; inset: 0 0 auto; padding: 16px; }
.custom-field {
  display: flex;
  align-items: center;
  gap: 8px;
  width: min(320px, 100%);
  min-height: 40px;
  padding-inline: 12px;
  border: 1px solid var(--sy-astryx-color-border-emphasized);
  border-radius: var(--sy-astryx-radius-element);
  cursor: text;
}
.custom-field:focus-within { outline: 2px solid var(--sy-accent); outline-offset: -1px; }
.custom-field input {
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: inherit;
  font: inherit;
}
[data-status='success'] { --coupon-status: var(--sy-astryx-color-success); }
[data-status='error'] { --coupon-status: var(--sy-astryx-color-error); }
.custom-field[data-status] { border-color: var(--coupon-status, var(--sy-border)); }
.coupon-state { padding: 4px 8px; color: var(--coupon-status, var(--sy-text)); }
</style>
