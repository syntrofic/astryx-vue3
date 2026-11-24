import {
  astryx, astryxExamples, categories as chineseCategories, components as packageComponents, features as chineseFeatures, guideContent, guides as chineseGuides, markdown,
  nativeInstallPath, repository, templates as chineseTemplates, webInstallPath,
} from './content.mjs'
import { icon, iconEntries, iconEntryMarkup, iconFamilies } from './icons.mjs'
import { englishCopy, englishFeatures, englishGuides, englishPosts } from './english.mjs'
import { astryxBlocks, exampleSlug } from './astryx-blocks.mjs'
import { communityPage } from './community.mjs'
import { blogIndex as blogIndexMarkup, blogArticle, blogCard } from './blog.mjs'
import { readFileSync } from 'node:fs'
import { foundationTopics, foundationPageMarkup } from './foundation-docs.mjs'
import { changelogPageMarkup, changelogPackages } from './changelog.mjs'

const origin = 'https://ui.syntrofic.com'
const siteName = 'Syntrofic UI'
const shareImage = '/astryx-assets/hero/neutral-backpack.webp'
const vuePath = '/docs/vue/components/'
const nativePath = '/docs/native/components/'
const gettingStartedPath = '/docs/getting-started/'
const sourceSlug = name => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase()
const upstreamComponentGroups = ['core', 'native', 'charts', 'chart-mark', 'richtext', 'vega', 'lab', 'motion', 'utility']
const upstreamComponentIds = new Set([...Object.values(astryxExamples.verified),
  ...upstreamComponentGroups.flatMap(group => astryx.groups[group].map(entry => entry[4]).filter(Boolean))])
const nativeCategories = { AvatarStatusDot: 'Feedback', Heading: 'Typography', HStack: 'Layout', ListItem: 'Collections', VStack: 'Layout' }
const catalogComponents = [
  ...packageComponents.filter(entry => upstreamComponentIds.has(entry.id)),
  ...astryx.groups.native.filter(([, , , , id]) => !id).map(([name, upstreamSource, , symbol]) => ({
    id: 'N.' + sourceSlug(name), name, native: true, symbol, upstreamSource,
    category: nativeCategories[name], path: nativePath + sourceSlug(name) + '/',
    reference: { from: '@syntrofic/ui-native', named: true },
  })),
]
const escape = (text) => markdown.utils.escapeHtml(String(text))
const islandPlaceholder = (text, shape = 'control') => `<div class="island-placeholder" data-island-placeholder="${shape}">
  <span class="sr-only" role="status">${escape(text)}</span>
  <div class="island-skeleton" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
</div><noscript><p class="island-static-note">互动预览需要 JavaScript。</p></noscript>`
const chinesePosts = JSON.parse(readFileSync(new URL('../catalog/blog.json', import.meta.url), 'utf8'))
const upstreamBlogPosts = JSON.parse(readFileSync(new URL('./blog-astryx.json', import.meta.url), 'utf8'))
const postPath = id => '/blog/' + id + '/'
const astryxDoc = JSON.parse(readFileSync(new URL('./astryx-doc-metadata.json', import.meta.url), 'utf8'))
const propertyCatalog = JSON.parse(readFileSync(new URL('./astryx-property-metadata.json', import.meta.url), 'utf8'))
const marks = JSON.parse(readFileSync(new URL('./astryx-marks.json', import.meta.url), 'utf8'))
const previewThemeAttrs = 'data-site-preview-theme data-sy-theme="system" data-sy-brand="neutral"'
const componentExports = { 'W.select': 'SMultiSelector', 'W.tabs': 'STab' }
const components = [
  ...catalogComponents.map(item => componentExports[item.id] ? { ...item, symbol: componentExports[item.id] } : item),
  ...['IconButton', 'Selector', 'TabList'].map(name => {
    const doc = propertyCatalog.byName[name]
    return {
      id: doc.id, name: doc.name, symbol: doc.symbol, category: doc.category,
      sourceDoc: doc, upstreamSource: doc.source, path: vuePath + sourceSlug(name) + '/',
      reference: { from: '@syntrofic/ui', named: true },
    }
  }),
]
const vueComponents = components.filter(item => !item.native).map(item => ({
  ...item, displayName: (astryxDoc.components[item.id] ?? item.sourceDoc)?.displayName ?? item.name,
  family: propertyCatalog.byName[(astryxDoc.components[item.id] ?? item.sourceDoc)?.name]?.family ?? null,
})).sort((a, b) => a.displayName.localeCompare(b.displayName, 'en'))
const galleryCategories = {
  Action: '操作', Chat: '对话', Container: '容器', Content: '内容', 'Data Visualization': '数据可视化',
  'Feedback & Status': '反馈与状态', 'Form Controls': '表单控件', Layout: '布局', Navigation: '导航',
  Overlay: '浮层', 'Table & List': '表格与列表', Utility: '工具',
}
function sourceMark(name) {
  const { viewBox, paths, nodes, evenodd = [] } = marks[name]
  if (nodes) {
    const content = nodes.map(([tag, attrs]) => `<${tag}${Object.entries(attrs).map(([key, value]) => ` ${key}="${value}"`).join('')}/>`).join('')
    return `<svg viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${content}</svg>`
  }
  return `<svg viewBox="${viewBox}" fill="currentColor" aria-hidden="true" focusable="false">${paths.map((path, index) => `<path${evenodd.includes(index) ? ' fill-rule="evenodd" clip-rule="evenodd"' : ''} d="${path}"/>`).join('')}</svg>`
}
const englishUsage = {
  'W.button': 'Use `variant` to express action priority. Use `click-action` for asynchronous work and `action-error` to handle a failed operation.',
  'W.checkbox': 'Bind a Boolean with `v-model`. Use `indeterminate` for a partial group selection. Provide a label, including when the checkbox sits inside a table.',
  'W.input': 'Bind the input value with `v-model` and provide a label. Use `clearable` to let the user clear a value without losing focus.',
  'W.switch': 'Bind a Boolean setting with `v-model`. A pending `change-action` preserves the current focus.',
  'W.select': 'Provide `options` with labels and values. Use `v-model` for a single value or `multiple` for an array.',
  'W.table': 'Set `row-key` to a stable identifier. Use `selection-mode="multiple"` and `v-model:selected` for row selection. Use `sort-mode="manual"` when sorting on the server.',
  'W.modal': 'Bind `v-model:open` and provide a title. Put confirmation and cancellation controls in the footer slot.',
  'W.tabs': 'Give every tab a stable value. The tab bar stays in place as panels of different heights transition.',
}

function localizedMetadata(items, names, key) {
  return items.map(item => {
    const [title, summary] = names[item[key]]
    return { ...item, title, description: summary, summary }
  })
}

function localizedTemplate(item) {
  const { title, description } = astryxDoc.templates[item.id]
  return { ...item, name: title, description, kind: 'Astryx template' }
}

