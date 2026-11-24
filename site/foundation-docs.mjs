import { readFileSync } from 'node:fs'
import docs from './astryx-foundation-docs.json' with { type: 'json' }

export const foundationTopics = [
  { slug: 'tokens', title: 'Tokens', description: 'Complete reference for the semantic design tokens.' },
  { slug: 'color', title: 'Color', description: 'Semantic color tokens for surfaces, text, icons, borders, and status indicators.' },
  { slug: 'elevation', title: 'Elevation', description: 'Shadow tokens for visual elevation and inset state rings.' },
  { slug: 'motion', title: 'Motion', description: 'Duration and easing tokens for animations and transitions.' },
  { slug: 'shape', title: 'Shape', description: 'Border radius tokens for consistent component rounding.' },
  { slug: 'spacing', title: 'Spacing', description: 'Spacing scale tokens for padding, gap, and margin.' },
  { slug: 'typography', title: 'Typography', description: 'Font families, type scale, weight, line-height, and semantic text tokens.' },
]

const css = readFileSync(new URL('../src/styles/astryx/neutral.css', import.meta.url), 'utf8')
const tokenNames = [...new Set([...css.matchAll(/(--sy-astryx-[\w-]+)\s*:/g)].map(match => match[1]))]
const tokenValues = Object.fromEntries([...css.matchAll(/(--sy-astryx-[\w-]+)\s*:\s*([^;]+);/g)].map(match => [match[1], match[2].trim()]))
const categories = {
  color: ['--sy-astryx-color-'],
  elevation: ['--sy-astryx-shadow-'],
  motion: ['--sy-astryx-duration-', '--sy-astryx-ease-'],
  shape: ['--sy-astryx-radius-'],
  spacing: ['--sy-astryx-spacing-'],
  typography: ['--sy-astryx-font-family-', '--sy-astryx-font-size-', '--sy-astryx-font-weight-', '--sy-astryx-text-'],
}
const topicSectionNames = {
  color: ['Color Tokens'], elevation: ['Elevation Scale'], motion: ['Duration', 'Easing'], shape: ['Radius Scale'], spacing: ['Scale'],
  typography: ['Font Families', 'Font Sizes', 'Font Weights', 'Type Scale'],
}
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const inline = value => esc(value).replace(/`([^`]+)`/g, '<code>$1</code>')
const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
function table(topic, section = '') {
  let prefixes = categories[topic] ?? Object.values(categories).flat()
  if (topic === 'typography') {
    if (section.includes('Families')) prefixes = ['--sy-astryx-font-family-']
    else if (section.includes('Sizes')) prefixes = ['--sy-astryx-font-size-']
    else if (section.includes('Weights')) prefixes = ['--sy-astryx-font-weight-']
    else if (section.includes('Scale')) prefixes = ['--sy-astryx-text-']
  }
  const names = tokenNames.filter(name => prefixes.some(prefix => name.startsWith(prefix)))
  const colors = topic === 'color'
  return `<div class="foundation-token-table-wrap"><table class="foundation-token-table"><thead><tr><th scope="col">Token</th><th scope="col">Value</th></tr></thead><tbody>${names.map(name => `<tr><th scope="row"><code>${name.replace('--sy-astryx-', '--')}</code></th><td>${colors ? `<span class="foundation-swatch" style="background:var(${name})"></span>` : ''}<code>${esc(tokenValues[name] ?? '')}</code></td></tr>`).join('')}</tbody></table></div>`
}
function renderBlock(block) {
  if (block.type === 'prose') return `<p>${inline(block.text)}</p>`
  if (block.type === 'code') return `<figure class="foundation-code"><figcaption>${esc(block.label ?? '')}</figcaption><pre><code>${esc(block.code)}</code></pre></figure>`
  if (block.type === 'list') return `<ul>${(block.items ?? []).map(item => `<li>${inline(item)}</li>`).join('')}</ul>`
  if (block.type === 'table') return `<div class="foundation-token-table-wrap"><table class="foundation-token-table"><thead><tr>${block.headers.map(item => `<th>${esc(item)}</th>`).join('')}</tr></thead><tbody>${block.rows.map(row => `<tr>${row.map(item => `<td>${inline(item)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  return ''
}
function topicSections(topic) {
  const doc = docs[topic]
  if (!doc?.sections) {
    if (topic !== 'typography') return []
    return [
      { title: 'Overview', content: (doc.blocks ?? []).map(block => block) },
      ...topicSectionNames.typography.map(title => ({ title, content: [{ type: 'token-table', topic, section: title }] })),
    ]
  }
  return doc.sections.map(section => ({
    title: section.title,
    content: (section.content ?? []).filter(Boolean).map(block => block.type === 'token-ref' ? { type: 'token-table', topic: block.topic, section: block.section } : block),
  }))
}
function renderTopicSection(topic, section) {
  const id = slug(section.title)
  const body = section.content.map(block => block.type === 'token-table' ? table(topic === 'tokens' ? block.section.includes('Color') ? 'color' : block.section.includes('Shadow') ? 'elevation' : block.section.includes('Spacing') ? 'spacing' : block.section.includes('Radius') ? 'shape' : block.section.includes('Font') || block.section.includes('Type') ? 'typography' : 'tokens' : topic, block.section) : renderBlock(block)).join('')
  return `<section class="foundation-section" id="${id}"><h2>${esc(section.title)}</h2>${body}</section>`
}
function tokenOverviewSections() {
  const blocks = docs.tokens.blocks ?? []
  const main = blocks.map(renderBlock).join('')
  const tables = ['color', 'elevation', 'motion', 'shape', 'spacing', 'typography'].map(topic => {
    const title = foundationTopics.find(entry => entry.slug === topic).title
    return `<section class="foundation-section" id="${slug(title)}"><h2><a href="/docs/${topic}/">${title}</a></h2>${table(topic)}</section>`
  }).join('')
  return `<section class="foundation-section" id="overview"><h2>Overview</h2>${main}</section>${tables}`
}
export function foundationPageMarkup(topic, { english = false, docsLayout, intro }) {
  const item = foundationTopics.find(entry => entry.slug === topic)
  if (!item) return ''
  const headings = topic === 'tokens' ? ['Overview', ...['Color', 'Elevation', 'Motion', 'Shape', 'Spacing', 'Typography']] : topicSections(topic).map(section => section.title)
  const content = topic === 'tokens' ? tokenOverviewSections() : topicSections(topic).map(section => renderTopicSection(topic, section)).join('')
  const title = item.title
  const crumb = `<a href="/docs/">${english ? 'Docs' : '文档'}</a> / <a href="/docs/tokens/">${english ? 'Foundations' : '基础'}</a>`
  const nav = `<nav class="foundation-topic-nav" aria-label="${english ? 'Foundation topics' : '基础文档'}">${foundationTopics.map(entry => `<a href="/docs/${entry.slug}/"${entry.slug === topic ? ' aria-current="page"' : ''}>${entry.title}</a>`).join('')}</nav>`
  const page = intro(crumb, title, item.description) + `<div class="foundation-theme-preview" data-site-preview-theme data-sy-theme="light" data-sy-brand="neutral"><div class="foundation-doc">${nav}${content}<p class="foundation-source">Guidance and examples adapted from Astryx documentation. Token values use this repository’s canonical Neutral theme.</p></div></div>`
  return docsLayout('/docs/' + topic + '/', page, headings)
}
export function foundationTokenNames() { return tokenNames }
