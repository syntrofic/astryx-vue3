import {
  agentCount, categories, components, features, guideContent, guides, markdown,
  nativeInstallPath, repository, templates, version, webInstallPath,
} from './content.mjs'

const origin = 'https://ui.syntrofic.com'
const vuePath = '/docs/vue/components/'
const nativePath = '/docs/native/components/'
const escape = (text) => markdown.utils.escapeHtml(String(text))
const componentPath = (id) => components.find(item => item.id === id).path
const anchors = (title) => title.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
const icons = {
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  theme: '<path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18m-12 0v11"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 1.6 1.6 0 0 1 1.2-2.7H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9Z"/><path d="M7 11h.01m3-4h.01m4-.1h.01m3 3h.01"/>',
  spark: '<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2Z"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
}
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const mark = '<img src="/mark.svg" alt="" width="34" height="34">'
const brand = `<a class="brand" href="/">${mark}<span>Syntrofic <b>UI</b></span></a>`
const navItems = [
  [vuePath, '组件', (path) => path.includes('/components/')],
  ['/docs/', '文档', (path) => path.startsWith('/docs/') && !path.includes('/components/')],
  ['/themes/', '主题', (path) => path === '/themes/'],
  ['/templates/', '模板', (path) => path === '/templates/'],
  ['/agent/', 'Agent UI', (path) => path === '/agent/'],
]
const navigation = (route) => navItems.map(([path, label, active]) =>
  `<a href="${path}"${active(route) ? ' aria-current="true"' : ''}>${label}</a>`).join('')

function header(route) {
  return `<a class="skip-link" href="#main">跳到正文</a>
  <header class="topbar">
    <div class="wide topbar-row">
      ${brand}
      <nav class="topnav" aria-label="主导航">${navigation(route)}</nav>
      <div class="top-actions">
        <button class="search-button" type="button" data-search-open aria-label="搜索文档">${icon('search')}<span>搜索文档</span><kbd>⌘ K</kbd></button>
        <button class="icon-button" type="button" data-theme-toggle aria-label="切换明暗主题" aria-pressed="false">${icon('theme')}</button>
        <a class="repo-link" href="${repository}" title="GitLab 源码">${icon('code')}<span>GitLab</span></a>
        <details class="mobile-nav"><summary class="icon-button" aria-label="打开主导航">${icon('menu')}</summary><nav aria-label="移动端主导航">${navigation(route)}<a href="${repository}">GitLab</a></nav></details>
      </div>
    </div>
  </header>
  <dialog class="search-dialog" aria-labelledby="search-title">
    <form method="dialog" class="search-form">
      <label id="search-title" class="sr-only" for="site-search">搜索资源</label>
      ${icon('search')}<input id="site-search" type="search" placeholder="搜索组件、文档和模板…" autocomplete="off" autofocus>
      <button class="icon-button" aria-label="关闭搜索">${icon('close')}</button>
    </form>
    <div class="search-results" data-search-results></div>
  </dialog>
  <p class="site-status sr-only" role="status"></p>`
}

function footer() {
  return `<footer class="site-footer">
    <div class="wide footer-row">${brand}<span class="footer-version">v${version} · 开发预览</span>
      <nav aria-label="页脚导航"><a href="/docs/">文档</a><a href="/docs/releases/">更新记录</a><a href="${repository}">GitLab</a></nav>
    </div>
  </footer>`
}

const button = (href, label, secondary = false) => `<a class="pill ${secondary ? 'pill-soft' : 'pill-solid'}" href="${href}">${label}</a>`
const code = (source, language = '') => `<div class="code-block"><div class="code-toolbar"><span>${escape(language || '代码')}</span><button type="button" data-copy>复制</button></div><pre><code>${escape(source.trimEnd())}</code></pre></div>`

