import marks from './astryx-marks.json' with { type: 'json' }

const esc = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
const markPath = marks.AstryxIcon.paths[0]

function readTime(body) {
  const words = String(body).trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 220))
}

function dateLabel(date, english) {
  const parsed = new Date(date + 'T00:00:00Z')
  if (Number.isNaN(parsed.valueOf())) return date
  return parsed.toLocaleDateString(english ? 'en-US' : 'zh-CN', {
    year: 'numeric', month: english ? 'short' : 'long', day: 'numeric', timeZone: 'UTC',
  })
}

function coverArt(slug) {
  const uid = slug.replace(/[^a-z0-9-]/gi, '-')
  let seed = 2166136261
  for (const character of slug) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0
  const cells = Array.from({ length: 16 }, (_, index) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const x = 8 + (seed % 145)
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const y = 8 + (seed % 74)
    const size = 5 + (index % 3) * 2
    const accent = index % 7 === 0
    return `<use href="#blog-mark-${uid}" transform="translate(${x} ${y}) scale(${size / 40})" fill="${accent ? 'var(--sy-accent)' : 'var(--sy-text)'}" opacity="${accent ? '.76' : '.075'}"/>`
  }).join('')
  return `<svg class="blog-cover-art" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><path id="blog-mark-${uid}" d="${markPath}"/><radialGradient id="blog-wash-a-${uid}" cx="18%" cy="82%" r="78%"><stop offset="0" stop-color="var(--sy-astryx-color-accent-muted)" stop-opacity=".6"/><stop offset="1" stop-color="var(--sy-astryx-color-accent-muted)" stop-opacity="0"/></radialGradient><radialGradient id="blog-wash-b-${uid}" cx="82%" cy="18%" r="72%"><stop offset="0" stop-color="var(--sy-accent-soft)" stop-opacity=".7"/><stop offset="1" stop-color="var(--sy-accent-soft)" stop-opacity="0"/></radialGradient></defs><rect width="160" height="90" fill="var(--sy-canvas)"/><rect width="160" height="90" fill="url(#blog-wash-a-${uid})"/><rect width="160" height="90" fill="url(#blog-wash-b-${uid})"/>${cells}</svg>`
}

function byline(post, english, full = false) {
  const authors = {
    team: { name: 'Astryx team', avatar: '/astryx-blog/blog/authors/astryx-team.png', href: 'https://github.com/meta/astryx' },
    cvkxx: { name: 'Catherine', github: 'cvkxx' }, cixzhang: { name: 'Cindy', github: 'cixzhang' },
    josephfarina: { name: 'Joey', github: 'josephfarina' }, liya: { name: 'Liya', github: 'liyalabubu' },
    ernest: { name: 'Ernest', github: 'ernestt' }, nynexman4464: { name: 'Alex', github: 'nynexman4464' },
    potatowagon: { name: 'Sherry', github: 'potatowagon' },
  }
  const people = post.upstream
    ? (post.authors ?? []).map(key => {
      const profile = authors[key] ?? { name: key, github: key }
      const github = profile.github
      return { ...profile, avatar: profile.avatar ?? (github ? `https://github.com/${github}.png?size=${full ? 128 : 64}` : '/astryx-assets/symbol.svg'), href: profile.href ?? (github ? `https://github.com/${github}` : '') }
    })
    : [{ name: english ? 'Syntrofic UI team' : 'Syntrofic UI 团队', avatar: '/astryx-assets/symbol.svg' }]
  const date = dateLabel(post.date, english)
  const minutes = readTime(post.body)
  const peopleMarkup = `<span class="blog-byline__avatars">${people.map(person => `<img src="${esc(person.avatar)}" alt="" aria-hidden="true">`).join('')}</span><span class="blog-byline__names">${people.map(person => full && person.href ? `<a href="${esc(person.href)}" target="_blank" rel="noopener noreferrer">${esc(person.name)}</a>` : esc(person.name)).join(', ')}</span>`
  return `<div class="blog-byline${full ? ' blog-byline--full' : ''}">${peopleMarkup}<i aria-hidden="true"></i><time datetime="${esc(post.date)}">${date}</time>${full && post.updatedAt ? `<i aria-hidden="true"></i><span>${english ? 'Updated ' : '更新于 '}${dateLabel(post.updatedAt, english)}</span>` : ''}<i aria-hidden="true"></i><span>${english ? `${minutes} min read` : `约 ${minutes} 分钟`}</span></div>`
}

