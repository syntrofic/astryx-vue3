import { createApp, h, nextTick, Suspense } from 'vue'
import type { Component } from 'vue'
import { settleInitialStyles } from '../src/internal/initial-styles'
import '../src/styles/index.css'
import { templateDemos } from './template-demos'
import { astryxPreview } from './astryx-preview'

const demos: Record<string, () => Promise<{ default: Component }>> = {
  'astryx-landing': () => import('./AstryxLandingHero.vue'),
  'astryx-landing-sampler': () => import('./AstryxLandingSampler.vue'),
  'astryx-playground': () => import('./PlaygroundDemo.vue'),
  'astryx-properties': () => import('./astryx-property-playground.vue'),
  theme: () => import('./ThemeDemo.vue'),
  ...templateDemos,
}

export async function mount(island: HTMLElement, index: number | string,
  report: (error: unknown, restoreFocus?: boolean) => void, signal?: AbortSignal) {
  let app: ReturnType<typeof createApp> | undefined
  let host: HTMLElement | undefined
  let failed = false
  function dispose() {
    signal?.removeEventListener('abort', dispose)
    app?.unmount()
    app = undefined
    host?.remove()
    host = undefined
  }
  function fail(error: unknown) {
    if (failed || signal?.aborted) return
    failed = true
    void nextTick(() => {
      if (signal?.aborted) return
      const restoreFocus = host?.contains(island.ownerDocument.activeElement)
      try { report(error, restoreFocus) }
      finally { dispose() }
    })
  }
  try {
    const { island: name = '', component: id, example, template: kind } = island.dataset
    const preview = { load: demos[name], props: name === 'astryx-properties' ? { component: id } :
      { ...(id !== undefined && { id }), ...(kind !== undefined && { kind }) } }
    const { load, props } = preview.load ? preview : astryxPreview(name, id, example)
    if (!load) throw new Error('Unknown example ' + name)
    const { default: component } = await load()
    if (signal?.aborted) return
    const previous = [...island.childNodes]
    const pending = document.createElement('div')
    host = pending
    pending.dataset.islandHost = 'pending'
    pending.dataset.syInitializing = ''
    pending.setAttribute('aria-hidden', 'true')
    pending.inert = true
    island.append(pending)
    function ready() {
      void nextTick(() => {
        if (failed || signal?.aborted || island.dataset.islandState === 'ready') return
        const active = island.ownerDocument.activeElement
        const restoreFocus = active && previous.some(node => node.contains(active))
        for (const node of previous) node.parentNode?.removeChild(node)
        pending.dataset.islandHost = 'ready'
        pending.removeAttribute('aria-hidden')
        pending.inert = false
        island.dataset.islandState = 'ready'
        island.removeAttribute('aria-busy')
        if (restoreFocus) {
          island.tabIndex = -1
          island.focus({ preventScroll: true })
        }
        settleInitialStyles(pending)
      })
    }
    app = createApp({ render: () => h(Suspense, { onResolve: ready }, { default: () => h(component, props) }) })
    app.config.idPrefix = 'site-' + index
    app.config.errorHandler = fail
    app.mount(pending)
    if (signal?.aborted) dispose()
    else signal?.addEventListener('abort', dispose, { once: true })
  } catch (error) {
    fail(error)
  }
}