function home() {
  const featured = [
    ['W.button', '多种操作层级与加载态', 'sage'],
    ['W.switch', '布尔状态与键盘操作', 'blue'],
    ['W.input', '文本输入、标签与错误提示', 'lilac'],
    ['W.progress-bar', '呈现任务的完成进度', 'stone'],
    ['W.chip', '分类、状态和可移除标签', 'sage'],
    ['W.modal', '保留上下文的确认操作', 'blue'],
  ]
  return `<main id="main">
    <section class="wide hero">
      <div class="hero-copy">
        <div class="hero-stack"><span>Vue 3</span><span>NativeScript-Vue</span></div>
        <h1>构建好用的<br><em>产品界面。</em></h1>
        <p>为 Vue 和 NativeScript-Vue 打造的组件库。用一套设计语言，构建 Web、iOS 和 Android 应用。</p>
        <div class="hero-actions">${button(webInstallPath, '快速开始')}${button(vuePath, '浏览组件', true)}</div>
        <a class="version-link" href="/docs/releases/"><span></span>v${version} 开发预览</a>
      </div>
      <div class="hero-art">
        <div class="hero-demo" data-island="hero">
          <div class="hero-fallback"><span>项目进度</span><strong>76%</strong><small>交付工作台</small></div>
        </div>
      </div>
    </section>
    <section class="wide catalog-strip" aria-label="组件覆盖">
      <a href="${vuePath}"><span class="strip-icon">${icon('layout')}</span><span><strong>Vue 组件</strong><small>${components.filter(entry => !entry.native).length} 个基础与 Pro 组件</small></span></a>
      <a href="${nativePath}"><span class="strip-icon">${icon('phone')}</span><span><strong>Native 组件</strong><small>${components.filter(entry => entry.native).length} 个 iOS 与 Android 组件</small></span></a>
      <a href="/docs/theming/"><span class="strip-icon">${icon('palette')}</span><span><strong>共享设计 Token</strong><small>语义色、明暗主题与动效</small></span></a>
    </section>
    <section class="wide home-section">
      <div class="section-top"><div><h2>组件，直接上手。</h2><p>在页面上试用控件，打开详情查看接入方式。</p></div>${button(vuePath, '全部组件', true)}</div>
      <div class="sample-grid">${featured.map(([id, description, tone]) => {
        const entry = components.find(item => item.id === id)
        return `<article class="sample-card"><div class="sample-stage tone-${tone}" data-island="sample" data-component="${id}"></div>
          <div class="sample-caption"><h3><a href="${entry.path}">${entry.name}</a></h3><p>${description}</p></div></article>`
      }).join('')}</div>
    </section>
    <section class="wide home-section">
      <div class="section-top"><div><h2>从控件到应用。</h2><p>调整主题，试用完整页面，或让结构化数据生成界面。</p></div></div>
      <div class="feature-grid">${features.map(feature => `<a class="feature-card tone-${feature.tone}" href="${feature.path}"><span class="feature-icon">${icon(feature.icon)}</span><h3>${feature.title}</h3><p>${feature.description}</p></a>`).join('')}</div>
    </section>
  </main>`
}

const platformLinks = (native) => `<div class="segmented platform-links">
  <a href="${vuePath}"${native ? '' : ' aria-current="page"'}>${icon('layout')} Vue</a>
  <a href="${nativePath}"${native ? ' aria-current="page"' : ''}>${icon('phone')} Native</a>
</div>`

function docsNav(path, entry) {
  const platform = entry?.native || path === nativePath || path === nativeInstallPath
  const pairs = entry ? components.filter(item => item.native === entry.native && item.category === entry.category) : []
  return `<aside class="docs-nav"><details open><summary>文档导航</summary>
    <nav aria-label="文档导航"><h2>开始使用</h2>
      <a href="/docs/"${path === '/docs/' ? ' aria-current="page"' : ''}>文档总览</a>
      ${guides.map(guide => `<a href="${guide.path}"${path === guide.path ? ' aria-current="page"' : ''}>${guide.title}</a>`).join('')}
      <h2>组件目录</h2>
      <a href="${vuePath}"${path === vuePath ? ' aria-current="page"' : ''}>Vue 组件</a>
      <a href="${nativePath}"${path === nativePath ? ' aria-current="page"' : ''}>Native 组件</a>
      ${entry ? `<h2>${platform ? 'Native' : 'Vue'} · ${categories[entry.category]}</h2>${pairs.map(item => `<a href="${item.path}"${path === item.path ? ' aria-current="page"' : ''}>${escape(item.name)}</a>`).join('')}` : ''}
    </nav>
  </details></aside>`
}

