import MarkdownIt, { type Token } from 'markdown-it'
import { defineAsyncComponent, h, type VNodeChild } from 'vue'
import { contentUrl } from './content-url'

const SCodeBlock = defineAsyncComponent(() => import('../components/SCodeBlock.vue'))
const parser = new MarkdownIt({ html: false, linkify: true })
parser.validateLink = url => contentUrl(url) !== undefined
const allowed = new Set([
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'em', 'strong', 's',
  'a', 'table', 'thead', 'tbody', 'tr', 'td', 'th',
])

export interface MarkdownDisplayOptions {
  externalLinks?: boolean
  copyCode?: boolean
  copyLabel?: string
  copiedLabel?: string
  failureLabel?: string
  scrollLabel?: string
  tableLabel?: string
}

export function markdownBlocks(source: string) {
  const blocks: Token[][] = []
  let pending: Token[] = []
  let depth = 0
  for (const token of parser.parse(source, {})) {
    pending.push(token)
    depth += token.nesting
    if (depth === 0) {
      blocks.push(pending)
      pending = []
    }
  }
  return blocks
}

function attributes(token: Token, options: MarkdownDisplayOptions): Record<string, unknown> {
  const title = token.attrGet('title')
  if (token.tag === 'a') {
    const href = contentUrl(token.attrGet('href'))
    const blank = options.externalLinks && href && /^(https?:)?\/\//i.test(href)
    return { href, title, target: blank ? '_blank' : undefined, rel: blank ? 'noopener noreferrer' : undefined }
  }
  if (token.tag === 'ol') return { start: token.attrGet('start') }
  if (token.tag === 'th' || token.tag === 'td') {
    const align = /^text-align:(left|center|right)$/.exec(String(token.attrGet('style') ?? ''))
    if (align) return { style: { textAlign: align[1] } }
  }
  return {}
}

export function markdownNodes(tokens: readonly Token[], options: MarkdownDisplayOptions): VNodeChild[] {
  const root: VNodeChild[] = []
  const parents: { token: Token; children: VNodeChild[]; task: boolean }[] = []
  const add = (child: VNodeChild) => (parents.at(-1)?.children ?? root).push(child)
  for (const token of tokens) {
    if (token.nesting === 1 && allowed.has(token.tag)) {
      parents.push({ token, children: [], task: false })
    } else if (token.nesting === -1 && parents.at(-1)?.token.tag === token.tag) {
      const parent = parents.pop()!
      const attrs = attributes(parent.token, options)
      if (parent.task) attrs.class = 'sy-markdown__task'
      const node = parent.token.hidden ? parent.children : h(token.tag, attrs, parent.children)
      add(token.tag === 'table' ? h('div', { class: 'sy-markdown__table', tabindex: 0, role: 'region', 'aria-label': options.tableLabel }, [node]) : node)
    } else if (token.type === 'inline') {
      const inline = token.children ?? []
      const current = parents.at(-1)
      const item = parents.at(-2)
      const first = inline[0]
      const task = item?.token.tag === 'li' && current?.token.hidden && first?.type === 'text'
        ? /^\[([xX ])\]\s+/.exec(first.content) : null
      if (task && item && first) {
        item.task = true
        add(h('input', { type: 'checkbox', disabled: true, tabindex: -1, checked: task[1] !== ' ' }))
        add(first.content.slice(task[0].length))
        add(markdownNodes(inline.slice(1), options))
      } else add(markdownNodes(inline, options))
    } else if (token.type === 'fence' || token.type === 'code_block') {
      add(h(SCodeBlock, {
        code: token.content.replace(/\n$/, ''),
        language: /^[\w+.-]{1,40}/.exec(token.info.trim())?.[0],
        copyable: options.copyCode,
        copyLabel: options.copyLabel, copiedLabel: options.copiedLabel, failureLabel: options.failureLabel,
        scrollLabel: options.scrollLabel,
      }))
    } else if (token.type === 'image') {
      const src = contentUrl(token.attrGet('src'), true)
      add(src ? h('img', { src, alt: token.content, title: token.attrGet('title'), loading: 'lazy' }) : token.content)
    } else if (token.type === 'code_inline') {
      add(h('code', token.content))
    } else if (token.type === 'hardbreak') {
      add(h('br'))
    } else if (token.type === 'hr') {
      add(h('hr'))
    } else if (token.type === 'softbreak') {
      add('\n')
    } else if (token.content) {
      add(token.content)
    }
  }
  return root
}
