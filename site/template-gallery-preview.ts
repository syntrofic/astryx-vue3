import { showModalWithScrollLock } from '../src/internal/document-scroll'
import { isEnglish, siteText } from './locale'
import { showIslandError } from './motion'
import { copyText } from './clipboard'

type GalleryItem = {
  slug: string
  name: string
  description: string
  island: string
  template: string
  card: HTMLElement
  link: HTMLAnchorElement
}

export function installTemplateGalleryPreview() {
  const gallery = document.querySelector<HTMLElement>('[data-template-gallery]')
  if (!gallery) return
  const items: GalleryItem[] = [...gallery.querySelectorAll<HTMLAnchorElement>('[data-template-preview]')].flatMap(link => {
    const card = link.closest<HTMLElement>('[data-template-card]')
    const thumbnail = card?.querySelector<HTMLElement>('.template-thumbnail[data-island]')
    if (!card || !thumbnail) return []
    return [{
      slug: link.dataset.templatePreview ?? '',
      name: card.dataset.templateName ?? link.getAttribute('aria-label') ?? '',
      description: card.dataset.templateDescription ?? '',
      island: thumbnail.dataset.island ?? '',
      template: thumbnail.dataset.template ?? '',
      card,
      link,
    }]
  }).filter(item => item.slug && item.island)

  if (!items.length) return

  const dialog = document.createElement('dialog')
  dialog.className = 'template-preview-dialog'
  dialog.setAttribute('aria-labelledby', 'template-preview-title')
  dialog.innerHTML = `
    <div class="template-preview-dialog__layout">
      <header class="template-preview-dialog__header">
        <div class="template-preview-dialog__copy">
          <h2 id="template-preview-title"></h2>
          <p class="template-preview-dialog__description"></p>
        </div>
        <button class="template-preview-dialog__close" type="button" aria-label="${siteText('关闭预览', 'Close preview')}" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      </header>
      <div class="template-preview-dialog__main" role="group" aria-label="${siteText('实时预览', 'Live preview')}">
        <div class="template-preview-dialog__frame">
          <div class="template-preview-dialog__island" aria-busy="true"></div>
        </div>
      </div>
      <footer class="template-preview-dialog__footer">
        <div class="template-preview-dialog__command">
          <span>${siteText('Astryx CLI', 'Astryx CLI')}</span>
          <code class="template-preview-dialog__code"></code>
          <button class="template-preview-dialog__copy" type="button" aria-label="${siteText('复制 Astryx 命令', 'Copy Astryx command')}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg></button>
        </div>
        <a class="template-preview-dialog__open"></a>
      </footer>
    </div>`
  document.body.append(dialog)

  const previous = document.createElement('button')
  previous.className = 'template-preview-dialog__previous'
  previous.type = 'button'
  previous.setAttribute('aria-label', siteText('上一个模板', 'Previous template'))
  previous.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>'
  const next = document.createElement('button')
  next.className = 'template-preview-dialog__next'
  next.type = 'button'
  next.setAttribute('aria-label', siteText('下一个模板', 'Next template'))
  next.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'
  dialog.append(previous, next)

  const title = dialog.querySelector<HTMLElement>('#template-preview-title')!
  const description = dialog.querySelector<HTMLElement>('.template-preview-dialog__description')!
  const stage = dialog.querySelector<HTMLElement>('.template-preview-dialog__island')!
  const openLink = dialog.querySelector<HTMLAnchorElement>('.template-preview-dialog__open')!
  const command = dialog.querySelector<HTMLElement>('.template-preview-dialog__code')!
  const copyButton = dialog.querySelector<HTMLButtonElement>('.template-preview-dialog__copy')!
  const closeButton = dialog.querySelector<HTMLButtonElement>('.template-preview-dialog__close')!
  let index = -1
  let unlock: (() => void) | undefined
  let stageAbort: AbortController | undefined
  let historyOpen = false
  let suppressCloseSync = false

  function updateHistory(slug: string, push = false) {
    const url = new URL(location.href)
    url.searchParams.set('preview', slug)
    const state = history.state && typeof history.state === 'object' ? { ...history.state } : {}
    if (push) {
      state.__syTemplateGalleryPreview = slug
      history.pushState(state, '', url)
      historyOpen = true
    } else {
      if (historyOpen) state.__syTemplateGalleryPreview = slug
      history.replaceState(state, '', url)
    }
  }

  function removePreviewParameter() {
    const url = new URL(location.href)
    url.searchParams.delete('preview')
    const state = history.state && typeof history.state === 'object' ? { ...history.state } : {}
    delete state.__syTemplateGalleryPreview
    history.replaceState(state, '', url)
    historyOpen = false
  }

  function unmountPreview() {
    stageAbort?.abort()
    stageAbort = undefined
    stage.replaceChildren()
    stage.removeAttribute('aria-busy')
  }

  async function mountPreview(item: GalleryItem) {
    unmountPreview()
    const controller = new AbortController()
    stageAbort = controller
    stage.dataset.island = item.island
    stage.dataset.template = item.template
    stage.dataset.islandState = 'loading'
    stage.dataset.sitePreviewTheme = ''
    stage.dataset.syTheme = document.documentElement.dataset.syTheme ?? 'system'
    stage.dataset.syBrand = 'neutral'
    stage.setAttribute('aria-busy', 'true')
    stage.innerHTML = `<span class="template-preview-dialog__loading" role="status">${siteText('正在载入实时预览…', 'Loading live preview…')}</span>`
    try {
      const { mount } = await import('./islands')
      if (controller.signal.aborted || !dialog.open) return
      await mount(stage, 'template-dialog-' + item.slug, (error, restoreFocus) => {
        console.error(error)
        showIslandError(stage, () => { void mountPreview(item) }, restoreFocus)
      }, controller.signal)
    } catch (error) {
      if (controller.signal.aborted) return
      console.error(error)
      showIslandError(stage, () => { void mountPreview(item) })
    }
  }

  function render(nextIndex: number, push = false) {
    if (!items.length) return
    index = (nextIndex + items.length) % items.length
    const item = items[index]
    title.textContent = item.name
    description.textContent = item.description
    description.hidden = !item.description
    command.textContent = `npx @astryxdesign/cli template ${item.slug} ./src/app/${item.slug}`
    copyButton.setAttribute('aria-label', siteText('复制 Astryx 命令', 'Copy Astryx command'))
    openLink.href = (isEnglish ? '/en' : '') + '/playground/?template=' + encodeURIComponent(item.slug)
    openLink.textContent = siteText('在 Playground 中打开', 'Open in Playground')
    syncPosition()
    updateHistory(item.slug, push)
    void mountPreview(item)
  }

  function navigationItems() {
    const current = items[index]
    return items.filter(item => !item.card.hidden || item === current)
  }

  function syncPosition() {
    const visible = navigationItems()
    const at = visible.findIndex(item => item === items[index])
    previous.hidden = visible.length < 2
    next.hidden = visible.length < 2
    if (visible.length > 1) {
      previous.title = `${siteText('上一个：', 'Previous: ')}${visible[(at - 1 + visible.length) % visible.length].name}`
      next.title = `${siteText('下一个：', 'Next: ')}${visible[(at + 1) % visible.length].name}`
    }
  }

  function navigate(delta: number) {
    const visible = navigationItems()
    if (visible.length < 2) return
    const at = visible.findIndex(item => item === items[index])
    render(items.indexOf(visible[(at + delta + visible.length) % visible.length]))
  }

  function show(slug: string, push = false) {
    const found = items.findIndex(item => item.slug === slug)
    if (found < 0) return false
    render(found, push)
    if (!dialog.open) unlock = showModalWithScrollLock(dialog)
    return true
  }

  function closeFromControl() {
    if (dialog.open) dialog.close()
  }

  dialog.addEventListener('close', () => {
    unlock?.()
    unlock = undefined
    unmountPreview()
    if (suppressCloseSync) { suppressCloseSync = false; return }
    if (historyOpen) {
      historyOpen = false
      history.back()
    } else removePreviewParameter()
  })
  dialog.addEventListener('click', event => { if (event.target === dialog) closeFromControl() })
  closeButton.addEventListener('click', closeFromControl)
  previous.addEventListener('click', () => { if (index >= 0) navigate(-1) })
  next.addEventListener('click', () => { if (index >= 0) navigate(1) })
  copyButton.addEventListener('click', async () => {
    if (index < 0) return
    const copied = await copyText(command.textContent ?? '')
    copyButton.setAttribute('aria-label', copied
      ? siteText('已复制', 'Copied!')
      : siteText('无法复制命令', 'Could not copy command'))
    window.setTimeout(() => copyButton.setAttribute('aria-label', siteText('复制 Astryx 命令', 'Copy Astryx command')), 1800)
  })
  dialog.addEventListener('keydown', event => {
    const target = event.target instanceof Element ? event.target : undefined
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || (target &&
      (stage.contains(target) || target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')))) return
    if (event.key === 'ArrowLeft' && navigationItems().length > 1) { event.preventDefault(); navigate(-1) }
    else if (event.key === 'ArrowRight' && navigationItems().length > 1) { event.preventDefault(); navigate(1) }
  })

  gallery.addEventListener('click', event => {
    if (event.defaultPrevented || (event instanceof MouseEvent && event.button !== 0) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('[data-template-preview]') : null
    const action = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-template-preview-action]') : null
    if (action && gallery.contains(action)) {
      const item = items.find(entry => entry.slug === action.dataset.templatePreviewAction)
      if (!item) return
      event.preventDefault()
      if (dialog.open) render(items.indexOf(item))
      else show(item.slug, true)
      return
    }
    if (!target || !gallery.contains(target)) return
    if ((target.target && target.target !== '_self') || target.hasAttribute('download')) return
    const item = items.find(entry => entry.link === target)
    if (!item) return
    event.preventDefault()
    if (dialog.open) render(items.indexOf(item))
    else show(item.slug, true)
  })

  const filters = new MutationObserver(() => { if (dialog.open) syncPosition() })
  for (const item of items) filters.observe(item.card, { attributes: true, attributeFilter: ['hidden'] })

  window.addEventListener('popstate', () => {
    const slug = new URL(location.href).searchParams.get('preview')
    if (slug) {
      historyOpen = Boolean(history.state?.__syTemplateGalleryPreview)
      show(slug)
    } else if (dialog.open) {
      historyOpen = false
      suppressCloseSync = true
      dialog.close()
    }
  })

  const initialSlug = new URL(location.href).searchParams.get('preview')
  if (initialSlug && !show(initialSlug)) removePreviewParameter()
}