function docsLayout(path, content, titles = [], entry) {
  return `<main id="main" class="wide docs-layout">${docsNav(path, entry)}<article class="docs-content">${content}</article>
    ${titles.length ? `<aside class="page-toc"><nav aria-label="本页目录"><strong>本页目录</strong>${titles.map(title => `<a href="#${anchors(title)}">${escape(title)}</a>`).join('')}</nav></aside>` : ''}
  </main>`
}

function intro(label, title, description, badge = '') {
  return `<header class="page-intro"><p class="breadcrumb">${label}</p>
    <h1>${escape(title)}${badge ? ` <small class="pro-tag">${badge}</small>` : ''}</h1>
    <p class="page-description">${escape(description)}</p>
  </header>`
}

function list(native) {
  const path = native ? nativePath : vuePath
  const entries = components.filter(item => item.native === native)
  const groups = Object.keys(categories).filter(key => entries.some(item => item.category === key))
  const content = intro('<a href="/docs/">文档</a> / 组件目录', native ? 'Native 组件' : 'Vue 组件',
    native ? '查看 NativeScript-Vue 的原生控件与接入方式。' : '浏览基础与 Pro 组件，并在浏览器中试用交互示例。')
  return docsLayout(path, content + platformLinks(native) + `
    <div class="catalog-tools">
      <div class="segmented" aria-label="筛选发行线"><button type="button" data-track="all" aria-pressed="true">全部</button><button type="button" data-track="base" aria-pressed="false">基础</button><button type="button" data-track="pro" aria-pressed="false">Pro</button></div>
      <label class="filter-label">${icon('search')}<span class="sr-only">筛选组件</span><input id="component-filter" type="search" placeholder="筛选组件…" autocomplete="off"></label>
    </div>
    <p class="catalog-count" role="status" data-count>${entries.length} 个组件</p>
    ${groups.map(group => `<section class="catalog-group" data-group><h2 id="${anchors(categories[group])}">${categories[group]}</h2><div class="component-grid">
      ${entries.filter(item => item.category === group).map(item => `<a class="component-card" data-component-card data-track-name="${item.pro ? 'pro' : 'base'}" data-query="${escape([item.name, item.label, item.symbol, item.id, item.criteria].join(' '))}" href="${item.path}">
        <h3>${escape(item.name)}${item.pro ? ' <small class="pro-tag">Pro</small>' : ''}</h3><p>${escape(item.label ?? item.criteria ?? item.symbol ?? '')}</p>
      </a>`).join('')}
    </div></section>`).join('')}
    <p class="notice" data-no-components hidden>没有匹配的组件。</p>`, groups.map(group => categories[group]))
}

const minimalExamples = {
  'W.button': `<script setup lang="ts">
import { SButton } from '@syntrofic/ui'
import '@syntrofic/ui/style.css'
import { ref } from 'vue'

const saved = ref(false)
</script>

<template>
  <SButton @click="saved = true">{{ saved ? '已保存' : '保存修改' }}</SButton>
  <SButton variant="secondary">预览</SButton>
</template>`,
  'W.switch': `<script setup lang="ts">
import { SSwitch } from '@syntrofic/ui'
import { ref } from 'vue'

const enabled = ref(true)
</script>

<template>
  <SSwitch v-model="enabled">邮件通知</SSwitch>
</template>`,
  'W.progress-bar': `<script setup lang="ts">
import { SProgressBar } from '@syntrofic/ui'
</script>

<template>
  <SProgressBar label="发布进度" :value="76" />
</template>`,
  'N.button': `<script setup lang="ts">
import { SNativeButton } from '@syntrofic/ui-native'
import { ref } from 'vue'

const saved = ref(false)
</script>

<template>
  <SNativeButton :label="saved ? '已保存' : '保存'" @tap="saved = true" />
</template>`,
}