function createSite(english) {
  const categories = english ? Object.fromEntries(Object.keys(chineseCategories).map(name => [name, name])) : chineseCategories
  const guides = english ? localizedMetadata(chineseGuides, englishGuides, 'file') : chineseGuides
  const features = english ? localizedMetadata(chineseFeatures, englishFeatures, 'path') : chineseFeatures
  const templates = english ? chineseTemplates.map(localizedTemplate) : chineseTemplates
  const releasePosts = english ? chinesePosts.map(post => ({ ...post, ...englishPosts[post.id] })) : chinesePosts
  const posts = [...releasePosts, ...upstreamBlogPosts].sort((a, b) => b.date.localeCompare(a.date))
  const blogIndexJson = JSON.stringify(posts, null, 2) + '\n'
  const blogOrigin = origin + (english ? '/en' : '')
  const blogName = english ? `${siteName} releases` : `${siteName} 更新记录`
  const blogFeedDescription = english ? 'Component, theme, and developer tooling updates.' : 'Syntrofic UI 的组件、主题与开发工具更新。'
  const blogFeed = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>' +
    `<title>${blogName}</title><link>${blogOrigin}/blog/</link><description>${blogFeedDescription}</description><language>${english ? 'en' : 'zh-CN'}</language>` +
    posts.map(post => {
      const url = blogOrigin + postPath(post.id)
      return `<item><title>${escape(post.title)}</title><link>${url}</link><guid>${url}</guid>` +
        `<pubDate>${new Date(post.date).toUTCString()}</pubDate><description>${escape(post.description)}</description></item>`
    }).join('') + '</channel></rss>\n'
  const anchors = (title) => title.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
  const brand = `<a class="brand" href="/" aria-label="Syntrofic UI">${sourceMark('AstryxIcon')}</a>`
  const navItems = [
    [gettingStartedPath, english ? 'Docs' : '文档', (path) => path === '/changelog/' || path.startsWith('/changelog/') || path.startsWith('/docs/') && !path.includes('/components/')],
    [vuePath, english ? 'Components' : '组件', (path) => path.includes('/components/')],
    ['/templates/', english ? 'Templates' : '模板', (path) => path.startsWith('/templates/')],
    ['/themes/', english ? 'Themes' : '主题', (path) => path.startsWith('/themes/')],
    ['/playground/', 'Playground', (path) => path === '/playground/'],
  ]
  const navigation = route => navItems.map(([path, label, active]) => {
    const current = active(route)
    return `<a href="${path}"${current ? ` aria-current="${path === route ? 'page' : 'true'}"` : ''}>${label}</a>`
  }).join('')

  function header(route) {
    const lightLabel = english ? 'Switch to light mode' : '切换为浅色主题'
    const darkLabel = english ? 'Switch to dark mode' : '切换为深色主题'
    return `<a class="skip-link" href="#main">跳到正文</a>
    <header class="topbar"${route === '/' ? ' data-landing-header' : ''}>
      <div class="wide topbar-row">
        ${brand}
        <nav class="topnav" aria-label="${english ? 'Primary navigation' : '主导航'}">${navigation(route)}</nav>
        <div class="top-actions">
          <button class="search-button icon-button" type="button" data-search-open aria-label="搜索官网" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K">${sourceMark('Lucide:search')}</button>
          <button class="icon-button" type="button" data-theme-toggle data-light-label="${lightLabel}" data-dark-label="${darkLabel}" aria-label="${darkLabel}"><span>${sourceMark('Lucide:moon')}${sourceMark('Lucide:sun')}</span></button>
          <a class="community-link icon-button" href="/community/" aria-label="${english ? 'Community' : '社区'}">${sourceMark('Lucide:heart-handshake')}</a>
          <a class="repo-link icon-button" href="${repository}" aria-label="GitHub" title="GitHub">${sourceMark('HeaderGitHubIcon')}</a>
          <a class="get-started" href="${gettingStartedPath}">${english ? 'Get started' : '开始使用'}</a>
          <button class="mobile-nav-toggle icon-button" type="button" data-mobile-nav-open aria-label="${english ? 'Open navigation' : '打开导航'}" aria-haspopup="dialog" aria-expanded="false" aria-controls="site-mobile-navigation">${icon('menu')}</button>
        </div>
      </div>
    </header>
    <dialog id="site-mobile-navigation" class="mobile-nav" aria-label="${english ? 'Navigation' : '网站导航'}">
      <div class="mobile-nav-drawer">
        <div class="mobile-nav-heading">${brand}<form method="dialog"><button class="icon-button" aria-label="${english ? 'Close navigation' : '关闭导航'}">${icon('close')}</button></form></div>
        <div class="mobile-nav-content"><nav class="topnav mobile-primary-nav" aria-label="${english ? 'Primary navigation' : '主导航'}">${navigation(route)}</nav><div data-mobile-nav-sidebar></div></div>
      </div>
    </dialog>
    <dialog class="search-dialog" aria-labelledby="search-title">
      <form method="dialog" class="search-form">
        <label id="search-title" class="sr-only" for="site-search">${english ? 'Search docs, components, and templates' : '搜索文档、组件和模板'}</label>
        ${sourceMark('Lucide:search')}<input id="site-search" type="search" placeholder="${english ? 'Search docs, components, and templates' : '搜索文档、组件和模板'}" autocomplete="off" autofocus>
      </form>
      <div class="search-scroll"><div class="search-results" data-search-results></div></div>
      <div class="search-hints">
        <span><kbd>↑</kbd><kbd>↓</kbd> ${english ? 'Navigate' : '导航'}</span>
        <span><kbd>↵</kbd> ${english ? 'Select' : '选择'}</span>
        <span><kbd>Esc</kbd> ${english ? 'Close' : '关闭'}</span>
      </div>
      <template data-search-glyph="docs">${icon('form')}</template>
      <template data-search-glyph="component">${icon('cube')}</template>
      <template data-search-glyph="template">${icon('table')}</template>
      <template data-search-glyph="theme">${icon('palette')}</template>
    </dialog>
    <p class="sr-only" data-site-navigation-status role="status"></p>
    <p class="site-status sr-only" role="status"></p>`
  }

  function footer(route) {
    const language = english ? 'zh-CN' : 'en'
    const languageLabel = english ? '简体中文' : 'English'
    const footerLinks = [
      [gettingStartedPath, english ? 'Docs' : '文档'], [vuePath, english ? 'Components' : '组件'],
      ['/templates/', english ? 'Templates' : '模板'], ['/themes/', english ? 'Themes' : '主题'],
      ['/playground/', 'Playground'], ['https://astryx.atmeta.com/storybook/', 'Storybook'], ['https://astryx.atmeta.com/sandbox/', 'Sandbox'],
      ['/blog/', english ? 'Blog' : '博客'], ['/community/', english ? 'Community' : '社区'], ['/changelog/', english ? 'Changelog' : '更新记录'],
      ['/acknowledgements/', english ? 'Acknowledgements' : '致谢'],
    ]
    const socialLinks = [
      [astryx.repository, 'GitHub', 'GitHubLogo'],
      ['https://discord.com/invite/XnsUcFykEP', 'Discord', 'DiscordLogo'],
      ['https://www.facebook.com/astryxdesign', 'Facebook', 'FacebookLogo'],
      ['https://www.instagram.com/astryxdesign', 'Instagram', 'InstagramLogo'],
      ['https://www.threads.com/@astryxdesign', 'Threads', 'ThreadsLogo'],
      ['https://x.com/Astryxdesign', 'X', 'XLogo'],
    ]
    return `<footer class="site-footer"><div class="wide footer-content">
      <div class="footer-primary"><a class="footer-wordmark" href="/" aria-label="Syntrofic UI">${sourceMark('AstryxLogo')}</a><nav aria-label="${english ? 'Footer navigation' : '页脚导航'}">${footerLinks.map(([href,label]) => `<a href="${href}">${label}</a>`).join('')}<a data-site-language href="${english ? route : '/en' + route}" hreflang="${language}" lang="${language}">${languageLabel}</a></nav><div class="footer-social" aria-label="${english ? 'Social links' : '社交链接'}">${socialLinks.map(([href,label,mark]) => `<a href="${href}" aria-label="${label}" title="${label}" target="_blank" rel="noreferrer">${sourceMark(mark)}</a>`).join('')}</div></div>
      <hr>
      <div class="footer-legal"><a class="footer-meta" href="https://opensource.fb.com" aria-label="Meta Open Source" target="_blank" rel="noreferrer">${sourceMark('MetaOpenSourceLogo')}</a><nav aria-label="${english ? 'Legal links' : '法律信息'}"><a href="https://opensource.fb.com/legal/terms" target="_blank" rel="noreferrer">${english ? 'Terms of use' : '使用条款'}</a><a href="https://opensource.fb.com/legal/privacy" target="_blank" rel="noreferrer">${english ? 'Privacy policy' : '隐私政策'}</a></nav><span>©2026 Meta Platforms, Inc.</span></div>
    </div></footer>`
  }

  const acknowledgementsTitle = english ? 'Acknowledgements' : '致谢'
  const acknowledgementsDescription = english ? 'Astryx upstream, contributors, and third-party licenses.' : 'Astryx 上游、贡献者和第三方许可证。'
  function acknowledgements() {
    const upstream = `${astryx.repository}/tree/${astryx.revision}`
    const paragraphs = english ? [
      'Syntrofic UI is a community port of Astryx to Vue 3 and NativeScript-Vue. Astryx was created at Meta, and its design system is developed by Meta and the open-source contributors.',
      'The port draws on Astryx for component patterns, design tokens, themes, charts, motion, examples, templates, the Playground and property editor, the documentation site layout, and its logo and theme artwork. Syntrofic maintains the Vue and NativeScript-Vue implementations and their documentation.',
      'Astryx is copyright © 2026 Meta Platforms, Inc. and is distributed under the MIT License. Theme fonts and icon artwork retain their respective licenses.',
    ] : [
      'Syntrofic UI 是 Astryx 在 Vue 3 和 NativeScript-Vue 上的社区移植版。感谢 Meta 的 Astryx 团队与开源贡献者创建并维护这一设计系统。',
      '组件模式、设计令牌、主题、图表、动效、示例和模板均源自 Astryx。Playground、属性编辑器、站点布局、Astryx 标志及主题插图也取自上游。Syntrofic 维护 Vue、NativeScript-Vue 的实现和文档。',
      'Astryx 版权归 Meta Platforms, Inc.（© 2026）所有，按 MIT 许可证发布。主题字体和图标沿用各自的许可证。',
    ]
    return featurePage(acknowledgementsTitle, `<div class="doc-prose">
      ${paragraphs.map(text => `<p>${escape(text)}</p>`).join('')}
      <ul>
        <li><a href="${upstream}">Astryx v0.7.17 · <code>${astryx.revision.slice(0, 12)}</code></a></li>
        <li><a href="${astryx.repository}/graphs/contributors">${english ? 'Astryx contributors' : 'Astryx 贡献者'}</a></li>
        <li><a href="/licenses/Astryx-MIT.txt">${english ? 'Astryx MIT License' : 'Astryx MIT 许可证'}</a></li>
        <li><a href="/licenses/Lucide-ISC.txt">${english ? 'Lucide semantic icons' : 'Lucide 语义图标'}</a></li>
        <li><a href="/licenses/Heroicons-MIT.txt">${english ? 'Heroicons template artwork' : 'Heroicons 模板图标'}</a></li>
        <li><a href="/licenses/Astryx-Syntax-Third-Party.md">${english ? 'Community syntax palettes' : '社区语法高亮配色'}</a></li>
        <li><a href="/licenses/bundled.md">${english ? 'Bundled dependencies' : '打包依赖许可证'}</a></li>
      </ul>
    </div>`)
  }

  const button = (href, label, secondary = false) => `<a class="pill ${secondary ? 'pill-soft' : 'pill-solid'}" href="${href}">${label}</a>`
  const codeToolbar = (language = '') => `<div class="code-toolbar"><span>${escape(language || '代码')}</span><button type="button" data-copy><span data-site-action-label>复制</span></button></div>`
  const code = (source, language = '') => `<div class="code-block">${codeToolbar(language)}<pre><code>${escape(source.trimEnd())}</code></pre></div>`

  function homeShowcase() {
    const text = (en, zh) => escape(english ? en : zh)
    const componentCount = Math.floor(vueComponents.filter(item => {
      const doc = astryxDoc.components[item.id] ?? item.sourceDoc
      return doc?.source?.startsWith('packages/core/') && !doc.name.startsWith('use')
    }).length / 10) * 10
    const sampler = kind => `<div class="landing-sampler-host" data-island="astryx-landing-sampler" data-template="${kind}" data-island-lazy>${islandPlaceholder(text('Loading preview', '正在加载预览'))}</div>`
    const card = (kind, path, title, description, preview) => `<article class="landing-bento-card landing-${kind}-card">
      <div class="landing-bento-copy"><h3>${title}</h3><p>${description}</p><a href="${path}">${text('Explore', '探索')} →</a></div>${preview}</article>`
    const templateRows = [
      ['product-gallery', 'ide'],
      ['payment-form', 'login-split', 'settings-sidebar'],
      ['ai-chat-landing', 'product-detail'],
    ]
    const templatesPreview = `<div class="landing-template-composition" aria-hidden="true" inert>${templateRows.map(row =>
      `<div class="landing-template-row">${row.map(id => `<div class="landing-template-shot">${templateThumbnail(templates.find(item => item.id === id))}</div>`).join('')}</div>`
    ).join('')}</div>`
    const about = [
      ['pink', sourceMark('PinkBlobShape'), text('Design for speed', '为效率而设计'),
        text('Foundations you can trust, speed you can feel. The system is built so teams stop reinventing the basics and start shipping the ideas that matter.', '以可靠的基础加快交付，让团队能把时间用在重要的想法上。'),
        webInstallPath, text('Get started in minutes →', '几分钟内开始使用 →')],
      ['purple', sourceMark('LavenderCloudShape'), text('Built by the people who use it', '由亲自使用它的人构建'),
        text('The system gets sharper when we put it to work in the real world. Using it in context strengthens the whole system for everyone.', '设计系统在实际应用中持续打磨，每一次实践都让整个系统更好用。'),
        '/community/', text('Learn how to contribute →', '了解如何参与贡献 →')],
      ['yellow', '<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="28" height="28" rx="6" transform="rotate(45 20 20)"/></svg>',
        text('Ready for what’s next', '为下一步做好准备'), text('Astryx pairs opinionated foundations with flexible patterns so your system keeps pace, no matter how the craft evolves.', 'Astryx 结合明确的设计基础与灵活的模式，让设计系统跟上实践的变化。'),
        '/changelog/', text('See what’s new →', '查看更新 →')],
    ]
    const [featuredPost, ...recentPosts] = posts.filter(post => post.upstream).slice(0, 3)
    return `<div class="landing-showcase">
      <section class="landing-features" aria-label="${text('Explore the design system', '探索设计系统')}">
        <div class="landing-feature-column">
          <header class="landing-bento-heading"><h2>${text('Start anywhere.', '从任意起点开始。')}<br>${text('Change anything.', '灵活调整。')}<br>${text('Ship faster.', '更快交付。')}</h2>
            <p>${text('A design system that adapts to your workflow. Built for speed, clarity, and creative freedom.', '贴合工作流的设计系统，帮助你更快交付、清楚表达、自由创作。')}</p></header>
          ${card('theme', '/themes/', text('Themes that fit your brand', '贴合品牌的主题'), text('Fully customizable themes ready for use. Make it yours without starting from scratch.', '使用可完整定制的现成主题，直接打造自己的风格。'), sampler('themes'))}
        </div>
        <div class="landing-feature-column">
          ${card('components', vuePath, text(`Over ${componentCount} components`, `超过 ${componentCount} 个组件`), text('Accessible and themeable Vue components with built-in spacing, dark mode, and flexible styling.', '支持无障碍和主题定制的 Vue 组件，内置间距、深色模式与灵活样式。'), sampler('components'))}
          ${card('cli', '/docs/tools/', text('A design system that your agent can use', 'Agent 可以使用的设计系统'), text('Scaffold projects, browse templates, generate themes, and get agent-ready docs from the command line or MCP.', '通过命令行或 MCP 创建项目、浏览模板、生成主题，并获取适合 Agent 的文档。'), sampler('cli'))}
        </div>
        <div class="landing-feature-column">
          ${card('templates', '/templates/', text('Ready to ship templates', '可直接交付的模板'), text('Production-ready templates for common pages, just plug in your content.', '适用于常见页面的生产模板，填入内容即可使用。'), templatesPreview)}
        </div>
      </section>
      <section class="landing-about-grid" aria-labelledby="landing-about-title"><header class="landing-about-heading">
        <h2 id="landing-about-title">${text('Astryx powers over 13,000 apps', 'Astryx 支撑超过 13,000 个应用')}</h2>
        <p>${text('Astryx has grown inside Meta over the last eight years, shaped by the engineers, designers, and product teams who depend on it every day.', '八年来，Astryx 一直由 Meta 日常使用它的工程师、设计师和产品团队共同塑造。')}</p>
      </header><div class="landing-about-columns">${about.map(([color, shape, title, description, path, label]) =>
        `<article><span class="landing-about-shape landing-shape-${color}" aria-hidden="true">${shape}</span><h3>${title}</h3><p>${description}</p><a href="${path}">${label}</a></article>`
      ).join('')}</div></section>
      ${featuredPost ? `<section class="landing-updates" aria-labelledby="landing-updates-title">
        <div class="landing-updates__heading"><h2 id="landing-updates-title">${text('Stay in the know', '了解最新动态')}</h2><a class="pill" href="/blog/">${text('View all posts', '查看所有文章')} →</a></div>
        <div class="landing-updates__grid">${blogCard(featuredPost, english, true, true)}
          <div>${recentPosts.map(post => blogCard(post, english, false, true)).join('')}</div></div></section>` : ''}
      <section class="landing-discover" aria-labelledby="landing-discover-title">
        ${[1, 2, 3, 4].map(index => `<img class="landing-discover-photo" src="/astryx-assets/landing/discover-card-${index}.webp" loading="lazy" decoding="async" alt="">`).join('')}
        <div class="landing-discover__content"><h2 id="landing-discover-title">${text('Discover the full', '探索完整的')} <span class="landing-discover__wordmark" role="img" aria-label="Syntrofic UI">${sourceMark('AstryxLogo')}</span> ${text('design system', '设计系统')}</h2>
          <p>${text(`Browse ${componentCount}+ components, explore production-ready templates, and tune themes to match your brand; pick a starting point and go.`, `浏览 ${componentCount}+ 个组件、探索生产模板，并调整主题以贴合你的品牌。`)}</p>
          <div class="landing-fallback-actions">${button(webInstallPath, english ? 'Get started' : '快速开始')}${button(vuePath, english ? 'Browse components' : '浏览组件', true)}</div></div>
      </section>
    </div>`
  }

  function home() {
    return `<main id="main" class="site-home">
      <div class="site-home-hero-scope">
      <div data-island="astryx-landing">
        <section class="landing-fallback" aria-labelledby="home-title">
          <div class="landing-fallback-wordmark" role="img" aria-label="Astryx"></div>
          <h1 id="home-title">${english ? "An open source design system that's <strong>fully customizable and agent ready</strong>" : '一套开放源代码设计系统，<strong>可全面定制，适配智能体开发</strong>'}</h1>
          <div class="landing-fallback-actions">${button(webInstallPath, english ? 'Get started' : '快速开始')}${button(vuePath, english ? 'Browse components' : '浏览组件', true)}</div>
          <p>${english ? 'Currently in Beta · Built on Vue 3 and NativeScript-Vue' : '测试版 · 基于 Vue 3 与 NativeScript-Vue'}</p>
        </section>
      </div>
      <div class="site-home-hero-spacer" aria-hidden="true"></div>
      <div class="landing-showcase-overlay">${homeShowcase()}</div>
      </div>
    </main>`
  }

  const platformLinks = (native) => `<div class="segmented platform-links">
    <a href="${vuePath}" data-platform="vue"${native ? '' : ' aria-current="page"'}>${icon('vue')} Vue</a>
    <a href="${nativePath}" data-platform="native"${native ? ' aria-current="page"' : ''}>${icon('native')} Native</a>
  </div>`

  function docsNav(path, entry) {
    const platform = entry?.native || path === nativePath || path === nativeInstallPath
    const scope = (english ? 'en:' : '') + (entry ? (platform ? 'native:' + entry.category : 'vue') : 'docs')
    const label = (zh, en) => english ? en : zh
    const componentGroups = Object.keys(categories).map(category => [category, components.filter(item => item.native === Boolean(platform) && item.category === category)]).filter(([, items]) => items.length)
    const componentLink = item => {
      const name = item.displayName ?? item.name
      return `<a class="docs-component-link" href="${item.path}" data-doc-label="${escape(name.toLowerCase())}"${path === item.path ? ' aria-current="page"' : ''}>${escape(name)}</a>`
    }
    const vueFamilyGroups = new Map()
    for (const item of vueComponents) if (item.family) vueFamilyGroups.set(item.family, [...(vueFamilyGroups.get(item.family) ?? []), item])
    const componentRows = platform
      ? componentGroups.map(([category, items]) => `<section class="docs-component-group" data-doc-group><h3>${escape(categories[category])}</h3>${items.map(componentLink).join('')}</section>`).join('')
      : vueComponents.map(item => {
        const members = vueFamilyGroups.get(item.family)
        if (!item.family || members.length < 2) return componentLink(item)
        if (members[0] !== item) return ''
        return `<section class="docs-component-group" data-doc-group><h3>${escape(item.family)}</h3>${members.map(componentLink).join('')}</section>`
      }).join('')
    const componentNavigation = `<label class="docs-search"><span class="sr-only">${label('搜索组件', 'Search components')}</span>${icon('search')}<input type="search" data-docs-search placeholder="${label('搜索组件…', 'Search components…')}" autocomplete="off"></label>
      <a href="${platform ? nativePath : vuePath}">${label('概览', 'Overview')}</a>${componentRows}
      <a href="${platform ? vuePath : nativePath}">${platform ? 'Vue' : 'Native'} ${label('组件', 'Components')}</a>`
    const gettingStarted = guides.find(guide => guide.file === 'vue')
    const whatsNew = guides.find(guide => guide.file === 'releases')
    const guideLinks = guides.filter(guide => ['design-rules', 'tools'].includes(guide.file))
    const foundationLinks = [
      ...guides.filter(guide => ['theming', 'standard-design'].includes(guide.file)).map(guide => [guide.path, guide.title]),
      ...foundationTopics.map(topic => ['/docs/' + topic.slug + '/', topic.title]),
    ]
    const docLink = (href, title) => `<a href="${href}"${path === href ? ' aria-current="page"' : ''}>${escape(title)}</a>`
    const docGroup = (title, links) => `<details class="docs-nav-group" data-site-disclosure open><summary>${title}</summary>${links.map(([href, name]) => docLink(href, name)).join('')}</details>`
    const generalNavigation = [
      docLink(path === gettingStarted?.path ? path : gettingStartedPath, label('开始使用', 'Getting Started')),
      docLink(whatsNew?.path ?? '/docs/releases/', label('更新记录', 'What’s New')),
      docGroup(label('指南', 'Guide'), guideLinks.map(guide => [guide.path, guide.title])),
      docGroup(label('基础', 'Foundations'), foundationLinks.map(guide => [guide.path, guide.title])),
      docGroup(label('组件库', 'Libraries'), [[vuePath, '@syntrofic/ui'], [nativePath, '@syntrofic/ui-native']]),
    ].join('')
    return `<aside class="docs-rail"><div class="docs-nav" data-docs-scope="${escape(scope)}"><details data-site-disclosure open><summary>${label('文档导航', 'Documentation navigation')}</summary>
      <nav data-site-disclosure-panel aria-label="${label('文档导航', 'Documentation navigation')}">${entry ? componentNavigation : generalNavigation}</nav>
    </details></div></aside>
    <script>
      {
        const pane = document.currentScript.previousElementSibling.querySelector('.docs-nav')
        const search = pane.querySelector('[data-docs-search]')
        search?.addEventListener('input', () => {
          const query = search.value.trim().toLowerCase()
          for (const link of pane.querySelectorAll('[data-doc-label]')) link.hidden = !link.dataset.docLabel.includes(query)
          for (const group of pane.querySelectorAll('[data-doc-group]')) group.hidden = !group.querySelector('[data-doc-label]:not([hidden])')
        })
        const scope = 'syntrofic-docs-nav:' + pane.dataset.docsScope
        let entry
        try {
          let id = history.state?.syntroficDocsVisit
          if (!id) {
            id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)
            history.replaceState({ ...history.state, syntroficDocsVisit: id }, '')
          }
          entry = scope + ':visit:' + id
        } catch {}
        const scrollable = () => getComputedStyle(pane).overflowY === 'auto'
        const disclosure = pane.firstElementChild
        function save() {
          if (!scrollable()) return
          try {
            const top = String(pane.scrollTop)
            if (entry) sessionStorage.setItem(entry, top)
            sessionStorage.setItem(scope, top)
          } catch {}
        }
        // Restore this rail before the browser paints the new document.
        if (disclosure.toggleAttribute('data-docs-compact', !scrollable())) {
          disclosure.open = false
        } else {
          let saved
          try {
            saved = entry ? sessionStorage.getItem(entry) : null
            pane.scrollTop = Number(saved ?? sessionStorage.getItem(scope) ?? 0)
          } catch {}
          // Prior visits preserve the reader's position, even when the current link is out of view.
          const active = saved == null ? pane.querySelector('[aria-current="page"]') : null
          if (active) {
            const viewport = pane.getBoundingClientRect()
            const row = active.getBoundingClientRect()
            if (row.bottom <= viewport.top) pane.scrollTop += row.top - viewport.top
            else if (row.top >= viewport.bottom) pane.scrollTop += row.bottom - viewport.bottom
          }
        }
        pane.addEventListener('click', event => { if (event.target.closest?.('a[href]')) save() }, true)
        window.addEventListener('pagehide', save)
      }
    </script>`
  }

  function docsLayout(path, content, titles = [], entry) {
    const component = entry && !entry.native
    if (component) return `<main id="main" class="docs-layout docs-layout--component">${docsNav(path, entry)}<article class="docs-content">${content}</article></main>`
    const tocLabel = english ? 'On this page' : '本页目录'
    const toc = titles.map(title => [anchors(title), escape(title)])
    const tocAside = toc.length ? `<aside class="page-toc"><nav aria-label="${tocLabel}"><strong>${tocLabel}</strong>${toc.map(([id, title]) => `<a href="#${id}">${title}</a>`).join('')}</nav></aside>` : ''
    const tocSelect = toc.length ? `<div class="page-toc-compact"><select aria-label="${tocLabel}" data-site-outline><option value="">${tocLabel}</option>${toc.map(([id, title]) => `<option value="${id}">${title}</option>`).join('')}</select></div>` : ''
    return `<main id="main" class="docs-layout">${docsNav(path, entry)}
      <div class="docs-article-row"><article class="docs-content">${tocSelect ? content.replace('</header>', '</header>' + tocSelect) : content}</article>${tocAside}</div>
    </main>`
  }

  function intro(label, title, description) {
    return `<header class="page-intro">${label ? `<p class="breadcrumb">${label}</p>` : ''}
      <h1>${escape(title)}</h1>
      ${description ? `<p class="page-description">${escape(description)}</p>` : ''}
    </header>`
  }

  function list(native) {
    const path = native ? nativePath : vuePath
    const entries = components.filter(item => item.native === native)
    if (!native) {
      const sorted = vueComponents.filter(item => {
        const doc = astryxDoc.components[item.id] ?? item.sourceDoc
        return !doc?.hiddenFromOverview && Object.hasOwn(galleryCategories, doc?.category)
          && !/^packages\/(?:charts|lab|vega|native)\//.test(doc.source ?? '')
          && propertyCatalog.byName[doc.name]?.family !== 'Utilities'
      }).map(item => {
        const doc = astryxDoc.components[item.id] ?? item.sourceDoc
        return { ...item, galleryCategory: doc.category }
      })
      const groups = Object.keys(galleryCategories).filter(key => sorted.some(item => item.galleryCategory === key))
      const label = english ? (zh, en) => en : (zh) => zh
      const installPopover = `<details class="library-install" data-site-disclosure="popup"><summary class="pill pill-solid">${label('安装组件库', 'Install core library')}</summary>
        <div class="library-install__panel" data-site-disclosure-panel>
          <div><strong>${label('1. 安装包', '1. Install the package')}</strong>${code('npm install @syntrofic/ui', 'bash')}</div>
          <div><strong>${label('2. 导入组件', '2. Import a component')}</strong>${code("import { SButton } from '@syntrofic/ui'", 'TypeScript')}</div>
        </div></details>`
      const componentCard = item => {
        const preview = showcaseExample(item.id)
        const thumbnail = `<div class="library-card__preview" aria-hidden="true" inert ${previewThemeAttrs}>${preview ? exampleIsland(preview[1], true, false) : ''}</div>`
        return `<article class="library-card" data-group-card data-query="${escape([item.name, item.label, item.symbol, item.id, item.criteria].join(' '))}">
          ${thumbnail}<h3>${escape(item.displayName)}</h3><a class="library-card__link" href="${item.path}" aria-label="${escape(item.displayName)}"></a>
        </article>`
      }
      return `<main id="main" class="component-library">
        <aside class="component-library__rail" aria-label="${label('组件索引', 'Component index')}">
          <label class="component-library__search">${icon('search')}<span class="sr-only">${label('搜索组件', 'Search components')}</span><input id="component-filter" type="search" placeholder="${label('搜索组件…', 'Search components…')}" autocomplete="off"></label>
          <nav aria-label="${label('按名称浏览组件', 'Browse components by name')}" class="component-library__links">
            <a href="${vuePath}" aria-current="page">${label('概览', 'Overview')}</a>
            ${(() => {
              const familyGroups = new Map()
              for (const item of sorted) if (item.family) familyGroups.set(item.family, [...(familyGroups.get(item.family) ?? []), item])
              return sorted.map(item => {
                const members = familyGroups.get(item.family)
                if (!item.family || members.length < 2) return `<a href="${item.path}" data-library-link data-component-id="${item.id}" data-query="${escape(item.displayName.toLowerCase())}">${escape(item.displayName)}</a>`
                if (members[0] !== item) return ''
                return `<section class="component-library__family" data-library-group><h2>${escape(item.family)}</h2>${members.map(member => `<a href="${member.path}" data-library-link data-component-id="${member.id}" data-query="${escape(member.displayName.toLowerCase())}">${escape(member.displayName)}</a>`).join('')}</section>`
              }).join('')
            })()}
            <a href="${nativePath}">${label('原生组件', 'Native components')}</a>
          </nav>
        </aside>
        <article class="component-library__content">
          <header class="component-library__hero"><h1>${label('浏览组件库', 'Browse the library')}</h1>
            <p>${label('查看每个组件的示例，探索适用于各种状态与场景的交互模式。', 'Every component, with copy-ready examples for every variant, state, and pattern.')}</p>
            <div class="component-library__actions">${installPopover}${button('https://www.figma.com/community/file/1659998707120781098/astryx-library-community', label('查看 Figma', 'View Figma'), true)}</div>
          </header>
          <p class="sr-only" role="status" data-count>${sorted.length} ${label('个组件', 'components')}</p>
          <div class="catalog-results" data-catalog-results>
            ${groups.map(group => `<section class="component-library__group" data-group><h2 id="${anchors(group)}">${escape(label(galleryCategories[group], group))}</h2><div class="component-library__grid">
              ${sorted.filter(item => item.galleryCategory === group).map(item => `<div id="component-${escape(item.id)}" data-component-card data-query="${escape([item.displayName, item.name, item.label, item.symbol, item.id, item.criteria].join(' '))}">${componentCard(item)}</div>`).join('')}
            </div></section>`).join('')}
            <p class="notice" data-no-components hidden>${label('没有匹配的组件。', 'No components match your search.')}</p>
          </div>
        </article>
        <script>
          { const input=document.querySelector('#component-filter'); const links=[...document.querySelectorAll('[data-library-link]')];
            input?.addEventListener('input',()=>{ const q=input.value.trim().toLowerCase(); for(const link of links) link.hidden=Boolean(q)&&!link.dataset.query.includes(q); for(const group of document.querySelectorAll('[data-library-group]')) group.hidden=!group.querySelector('[data-library-link]:not([hidden])') }) }
        </script>
      </main>`
    }
    const groups = Object.keys(categories).filter(key => entries.some(item => item.category === key))
    const content = `<div class="directory-heading">${intro('', native ? 'Native 组件' : 'Vue 组件')}${platformLinks(native)}</div>`
    return docsLayout(path, content + `
      <div class="catalog-tools">
        <label class="filter-label">${icon('search')}<span class="sr-only">筛选组件</span><input id="component-filter" type="search" placeholder="筛选组件…" autocomplete="off"></label>
        <p class="catalog-count" role="status" data-count>${entries.length} 个组件</p>
      </div>
      <div class="catalog-results" data-catalog-results>
      ${groups.map(group => `<section class="catalog-group" data-group><h2 id="${anchors(categories[group])}">${categories[group]}</h2><div class="component-grid">
        ${entries.filter(item => item.category === group).map(item => `<a class="component-card" data-component-card data-query="${escape([item.name, item.label, item.symbol, item.id, item.criteria].join(' '))}" href="${item.path}">
          <h3>${escape(item.name)}</h3>
        </a>`).join('')}
      </div></section>`).join('')}
      <p class="notice" data-no-components hidden>没有匹配的组件。</p>
      </div>`, groups.map(group => categories[group]))
  }

  function detail(entry) {
    const platform = entry.native ? 'Native' : 'Vue'
    const root = entry.native ? nativePath : vuePath
    const start = entry.native ? nativeInstallPath : webInstallPath
    const pages = components.filter(item => item.native === entry.native)
    const position = pages.indexOf(entry)
    const imported = entry.reference ? `import ${entry.reference.named ? '{ ' + entry.symbol + ' }' : entry.symbol} from '${entry.reference.from}'` : null
    const use = english ? englishUsage[entry.id] : entry.use
    const documentation = astryxDoc.components[entry.id] ?? entry.sourceDoc
    const properties = entry.native ? undefined : propertyCatalog.byName[documentation?.name]
      ?? propertyCatalog.byName[propertyCatalog.bySymbol[entry.symbol]]
    const hasProperties = properties?.symbol && properties.params == null
      && (properties.category !== 'Utility' || properties.playground != null)
    const hasAccessibility = properties && (properties.accessibility?.length || properties.accessibilityThemeCoverage?.length)
    const tabs = [['overview', english ? 'Overview' : '概览'],
      ...(hasProperties ? [['properties', english ? 'Properties' : '属性']] : []),
      ...(hasAccessibility ? [['accessibility', english ? 'Accessibility' : '无障碍']] : [])]
    const hasTabs = tabs.length > 1
    const tabStrip = hasTabs ? `<nav class="component-reference__tabs" role="tablist" data-component-reference-tabs aria-label="${english ? 'Component documentation' : '组件文档'}">
      ${tabs.map(([key, label], index) => `<a id="reference-tab-${key}" role="tab" aria-selected="${index === 0}" tabindex="${index === 0 ? '0' : '-1'}" aria-controls="reference-panel-${key}" data-reference-tab="${key}" href="${entry.path}${index ? '?tab=' + key : ''}">${label}</a>`).join('')}
    </nav>` : '<hr class="component-reference__divider">'
    const propertiesPanel = hasProperties ? `<section id="reference-panel-properties" role="tabpanel" aria-labelledby="reference-tab-properties" hidden
      data-island="astryx-properties" data-island-lazy data-component="${escape(properties.name)}">${islandPlaceholder(english ? 'Loading component properties…' : '正在加载组件属性…', 'page')}</section>` : ''
    const accessibilityPanel = hasAccessibility ? componentAccessibility(properties) : ''
    const upstreamExamples = examplesByComponent.get(entry.id) ?? []
    const primary = primaryExample(entry.id)
    const preview = primary && !entry.native ? `<section class="component-reference__showcase" id="实时预览" aria-label="${english ? 'Live preview' : '实时预览'}">${exampleIsland(primary[1])}</section>` : ''
    const source = entry.upstreamSource ?? documentation?.source
    const sections = source ? `<p><a href="${astryx.repository}/blob/${astryx.revision}/${source}">${english ? 'Astryx component source' : 'Astryx 组件源码'}</a></p>`
      : english ? '' : entry.notes.map((note, index) => `<section><h3 id="note-${index}">${escape(note.heading)}</h3>${note.html}</section>`).join('')
    const examples = upstreamExamples.length > (primary ? 1 : 0) ? `<h2 id="astryx-examples">${english ? 'Examples' : '示例'}</h2>
      <p class="component-reference__lead">${english ? 'Common configurations, variations, and states.' : '常见配置、变体和状态。'}</p>
      ${upstreamExamples.filter(([key]) => key !== primary?.[0]).map(([key, item]) => {
        const doc = astryxDoc.examples[key]
        return `<section class="component-reference__example" id="${exampleSlug(item.name)}">
          <h3 class="component-reference__example-title">${escape(doc?.title ?? item.name)}</h3>
          ${doc?.description ? `<p>${escape(doc.description)}</p>` : ''}${exampleIsland(item, true)}
          <a href="${item.path}">${english ? 'Example and CLI command' : '示例与 CLI 命令'}</a>
        </section>`
      }).join('')}` : ''
    const prev = pages[position - 1]
    const next = pages[position + 1]
    const heading = entry.native ? intro(`<a href="/docs/">文档</a> / <a href="${root}">${platform} 组件</a> / ${categories[entry.category]}`, entry.name, documentation?.description)
      : `<header class="page-intro component-reference__heading"><h1>${escape(documentation?.displayName ?? entry.name)}</h1>
        <p class="component-reference__module">${escape([entry.reference?.from, entry.symbol].filter(Boolean).join(' · '))}</p>
        </header>${tabStrip}`
    const upstreamUsage = entry.native ? '' : properties?.usage?.description ?? documentation?.description ?? ''
    const usage = entry.native
      ? `<h2 id="接入">接入</h2>${imported ? code(imported, 'TypeScript') : ''}<p><a href="${start}">${platform} 安装与配置</a></p>
        ${use || sections ? `<h2 id="使用说明">使用说明</h2>${use ? markdown.render(use) : ''}${sections}` : ''}`
      : upstreamUsage || imported ? `<h2 id="usage">${english ? 'Usage' : '使用说明'}</h2>
        <div class="component-reference__lead">${markdown.render(upstreamUsage)}</div>
        ${imported ? code(imported, 'TypeScript') : ''}${componentUsage(properties?.usage)}` : ''
    return docsLayout(entry.path, `<div class="component-reference">` + heading +
      `<div class="doc-prose"${hasTabs ? ' id="reference-panel-overview" role="tabpanel" aria-labelledby="reference-tab-overview"' : ''}>${preview}${usage}
      ${examples}${entry.native ? `<h2 id="设备预览">设备预览</h2><p>${english
        ? `Open <code>${entry.symbol}</code> in the Native example app${entry.reviewNumber ? ' (scene ' + entry.reviewNumber + ')' : ''}. <a href="${nativeInstallPath}#run-the-examples">Run the iOS or Android examples</a>.`
        : `在 Native 示例应用中打开 ${entry.reviewNumber ? `编号 <code>${entry.reviewNumber}</code> 的` : ''} <code>${entry.symbol}</code> 场景。<a href="${nativeInstallPath}#运行示例">运行 iOS 或 Android 示例</a>。`}</p>` : ''}
      </div>${propertiesPanel}${accessibilityPanel}</div>
      ${entry.native ? `<nav class="page-neighbors" aria-label="相邻组件">${prev ? `<a href="${prev.path}" rel="prev" aria-label="上一个组件 ${escape(prev.name)}"><span>上一个组件</span><strong>${escape(prev.name)}</strong></a>` : ''}${next ? `<a href="${next.path}" rel="next" aria-label="下一个组件 ${escape(next.name)}"><span>下一个组件</span><strong>${escape(next.name)}</strong></a>` : ''}</nav>` : ''}`,
      entry.native ? ['接入', ...(use || sections ? ['使用说明'] : []), '设备预览'] : [], entry)
  }

  function componentUsage(usage) {
    const anatomy = usage?.anatomy ?? []
    const practices = usage?.bestPractices ?? []
    const anatomyTable = anatomy.length ? `<h2>${english ? 'Anatomy' : '组成'}</h2><div class="component-reference__anatomy">
      <table class="doc-table"><thead><tr><th>${english ? 'Element' : '元素'}</th><th>${english ? 'Required' : '必需'}</th><th>${english ? 'Description' : '说明'}</th></tr></thead>
      <tbody>${anatomy.map(item => `<tr><th scope="row">${escape(item.name)}</th><td>${item.required ? (english ? 'Yes' : '是') : (english ? 'No' : '否')}</td><td>${markdown.renderInline(item.description ?? '')}</td></tr>`).join('')}</tbody></table></div>` : ''
    const practiceColumns = practices.length ? `<h2>${english ? 'Best Practices' : '最佳实践'}</h2><div class="component-reference__practices">
      ${[true, false].map(guidance => {
        const items = practices.filter(item => item.guidance === guidance)
        return items.length ? `<div data-guidance="${guidance}"><h3>${guidance ? (english ? 'Do' : '建议') : (english ? 'Don’t' : '避免')}</h3>
          <ul>${items.map(item => `<li>${markdown.renderInline(item.description ?? '')}</li>`).join('')}</ul></div>` : ''
      }).join('')}</div>` : ''
    return anatomyTable + practiceColumns
  }

  function componentAccessibility(doc) {
    const groups = Map.groupBy(doc.accessibility ?? [], item => item.category ?? (english ? 'Requirements' : '要求'))
    const requirements = [...groups].map(([category, rows]) => `<section><h3>${escape(category)}</h3>
      <table class="doc-table"><thead><tr>${(english ? ['Element', 'Criterion', 'Requirement', 'States'] : ['元素', '准则', '要求', '状态']).map(title => `<th scope="col">${title}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(row => `<tr><th scope="row">${escape(row.name ?? '')}</th>
        <td>${escape(row.criterion ?? '')}</td><td><strong>${escape(row.requirement ?? '')}</strong>
        ${row.description ? markdown.render(row.description) : ''}</td><td>${escape((row.states ?? []).join(', '))}</td></tr>`).join('')}</tbody></table></section>`).join('')
    const coverage = (doc.accessibilityThemeCoverage ?? []).map(item => {
      const { name, theme, variant, description, note, requirement } = item
      return `<li>${escape([name, theme, variant, description ?? note ?? requirement].filter(value => typeof value === 'string').join(' · '))}</li>`
    }).join('')
    return `<section id="reference-panel-accessibility" class="doc-prose component-reference__accessibility" role="tabpanel" aria-labelledby="reference-tab-accessibility" hidden>
      <h2>${english ? 'Accessibility requirements' : '无障碍要求'}</h2>${requirements}
      ${coverage ? `<h2>${english ? 'Theme coverage' : '主题覆盖'}</h2><ul>${coverage}</ul>` : ''}
    </section>`
  }

  const coverageGroups = {
    core: 'Web 组件', native: '原生组件', motion: '动效', utility: '辅助函数与配置',
    charts: '图表组件', 'chart-mark': '图表标记', richtext: '富文本', vega: 'Vega',
    lab: '实验组件', template: '页面模板', theme: '主题', tool: '开发工具',
  }
  const coverageLabels = { mapped: '有对应', partial: '部分覆盖', gap: '缺口' }
  const standardLinks = new Map(components.flatMap(entry => [[entry.id, entry.path], [entry.symbol, entry.path]]))
  const designExamplesPath = '/docs/standard-design/examples/'
  const standaloneExamples = new Map(astryxBlocks.map(block => [block.id, block.preview]))
  const examplesByComponent = new Map()
  for (const [key, example] of standaloneExamples) {
    const id = astryxExamples.verified[key]
    if (!id) continue
    if (!examplesByComponent.has(id)) examplesByComponent.set(id, [])
    examplesByComponent.get(id).push([key, example])
  }
  function primaryExample(id) {
    const examples = examplesByComponent.get(id) ?? []
    return examples.find(([key]) => key.endsWith('/' + astryxDoc.components[id]?.name + 'Showcase'))
      ?? examples.find(([key]) => astryxDoc.examples[key]?.showcase)
  }
  const showcaseExample = primaryExample
  function exampleIsland(example, lazy = false, neutralScope = true) {
    return `<div class="demo-frame"${neutralScope ? ' ' + previewThemeAttrs : ''}><div class="demo-body"${lazy ? ' data-island-lazy' : ''} data-island="${example.island}" data-component="${escape(example.demo)}" data-example="${escape(example.name)}">
      ${islandPlaceholder('示例加载中…')}
    </div></div>`
  }
  const astryxExampleSource = `${astryx.repository}/blob/${astryxExamples.revision}/packages/cli/assets/templates/blocks/components/`

  function coverageFilter(total, labels) {
    return `<div class="design-coverage-filter" data-coverage-filter hidden>
      <label class="filter-label">${icon('search')}<span class="sr-only">搜索对照清单</span><input id="design-coverage-query" type="search" placeholder="名称或实现…" autocomplete="off"></label>
      <label for="design-coverage-status">筛选覆盖情况</label>` +
      '<select id="design-coverage-status"><option value="">全部</option>' +
      Object.entries(labels).map(([status, title]) => '<option value="' + status + '">' + title + '</option>').join('') +
      '</select><span role="status" data-coverage-count>' + total + ' 项</span></div>' +
      '<p class="notice" data-no-coverage hidden>没有匹配的条目。可以清除条件后重试。</p>'
  }

  function coverage() {
    const entries = Object.values(astryx.groups).flat()
    const totals = Object.fromEntries(Object.keys(coverageLabels).map(status => [status, entries.filter(row => row[2] === status).length]))
    const source = astryx.repository + '/blob/' + astryx.revision + '/'
    const summary = '<p>参考版本 <a href="' + astryx.repository + '/tree/' + astryx.revision + '"><code>' + astryx.revision.slice(0, 12) +
      '</code></a> · ' + entries.length + ' 项 · ' + Object.entries(coverageLabels).map(([status, title]) => title + ' ' + totals[status]).join(' · ') + '</p>'
    return summary + coverageFilter(entries.length, coverageLabels) + Object.entries(coverageGroups).map(([group, title]) => {
      const rows = astryx.groups[group]
      return '<div class="design-coverage-frame"><details class="design-coverage" data-site-disclosure><summary>' + title + ' · ' + rows.length + '</summary>' +
        '<table class="doc-table" data-site-disclosure-panel><thead><tr><th scope="col">Astryx</th><th scope="col">覆盖情况</th><th scope="col">Syntrofic</th></tr></thead><tbody>' +
        rows.map(([name, path, status, symbol, id]) => {
          const template = group === 'template' && templates.find(item => item.id === name)
          const href = template ? '/templates/' + template.id + '/' : group === 'theme' && symbol ? '/themes/'
            : group === 'tool' && symbol?.startsWith('syntrofic') ? '/docs/tools/'
            : standardLinks.get(id || symbol) ?? (id?.startsWith('DX-') ? '/docs/tools/' : id?.startsWith('DS-') ? '/themes/' : undefined)
          const local = symbol ? '<code>' + escape(symbol) + '</code>' : '—'
          return '<tr><th scope="row"><a href="' + escape(source + path) + '">' + escape(name) + '</a></th>' +
            '<td data-coverage="' + status + '">' + coverageLabels[status] + '</td><td>' +
            (href ? '<a href="' + href + '">' + local + '</a>' : local) + '</td></tr>'
        }).join('') + '</tbody></table></details></div>'
    }).join('')
  }

  function designExamples() {
    const groups = Object.entries(astryxExamples.groups)
    const total = groups.reduce((sum, [, examples]) => sum + examples.length, 0)
    const labels = english ? { ported: 'Standalone port', mapped: 'Component match', pending: 'Open' }
      : { ported: '独立移植', mapped: '组件对应', pending: '待移植' }
    const list = groups.map(([component, examples]) => `<div class="design-coverage-frame"><details class="design-coverage" data-site-disclosure><summary>${escape(component)} · ${examples.length}</summary>
      <table class="doc-table" data-site-disclosure-panel><thead><tr><th scope="col">Astryx 示例</th><th scope="col">覆盖情况</th><th scope="col">Syntrofic</th></tr></thead><tbody>${examples.map(example => {
        const key = component + '/' + example
        const standalone = standaloneExamples.get(key)
        const local = standardLinks.get(astryxExamples.verified[key])
        const status = standalone ? 'ported' : local ? 'mapped' : 'pending'
        const previewLink = standalone ? `<a href="${standalone.path}">${english ? 'Open example' : '打开独立示例'}</a>`
          : local ? `<a href="${local}#实时预览">${english ? 'See component preview' : '查看组件预览'}</a>` : '—'
        return `<tr><th scope="row"><a href="${escape(astryxExampleSource + key + '.tsx')}">${escape(example)}</a></th>
          <td data-coverage="${status}">${labels[status]}</td><td>${previewLink}</td></tr>`
      }).join('')}</tbody></table></details></div>`).join('')
    return docsLayout(designExamplesPath, intro('<a href="/docs/standard-design/">标准设计</a>', '独立示例对照',
      english ? `${total} Astryx examples. ${standaloneExamples.size} have a standalone Vue port.`
        : `已收录 ${total} 个 Astryx 示例，其中 ${standaloneExamples.size} 个已独立移植到 Vue。`) +
      `<div class="doc-prose">${coverageFilter(total, labels)}${list}</div>`)
  }

  function guidePage(guide, path = guide.path) {
    const source = english ? readFileSync(new URL('./guides/en/' + guide.file + '.md', import.meta.url), 'utf8') : guideContent.get(guide.path)
    const titles = Array.from(source.matchAll(/^## (.+)$/gm), match => match[1])
    let heading = 0
    let rendered = markdown.render(source).replaceAll('<h2>', () => `<h2 id="${anchors(titles[heading++])}">`)
      .replaceAll(/<pre><code(?: class="language-([^"]+)")?>/g, (_, language) =>
        `<div class="code-block">${codeToolbar(language)}<pre><code>`)
      .replaceAll('</code></pre>', '</code></pre></div>')
    if (guide.file === 'standard-design') {
      const motionTitle = english ? 'Interaction and motion' : '交互与动效'
      const motionHeading = `<h2 id="${anchors(motionTitle)}">${motionTitle}</h2>`
      const motion = standaloneExamples.get('useAnimator/AnimatorPlayingCards')
      if (motion) rendered = rendered.replace(motionHeading, motionHeading + exampleIsland(motion))
    }
    return docsLayout(path, intro('', guide.title, guide.summary) + `<div class="doc-prose">${rendered}${guide.file === 'standard-design' ? coverage() : ''}</div>`, titles)
  }

  function docsHome() {
    return guidePage(guides.find(guide => guide.file === 'vue'), gettingStartedPath)
  }

  const templateCategories = [
    ['all', '全部', 'All'], ['dashboard', '仪表盘', 'Dashboard'], ['table', '数据表', 'Table'],
    ['form', '表单', 'Form'], ['settings', '设置', 'Settings'], ['login', '登录', 'Login'],
    ['tools', '工具', 'Tools'], ['content', '内容', 'Content'], ['ai-chat', 'AI 对话', 'AI Chat'],
    ['gallery', '图集', 'Gallery'], ['shell', '应用框架', 'Shell'], ['other', '其他', 'Other'],
  ]
  const astryxTemplateMeta = Object.fromEntries([
    ['ai-chat', 'AI Chat'], ['ai-chat-landing', 'AI Chat'], ['blank', 'Shell'], ['canvas-editor', 'Tools'],
    ['centered-hero', 'Gallery'], ['checkout-wizard', 'Form'], ['classic-gallery', 'Gallery'], ['contact-form', 'Form'],
    ['course-detail', 'Content'], ['dashboard', 'Dashboard'], ['dashboard-alert-rail', 'Dashboard'],
    ['dashboard-cohort-funnel', 'Dashboard'], ['dashboard-comparison', 'Dashboard'], ['dashboard-composition', 'Dashboard'],
    ['dashboard-progress', 'Dashboard'], ['dashboard-scorecard', 'Dashboard'], ['detail-page', 'Content'],
    ['documentation', 'Content'], ['documentation-design', 'Content'], ['documentation-technical', 'Content'],
    ['editor', 'Tools'], ['file-explorer', 'Tools'], ['form-two-column', 'Form'], ['form-wizard', 'Form'],
    ['form-wizard-dialog', 'Form'], ['form-wizard-inline', 'Form'], ['form-wizard-vertical', 'Form'],
    ['gallery-hero', 'Gallery'], ['ide', 'Tools'], ['incident-console', 'Tools'], ['kanban-board', 'Tools'],
    ['library', 'Content'], ['login', 'Login', true], ['login-card', 'Login'], ['login-split', 'Login'],
    ['login-sso', 'Login'], ['messaging-shell', 'Shell', false], ['mixed-gallery', 'Gallery'], ['payment-form', 'Form'],
    ['product-detail', 'Content'], ['product-gallery', 'Gallery'], ['settings', 'Settings'], ['settings-dialog', 'Settings'],
    ['settings-sidebar', 'Settings'], ['shell-nav', 'Shell'], ['shell-side-nav', 'Shell'], ['shell-top-nav', 'Shell'],
    ['side-gallery', 'Gallery'], ['table', 'Table', true], ['table-collapsible', 'Table'], ['table-comparison', 'Table'],
    ['table-filter', 'Table'], ['table-grouped', 'Table'], ['table-inbox', 'Table'], ['table-page', 'Table'],
    ['table-tree', 'Table'], ['theme-showcase', 'Shell', true], ['work-item-detail', 'Content'],
  ].map(([slug, group, visible]) => [slug, { group, hidden: visible === true, ready: visible !== false }]))
  const templateGroupOrder = ['Dashboard', 'Table', 'Form', 'Settings', 'Login', 'Tools', 'Content', 'AI Chat', 'Gallery', 'Shell', 'Other']
  const templateIcons = { dashboard: 'chart', table: 'table', data: 'table', form: 'form', conversation: 'message', native: 'native' }
  const blocksPath = '/templates/blocks/'
  const blockCategories = [
    ['all', '全部'], ['form', '表单'], ['action', '操作与反馈'], ['navigation', '导航与浮层'],
    ['data', '数据展示'], ['layout', '布局与内容'], ['conversation', '对话'],
  ]
  const componentBlockCategory = {
    Buttons: 'action', Feedback: 'action', Controls: 'action', Forms: 'form', Pickers: 'form', 'Date and Time': 'form',
    Navigation: 'navigation', Overlays: 'navigation', Charts: 'data', Collections: 'data', 'Data Display': 'data', AI: 'conversation',
  }

  function templateCategory(template) {
    const mapped = astryxTemplateMeta[template.id]
    if (mapped) return mapped.group.toLowerCase().replaceAll(' ', '-')
    if (template.native) return 'native'
    if (/^(dashboard|incident|finances)/.test(template.id)) return 'dashboard'
    if (template.id.startsWith('table') || template.id === 'crm') return 'table'
    if (/^(checkout|contact|form|login|payment|settings)/.test(template.id)) return 'form'
    if (/^(ai-chat|chat|mail|messaging)/.test(template.id)) return 'conversation'
    return 'page'
  }

  function templateSwitch(selected) {
    return `<nav class="template-type-links" aria-label="模板类型">
      <a href="/templates/"${selected === 'pages' ? ' aria-current="page"' : ''}>应用页面</a>
      <a href="${blocksPath}"${selected === 'blocks' ? ' aria-current="page"' : ''}>可复用片段</a>
    </nav>`
  }

  function templateThumbnail(template) {
    return `<div class="template-thumbnail" aria-hidden="true" inert ${previewThemeAttrs} data-island-lazy data-island="${escape(template.island)}" data-template="${escape(template.id)}">
      ${islandPlaceholder('模板加载中…', 'page')}
    </div>`
  }

  function templateDirectory(entries = templates, groups = templateCategories, unit = '模板', astryxGallery = false) {
    const categoryOptions = astryxGallery
      ? groups.map(([value, zh, en]) => [value, english ? en : zh])
      : groups.map(([value, label]) => [value, label])
    const galleryEntries = astryxGallery ? entries.filter(template => {
      const metadata = astryxTemplateMeta[template.id]
      return !metadata?.hidden && metadata?.ready !== false
    }).sort((a, b) => {
      const groupA = astryxTemplateMeta[a.id]?.group ?? 'Other'
      const groupB = astryxTemplateMeta[b.id]?.group ?? 'Other'
      return templateGroupOrder.indexOf(groupA) - templateGroupOrder.indexOf(groupB)
        || groupA.localeCompare(groupB) || a.name.localeCompare(b.name)
    }) : entries
    return `<div class="catalog-tools template-tools${astryxGallery ? ' template-gallery__toolbar' : ''}">
        <div class="catalog-filters" data-template-tools inert>
          <div class="segmented template-gallery__filters" role="group" aria-label="${english ? 'Filter templates by category' : unit + '分类'}">${categoryOptions.map(([value, label]) =>
            `<button type="button" data-template-category="${value}" aria-pressed="${value === 'all'}">${label}</button>`).join('')}</div>
          <label class="filter-label"${astryxGallery ? ' hidden' : ''}>${icon('search')}<span class="sr-only">${english ? 'Filter templates' : `筛选${unit}`}</span><input id="template-filter" type="search" placeholder="${english ? 'Search templates…' : `搜索${unit}…`}" autocomplete="off"></label>
        </div>
        <p class="catalog-count"${astryxGallery ? ' hidden' : ''} role="status" data-template-count data-template-unit="${english ? 'templates' : unit}">${galleryEntries.length} ${english ? 'templates' : `个${unit}`}</p>
      </div>
      <div class="catalog-results" data-catalog-results><div class="feature-grid template-grid${astryxGallery ? ' template-gallery-grid' : ''}">${galleryEntries.map(template => {
        const category = astryxGallery ? templateCategory(template) : template.category ?? templateCategory(template)
        const label = categoryOptions.find(([id]) => id === category)?.[1] ?? (english ? 'Other' : '其他')
        const query = [template.name, template.id, template.kind, template.component, template.description, label, template.native ? 'iOS Android' : 'Vue'].filter(Boolean).join(' ')
        const href = template.href ?? '/templates/' + template.id + '/'
        const cardAttrs = `data-template-card="${category}" data-query="${escape(query)}" data-template-slug="${escape(template.id)}" data-template-name="${escape(template.name)}" data-template-description="${escape(template.description ?? '')}" data-template-category="${category}" data-template-category-label="${escape(label)}"`
        return template.island ? `<article class="template-gallery-card" ${cardAttrs}>
          ${templateThumbnail(template)}
          <a class="template-gallery-card__link" data-template-preview="${escape(template.id)}" href="${href}" aria-label="${english ? `Preview ${escape(template.name)}` : `预览${escape(template.name)}`}"></a>
          <div class="template-gallery-card__overlay">
            <div class="template-gallery-card__copy"><h2>${escape(template.name)}</h2><p>${escape(template.description ?? '')}</p></div>
            <div class="template-gallery-card__actions"><button type="button" data-template-preview-action="${escape(template.id)}">${english ? 'Preview' : '预览'}</button><a href="${english ? '/en' : ''}/playground/?template=${encodeURIComponent(template.id)}">${english ? 'Open in Playground' : '在 Playground 中打开'}</a></div>
          </div>
        </article>` : `<a class="template-card" ${cardAttrs} href="${href}">
          <span class="feature-icon"${template.native ? ' data-platform="native"' : ''}>${icon(templateIcons[category] ?? 'cube')}</span>
          <h2>${escape(template.name)}</h2>
        </a>`
      }).join('')}</div>
      <p class="notice" data-no-templates hidden>${astryxGallery
        ? (english ? 'No templates in this category.' : '此类别暂无模板。')
        : (english ? 'No templates match your search. Clear the filter or choose another category.' : `没有匹配的${unit}。可以清除条件或切换分类。`)}</p></div>`
  }

  const componentCategories = new Map(components.map(entry => [entry.id, entry.category]))
  const blocks = astryxBlocks.map(block => ({ ...block, href: standaloneExamples.get(block.id).path,
    kind: block.group, category: componentBlockCategory[componentCategories.get(block.component)] ?? 'layout',
  }))

  function featurePage(title, content) {
    return `<main id="main" class="wide feature-page">${intro('', title)}${content}</main>`
  }

  function iconDirectory() {
    const title = english ? 'Astryx icons' : 'Astryx 图标'
    const labels = english ? { semantic: 'Semantic', outline: 'Outline · 24', '24-solid': 'Solid · 24', '20-solid': 'Solid · 20', '16-solid': 'Solid · 16', lucide: 'Lucide' }
      : { semantic: '语义图标', outline: '线框 · 24', '24-solid': '实心 · 24', '20-solid': '实心 · 20', '16-solid': '实心 · 16', lucide: 'Lucide' }
    const searchLabel = english ? 'Search icons' : '搜索图标'
    const filterLabel = english ? 'Icon family' : '图标套件'
    return `<main id="main" class="wide feature-page icon-directory">
      ${intro('', title)}
      <section data-icon-directory aria-label="${title}">
        <div class="icon-directory-tools" data-icon-tools hidden>
          <label class="filter-label">${icon('search')}<span class="sr-only">${searchLabel}</span><input type="search" data-icon-search placeholder="${searchLabel}" autocomplete="off"></label>
          <label class="icon-directory-category"><span class="sr-only">${filterLabel}</span><select data-icon-category>
            <option value="">${english ? 'All families' : '全部套件'}</option>
            ${iconFamilies.map(id => `<option value="${id}">${labels[id]}</option>`).join('')}
          </select></label>
          <output data-icon-count role="status">${english ? `${iconEntries.length} icons` : `${iconEntries.length} 个图标`}</output>
        </div>
        <ul class="icon-directory-grid" aria-label="${title}">${iconEntries.map(entry => {
          const download = english ? `Download ${entry.name} SVG` : `下载 ${entry.name} SVG`
          return `<li class="icon-directory-card" data-icon-entry="${entry.id}" data-icon-group="${entry.group}" data-icon-keywords="${escape([entry.symbol, labels[entry.group], entry.definition?.description, ...entry.definition?.words ?? []].filter(Boolean).join(' '))}">
            <span class="icon-directory-preview">${iconEntryMarkup(entry)}</span>
            <div class="icon-directory-name"><strong>${escape(entry.name)}</strong><code>${escape(entry.symbol)}</code></div>
            <a class="icon-directory-download" href="/icons/svg/${entry.id}.svg" download="${entry.group}-${entry.name}.svg" aria-label="${escape(download)}">SVG</a>
          </li>`
        }).join('')}</ul>
        <p class="notice" data-icon-empty hidden>${english ? 'No icons match your search.' : '没有匹配的图标。'}</p>
      </section>
    </main>`
  }

  function templateCatalog(title, selected, entries, categories, unit) {
    const isGallery = selected === 'pages'
    return `<main id="main" class="wide feature-page${isGallery ? ' template-gallery' : ''}"${isGallery ? ' data-template-gallery' : ''}>
      ${isGallery
        ? `${intro('', title, english ? 'Ready-to-use page templates to kickstart your project.' : '可直接使用的页面模板，帮助你快速开始项目。')}${templateDirectory(entries, categories, unit, true)}`
        : `<div class="directory-heading">${intro('', title)}${templateSwitch(selected)}</div>${templateDirectory(entries, categories, unit, false)}`}
    </main>`
  }

  const routes = new Map()
  function route(path, title, description, body) {
    if (routes.has(path)) throw new Error('Duplicate route ' + path)
    routes.set(path, { title, description, body })
  }

  route('/', english ? 'Syntrofic UI | Astryx for Vue and NativeScript' : 'Syntrofic UI｜Astryx 的 Vue 与 NativeScript 移植版',
    english ? 'Explore Syntrofic UI, an open-source port of the Astryx design system to Vue 3 and NativeScript-Vue.'
      : 'Syntrofic UI 是 Astryx 设计系统的开源移植版，面向 Vue 3 和 NativeScript-Vue。在线浏览组件、主题和页面模板。', home)
  route('/acknowledgements/', acknowledgementsTitle, acknowledgementsDescription, acknowledgements)
  const playgroundDescription = english ? 'Edit Vue components, explore templates, and build a theme with a live preview.'
    : '实时编辑 Vue 组件、试用页面模板和调整主题。'
  route('/playground/', 'Playground', playgroundDescription, () => `<main id="main" class="playground-page" data-island="astryx-playground">
    ${islandPlaceholder(english ? 'Loading the Playground…' : '正在加载 Playground…', 'page')}
  </main>`)
  const docsTitle = english ? 'Getting Started' : '开始使用'
  const docsDescription = english ? 'Add the design system to your project and start building.' : '将设计系统添加到项目中，开始构建。'
  route('/docs/', docsTitle, docsDescription, docsHome)
  route(gettingStartedPath, docsTitle, docsDescription, docsHome)
  const iconTitle = english ? 'Astryx icons · SVG icon library' : 'Astryx 图标 · SVG 图标库'
  const iconDescription = english ? 'Search Astryx semantic icons, Heroicons, and Lucide. Download SVG or use the Vue icon name.' : '搜索 Astryx 语义图标、Heroicons 和 Lucide，下载 SVG 或复制 Vue 图标名。'
  route('/icons/', iconTitle, iconDescription, iconDirectory)
  route(vuePath, 'Vue 组件', 'Syntrofic UI 的 Vue 3 组件目录和交互示例。', () => list(false))
  route(nativePath, 'Native 组件', 'Syntrofic UI 的 NativeScript-Vue 原生组件目录。', () => list(true))
  for (const entry of components) {
    const platform = entry.native ? 'NativeScript-Vue' : 'Vue 3'
    const usage = englishUsage[entry.id]?.replaceAll('`', '')
    const description = english
      ? `${entry.name} for ${platform}. ${usage ?? (entry.preview ? 'See the component usage and try the live example.' : 'See the component usage in Syntrofic UI.')}`
      : `${platform} 的 ${entry.name} 组件。${entry.criteria ?? `查看 ${entry.symbol ?? entry.name} 的接入与用法。`}`
    route(entry.path, `${entry.name} · ${platform}`, description, () => detail(entry))
  }
  route(designExamplesPath, '独立示例对照', '按组件核对 Astryx 的独立示例，并试用 Syntrofic 的对应实现。', designExamples)
  for (const block of blocks) {
    const example = standaloneExamples.get(block.id)
    const { name: title, description } = block
    const output = exampleSlug(block.example)
    route(example.path, title, description, () => docsLayout(example.path,
      intro(`<a href="${designExamplesPath}">${english ? 'Astryx examples' : 'Astryx 示例'}</a>`, title, description) +
      `<div class="doc-prose">${exampleIsland(example)}
        <h2>${english ? 'Use in a project' : '在项目中使用'}</h2>
        ${code(`pnpm exec syntrofic template add ${block.id} --type block --out ./${output}`, 'Terminal')}
        <p><a href="${astryx.repository}/blob/${block.revision}/${block.source}">${english ? 'Astryx source' : 'Astryx 源码'}</a></p>
      </div>`))
  }
  for (const guide of guides) {
    if (guide.file === 'releases') route(guide.path, english ? "What's New" : guide.title,
      english ? 'Release notes and changelog for Syntrofic UI and its upstream packages.' : guide.summary,
      () => changelogPageMarkup({ english, posts: releasePosts, renderMarkdown: source => markdown.render(source), includeLocal: true }))
    else route(guide.path, guide.title, guide.summary, () => guidePage(guide))
  }
  route('/changelog/', english ? "What's New" : '更新记录',
    english ? 'Release notes and changelog for Syntrofic UI and its upstream packages.' : 'Syntrofic UI 与 Astryx 上游软件包的更新记录。',
    () => changelogPageMarkup({ english, posts: releasePosts, renderMarkdown: source => markdown.render(source), includeLocal: true }))
  for (const pkg of changelogPackages) {
    if (pkg.slug !== 'core') route('/changelog/' + pkg.slug + '/', english ? `${pkg.name} changelog` : `${pkg.name} 更新记录`,
      english ? `Release notes for ${pkg.name}.` : `查看 ${pkg.name} 的 Astryx 上游版本记录。`,
      () => changelogPageMarkup({ english, renderMarkdown: source => markdown.render(source), slug: pkg.slug }))
    for (let page = 2; page <= pkg.pages; page++) route('/changelog/' + pkg.slug + '/' + page + '/',
      english ? `${pkg.name} changelog · page ${page}` : `${pkg.name} 更新记录 · 第 ${page} 页`,
      english ? `Release notes for ${pkg.name}.` : `查看 ${pkg.name} 的 Astryx 上游版本记录。`,
      () => changelogPageMarkup({ english, renderMarkdown: source => markdown.render(source), slug: pkg.slug, page }))
  }
  for (const topic of foundationTopics) route('/docs/' + topic.slug + '/', topic.title, topic.description,
    () => foundationPageMarkup(topic.slug, { english, docsLayout, intro }))
  const blogTitle = english ? 'Blog' : '更新记录'
  const blogDescription = english
    ? 'Releases, guides, and stories on building Astryx for people and agents.'
    : '记录 Syntrofic UI 的版本更新、设计实践，以及为人和 Agent 构建 Astryx 的故事。'
  route('/blog/', blogTitle, blogDescription, () => blogIndexMarkup(posts, { english }))
  for (const post of posts) route(postPath(post.id), post.title, post.description,
    () => blogArticle(post, { english, renderMarkdown: body => markdown.render(body), repository: astryx.repository, revision: astryx.revision }))
  route('/community/', english ? 'Community' : '社区', english
    ? 'Join the Astryx community: contribute on GitHub, follow updates, and meet the people building the design system.'
    : '加入 Astryx 社区，在 GitHub 参与贡献、关注更新，并认识一起构建设计系统的人。',
  () => communityPage({ english, repository: astryx.repository }))
  for (const feature of features) {
    if (feature.path === '/templates/') {
      const title = english ? 'Templates' : '页面模板'
      const description = english
        ? 'Ready-to-use page templates to kickstart your project: dashboards, settings, forms, AI chat, and more.'
        : '可直接使用的页面模板，帮助你快速开始项目：仪表盘、设置、表单、AI 对话等。'
      route(feature.path, title, description, () => templateCatalog(title, 'pages'))
      continue
    }
    const themeFallback = `${intro('', feature.title, feature.description)}${islandPlaceholder(english ? 'Loading themes…' : '主题加载中…', 'page')}`
    route(feature.path, feature.title, feature.description, () => `<main id="main" class="wide theme-gallery" data-island="theme">${themeFallback}</main>`)
  }
  const blockDescription = english ? 'Browse Astryx interaction examples and copy their Vue ports into your project.' : '浏览 Astryx 的组件交互示例，把对应的 Vue 片段加入项目。'
  route(blocksPath, '可复用片段', blockDescription, () => templateCatalog('可复用片段', 'blocks', blocks, blockCategories, '片段'))
  for (const template of templates) {
    const galleryHref = `${english ? '/en' : ''}/templates/?preview=${encodeURIComponent(template.id)}`
    const redirectLabel = english ? 'Opening live template preview…' : '正在打开模板实时预览…'
    const fallbackLabel = english ? 'Open the preview gallery' : '打开模板预览'
    route('/templates/' + template.id + '/', template.name, template.description, () => `<main id="main" class="template-direct-redirect" data-template-redirect>
      <script>window.location.replace(${JSON.stringify(galleryHref)})</script>
      <p>${redirectLabel} <a href="${galleryHref}">${fallbackLabel}</a></p>
    </main>`)
  }

  const notFound = {
    title: '页面未找到', description: '此路径没有对应的 Syntrofic UI 页面。',
    body: () => `<main id="main" class="wide feature-page">${intro('', '页面未找到')}<div class="home-actions">${button('/docs/', '打开文档')}${button(vuePath, '浏览组件', true)}</div></main>`,
  }

  const searchIndex = [
    ...guides.map(guide => [guide.title, guide.path, '文档', guide.summary]),
    ['Playground', '/playground/', english ? 'Tools' : '工具', playgroundDescription],
    [iconTitle, '/icons/', english ? 'Icons' : '图标', iconDescription],
    ...features.map(feature => [feature.title, feature.path, '功能', feature.description]),
    ...posts.map(post => [post.title, postPath(post.id), '更新记录', post.description]),
    ...templates.map(template => [template.name, '/templates/' + template.id + '/', '模板', template.kind + ' ' + template.description]),
    ['可复用片段', blocksPath, '模板', blockDescription],
    ...blocks.map(block => [block.name, block.href, '片段', block.group + ' ' + block.description]),
    ...components.map(entry => [entry.name, entry.path, entry.native ? 'Native' : 'Vue',
      [entry.label, entry.symbol, entry.id, entry.criteria].filter(Boolean).join(' ')]),
  ]
  return { routes, header, footer, notFound, blogIndex: blogIndexJson, blogFeed, searchIndex }

}
const chinese = createSite(false)
const english = createSite(true)
const inEnglish = path => path.startsWith('/en/')
const toEnglish = path => '/en' + path
const routes = new Map([...chinese.routes, ...Array.from(english.routes, ([path, page]) => [toEnglish(path), page])])
const staticRoutes = new Set(['/blog/feed.xml', '/blog/feed.json'])
const englishHref = path => english.routes.has(path) || staticRoutes.has(path) ? toEnglish(path) : path
const englishBody = html => englishCopy(html)
  .replace(/(href=")(\/[^"#?]*)([^"]*)"/g, (_, attribute, path, suffix) => attribute + englishHref(path) + suffix + '"')
  .replace(/(id="|href="#|#[^"]*?)(Live preview|Setup|Usage|Device preview|Run the examples)"/g,
    (_, prefix, label) => prefix + label.toLowerCase().replaceAll(' ', '-') + '"')

const siteSchema = JSON.stringify({
  '@context': 'https://schema.org', '@type': 'WebSite', '@id': origin + '/#website',
  name: siteName, url: origin + '/', inLanguage: ['zh-CN', 'en'],
})

function pageMetadata(path, pagePath, title, description) {
  if (!routes.has(path)) return '<meta name="robots" content="noindex">'
  const isEnglish = inEnglish(path)
  const imageAlt = isEnglish ? 'Astryx Neutral theme preview' : 'Astryx Neutral 主题预览'
  return `<link rel="canonical" href="${origin + path}">
      <link rel="alternate" hreflang="zh-CN" href="${origin + pagePath}">
      <link rel="alternate" hreflang="en" href="${origin + toEnglish(pagePath)}">
      <link rel="alternate" hreflang="x-default" href="${origin + pagePath}">
      <link rel="alternate" type="application/rss+xml" title="${siteName}" href="${origin}${isEnglish ? '/en' : ''}/blog/feed.xml">
      <meta property="og:site_name" content="${siteName}">
      <meta property="og:type" content="${pagePath.startsWith('/blog/') && pagePath !== '/blog/' ? 'article' : 'website'}">
      <meta property="og:locale" content="${isEnglish ? 'en_US' : 'zh_CN'}">
      <meta property="og:locale:alternate" content="${isEnglish ? 'zh_CN' : 'en_US'}">
      <meta property="og:title" content="${escape(title)}">
      <meta property="og:description" content="${escape(description)}">
      <meta property="og:url" content="${origin + path}">
      <meta property="og:image" content="${origin + shareImage}">
      <meta property="og:image:alt" content="${escape(imageAlt)}">
      <meta name="twitter:card" content="summary_large_image">
      ${pagePath === '/' ? `<script type="application/ld+json">${siteSchema}</script>` : ''}`
}

function renderPage(template, path) {
  const isEnglish = inEnglish(path)
  const site = isEnglish ? english : chinese
  const pagePath = isEnglish ? path.slice(3) : path
  const page = site.routes.get(pagePath) ?? site.notFound
  const localize = isEnglish ? englishCopy : value => value
  const title = localize(pagePath === '/' ? page.title : page.title + ' | ' + siteName)
  const description = localize(page.description)
  const zhPath = site.routes.has(pagePath) ? pagePath : '/'
  const body = site.header(zhPath) + page.body() + site.footer(zhPath)
  const enBody = () => {
    const localized = englishBody(body)
    return localized.replace(/(data-site-language href=")\/en(\/[^"]*)"/, '$1$2"')
  }
  return template.replace('lang="zh-CN"', isEnglish ? 'lang="en"' : 'lang="zh-CN"')
    .replace('<!-- site-head -->', () => `<title>${escape(title)}</title>
      <meta name="description" content="${escape(description)}">
      ${pageMetadata(path, pagePath, title, description)}`)
    .replace('<!-- site-body -->', isEnglish ? enBody : () => body)
}

const searchIndex = JSON.stringify(chinese.searchIndex)
const englishSearchIndex = JSON.stringify(english.searchIndex.map(([title, path, category, keywords]) =>
  [englishCopy(title), englishHref(path), englishCopy(category), englishCopy(keywords)]))
const { blogIndex, blogFeed } = chinese
const englishBlogIndex = english.blogIndex
const englishBlogFeed = english.blogFeed
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  [...routes.keys()].map(path => `<url><loc>${origin + path}</loc></url>`).join('\n') + '</urlset>\n'

export { blogIndex, blogFeed, englishBlogIndex, englishBlogFeed, renderPage, routes, searchIndex, englishSearchIndex, sitemap }
