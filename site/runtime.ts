import './style.css'

import { copyText } from './clipboard'

const root = document.documentElement
const scheme = matchMedia('(prefers-color-scheme: dark)')
const themeButton = document.querySelector<HTMLButtonElement>('[data-theme-toggle]')!
function updateThemeButton() {
  const dark = (root.dataset.syTheme ?? (scheme.matches ? 'dark' : 'light')) === 'dark'
  themeButton.setAttribute('aria-pressed', String(dark))
  themeButton.title = dark ? '切换到浅色' : '切换到深色'
}
themeButton.addEventListener('click', () => {
  const theme = themeButton.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark'
  root.dataset.syTheme = theme
  try { localStorage.setItem('syntrofic-site-theme', theme) } catch {}
  updateThemeButton()
})
scheme.addEventListener('change', updateThemeButton)
updateThemeButton()

const dialog = document.querySelector<HTMLDialogElement>('.search-dialog')!
const search = document.querySelector<HTMLInputElement>('#site-search')!
const results = document.querySelector<HTMLElement>('[data-search-results]')!
type SearchResult = [title: string, href: string, category: string, keywords: string]
let index: SearchResult[] | undefined
let loading: Promise<void> | undefined

function showSearchMessage(message: string) {
  const paragraph = document.createElement('p')
  paragraph.textContent = message
  results.replaceChildren(paragraph)
}
function searchResults() {
  if (!index) return
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matching = index.filter(([title, href, type, keywords]) =>
    terms.every(term => [title, href, type, keywords].join(' ').toLowerCase().includes(term)))
  const query = terms.join(' ')
  matching.sort(([a], [b]) => {
    const rank = (title: string) => title.toLowerCase() === query ? 0 : title.toLowerCase().startsWith(query) ? 1 : 2
    return rank(a) - rank(b)
  })
  if (!matching.length) return showSearchMessage('没有匹配的结果。')
  results.replaceChildren(...matching.slice(0, 12).map(([title, url, category]) => {
    const anchor = document.createElement('a')
    const type = document.createElement('small')
    anchor.href = url
    type.textContent = category
    anchor.append(title, type)
    return anchor
  }))
}
function openSearch() {
  if (!dialog.open) dialog.showModal()
  search.focus()
  if (index) return searchResults()
  if (loading) return
  showSearchMessage('正在加载搜索索引…')
  loading = fetch('/search-index.json')
    .then(async response => {
      if (!response.ok) throw new Error('Search index unavailable')
      index = await response.json() as SearchResult[]
      searchResults()
    })
    .catch(() => showSearchMessage('搜索暂不可用。关闭窗口后可重新试一次。'))
    .finally(() => { loading = undefined })
}
document.querySelector('[data-search-open]')?.addEventListener('click', openSearch)
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
  }
})
search.addEventListener('input', searchResults)
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close()
})
dialog.addEventListener('keydown', event => {
  const links = Array.from(results.querySelectorAll('a'))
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

const catalogFilter = document.querySelector<HTMLInputElement>('#component-filter')
if (catalogFilter) {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-component-card]'))
  const groups = Array.from(document.querySelectorAll<HTMLElement>('[data-group]'))
  const trackButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-track]'))
  const count = document.querySelector<HTMLElement>('[data-count]')!
  const empty = document.querySelector<HTMLElement>('[data-no-components]')!
  let track = 'all'
  function filterComponents() {
    const terms = catalogFilter!.value.trim().toLowerCase().split(/\s+/)
    let visible = 0
    for (const card of cards) {
      card.hidden = (track !== 'all' && track !== card.dataset.trackName) ||
        !terms.every(term => card.dataset.query!.toLowerCase().includes(term))
      if (!card.hidden) visible++
    }
    for (const group of groups) group.hidden = !group.querySelector('[data-component-card]:not([hidden])')
    count.textContent = `${visible} 个组件`
    empty.hidden = visible !== 0
  }
  catalogFilter.addEventListener('input', filterComponents)
  for (const button of trackButtons) button.addEventListener('click', () => {
    track = button.dataset.track!
    for (const other of trackButtons) other.setAttribute('aria-pressed', String(button === other))
    filterComponents()
  })
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) button.addEventListener('click', async () => {
  const text = button.closest('.code-block')?.querySelector('code')?.textContent
  if (text && await copyText(text)) {
    button.textContent = '已复制'
    setTimeout(() => { button.textContent = '复制' }, 1600)
  }
})

const compactNav = document.querySelector<HTMLDetailsElement>('.docs-nav details')
if (compactNav && matchMedia('(max-width: 710px)').matches) compactNav.open = false
const activeDoc = document.querySelector<HTMLElement>('.docs-nav [aria-current=page]')
const docsNav = document.querySelector<HTMLElement>('.docs-nav')
if (activeDoc && docsNav && activeDoc.offsetTop >= docsNav.clientHeight) {
  docsNav.scrollTop = activeDoc.offsetTop - docsNav.clientHeight / 2
}

const islands = Array.from(document.querySelectorAll<HTMLElement>('[data-island]'))
if (islands.length) {
  import('./islands').then(({ mount }) => mount(islands)).catch(() => {
    for (const island of islands) if (!island.querySelector('*')) island.textContent = '互动示例加载失败。请刷新页面重试。'
  })
}
