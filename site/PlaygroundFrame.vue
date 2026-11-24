<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

export type PlaygroundThemeInput = {
  tokens: Record<string, string>
  overrides: Record<string, Record<string, string>>
}
export type PlaygroundSelection = {
  start: number
  end: number
  name: string
  rect: { x: number; y: number; width: number; height: number }
}

const props = defineProps<{
  source: string
  mode: 'light' | 'dark'
  viewport: 'desktop' | 'tablet' | 'mobile'
  generation: number
  preset: string
  theme?: PlaygroundThemeInput | null
  targeting?: boolean
}>()
const emit = defineEmits<{
  ready: []
  rendered: [version: number]
  error: [payload: { version: number; phase: 'compile' | 'runtime'; message: string }]
  select: [payload: PlaygroundSelection]
  selectionRect: [rect: PlaygroundSelection['rect']]
  selectionLost: []
  escape: []
}>()

const frame = ref<HTMLIFrameElement | null>(null)
const frameKey = ref(0)
const frameSrc = ref('')
const ready = ref(false)
let nonce = ''
let port: MessagePort | undefined
let greeted = false
let sentVersion = 0
let loadedDocument = false
let messageListener: ((event: MessageEvent) => void) | undefined
let bootTimer: ReturnType<typeof setTimeout> | undefined
let compileTimer: ReturnType<typeof setTimeout> | undefined

const sandbox = computed(() => 'allow-scripts')

function newNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return [...bytes].map(value => value.toString(16).padStart(2, '0')).join('')
}

function post(message: Record<string, unknown>) {
  port?.postMessage(message)
}

function clearSelection() {
  post({ type: 'clear-selection' })
}

defineExpose({ clearSelection })

function sendState() {
  if (!ready.value) return
  const theme = props.theme ? {
    tokens: { ...props.theme.tokens },
    overrides: Object.fromEntries(Object.entries(props.theme.overrides).map(([target, values]) => [target, { ...values }])),
  } : null
  post({ type: 'state', mode: props.mode, viewport: props.viewport, preset: props.preset, theme, targeting: Boolean(props.targeting) })
}

function sendSource(delay = 0) {
  if (!ready.value) return
  clearTimeout(compileTimer)
  const version = ++sentVersion
  const deliver = () => post({ type: 'compile', version, source: props.source })
  if (delay) compileTimer = setTimeout(deliver, delay)
  else deliver()
}

function teardown() {
  clearTimeout(bootTimer)
  clearTimeout(compileTimer)
  ready.value = false
  port?.close()
  port = undefined
  if (messageListener) window.removeEventListener('message', messageListener)
  messageListener = undefined
}

function restart() {
  teardown()
  greeted = false
  loadedDocument = false
  nonce = newNonce()
  frameSrc.value = '/playground/frame.html#nonce=' + encodeURIComponent(nonce)
  frameKey.value++
  bootTimer = setTimeout(() => {
    if (!ready.value) emit('error', { version: sentVersion, phase: 'runtime', message: 'The preview frame did not start.' })
  }, 15000)
}

function onFrameLoad() {
  if (loadedDocument) restart()
  else loadedDocument = true
}

function attach() {
  const current = frame.value
  if (!current) return
  messageListener = event => {
    if (current !== frame.value || event.source !== current.contentWindow) return
    const data = event.data as { type?: string; nonce?: string } | null
    if (data?.type !== 'syntrofic-playground-hello' || data.nonce !== nonce || greeted) return
    greeted = true
    const channel = new MessageChannel()
    port = channel.port1
    port.onmessage = message => {
      const payload = message.data as Record<string, unknown>
      if (payload?.type === 'ready') {
        clearTimeout(bootTimer)
        ready.value = true
        emit('ready')
        sendState()
        sendSource()
      } else if (payload?.type === 'rendered' && payload.version === sentVersion) emit('rendered', sentVersion)
      else if (payload?.type === 'error' && payload.version === sentVersion
        && (payload.phase === 'compile' || payload.phase === 'runtime')) {
        emit('error', { version: sentVersion, phase: payload.phase, message: String(payload.message ?? '') })
      } else if (payload?.type === 'select' && typeof payload.start === 'number' && typeof payload.end === 'number'
        && typeof payload.name === 'string' && payload.rect && typeof payload.rect === 'object') {
        emit('select', payload as unknown as PlaygroundSelection)
      } else if (payload?.type === 'selection-rect' && payload.rect && typeof payload.rect === 'object') {
        const rect = payload.rect as Record<string, unknown>
        if (['x', 'y', 'width', 'height'].every(key => typeof rect[key] === 'number' && Number.isFinite(rect[key]))) {
          emit('selectionRect', rect as unknown as PlaygroundSelection['rect'])
        }
      } else if (payload?.type === 'selection-lost') emit('selectionLost')
      else if (payload?.type === 'escape') emit('escape')
    }
    port.start()
    current.contentWindow?.postMessage({ type: 'syntrofic-playground-connect' }, '*', [channel.port2])
  }
  window.addEventListener('message', messageListener)
}

onMounted(() => restart())
watch(frameKey, attach, { flush: 'post' })
watch(() => props.generation, () => restart())
watch(() => props.source, () => sendSource(300))
watch(() => [props.mode, props.viewport, props.preset, props.theme, props.targeting], sendState)
onBeforeUnmount(teardown)
</script>

<template>
  <iframe
    v-if="frameSrc"
    :key="frameKey"
    ref="frame"
    class="playground-frame"
    :src="frameSrc"
    :sandbox="sandbox"
    title="Live component preview"
    referrerpolicy="no-referrer"
    allow="camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'"
    @load="onFrameLoad"
  />
</template>

<style scoped>
.playground-frame { display: block; width: 100%; height: 100%; min-width: 0; min-height: 0; border: 0; background: var(--sy-surface); }
</style>
