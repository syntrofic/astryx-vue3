<script setup lang="ts">
import { computed, defineAsyncComponent, ref, useTemplateRef } from 'vue'
import { SBadge, SBanner, SButton, SCodeBlock, SFloatingToc, SGrid, SInput, SMarkdown, STable,
  useOutlineFromMarkdown, type TableColumn } from '../src'
import generatedExamples from './astryx/generated.json'
import chatNavExamples from './astryx/chat-nav.json'
import displayExamples from './astryx/display.json'
import inputExamples from './astryx/inputs-data.json'
import overlayExamples from './astryx/overlays.json'
import componentCategories from './astryx/docs-component-catalog.json'

const props = defineProps<{ kind: string }>()
const content = useTemplateRef<HTMLElement>('content')
const dark = ref(false)
const exampleView = ref<Record<number, 'description'|'code'>>({})
const docsNotice = ref('')
const aiPrompt = 'Help me get set up with Product Name in Vue 3. Based on my project, do the following: 1. Install @syntrofic/ui and import its stylesheet once at the app entry point. 2. Use Syntrofic UI components in my Vue single-file components and configure any generated brand theme with data-sy-brand and data-sy-theme. 3. Replace one existing component with a Syntrofic equivalent. After setup, suggest relevant next steps based on my project.'
async function copyPrompt() {
  try { await navigator.clipboard.writeText(aiPrompt); docsNotice.value = 'Prompt copied.' }
  catch { docsNotice.value = 'Clipboard access is unavailable in this browser.' }
}
const buttonUsage = 'Buttons provide visual cues for actions and events. These fundamental components allow users to commit actions and navigate a page flow. Use a Button when a user needs to submit a form, start a new task or action, or trigger a new UI element to appear on the page.'
const buttonPractices = [{ type: 'Do', text: 'Convey clear action hierarchy: Each surface should only have 1 primary button. A majority of buttons should be in default or flat style.' }, { type: 'Do', text: 'Promote clarity: Consider labels alongside icons where appropriate.' }, { type: 'Don’t', text: 'Overuse primary or special buttons: Overusing colored buttons will result in a page with less intentionality, create visual confusion and a lack of page hierarchy.' }]
const buttonExamples = [{ title: 'Semantics', description: 'We have four semantic button types: flat, default, primary, and destructive. Flat buttons limit visual prominence, primary emphasizes a single action, and destructive suits deletion flows.', code: '<SButton variant="ghost">Flat</SButton>\n<SButton variant="secondary">Default</SButton>\n<SButton variant="primary">Primary</SButton>\n<SButton variant="destructive">Destructive</SButton>' }, { title: 'Default button with badge', description: 'Buttons can include a badge to highlight new or updated actions.', code: '<SButton variant="secondary" end-content="New">Button</SButton>' }]
const project = ref('交付工作区')
const source = computed(() => props.kind === 'documentation-design'
  ? `## Usage\n\n${buttonUsage}\n\n### Best practices\n\n- Each surface should only have one primary button.\n- Consider labels alongside icons where appropriate.\n- Avoid overusing colored buttons.\n\n## Examples\n\nExplore common configurations, variations, and states for Button.`
  : '## Prerequisites\n\n- Node.js 18+\n- Vue 3.5 or later\n- A package manager (npm, yarn, or pnpm)\n\n## Install the package\n\nEvery project starts with installing the core package. This gives you access to all components, tokens, and utilities.\n\n## Configure theming\n\nSyntrofic UI ships with a default theme that works out of the box. To customize colors, typography, and spacing, build and import a local theme stylesheet, then set data-sy-brand and data-sy-theme on the relevant app region.\n\n## Next steps\n\nFundamental concepts · Component API reference · Accessibility · CLI tools · Design tokens')
const outline = useOutlineFromMarkdown(source, 'guide-')
const rows = [{ name: 'variant', type: 'primary | secondary | ghost', purpose: '控件视觉强调等级' },
  { name: 'disabled', type: 'boolean', purpose: '在条件未满足时阻止操作' },
  { name: 'loading', type: 'boolean', purpose: '保留控件尺寸并显示进度' }]
