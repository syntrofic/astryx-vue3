import type { Component } from 'vue'

const manual: Record<string, () => Promise<{ default: Component }>> = {
  'astryx-button': () => import('./astryx/ButtonExample.vue'),
  'astryx-text-input': () => import('./astryx/TextInputExample.vue'),
  'astryx-dialog': () => import('./astryx/DialogExample.vue'),
  'astryx-controls': () => import('./astryx/ControlExample.vue'),
}
const collections = import.meta.glob<{ default: Component }>('./astryx/{generated,chat-nav,inputs-data,display,overlays}/*.vue')

export function astryxPreview(island: string, component?: string, example?: string) {
  if (island === 'astryx-collection') {
    return {
      load: collections[`./astryx/${component}.vue`],
      props: component?.startsWith('generated/') || component?.startsWith('inputs-data/') ? {} : { example },
    }
  }
  return { load: manual[island], props: { id: component } }
}
