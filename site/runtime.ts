import './style.css'
import { installIconDirectory } from './icons-page'
import { installComponentReferenceTabs } from './component-reference-tabs'

import { observeNavigationReflow } from '../src/internal/navigation-reflow'
import { observeResize } from '../src/internal/resize-observer'
import { showModalWithScrollLock } from '../src/internal/document-scroll'
import { copyText } from './clipboard'
import { installSiteModuleLoader, retrySiteStylesheet } from './module-loader'
import { changeSiteHeight, changeSiteItems, installSiteNavigation, setSiteDisclosure, setSiteText, showIslandError } from './motion'
import { installPreviewImages } from './preview-images'
import { installTemplateGalleryPreview } from './template-gallery-preview'
import { siteCount, siteText } from './locale'

const root = document.documentElement
installSiteModuleLoader()
installSiteNavigation()
installPreviewImages(document)
installIconDirectory(document)
installComponentReferenceTabs()
const discover = document.querySelector<HTMLElement>('.landing-discover')
if (discover && typeof IntersectionObserver === 'function' && matchMedia('(min-width: 960px) and (prefers-reduced-motion: no-preference)').matches) {
  discover.dataset.discoverEntering = ''
  const reveal = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.intersectionRatio >= .4)) return
    delete discover.dataset.discoverEntering
    reveal.disconnect()
  }, { threshold: .4 })
  reveal.observe(discover)
}
const themeButton = document.querySelector<HTMLButtonElement>('[data-theme-toggle]')
const colorScheme = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
const prefersDark = matchMedia('(prefers-color-scheme: dark)')
const themeStorageKey = 'syntrofic-site-theme'
type SiteTheme = 'light' | 'dark' | 'system'
function themePreference(value?: string | null): SiteTheme {
  return value === 'light' || value === 'dark' ? value : 'system'
}
let preference = themePreference(root.dataset.siteThemePreference)
function applyTheme(next: SiteTheme, restoring = false) {
  const theme = next === 'system' ? (prefersDark.matches ? 'dark' : 'light') : next
  if (restoring && theme !== root.dataset.syTheme) {
    // Resume cached pages in the current palette without animating the old palette out.
    root.dataset.siteThemeRestoring = ''
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => { delete root.dataset.siteThemeRestoring }))
  }
  preference = next
  root.dataset.siteThemePreference = next
  root.dataset.syTheme = theme
  for (const preview of document.querySelectorAll<HTMLElement>('[data-site-preview-theme]')) preview.dataset.syTheme = theme
  colorScheme?.setAttribute('content', theme)
  const toggleLabel = theme === 'dark' ? themeButton?.dataset.lightLabel : themeButton?.dataset.darkLabel
  if (toggleLabel) {
    themeButton?.setAttribute('aria-label', toggleLabel)
    themeButton?.setAttribute('title', toggleLabel)
  }
}
function syncStoredTheme(restoring = false, event?: StorageEvent) {
  let next = preference
  try {
    const storage = window.localStorage
    if (event && event.storageArea !== storage) return
    next = themePreference(storage.getItem(themeStorageKey))
  } catch {}
  applyTheme(next, restoring)
}
themeButton?.addEventListener('click', () => {
  const next = root.dataset.syTheme === 'dark' ? 'light' : 'dark'
  applyTheme(next)
  try {
    localStorage.setItem(themeStorageKey, next)
  } catch {}
})
prefersDark.addEventListener('change', () => {
  if (preference === 'system') applyTheme(preference)
})
syncStoredTheme()
window.addEventListener('storage', event => {
  if (event.key === themeStorageKey || event.key === null) syncStoredTheme(false, event)
})
window.addEventListener('pageshow', event => {
  if (event.persisted) syncStoredTheme(true)
})

const dialog = document.querySelector<HTMLDialogElement>('.search-dialog')!
const searchForm = dialog.querySelector('form')
const search = document.querySelector<HTMLInputElement>('#site-search')!
const results = document.querySelector<HTMLElement>('[data-search-results]')!
const searchScroll = document.querySelector<HTMLElement>('.search-scroll')!
const searchButton = document.querySelector<HTMLButtonElement>('[data-search-open]')
const searchMotion = { departures: true, layer: results, clip: searchScroll }
type SearchResult = [title: string, href: string, category: string, keywords: string]
let index: SearchResult[] | undefined
let loading: Promise<void> | undefined
let searchOpener: HTMLElement | undefined
let unlockSearchScroll: (() => void) | undefined
const resultItems = () => [...results.querySelectorAll<HTMLElement>(':scope > :not([data-site-departure])')]
const resultLinks = () => [...results.querySelectorAll<HTMLAnchorElement>(':scope > a[href]')]