function detail(entry) {
  const platform = entry.native ? 'Native' : 'Vue'
  const root = entry.native ? nativePath : vuePath
  const start = entry.native ? nativeInstallPath : webInstallPath
  const pages = components.filter(item => item.native === entry.native)
  const position = pages.indexOf(entry)
  const imported = entry.reference ? `import ${entry.reference.named ? '{ ' + entry.symbol + ' }' : entry.symbol} from '${entry.reference.from}'` : null
  const example = minimalExamples[entry.id]
  const preview = entry.preview ? `<h2 id="实时预览">实时预览</h2>
    <div class="demo-frame"><div class="demo-label"><span class="demo-indicator"></span>交互示例</div><div class="demo-body" data-island="component" data-component="${entry.id}">示例加载中…</div></div>` : ''
  const sections = entry.notes.map((note, index) => `<section><h3 id="note-${index}">${escape(note.heading)}</h3>${note.html}</section>`).join('')
  const prev = pages[position - 1]
  const next = pages[position + 1]
  return docsLayout(entry.path, intro(`<a href="/docs/">文档</a> / <a href="${root}">${platform} 组件</a> / ${categories[entry.category]}`,
    entry.name, entry.label ? `${entry.label} · ${entry.criteria ?? ''}` : entry.criteria ?? entry.symbol ?? '', entry.pro ? 'Pro' : '') +
    `<div class="doc-prose">${preview}<h2 id="接入">接入</h2>
    ${imported ? code(imported, 'TypeScript') : '<p>此条目通过组合组件接入。请参阅下面的使用说明。</p>'}
    <p><a href="${start}">${platform} 安装与配置</a></p>
    ${example ? code(example, 'Vue') : ''}
    ${entry.use || sections ? `<h2 id="使用说明">使用说明</h2>${entry.use ? markdown.render(entry.use) : ''}${sections}` : ''}
    ${entry.native ? `<h2 id="设备预览">设备预览</h2><p>在 Native 示例应用中打开 ${entry.reviewNumber ? `编号 <code>${entry.reviewNumber}</code> 的` : ''} <code>${entry.symbol}</code> 场景。<a href="${nativeInstallPath}#运行示例">运行 iOS 或 Android 示例</a>。</p>` : ''}
    </div>
    <nav class="page-neighbors" aria-label="相邻组件">${prev ? `<a href="${prev.path}"><small>上一个</small>${escape(prev.name)}</a>` : ''}${next ? `<a href="${next.path}"><small>下一个</small>${escape(next.name)}</a>` : ''}</nav>`,
    [...(entry.preview ? ['实时预览'] : []), '接入', ...(entry.use || sections ? ['使用说明'] : []), ...(entry.native ? ['设备预览'] : [])], entry)
}