export function blogCard(post, english, feature = false, hideDescription = false) {
  const href = `${english ? '/en' : ''}/blog/${encodeURIComponent(post.id)}/`
  const type = post.type ?? 'update'
  const cover = post.coverImage
    ? `<img src="${esc(post.coverImage)}" alt="${esc(post.coverAlt ?? '')}" loading="lazy">`
    : coverArt(post.id)
  return `<a class="blog-card${feature ? ' blog-card--feature' : ''}" data-blog-type="${esc(type)}" href="${href}" aria-label="${esc(post.title)}">
    <span class="blog-card__cover">${cover}</span>
    <span class="blog-card__content"><span class="blog-card__heading"><strong>${esc(post.title)}</strong></span>${hideDescription ? '' : `<span class="blog-card__description">${esc(post.description)}</span>`}${byline(post, english)}</span>
  </a>`
}

export function blogIndex(posts, { english = false } = {}) {
  const [featured, ...rest] = posts
  const types = [...new Set(posts.map(post => post.type ?? 'update'))]
  const typeNames = {
    update: english ? 'Updates' : '更新', guide: english ? 'Guides' : '指南',
    design: english ? 'Design' : '设计', story: english ? 'Stories' : '故事',
    perspective: english ? 'Perspectives' : '观点', engineering: english ? 'Engineering' : '工程',
  }
  const filters = types.length > 1 ? `<fieldset class="blog-index__filters"><legend>${english ? 'Filter by type' : '按类型筛选'}</legend>
    <input type="radio" name="blog-type" id="blog-filter-all" checked><label for="blog-filter-all">${english ? 'All posts' : '全部文章'}</label>
    ${types.map(type => `<input type="radio" name="blog-type" id="blog-filter-${esc(type)}"><label for="blog-filter-${esc(type)}">${typeNames[type] ?? esc(type)}</label>`).join('')}
  </fieldset>` : ''
  return `<main id="main" class="wide blog-page blog-index">
    <header class="blog-index__header"><h1>${english ? 'Blog' : '更新记录'}</h1><p>${english
      ? 'Releases, guides, and stories on building Astryx for people and agents.'
      : '记录 Syntrofic UI 的版本更新、设计实践，以及为人和 Agent 构建 Astryx 的故事。'}</p></header>
    ${filters}
    ${featured ? `<section class="blog-index__posts blog-index__posts--all" aria-label="${english ? 'Latest posts' : '最新文章'}">${blogCard(featured, english, true)}${rest.length ? `<div class="blog-index__grid">${rest.map(post => blogCard(post, english)).join('')}</div>` : ''}</section>
      <section class="blog-index__posts blog-index__posts--filtered" aria-label="${english ? 'Posts by type' : '按类型查看文章'}"><div class="blog-index__grid">${posts.map(post => blogCard(post, english)).join('')}</div></section>` : `<p class="blog-index__empty">${english ? 'No posts yet. Check back soon for releases and stories.' : '暂时还没有文章，稍后再来看看版本更新和新内容。'}</p>`}
  </main>`
}

function addHeadingLinks(html, english) {
  let index = 0
  return html.replace(/<h([2-6])>([\s\S]*?)<\/h\1>/g, (_match, level, content) => {
    const text = content.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    const id = text.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || `section-${++index}`
    return `<h${level} id="${esc(id)}">${content}<a class="blog-heading-link" href="#${encodeURIComponent(id)}" aria-label="${english ? 'Link to this section' : '链接到此标题'}">#</a></h${level}>`
  })
}

const relatedByPost = {
  'astryx-port': [
    ['Astryx acknowledgements', '/acknowledgements/'],
    ['Component examples', '/docs/standard-design/examples/'],
    ['Page templates', '/templates/'],
  ],
  'standard-design': [
    ['Standard design', '/docs/standard-design/'],
    ['Page templates', '/templates/'],
    ['Theming and styles', '/docs/theming/'],
  ],
  'theme-tooling': [
    ['Theming and styles', '/docs/theming/'],
    ['Astryx icons', '/icons/'],
    ['CLI and MCP', '/docs/tools/'],
  ],
}