function changeSearchResults(next: HTMLElement[]) {
  changeSiteHeight(dialog, () => {
    const update = () => {
      const focused = resultLinks().find(link => link === document.activeElement)
      const top = focused?.getBoundingClientRect().top ?? 0
      const keep = new Set(next)
      for (const child of resultItems()) if (!keep.has(child)) child.remove()
      for (const [index, child] of next.entries()) {
        const at = resultItems()[index]
        if (child !== at) results.insertBefore(child, at ?? null)
      }
      if (focused && keep.has(focused)) {
        if (focused !== document.activeElement) focused.focus({ preventScroll: true })
        searchScroll.scrollTop += focused.getBoundingClientRect().top - top
      } else {
        if (focused && dialog.open) search.focus({ preventScroll: true })
        searchScroll.scrollTop = 0
      }
    }
    if (!dialog.open) { update(); return null }
    // The panel and its rows share one start time, including the loading handoff.
    return changeSiteItems(resultItems(), update, () => next, searchMotion)
  })
}
function showSearchMessage(message: string, busy = false) {
  const paragraph = document.createElement('p')
  paragraph.textContent = message
  paragraph.toggleAttribute('data-search-loading', busy)
  changeSearchResults([paragraph])
}
function searchResults() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return showSearchMessage(siteText('输入关键词开始搜索', 'Start typing to search'))
  if (!index) return
  const matching = index.filter(([title, href, type, keywords]) =>
    terms.every(term => [title, href, type, keywords].join(' ').toLowerCase().includes(term)))
  const query = terms.join(' ')
  matching.sort(([a], [b]) => {
    const rank = (title: string) => title.toLowerCase() === query ? 0 : title.toLowerCase().startsWith(query) ? 1 : 2
    return rank(a) - rank(b)
  })
  if (!matching.length) return showSearchMessage(siteText('没有匹配的结果。', 'No matching results.'))
  const previous = resultLinks()
  const links = matching.slice(0, 12).map(([title, url, category]) => {
    const current = previous.find(link => link.getAttribute('href') === url && link.dataset.title === title)
    if (current) return current
    const anchor = document.createElement('a')
    const copy = document.createElement('span')
    const heading = document.createElement('span')
    const type = document.createElement('span')
    const glyph = url.includes('/components/') ? 'component' : url.includes('/templates/') ? 'template' : url.includes('/themes/') ? 'theme' : 'docs'
    const artwork = dialog.querySelector<HTMLTemplateElement>(`[data-search-glyph="${glyph}"]`)
    copy.className = 'search-row-copy'
    heading.className = 'search-result-title'
    type.className = 'search-category'
    anchor.href = url
    anchor.dataset.title = title
    heading.textContent = title
    type.textContent = category
    copy.append(heading, type)
    if (artwork) anchor.append(artwork.content.cloneNode(true))
    anchor.append(copy)
    return anchor
  })
  if (previous.length === links.length && links.every((link, at) => link === previous[at])) return
  changeSearchResults(links)
}
function openSearch(trigger?: HTMLElement) {
  if (!dialog.open) {
    const focused = document.activeElement
    searchOpener = trigger ?? (focused instanceof HTMLElement && focused !== document.body ? focused : searchButton ?? undefined)
    if (unlockSearchScroll) dialog.showModal()
    else unlockSearchScroll = showModalWithScrollLock(dialog)
  }
  search.focus({ preventScroll: true })
  if (!search.value.trim()) searchResults()
  if (index) return searchResults()
  if (loading) return
  results.setAttribute('aria-busy', 'true')
  const placeholder = window.setTimeout(() => {
    if (search.value.trim()) showSearchMessage(siteText('正在加载搜索索引…', 'Loading the search index…'), true)
  }, 150)
  loading = fetch(siteText('/search-index.json', '/en/search-index.json'))
    .then(async response => {
      if (!response.ok) throw new Error('Search index unavailable')
      index = await response.json() as SearchResult[]
      searchResults()
    })
    .catch(() => showSearchMessage(siteText('搜索暂不可用。关闭窗口后可重新试一次。', 'Search is unavailable. Close this window and try again.')))
    .finally(() => {
      window.clearTimeout(placeholder)
      loading = undefined
      results.removeAttribute('aria-busy')
    })
}
searchButton?.addEventListener('click', () => openSearch(searchButton))
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
  }
})
search.addEventListener('input', searchResults)
searchForm?.addEventListener('submit', event => event.preventDefault())
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close()
})
dialog.addEventListener('close', () => {
  if (dialog.open) return
  unlockSearchScroll?.()
  unlockSearchScroll = undefined
  search.value = ''
  if (searchOpener?.isConnected) searchOpener.focus({ preventScroll: true })
  searchOpener = undefined
})
dialog.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault()
    dialog.close()
    return
  }
  const links = resultLinks()
  const at = links.indexOf(document.activeElement as HTMLAnchorElement)
  if (event.key === 'ArrowDown' && links.length) {
    event.preventDefault()
    links[(at + 1) % links.length].focus()
  }
  if (event.key === 'ArrowUp' && at >= 0) {
    event.preventDefault()
    if (at === 0) search.focus()
    else links[at - 1].focus()
  }
  if (event.key === 'Enter' && event.target === search && links.length) {
    event.preventDefault()
    links[0].click()
  }
})

