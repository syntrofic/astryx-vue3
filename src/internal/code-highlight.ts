import { h, type VNodeChild } from 'vue'
import { common, createLowlight } from 'lowlight'

const lowlight = createLowlight(common)
const aliases: Record<string, string> = {
  vue: 'xml', jsx: 'javascript', tsx: 'typescript', shell: 'bash', sh: 'bash', text: 'plaintext', txt: 'plaintext',
}
type HighlightNode = ReturnType<typeof lowlight.highlight>['children'][number]

function displayNode(node: HighlightNode): VNodeChild {
  if (node.type === 'text') return node.value
  if (node.type === 'element') {
    return h('span', { class: node.properties.className }, node.children.map(displayNode))
  }
  return null
}

export function renderCode(code: string, language?: string): VNodeChild[] {
  const name = language?.trim().toLowerCase()
  if (!name || code.length > 150_000) return [code]
  const syntax = aliases[name] ?? name
  if (!lowlight.registered(syntax)) return [code]
  try {
    return lowlight.highlight(syntax, code).children.map(displayNode)
  } catch {
    return [code]
  }
}