const columns: TableColumn<(typeof rows)[number]>[] = [
  { key: 'name', label: '参数', rowHeader: true, value: row => row.name }, { key: 'type', label: '类型', value: row => row.type },
  { key: 'purpose', label: '用途', value: row => row.purpose },
]
const docsQuery = ref('')
const selectedDoc = ref('Button')
const previewModules = import.meta.glob('./astryx/**/*.vue')
const previewManifests = [generatedExamples, chatNavExamples, displayExamples, inputExamples, overlayExamples] as Record<string, string>[]
const filteredCategories = computed(() => componentCategories.map(category => ({ ...category, items: category.items.filter(({ name, description }) => `${name} ${description}`.toLowerCase().includes(docsQuery.value.trim().toLowerCase())) })).filter(category => category.items.length))
const selectedDescription = computed(() => componentCategories.flatMap(category => category.items).find(({ name }) => name === selectedDoc.value)?.description ?? `${selectedDoc.value} provides focused interface functionality. Use it in the context described by its component API.`)
const selectedPractices = computed(() => selectedDoc.value === 'Button' ? buttonPractices : [
  { type: 'Do', text: `Use ${selectedDoc.value} in the appropriate context to provide the functionality described above.` },
  { type: 'Do', text: `Pair ${selectedDoc.value} with related components to create cohesive, accessible interfaces.` },
  { type: 'Don’t', text: `Use ${selectedDoc.value} when a simpler alternative achieves the same goal with less complexity.` },
])
const selectedPreview = computed(() => {
  const key = selectedDoc.value.replace(/[^a-z0-9]/gi, '').toLowerCase()
  const entries = previewManifests.flatMap(Object.entries).filter(([catalogKey]) => catalogKey.split('/')[0].replace(/[^a-z0-9]/gi, '').toLowerCase() === key)
    .sort((a, b) => Number(/showcase/i.test(b[0])) - Number(/showcase/i.test(a[0])))
  const manualFiles: Record<string, string> = { Button: 'ButtonExample', Dialog: 'DialogExample', TextInput: 'TextInputExample', Chat: 'ChatLayout' }
  const file = entries[0]?.[1] ?? manualFiles[selectedDoc.value]
  if (!file) return null
  const path = Object.keys(previewModules).find(candidate => candidate.endsWith(`/${file}.vue`))
  const loader = path ? previewModules[path] : undefined
  return loader ? defineAsyncComponent(loader as () => Promise<{ default: import('vue').Component }>) : null
})
const selectedComponentExamples = computed(() => previewManifests.flatMap(Object.entries).filter(([key]) => key.split('/')[0].replace(/[^a-z0-9]/gi, '').toLowerCase() === selectedDoc.value.replace(/[^a-z0-9]/gi, '').toLowerCase()).slice(0, 4))
const blocks = computed(() => source.value.split(/\n\n(?=## )/))
const sampleCodes = ['npm install @syntrofic/ui', "import '@syntrofic/ui/style.css';", "<script setup lang=\"ts\">\nimport { SButton } from '@syntrofic/ui';\nimport '@syntrofic/ui/style.css';\n\x3c/script>\n\n<template>\n  <SButton variant=\"primary\">Hello Syntrofic</SButton>\n</template>", "<script setup lang=\"ts\">\nimport '@syntrofic/ui/style.css';\n\x3c/script>\n\n<template>\n  <main data-sy-brand=\"studio\" data-sy-theme=\"light\">\n    <slot />\n  </main>\n</template>\n\n<!-- Import the stylesheet generated by `syntrofic theme build`. -->"]
const designCode = '<SButton>Save</SButton>\n<SButton variant="secondary">Cancel</SButton>'
</script>

<template>
  <div v-if="kind === 'documentation'" class="reference-template">
    <section class="docs-hero"><h1>Web overview</h1><p>An open-source UI library to help developers quickly build beautiful, accessible products.</p><SButton variant="primary" href="/docs/quick-start/">Get started</SButton></section>
    <SInput v-model="docsQuery" label="Search components" placeholder="Search components"/>
    <div class="component-doc-layout">
      <nav class="component-doc-picker" aria-label="Components"><section v-for="category in filteredCategories" :key="category.label" class="docs-category"><h2>{{category.label}}</h2><button v-for="{name,description} in category.items" :key="name" class="component-doc-link" :aria-current="selectedDoc===name?'page':undefined" @click="selectedDoc=name"><strong>{{name}}</strong><small>{{description}}</small></button></section></nav>
      <article class="component-doc-detail"><header><h2>{{selectedDoc}}</h2><p>March 30, 2026 · Updated 5:40 p.m. PST</p></header><div class="component-doc-stage"><component v-if="selectedPreview" :is="selectedPreview" :id="`${selectedDoc.toLowerCase()}-doc-preview`"/><div v-else class="component-preview-fallback"><SBadge tone="info">{{selectedDoc}}</SBadge><p>{{selectedDescription}}</p></div></div><section><h3>Usage</h3><p>{{selectedDescription}}</p><h3>Best practices</h3><ul class="practice-list"><li v-for="practice in selectedPractices" :key="practice.text"><SBadge :tone="practice.type==='Do'?'success':'danger'">{{practice.type}}</SBadge><span>{{practice.text}}</span></li></ul></section><section><h3>Examples</h3><p>Explore the source examples and implementation details for {{selectedDoc}}.</p><div class="component-doc-source-list"><article v-for="([catalogKey,componentName]) in selectedComponentExamples" :key="catalogKey"><strong>{{catalogKey.split('/')[1]}}</strong><span>{{componentName}}</span></article></div><SCodeBlock :code="`<S${selectedDoc} />`" language="vue" copy-label="Copy" copied-label="Copied"/></section></article>
    </div>
  </div>
  <div v-else-if="kind==='documentation-design'" class="reference-template reference-template--article design-doc">
    <nav class="component-doc-picker" aria-label="Components"><SInput v-model="docsQuery" label="Search components" placeholder="Search components"/><section v-for="category in filteredCategories" :key="category.label" class="docs-category"><h2>{{category.label}}</h2><button v-for="{name,description} in category.items" :key="name" class="component-doc-link" :aria-current="selectedDoc===name?'page':undefined" @click="selectedDoc=name"><strong>{{name}}</strong><small>{{description}}</small></button></section></nav>
    <div class="design-doc-main"><SFloatingToc :items="outline.map(item=>({...item,level:item.depth}))" label="On this page" trigger-label="On this page" trigger-mode="press" position="inline" :content-root="content"/>
      <article ref="content" class="doc-prose reference-template__article">
        <header><h1>{{selectedDoc}}</h1><p>March 30, 2026 · Updated 5:40 p.m. PST</p></header>
        <div class="component-doc-stage"><component v-if="selectedPreview" :is="selectedPreview" :id="`${selectedDoc.toLowerCase()}-doc-preview`"/><div v-else class="component-preview-fallback"><SBadge tone="info">{{selectedDoc}}</SBadge><p>{{selectedDescription}}</p></div></div>
        <div v-if="selectedDoc==='Button'" class="button-preview"><SButton variant="ghost">Flat</SButton><SButton variant="secondary">Default</SButton><SButton variant="primary">Primary</SButton><SButton variant="destructive">Destructive</SButton></div>
        <section id="guide-usage"><h2>Usage</h2><p>{{selectedDoc==='Button'?buttonUsage:selectedDescription}}</p><h3 id="guide-best-practices">Best practices</h3><ul class="practice-list"><li v-for="practice in selectedPractices" :key="practice.text"><SBadge :tone="practice.type==='Do'?'success':'danger'">{{practice.type}}</SBadge><span>{{practice.text}}</span></li></ul></section>
        <section id="guide-examples"><h2>Examples</h2><p>Explore common configurations, variations, and states for {{selectedDoc}}.</p><article v-for="(example,index) in selectedDoc==='Button'?buttonExamples:[]" :key="example.title" class="example-card"><header><strong>{{example.title}}</strong><div><SButton variant="ghost" size="sm" @click="docsNotice='This example would open in Craft.'">Open in Craft</SButton><SButton variant="ghost" size="sm" @click="docsNotice='This example would be sent to the CLI.'">Send to CLI</SButton><SButton variant="ghost" size="sm" @click="docsNotice='Fullscreen preview opened.'">Fullscreen</SButton></div></header><div class="button-preview"><template v-if="index===0"><SButton variant="ghost">Flat</SButton><SButton variant="secondary">Default</SButton><SButton variant="primary">Primary</SButton><SButton variant="destructive">Destructive</SButton></template><SButton v-else variant="secondary" @click="docsNotice='Button action selected.'">Button <SBadge tone="info">New</SBadge></SButton></div><div class="example-tabs"><SButton size="sm" :variant="(exampleView[index]??'description')==='description'?'secondary':'ghost'" @click="exampleView[index]='description'">Description</SButton><SButton size="sm" :variant="exampleView[index]==='code'?'secondary':'ghost'" @click="exampleView[index]='code'">Code</SButton></div><p v-if="(exampleView[index]??'description')==='description'">{{example.description}}</p><SCodeBlock v-else :code="example.code" language="vue" copy-label="Copy" copied-label="Copied"/></article><div v-if="selectedDoc!=='Button'" class="component-doc-source-list"><article v-for="([catalogKey,componentName]) in selectedComponentExamples" :key="catalogKey"><strong>{{catalogKey.split('/')[1]}}</strong><span>{{componentName}}</span></article><SCodeBlock :code="`<${selectedDoc} />`" language="vue" copy-label="Copy" copied-label="Copied"/></div></section>
        <p v-if="docsNotice" role="status">{{docsNotice}}</p><p class="template-attribution">Source template: Meta Astryx design documentation (MIT). Vue examples adapted for Syntrofic UI.</p>
      </article>
    </div>
  </div>
  <div v-else class="reference-template reference-template--article">
    <SFloatingToc :items="outline.map(item => ({ ...item, level: item.depth }))" label="本页目录" trigger-label="查看目录"
      trigger-mode="press" position="inline" :content-root="content" />
    <article ref="content" class="doc-prose reference-template__article">
      <template v-if="kind==='documentation-technical'">
        <header><h1>Getting started with Product Name</h1><p>Last updated March 30, 2026</p></header>
        <section class="ai-assistance"><div><strong>✦ AI Assistance</strong><SButton size="sm" variant="ghost" @click="copyPrompt">{{docsNotice==='Prompt copied.'?'Copied':'Copy prompt'}}</SButton></div><p>{{aiPrompt}}</p><div><SButton v-for="assistant in ['v0','Claude','ChatGPT','Cursor']" :key="assistant" size="sm" variant="ghost" @click="docsNotice=`Demo: this would open the prompt in ${assistant}.`">Open in {{assistant}}</SButton></div></section>
      </template>
      <template v-for="(block, index) in blocks" :key="block">
        <SMarkdown :source="block" heading-ids heading-prefix="guide-" />
        <template v-if="kind === 'documentation-design'">
          <div v-if="index === 0" class="reference-template__sample" :data-sy-theme="dark ? 'dark' : 'light'">
            <SInput v-model="project" label="项目名称" />
            <SButton @click="dark = !dark">切换配色</SButton>
          </div>
          <STable v-if="index === 1" label="按钮参数" :rows="rows" :columns="columns" :row-key="row => row.name" />
          <SGrid v-if="index === 2" min-column-width="11rem">
            <div class="reference-template__sample"><SBadge tone="success">主要操作明确</SBadge><SButton>保存</SButton><SButton variant="secondary">取消</SButton></div>
            <div class="reference-template__sample"><SBadge tone="warning">主要操作冲突</SBadge><SButton>保存</SButton><SButton>取消</SButton></div>
          </SGrid>
          <SCodeBlock v-if="index === 2" :code="designCode" language="vue" copy-label="复制代码" copied-label="已复制" />
        </template>
        <template v-else-if="kind==='documentation-technical'">
          <SCodeBlock v-if="index===1" :code="sampleCodes[0]" language="bash" copy-label="Copy" copied-label="Copied"/>
          <template v-if="index===1"><h3>Step 2: Import the Syntrofic UI stylesheet</h3><p>Syntrofic UI ships a precompiled stylesheet. Import it once at your Vue app entry point. For custom brand colors, import the stylesheet generated by the Syntrofic theme tools.</p><SCodeBlock :code="sampleCodes[1]" language="js" copy-label="Copy" copied-label="Copied"/><h3>Step 3: Import your first component</h3><SCodeBlock :code="sampleCodes[2]" language="vue" copy-label="Copy" copied-label="Copied"/></template>
          <SCodeBlock v-if="index===2" :code="sampleCodes[3]" language="vue" copy-label="Copy" copied-label="Copied"/>
          <div v-if="index===2" class="next-links"><a href="/docs/theming/">Theming guide</a><a href="/docs/vue/components/">Component API reference</a></div>
          <ul v-if="index===3"><li v-for="step in ['Fundamental concepts — How theming, layout, and composition work','Component API reference — Props, variants, and examples for every component','Accessibility — Built-in a11y features and ARIA patterns','CLI tools — Scaffold projects and manage templates','Design tokens — Colors, spacing, typography, and sizing']" :key="step">{{step}}</li></ul>
        </template>
      </template>
      <SBanner v-if="kind === 'documentation-technical'" title="Continue building" description="Explore the component catalog and theming guide to put the pieces together." :dismissible="false" /><p v-if="kind==='documentation-technical'" class="template-attribution">Source template: Meta Astryx documentation (MIT). Setup instructions adapted for Syntrofic UI and Vue 3.</p>
    </article>
  </div>
</template>

<style scoped>
.template-attribution { color: var(--sy-text-secondary); font-size: .78rem; }
.reference-template, .reference-template__article, .reference-template__sample { display: grid; min-width: 0; gap: var(--sy-space-4); }
.reference-template h3, .docs-category h2 { margin: 0; }
.reference-template .sy-action-card { padding: var(--sy-space-4); }
.reference-template .sy-banner { --sy-banner-bg: var(--surface); }
.reference-template :deep(.sy-banner__icon) { background: var(--sy-info-soft); color: var(--sy-info); }
.reference-template__sample { align-items: start; justify-items: start; padding: var(--sy-space-4); border-radius: var(--sy-radius-md); background: var(--surface); color: var(--sy-text); }
.reference-template__article :deep(.sy-code-block) { --sy-syntax-background: var(--surface); }
.reference-template__article :deep(.sy-code-block__header) { background: var(--soft); }
.reference-template__article > a { justify-self: start; }
.design-doc { grid-template-columns: minmax(12rem,16rem) minmax(0,1fr); align-items: start; }
.design-doc-main { display: grid; grid-template-columns: minmax(0,1fr); gap: var(--sy-space-4); min-width: 0; }
.design-doc .component-doc-picker { position: sticky; top: 1rem; max-height: 75vh; overflow: auto; }
.design-doc .component-doc-link { display: grid; gap: .2rem; width: 100%; }
.design-doc .component-doc-link small { font-size: .75rem; line-height: 1.3; }
.design-doc header p { color: var(--sy-text-secondary); font-size: .85rem; }
.design-doc section { display: grid; gap: var(--sy-space-3); }
.design-doc h1,.design-doc h2,.design-doc h3,.design-doc p { margin-block: 0; }
.button-preview { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--sy-space-3); min-height: 9rem; padding: var(--sy-space-4); border-radius: var(--sy-radius-md); background: var(--soft); }
.practice-list { display: grid; gap: .75rem; margin: 0; padding: 0; list-style: none; }
.practice-list li { display: flex; align-items: start; gap: .75rem; }
.example-card { display: grid; gap: .75rem; padding: var(--sy-space-3); border: 1px solid var(--sy-border); border-radius: var(--sy-radius-md); }
.example-card header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .5rem; }
.example-card header > div,.example-tabs { display: flex; align-items: center; flex-wrap: wrap; gap: .25rem; }
.example-tabs { border-bottom: 1px solid var(--sy-border); }
.ai-assistance { display: grid; gap: .75rem; padding: var(--sy-space-3); border: 1px solid var(--sy-border); border-radius: var(--sy-radius-md); background: var(--surface); }
.ai-assistance > div { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem; }
.ai-assistance > div:first-child { justify-content: space-between; }
.ai-assistance p { margin: 0; color: var(--sy-text-secondary); }
.next-links { display: flex; flex-wrap: wrap; gap: 1rem; }
.docs-hero { display: grid; gap: var(--sy-space-3); padding: clamp(1.5rem,5vw,3.5rem); border-radius: var(--sy-radius-lg); background: var(--soft); }
.docs-hero h1,.docs-hero p { margin: 0; }
.docs-hero h1 { font-size: clamp(2rem,6vw,3.5rem); }
.docs-hero p { max-width: 42rem; font-size: 1.15rem; color: var(--sy-text-secondary); }
.docs-category { display: grid; gap: var(--sy-space-3); }
.component-doc-card { display: grid; align-content: start; gap: .6rem; min-height: 12rem; padding: .75rem; border: 1px solid transparent; border-radius: var(--sy-radius-md); background: transparent; color: inherit; text-align: start; cursor: pointer; }
.component-doc-card:hover,.component-doc-card[aria-pressed="true"] { border-color: var(--sy-border); background: var(--surface); }
.component-doc-card > span:last-child { color: var(--sy-text-secondary); font-size: .9rem; line-height: 1.45; }
.component-preview { width: 100%; height: 5rem; border-radius: var(--sy-radius-md); background: var(--soft); }
.component-doc-layout { display: grid; grid-template-columns: minmax(10rem, 14rem) minmax(0, 1fr); align-items: start; gap: var(--sy-space-6); }
.component-doc-picker { position: sticky; top: 1rem; display: grid; max-height: 70vh; overflow: auto; gap: var(--sy-space-4); }
.component-doc-link { padding: .4rem .6rem; border: 0; border-radius: var(--sy-radius-sm); background: transparent; color: var(--sy-text-secondary); text-align: start; cursor: pointer; }
.component-doc-link[aria-current="page"], .component-doc-link:hover { background: var(--surface); color: var(--sy-text); }
.component-doc-detail { display: grid; gap: var(--sy-space-5); min-width: 0; }
.component-doc-detail h2, .component-doc-detail h3, .component-doc-detail p { margin: 0; }
.component-doc-detail header p { margin-top: .35rem; color: var(--sy-text-secondary); font-size: .85rem; }
.component-doc-detail > section { display: grid; gap: var(--sy-space-3); }
.component-doc-stage { display: grid; min-height: 15rem; place-items: center; padding: var(--sy-space-5); border-radius: var(--sy-radius-md); background: var(--surface); }
.component-preview-fallback { display: grid; justify-items: center; gap: .75rem; text-align: center; }
.component-preview-fallback p { max-width: 34rem; color: var(--sy-text-secondary); }
.component-doc-source-list { display: grid; gap: .5rem; }
.component-doc-source-list article { display: flex; justify-content: space-between; gap: 1rem; padding: .65rem; border: 1px solid var(--sy-border); border-radius: var(--sy-radius-sm); }
@media (max-width: 760px) { .component-doc-layout { grid-template-columns: 1fr; } .component-doc-picker { position: static; max-height: 12rem; } .component-doc-source-list article { flex-direction: column; gap: .2rem; } }
@media (max-width: 760px) { .design-doc { grid-template-columns: minmax(0,1fr); } .design-doc .component-doc-picker { max-height: 16rem; } }
</style>