const compactViewport = matchMedia('(width < 768px)')
const outline = document.querySelector<HTMLSelectElement>('[data-site-outline]')
outline?.addEventListener('change', () => {
  const target = document.getElementById(outline.value)
  if (!target) return
  target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  history.pushState(null, '', '#' + encodeURIComponent(outline.value))
})
const header = document.querySelector<HTMLElement>('.topbar')
const headerRow = header?.querySelector<HTMLElement>('.topbar-row')
const desktopNav = header?.querySelector<HTMLElement>('.topnav')
const mobileNav = document.querySelector<HTMLDialogElement>('.mobile-nav')
const mobileNavButton = header?.querySelector<HTMLButtonElement>('[data-mobile-nav-open]')
const mobileNavSidebar = mobileNav?.querySelector('[data-mobile-nav-sidebar]')
const sideNav = document.querySelector<HTMLElement>('.docs-rail, .component-library__rail')
if (header && headerRow) {
  const trackLayout = () => {
    observeNavigationReflow(header, headerRow, {
      start: headerRow.querySelector('.brand'), center: desktopNav ?? null, end: headerRow.querySelector('.top-actions'),
    })
    let previous = 0
    const syncOffset = () => {
      const height = header.getBoundingClientRect().height
      if (!height || height === previous) return
      previous = height
      root.style.setProperty('--site-header-offset', height + 'px')
    }
    syncOffset()
    // Read after the reflow observer has installed the header's current animation.
    observeResize(header, window, () => queueMicrotask(syncOffset))
  }
  // The first measurement must use the styled header, including on a cold WebKit load.
  if (getComputedStyle(headerRow).position === 'relative') trackLayout()
  else window.addEventListener('load', trackLayout, { once: true })
}
document.addEventListener('click', event => {
  if (event.defaultPrevented || !(event.target instanceof Element)) return
  const summary = event.target.closest('details[data-site-disclosure] > summary')
  const details = summary?.parentElement
  if (!(details instanceof HTMLDetailsElement)) return
  event.preventDefault()
  setSiteDisclosure(details, !details.open)
})
const libraryInstall = document.querySelector<HTMLDetailsElement>('.library-install')
if (libraryInstall) {
  document.addEventListener('pointerdown', event => {
    if (libraryInstall.open && !libraryInstall.contains(event.target as Node)) setSiteDisclosure(libraryInstall, false)
  })
  libraryInstall.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !libraryInstall.open) return
    event.preventDefault()
    setSiteDisclosure(libraryInstall, false)
    libraryInstall.querySelector('summary')?.focus({ preventScroll: true })
  })
}
if (mobileNav && mobileNavButton && mobileNavSidebar) {
  const sidebarPosition = document.createComment('Side navigation')
  sideNav?.before(sidebarPosition)
  let unlockMobileScroll: (() => void) | undefined
  mobileNavButton.addEventListener('click', () => {
    if (mobileNav.open) return
    if (sideNav) mobileNavSidebar.append(sideNav)
    mobileNavButton.setAttribute('aria-expanded', 'true')
    unlockMobileScroll = showModalWithScrollLock(mobileNav)
  })
  mobileNav.addEventListener('click', event => {
    if (event.target === mobileNav) mobileNav.close()
  })
  mobileNav.addEventListener('close', () => {
    if (mobileNav.open) return
    if (sideNav) sidebarPosition.after(sideNav)
    unlockMobileScroll?.()
    unlockMobileScroll = undefined
    mobileNavButton.setAttribute('aria-expanded', 'false')
    const focusTarget = compactViewport.matches ? mobileNavButton : desktopNav?.querySelector<HTMLElement>('a[aria-current], a')
    focusTarget?.focus({ preventScroll: true })
  })
  compactViewport.addEventListener('change', event => {
    if (!event.matches && mobileNav.open) mobileNav.close()
  })
}

