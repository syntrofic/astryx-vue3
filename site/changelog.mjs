import data from './astryx-changelog-data.json' with { type: 'json' }

const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const pageCount = entry => Math.max(1, Math.ceil(entry.releases.length / data.releasesPerPage))
const defaultEntry = data.entries.find(entry => entry.slug === 'core') ?? data.entries[0]
const packageHref = (entry, page = 1) => page > 1
  ? `/changelog/${entry.slug}/${page}/`
  : entry.slug === defaultEntry?.slug ? '/changelog/' : `/changelog/${entry.slug}/`

export function changelogPageMarkup({ english = false, posts = [], renderMarkdown, slug = defaultEntry?.slug, page = 1, includeLocal = false }) {
  const entry = data.entries.find(item => item.slug === slug) ?? defaultEntry
  const count = entry ? pageCount(entry) : 0
  const currentPage = Math.min(Math.max(1, Number(page) || 1), Math.max(1, count))
  const releases = (entry?.releases ?? []).slice((currentPage - 1) * data.releasesPerPage, currentPage * data.releasesPerPage)
  const title = english ? "What's New" : '更新记录'
  const subtitle = english ? 'Release notes and changelog for all packages.' : '查看 Syntrofic UI 的更新，以及 Astryx 上游各软件包的版本变更。'
  const tabs = data.entries.map(item => `<a class="changelog-package-tab" href="${packageHref(item)}"${item.slug === entry?.slug ? ' aria-current="page"' : ''}>${esc(item.name)}</a>`).join('')
  const railLinks = data.entries.map(item => `<a href="${packageHref(item)}"${item.slug === entry?.slug ? ' aria-current="page"' : ''}>${esc(item.name)}</a>`).join('')
  const releaseHtml = releases.map((release, index) => `<details class="changelog-release"${index === 0 ? ' open' : ''}>
    <summary><span>${esc(release.version)}</span><span class="changelog-release-label">${english ? 'Release notes' : '版本说明'}</span></summary>
    <div class="changelog-markdown">${renderMarkdown(release.markdown)}</div>
  </details>`).join('')
  const pagination = count > 1 ? `<nav class="changelog-pagination" aria-label="${english ? 'Release pages' : '更新页码'}">
    ${currentPage > 1 ? `<a rel="prev" href="${packageHref(entry, currentPage - 1)}">← ${english ? 'Newer' : '较新'}</a>` : '<span aria-hidden="true"></span>'}
    <span>${english ? 'Page' : '第'} ${currentPage} / ${count}</span>
    ${currentPage < count ? `<a rel="next" href="${packageHref(entry, currentPage + 1)}">${english ? 'Older' : '较早'} →</a>` : '<span aria-hidden="true"></span>'}
  </nav>` : ''
  const local = includeLocal ? `<section class="changelog-local" aria-labelledby="changelog-local-heading"><h2 id="changelog-local-heading">${english ? 'Syntrofic UI releases' : 'Syntrofic UI 更新'}</h2><p>${english ? 'Local port and website release records.' : '本地移植与网站版本记录。'}</p>${posts.map(post => `<details class="changelog-release changelog-local-release">
    <summary><span>${esc(post.title)}</span><time datetime="${esc(post.date)}">${esc(post.date)}</time></summary>
    <div class="changelog-markdown">${renderMarkdown(post.body ?? '')}<p><a href="/blog/${esc(post.id)}/">${english ? 'Read the release post' : '阅读更新记录原文'} →</a></p></div>
  </details>`).join('')}</section>` : ''
  const breadcrumb = `<a href="/docs/">${english ? 'Docs' : '文档'}</a>`
  return `<main id="main" class="docs-layout changelog-docs-layout"><aside class="docs-rail changelog-rail"><nav class="changelog-package-nav" aria-label="${english ? 'Package changelogs' : '软件包更新'}"><strong>${english ? 'Packages' : '软件包'}</strong>${railLinks}</nav></aside>
    <div class="docs-article-row"><article class="docs-content changelog-content"><header class="page-intro"><p class="breadcrumb">${breadcrumb}</p><h1>${esc(title)}</h1><p class="page-description">${esc(subtitle)}</p></header>
      <nav class="changelog-package-tabs" aria-label="${english ? 'Packages' : '软件包'}">${tabs}</nav>
      <section class="changelog-package" aria-labelledby="changelog-package-heading"><h2 id="changelog-package-heading">${esc(entry?.name ?? '')}</h2>${releaseHtml}${pagination}</section>
      ${local}<p class="changelog-source">Astryx package notes from the pinned upstream repository. Syntrofic UI release records remain linked to their original posts.</p>
    </article></div></main>`
}

export const changelogSource = data.source
export const changelogPackages = data.entries.map(entry => ({ slug: entry.slug, name: entry.name, pages: pageCount(entry) }))
