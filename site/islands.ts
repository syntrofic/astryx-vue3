import { createApp, defineAsyncComponent } from 'vue'
import type { Component } from 'vue'
import '../src/styles/index.css'

const demos: Record<string, Component> = {
  hero: defineAsyncComponent(() => import('./HeroDemo.vue')),
  sample: defineAsyncComponent(() => import('./SampleDemo.vue')),
  component: defineAsyncComponent(() => import('./ComponentDemo.vue')),
  theme: defineAsyncComponent(() => import('./ThemeDemo.vue')),
  template: defineAsyncComponent(() => import('../src/platform/SWorkspaceTemplate.vue')),
  agent: defineAsyncComponent(() => import('./AgentDemo.vue')),
}

export function mount(islands: HTMLElement[]) {
  for (const [index, island] of islands.entries()) {
    const demo = demos[island.dataset.island ?? '']
    if (!demo) continue
    const app = createApp(demo, { id: island.dataset.component, kind: island.dataset.template })
    app.config.idPrefix = 'site-' + index
    app.config.errorHandler = (error) => {
      console.error(error)
      island.textContent = '互动示例加载失败。请刷新页面重试。'
    }
    app.mount(island)
  }
}