function trackFilterSelection(buttons: HTMLButtonElement[]) {
  const group = buttons[0]?.parentElement
  if (!group) return () => {}
  const indicator = document.createElement('span')
  indicator.dataset.siteFilterIndicator = ''
  indicator.setAttribute('aria-hidden', 'true')
  indicator.hidden = true
  group.prepend(indicator)
  group.dataset.siteFilterSelection = ''
  function update() {
    const selected = buttons.find(button => button.getAttribute('aria-pressed') === 'true')
    indicator.hidden = !selected?.offsetWidth
    if (!selected || indicator.hidden) return
    indicator.style.width = `${selected.offsetWidth}px`
    indicator.style.height = `${selected.offsetHeight}px`
    indicator.style.translate = `${selected.offsetLeft}px ${selected.offsetTop}px`
  }
  for (const target of [group, ...buttons]) observeResize(target, window, update)
  update()
  return update
}

const catalogFilter = document.querySelector<HTMLInputElement>('#component-filter')
if (catalogFilter) {
  const catalog = document.querySelector<HTMLElement>('[data-catalog-results]')!
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-component-card]'))
  const groups = Array.from(document.querySelectorAll<HTMLElement>('[data-group]'))
  const count = document.querySelector<HTMLElement>('[data-count]')!
  const empty = document.querySelector<HTMLElement>('[data-no-components]')!
  function filterComponents() {
    const terms = catalogFilter!.value.trim().toLowerCase().split(/\s+/)
    const visible = new Set(cards.filter(card => terms.every(term => card.dataset.query!.toLowerCase().includes(term))))
    const anchor = changeSiteHeight(catalog, () => changeSiteItems([...cards, empty], () => {
      for (const card of cards) card.hidden = !visible.has(card)
      for (const group of groups) group.hidden = !group.querySelector('[data-component-card]:not([hidden])')
      empty.hidden = visible.size !== 0
    }, () => [...visible, empty], { departures: true }))
    setSiteText(count, siteCount(visible.size, '组件', 'components'), anchor)
  }
  catalogFilter.addEventListener('input', filterComponents)
}

const templateFilter = document.querySelector<HTMLInputElement>('#template-filter')
if (templateFilter) {
  const catalog = document.querySelector<HTMLElement>('[data-catalog-results]')!
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-template-card]'))
  const categories = Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-template-category]'))
  const moveSelection = trackFilterSelection(categories)
  const count = document.querySelector<HTMLElement>('[data-template-count]')!
  const unit = count.dataset.templateUnit ?? '模板'
  const empty = document.querySelector<HTMLElement>('[data-no-templates]')!
  const url = new URL(window.location.href)
  let category = categories.find(button => button.dataset.templateCategory === url.searchParams.get('category'))?.dataset.templateCategory ?? 'all'
  templateFilter.value = url.searchParams.get('q') ?? ''

  function filterTemplates(save = false) {
    const query = templateFilter!.value.trim()
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    const visible = new Set(cards.filter(card => (category === 'all' || card.dataset.templateCard === category)
      && terms.every(term => card.dataset.query?.toLowerCase().includes(term))))
    function update() {
      for (const card of cards) card.hidden = !visible.has(card)
      for (const button of categories) button.setAttribute('aria-pressed', String(button.dataset.templateCategory === category))
      moveSelection()
      empty.hidden = visible.size !== 0
    }
    if (save) {
      const anchor = changeSiteHeight(catalog,
        () => changeSiteItems([...cards, empty], update, () => [...visible, empty], { departures: true }))
      setSiteText(count, siteCount(visible.size, unit, unit.toLowerCase()), anchor)
      const next = new URL(window.location.href)
      if (category === 'all') next.searchParams.delete('category')
      else next.searchParams.set('category', category)
      if (query) next.searchParams.set('q', query)
      else next.searchParams.delete('q')
      history.replaceState(history.state, '', next)
    } else {
      update()
      count.textContent = siteCount(visible.size, unit, unit.toLowerCase())
    }
  }
  templateFilter.addEventListener('input', () => filterTemplates(true))
  for (const button of categories) button.addEventListener('click', () => {
    category = button.dataset.templateCategory ?? 'all'
    filterTemplates(true)
  })
  filterTemplates()
  document.querySelector<HTMLElement>('[data-template-tools]')?.removeAttribute('inert')
}
installTemplateGalleryPreview()

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  const label = button.querySelector<HTMLElement>('[data-site-action-label]')!
  let reset: ReturnType<typeof setTimeout> | undefined
  let request = 0
  button.addEventListener('click', async () => {
    const text = button.closest('.code-block')?.querySelector('code')?.textContent
    if (!text) return
    const current = ++request
    clearTimeout(reset)
    const result = await copyText(text)
    if (current !== request) return
    setSiteText(label, result ? siteText('已复制', 'Copied') : siteText('重试复制', 'Try again'))
    reset = setTimeout(() => { setSiteText(label, siteText('复制', 'Copy')) }, 1600)
  })
}