export function blogArticle(post, { english = false, renderMarkdown = value => value, repository = '', revision = '' } = {}) {
  const title = esc(post.title)
  const description = esc(post.description)
  const typeNames = { update: english ? 'Update' : '更新', guide: english ? 'Guide' : '指南', design: english ? 'Design' : '设计', story: english ? 'Story' : '故事', perspective: english ? 'Perspective' : '观点', engineering: english ? 'Engineering' : '工程' }
  const type = typeNames[post.type ?? 'update']
  const related = post.relatedDocs?.length
    ? post.relatedDocs.map(item => {
      const blog = item.href.match(/^\/blog\/([^/]+)\/?$/)
      const href = blog ? `${english ? '/en' : ''}/blog/${blog[1]}/` : item.href.startsWith('/') ? `https://astryx.atmeta.com${item.href}` : item.href
      return [item.title, href]
    })
    : (relatedByPost[post.id] ?? []).map(([label, href]) => [label, `${english ? '/en' : ''}${href}`])
  let body = addHeadingLinks(renderMarkdown(post.body), english)
  if (english) body = body.replaceAll('href="/blog/', 'href="/en/blog/')
  const tags = post.tags ?? (post.id === 'astryx-port' ? ['Astryx', 'Release', 'Vue'] : post.id === 'standard-design' ? ['Design', 'Templates', 'Components'] : ['Theming', 'Tools', 'Icons'])
  const translatedTags = { Astryx: 'Astryx', Release: '版本更新', Vue: 'Vue', Design: '设计', Templates: '模板', Components: '组件', Theming: '主题', Tools: '工具', Icons: '图标' }
  const sourceHref = post.upstream && repository && revision ? `${repository}/blob/${revision}/${post.source}` : ''
  const cover = post.coverImage
    ? `<img src="${esc(post.coverImage)}" alt="${esc(post.coverAlt ?? '')}">`
    : post.upstream && !/v\d+\.\d+/i.test(post.title) ? '' : coverArt(post.id)
  return `<main id="main" class="wide blog-page blog-article">
    <article>
      <header class="blog-article__header">
        <nav class="blog-article__breadcrumbs" aria-label="${english ? 'Breadcrumbs' : '面包屑导航'}"><a href="${english ? '/en' : ''}/blog/">${english ? 'Blog' : '更新记录'}</a><span aria-hidden="true">/</span><span aria-current="page">${type}</span></nav>
        <h1>${title}</h1>
        <p class="blog-article__dek">${esc(post.dek ?? post.description)}</p>
        ${byline(post, english, true)}
        <hr>
      </header>
      ${cover ? `<div class="blog-article__cover">${cover}</div>` : ''}
      <div class="blog-article__body doc-prose">${body}</div>
      <div class="blog-article__tags" aria-label="${english ? 'Topics' : '主题'}">${tags.map(tag => `<span>${esc(english ? tag : translatedTags[tag] ?? tag)}</span>`).join('')}</div>
      <section class="blog-article__related"><h2>${english ? 'Related' : '相关资源'}</h2><div>${related.map(([label, href]) => `<a href="${esc(href)}">${english ? esc(label) : esc(({ 'Astryx acknowledgements': 'Astryx 致谢', 'Component examples': '组件示例', 'Page templates': '页面模板', 'Standard design': '标准设计', 'Theming and styles': '主题与样式', 'Astryx icons': 'Astryx 图标', 'CLI and MCP': 'CLI 与 MCP' })[label] ?? label)}</a>`).join('')}</div></section>
      <p class="blog-article__attribution">${post.upstream
        ? `${english ? 'Originally published by Meta Platforms, Inc. and affiliates. Reproduced from the Astryx repository under its MIT license.' : '原文由 Meta Platforms, Inc. 及其关联方发布，依据 Astryx 仓库 MIT 许可证转载。'}${sourceHref ? ` <a href="${esc(sourceHref)}">${english ? 'Original source' : '查看原文'}</a>` : ''}`
        : `${english ? 'Syntrofic UI is a community port of Astryx. Astryx is developed by Meta and open-source contributors.' : 'Syntrofic UI 是 Astryx 的社区移植版。Astryx 由 Meta 与开源贡献者共同开发。'} <a href="/acknowledgements/">${english ? 'About the upstream project' : '了解上游项目'}</a>`}</p>
    </article>
  </main>`
}
