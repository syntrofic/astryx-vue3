export function installComponentReferenceTabs() {
  const list = document.querySelector<HTMLElement>('[data-component-reference-tabs]')
  if (!list) return
  const tabs = [...list.querySelectorAll<HTMLAnchorElement>('a[data-reference-tab]')]
  const panels = new Map(tabs.map(tab => [tab, document.getElementById(tab.getAttribute('aria-controls') ?? '')]))

  function select(requested?: string | null, save = false) {
    const active = tabs.find(tab => tab.dataset.referenceTab === requested) ?? tabs[0]
    for (const tab of tabs) {
      const selected = tab === active
      tab.tabIndex = selected ? 0 : -1
      tab.setAttribute('aria-selected', String(selected))
      const panel = panels.get(tab)
      if (panel) panel.hidden = !selected
    }
    if (save) {
      const url = new URL(location.href)
      const key = active.dataset.referenceTab
      if (key && key !== 'overview') url.searchParams.set('tab', key)
      else url.searchParams.delete('tab')
      history.replaceState(history.state, '', url)
    }
  }

  const readUrl = () => select(new URL(location.href).searchParams.get('tab'))
  readUrl()
  window.addEventListener('popstate', readUrl)
  list.addEventListener('click', event => {
    const tab = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-reference-tab]') : null
    if (!tab || event.defaultPrevented || event.button !== 0 || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
    event.preventDefault()
    select(tab.dataset.referenceTab, true)
  })
  list.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const current = tabs.indexOf(event.target as HTMLAnchorElement)
    if (current < 0) return
    const rtl = getComputedStyle(list).direction === 'rtl'
    const step = event.key === 'ArrowRight' ? (rtl ? -1 : 1)
      : event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0
    const index = step ? (current + step + tabs.length) % tabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1
    if (index < 0) return
    event.preventDefault()
    select(tabs[index].dataset.referenceTab, true)
    tabs[index].focus()
  })
}