function guidePage(guide) {
  const source = guideContent.get(guide.path)
  const titles = Array.from(source.matchAll(/^## (.+)$/gm), match => match[1])
  let heading = 0
  const rendered = markdown.render(source).replaceAll('<h2>', () => `<h2 id="${anchors(titles[heading++])}">`)
    .replaceAll(/<pre><code(?: class="language-([^"]+)")?>/g, (_, language) =>
      `<div class="code-block"><div class="code-toolbar"><span>${escape(language || '代码')}</span><button type="button" data-copy>复制</button></div><pre><code>`)
    .replaceAll('</code></pre>', '</code></pre></div>')
  return docsLayout(guide.path, intro('<a href="/docs/">文档</a>', guide.title, guide.summary) + `<div class="doc-prose">${rendered}</div>`, titles)
}

function docsHome() {
  return docsLayout('/docs/', intro('Syntrofic UI', '开发文档', '从安装到主题配置，查找组件并试用交互示例。') +
    `<div class="docs-entry">${[
      ...guides, { path: vuePath, title: 'Vue 组件目录', summary: '浏览 Web 基础与 Pro 组件的交互示例。' },
      { path: nativePath, title: 'Native 组件目录', summary: '浏览 iOS 和 Android 组件的使用说明。' },
    ].map(item => `<a href="${item.path}"><h2>${item.title}</h2><p>${item.summary}</p></a>`).join('')}</div>`)
}

function featurePage(feature, content) {
  return `<main id="main" class="wide feature-page">${intro('<a href="/">Syntrofic UI</a>', feature.title, feature.description)}${content}</main>`
}

const routes = new Map()
function route(path, title, description, body) {
  if (routes.has(path)) throw new Error('Duplicate route ' + path)
  routes.set(path, { title, description, body })
}

route('/', 'Syntrofic UI · Vue 与 Native 组件库', '用一套设计语言构建 Web、iOS 和 Android 应用。', home)
route('/docs/', '开发文档', 'Syntrofic UI 的入门、组件、主题和开发工具。', docsHome)
route(vuePath, 'Vue 组件', 'Syntrofic UI 的 Vue 3 组件目录和交互示例。', () => list(false))
route(nativePath, 'Native 组件', 'Syntrofic UI 的 NativeScript-Vue 原生组件目录。', () => list(true))
for (const entry of components) route(entry.path, entry.name + (entry.native ? ' · Native' : ' · Vue'), entry.criteria ?? entry.symbol ?? entry.name, () => detail(entry))
for (const guide of guides) route(guide.path, guide.title, guide.summary, () => guidePage(guide))
for (const feature of features) {
  const content = feature.path === '/themes/'
    ? '<div class="feature-stage" data-island="theme">主题实验室加载中…</div>'
    : feature.path === '/templates/'
      ? `<div class="feature-grid template-grid">${templates.map(template => `<a class="feature-card tone-${template.tone}" href="/templates/${template.id}/"><span class="feature-icon">${icon(template.native ? 'phone' : 'layout')}</span><span class="template-platform">${template.kind} · ${template.native ? 'iOS / Android' : 'Vue'}</span><h2>${template.name}</h2><p>${template.description}</p></a>`).join('')}</div>`
      : `<div class="feature-stage" data-island="agent">示例加载中…</div><div class="doc-prose feature-prose"><h2>接入 Agent UI</h2>
      <p>组件接收 <code>version: 1</code> 的结构化文档，支持 ${agentCount} 个目录条目。渲染器校验节点后生成界面，宿主应用通过 <code>action</code> 事件处理操作。上方示例使用本地数据。</p>
      ${code(`import { SAgentUI } from '@syntrofic/ui'\n\n<SAgentUI :document="document" @action="onAction" />`, 'Vue')}</div>`
  route(feature.path, feature.title, feature.description, () => featurePage(feature, content))
}
for (const template of templates) {
  const feature = { title: template.name, description: template.description }
  route('/templates/' + template.id + '/', template.name, template.description, () => `<main id="main" class="wide feature-page">
    ${intro('<a href="/templates/">模板</a> / ' + (template.native ? 'Native' : 'Vue'), template.name, template.description)}
    ${template.native
      ? `<div class="notice">在 <a href="${nativeInstallPath}#运行示例">Native 示例应用</a>中选择「${template.name}」体验。</div>`
      : `<div class="feature-stage" data-island="template" data-template="${template.id}">模板加载中…</div>
        <div class="doc-prose feature-prose"><h2>在项目中使用</h2>${code(`import { SWorkspaceTemplate } from '@syntrofic/ui'\n\n<SWorkspaceTemplate kind="${template.id}" />`, 'Vue')}</div>`}
  </main>`)
}

const notFound = {
  title: '页面未找到', description: '此路径没有对应的 Syntrofic UI 页面。',
  body: () => `<main id="main" class="wide feature-page">${intro('Syntrofic UI', '页面未找到', '请从文档或组件目录继续浏览。')}${button('/docs/', '打开文档')}</main>`,
}

function renderPage(template, path) {
  const page = routes.get(path) ?? notFound
  const title = path === '/' ? page.title : page.title + ' | Syntrofic UI'
  return template.replace('<!-- site-head -->', () => `<title>${escape(title)}</title>
    <meta name="description" content="${escape(page.description)}">
    ${routes.has(path) ? `<link rel="canonical" href="${origin + path}">
    <meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(page.description)}"><meta property="og:url" content="${origin + path}">` : '<meta name="robots" content="noindex">'}`)
    .replace('<!-- site-body -->', () => header(path) + page.body() + footer())
}

const searchIndex = JSON.stringify([
  ...guides.map(guide => [guide.title, guide.path, '文档', guide.summary]),
  ...features.map(feature => [feature.title, feature.path, '功能', feature.description]),
  ...templates.map(template => [template.name, '/templates/' + template.id + '/', '模板', template.kind + ' ' + template.description]),
  ...components.map(entry => [entry.name, entry.path, (entry.native ? 'Native' : 'Vue') + (entry.pro ? ' Pro' : ''),
    [entry.label, entry.symbol, entry.id, entry.criteria].filter(Boolean).join(' ')]),
])
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  [...routes.keys()].map(path => `<url><loc>${origin + path}</loc></url>`).join('\n') + '</urlset>\n'

export { renderPage, routes, searchIndex, sitemap }
