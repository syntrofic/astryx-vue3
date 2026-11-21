<script setup lang="ts">
import { computed, ref } from 'vue'
import SButton from '../src/components/SButton.vue'
import SInput from '../src/components/SInput.vue'
import SProgressBar from '../src/components/SProgressBar.vue'
import SSwitch from '../src/components/SSwitch.vue'
import { copyText } from './clipboard'

const colors = [
  { name: '灰绿', value: '#425849', light: '#a8bda9', hover: '#354b3c', lightHover: '#bed0bd' },
  { name: '雾蓝', value: '#365975', light: '#afc9de', hover: '#294660', lightHover: '#c4d9e8' },
  { name: '灰紫', value: '#624d73', light: '#cdb8df', hover: '#4e3a60', lightHover: '#ddc9ed' },
  { name: '陶土', value: '#775149', light: '#debbb0', hover: '#653e36', lightHover: '#edd0c6' },
]
const accent = ref(colors[0])
const radius = ref(18)
const dark = ref(false)
const enabled = ref(true)
const saved = ref(false)
const copied = ref(false)
const theme = computed(() => dark.value ? 'dark' : 'light')
const tokens = computed(() => ({
  '--sy-accent': dark.value ? accent.value.light : accent.value.value,
  '--sy-accent-hover': dark.value ? accent.value.lightHover : accent.value.hover,
  '--sy-accent-on': dark.value ? '#1d2520' : '#fffdf9',
  '--sy-radius-md': radius.value + 'px',
  '--sy-button-radius': radius.value + 'px',
}))
const css = computed(() => `[data-sy-theme='${theme.value}'] {\n${Object.entries(tokens.value).map(([key, value]) => `  ${key}: ${value};`).join('\n')}\n}`)

async function copy() {
  copied.value = await copyText(css.value)
  if (copied.value) setTimeout(() => { copied.value = false }, 1600)
}
</script>

<template>
  <div class="theme-demo">
    <div class="theme-controls">
      <fieldset>
        <legend>强调色</legend>
        <div class="swatches">
          <button v-for="color in colors" :key="color.value" type="button" :aria-label="color.name" :title="color.name"
            :aria-pressed="accent === color" :style="{ '--swatch': color.value }" @click="accent = color" />
        </div>
      </fieldset>
      <label class="radius-control">圆角 <output>{{ radius }} px</output><input v-model.number="radius" type="range" min="4" max="30"></label>
      <SSwitch v-model="dark">预览深色主题</SSwitch>
    </div>
    <section class="theme-preview" :data-sy-theme="theme" :style="tokens" aria-label="主题预览">
      <h2>项目设置</h2>
      <SInput label="项目名称" placeholder="输入名称" />
      <SSwitch v-model="enabled">发送交付提醒</SSwitch>
      <SProgressBar label="发布进度" :value="76" />
      <SButton @click="saved = !saved">{{ saved ? '已保存' : '保存设置' }}</SButton>
    </section>
    <div class="code-block">
      <div class="code-toolbar"><span>CSS Token</span><button type="button" @click="copy">{{ copied ? '已复制' : '复制 CSS' }}</button></div>
      <pre><code>{{ css }}</code></pre>
    </div>
  </div>
</template>

<style scoped>
.theme-demo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); gap: 1rem; }
.theme-controls, .theme-preview { min-width: 0; display: grid; align-content: start; justify-items: start; gap: 1.05rem; }
.theme-controls { padding: .75rem; }
.theme-controls fieldset { padding: 0; border: 0; margin: 0; }
.swatches { display: flex; gap: .55rem; margin-top: .45rem; flex-wrap: wrap; }
.swatches button { width: 2rem; height: 2rem; border: 2px solid transparent; border-radius: 50%; background: var(--swatch); }
.swatches button[aria-pressed="true"] { outline: 2px solid var(--ink); outline-offset: 2px; }
.radius-control { display: grid; grid-template-columns: 1fr auto; gap: .25rem; }
.radius-control input { grid-column: 1 / -1; accent-color: var(--primary); }
.theme-preview { background: var(--sy-canvas); color: var(--sy-text); padding: 1.2rem; border-radius: var(--sy-radius-md); }
.theme-preview .sy-field, .theme-preview :deep(.sy-measure) { width: 100%; }
.theme-preview h2 { font-size: 1.18rem; }
.theme-demo .code-block { grid-column: 1 / -1; margin: 0; }
@media (max-width: 580px) { .theme-demo { grid-template-columns: minmax(0, 1fr); } }
</style>
