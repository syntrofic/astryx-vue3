<script setup lang="ts">
import { computed, defineComponent, h, onBeforeUnmount, ref, watch } from 'vue'
import { renderCode } from '../internal/code-highlight'
import SButton from './SButton.vue'
import SMotionText from './SMotionText.vue'

const props = withDefaults(defineProps<{
  code: string
  language?: string
  label?: string
  copyLabel?: string
  copiedLabel?: string
  failureLabel?: string
  scrollLabel?: string
  copyable?: boolean
  wrap?: boolean
  lineNumbers?: boolean
}>(), {
  copyable: true, copyLabel: 'Copy', copiedLabel: 'Copied', failureLabel: 'Could not copy', scrollLabel: 'Code',
})
defineSlots<{
  label(props: { language: string | undefined }): unknown
  actions(props: { copy: () => Promise<void>; state: 'ready' | 'copied' | 'failed' }): unknown
}>()
const emit = defineEmits<{ copy: [text: string]; copyError: [error: unknown] }>()
const state = ref<'ready' | 'copied' | 'failed'>('ready')
let timer: ReturnType<typeof setTimeout> | undefined
let attempt = 0
const text = computed(() => state.value === 'copied' ? props.copiedLabel : state.value === 'failed' ? props.failureLabel : props.copyLabel)
const highlighted = computed(() => renderCode(props.code, props.language))
const Code = defineComponent({
  setup: () => () => h('code', highlighted.value),
})
const lineCount = computed(() => props.code.split('\n').length)
function reset() {
  attempt++
  clearTimeout(timer)
  state.value = 'ready'
}
watch(() => props.code, reset)
onBeforeUnmount(reset)

function copyLegacy(code: string) {
  const selection = document.getSelection()
  const selected = selection ? Array.from({ length: selection.rangeCount }, (_, index) => selection.getRangeAt(index).cloneRange()) : []
  const focused = document.activeElement
  const field = document.createElement('textarea')
  field.value = code
  field.readOnly = true
  field.style.cssText = 'position:fixed;inset:0 auto auto 0;width:1px;height:1px;opacity:0;pointer-events:none'
  const container = focused?.closest('dialog[open]') ?? document.body
  container.appendChild(field)
  field.select()
  try {
    if (!document.execCommand('copy')) throw new Error('Clipboard is unavailable')
  } finally {
    field.remove()
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true })
    if (selection && selected.length) {
      selection.removeAllRanges()
      for (const range of selected) selection.addRange(range)
    }
  }
}

async function copy() {
  const request = ++attempt
  const source = props.code
  clearTimeout(timer)
  try {
    if (!navigator.clipboard?.writeText) copyLegacy(source)
    else {
      try { await navigator.clipboard.writeText(source) } catch { copyLegacy(source) }
    }
    if (request !== attempt) return
    state.value = 'copied'
    emit('copy', source)
  } catch (error) {
    if (request !== attempt) return
    state.value = 'failed'
    emit('copyError', error)
  }
  timer = setTimeout(() => { state.value = 'ready' }, 1750)
}
</script>

<template>
  <figure class="sy-code-block" :data-wrap="wrap || undefined">
    <figcaption v-if="label || language || copyable || $slots.label || $slots.actions" class="sy-code-block__header">
      <span><slot name="label" :language="language">{{ label ?? language ?? scrollLabel }}</slot></span>
      <slot name="actions" :copy="copy" :state="state">
        <SButton v-if="copyable" size="sm" variant="ghost" :aria-label="text" class="sy-code-block__copy" @click="copy">
          <span class="sy-code-block__copy-text">
            <span aria-hidden="true">{{ copyLabel }}</span><span aria-hidden="true">{{ copiedLabel }}</span><span aria-hidden="true">{{ failureLabel }}</span>
            <SMotionText :value="text" />
          </span>
        </SButton>
      </slot>
      <span class="sy-visually-hidden" role="status">{{ state === 'ready' ? '' : text }}</span>
    </figcaption>
    <div class="sy-code-block__scroll" tabindex="0" role="region" :aria-label="scrollLabel">
      <div v-if="lineNumbers && !wrap" class="sy-code-block__gutter" aria-hidden="true"><span v-for="line in lineCount" :key="line">{{ line }}</span></div>
      <pre><Code /></pre>
    </div>
  </figure>
</template>