const islands = Array.from(document.querySelectorAll<HTMLElement>('[data-island]'))
for (const thumbnail of document.querySelectorAll<HTMLElement>('.template-thumbnail')) {
  const fit = () => thumbnail.style.setProperty('--template-zoom', String(thumbnail.clientWidth / 960))
  fit()
  observeResize(thumbnail, window, fit)
}
const deferredIslands = new Map<Element, () => void>()
const islandObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    const load = deferredIslands.get(entry.target)
    deferredIslands.delete(entry.target)
    islandObserver?.unobserve(entry.target)
    load?.()
  }
}, { rootMargin: '150px' }) : undefined
islands.forEach((island, index) => {
  let failure: unknown
  function report(error: unknown, restoreFocus?: boolean) {
    failure = error
    console.error(error)
    showIslandError(island, load, restoreFocus)
  }
  async function load() {
    island.dataset.islandState = 'loading'
    island.setAttribute('aria-busy', 'true')
    try {
      if (failure) await retrySiteStylesheet(failure)
      failure = undefined
      const { mount } = await import('./islands')
      await mount(island, index, report)
    } catch (error) { report(error) }
  }
  if (islandObserver && island.hasAttribute('data-island-lazy')) {
    deferredIslands.set(island, () => { void load() })
    islandObserver.observe(island)
  } else void load()
})

const coverageSelect = document.querySelector<HTMLSelectElement>('#design-coverage-status')
const coverageQuery = document.querySelector<HTMLInputElement>('#design-coverage-query')
const coverageCount = document.querySelector<HTMLElement>('[data-coverage-count]')
const noCoverage = document.querySelector<HTMLElement>('[data-no-coverage]')
if (coverageSelect && coverageQuery && coverageCount && noCoverage) {
  const groups = [...document.querySelectorAll<HTMLDetailsElement>('.design-coverage')].map(group => ({
    group, frame: group.parentElement!, heading: group.querySelector('summary')!, rows: [...group.querySelectorAll<HTMLElement>('[data-coverage]')].map(cell => {
      const row = cell.closest('tr')!
      return { row, status: cell.dataset.coverage, query: row.textContent?.toLowerCase() ?? '' }
    }),
  }))
  let openBeforeFilter: Set<HTMLDetailsElement> | undefined
  coverageSelect.closest<HTMLElement>('[data-coverage-filter]')?.removeAttribute('hidden')
  const filterCoverage = () => {
    const status = coverageSelect.value
    const terms = coverageQuery.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const filtering = Boolean(status || terms.length)
    if (filtering && !openBeforeFilter) openBeforeFilter = new Set(groups.map(item => item.group).filter(group => group.open))
    const moving = groups.flatMap(({ heading, group, rows }) => [heading, ...(group.open ? rows.map(entry => entry.row) : [])])
    let matches = 0
    const anchor = changeSiteItems([...moving, noCoverage], () => {
      for (const { group, frame, rows } of groups) {
        let visible = 0
        for (const entry of rows) {
          const { row } = entry
          row.hidden = Boolean(status && entry.status !== status) || !terms.every(term => entry.query.includes(term))
          if (!row.hidden) visible++
        }
        setSiteDisclosure(group, filtering ? visible > 0 : openBeforeFilter?.has(group) ?? group.open, false)
        frame.hidden = visible === 0
        matches += visible
      }
      if (!filtering) openBeforeFilter = undefined
      noCoverage.hidden = matches !== 0
    }, () => [...groups.filter(({ frame }) => !frame.hidden).flatMap(({ group, heading, rows }) =>
      [heading, ...(group.open ? rows.filter(({ row }) => !row.hidden).map(entry => entry.row) : [])]), noCoverage])
    setSiteText(coverageCount, matches + ' 项', anchor)
  }
  coverageSelect.addEventListener('change', filterCoverage)
  coverageQuery.addEventListener('input', filterCoverage)
}
