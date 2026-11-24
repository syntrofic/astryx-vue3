import { createApp, defineComponent, h, nextTick, type Component, type VNode } from 'vue'
import { compileScript, compileStyle, compileTemplate, parse } from '@vue/compiler-sfc/dist/compiler-sfc.esm-browser.js'
import { ElementTypes } from '@vue/compiler-dom'
import { NodeTypes, type NodeTransform } from '@vue/compiler-core'
import ts from 'typescript'
import * as Vue from 'vue'
import * as UI from '../../src'
import { standardTemplates } from '../template-catalog.mjs'
import { templateDemos } from '../template-demos'
import { playgroundPreviewTokens, playgroundOverrideRules } from '../playground-theme'
import { brandPresetRules, brandThemeStyle, createStandardBrandTheme, type StandardBrandPreset } from '../../src/platform/theme-workspace'
import * as galleryImages from '../astryx-gallery-images.json'
import * as identityData from '../astryx-identity-data.json'
import * as themeShowcaseContent from '../astryx-theme-showcase-content.json'
import * as operationsData from '../astryx-operations-data.json'
import * as offeringsData from '../astryx-offerings-data.json'
import * as tableFilterJobs from '../astryx-table-filter-jobs.json'
import * as tableTemplateData from '../astryx-table-template-data.json'
import * as generatedData from '../astryx/generated.json'
import * as chatNavData from '../astryx/chat-nav.json'
import * as displayData from '../astryx/display.json'
import * as inputsData from '../astryx/inputs-data.json'
import * as overlaysData from '../astryx/overlays.json'
import * as componentCatalog from '../astryx/docs-component-catalog.json'
import * as collectionData from '../astryx-collection-data.json'
import * as shellLayout from '../../src/internal/shell-layout'

type FrameMessage =
  | { type: 'compile'; version: number; source: string }
  | { type: 'state'; mode: 'light' | 'dark'; viewport: 'desktop' | 'tablet' | 'mobile'; preset: string; targeting: boolean; theme: ThemeInput | null }
  | { type: 'clear-selection' }
type ThemeInput = { tokens: Record<string, string>; overrides: Record<string, Record<string, string>> }
type PreviewPort = MessagePort

const templates = new Map(standardTemplates.map(template => [template.id, template]))
const localModules: Record<string, Record<string, unknown>> = {
  './astryx-gallery-images.json': galleryImages,
  './astryx-identity-data.json': identityData,
  './astryx-theme-showcase-content.json': themeShowcaseContent,
  './astryx-operations-data.json': operationsData,
  './astryx-offerings-data.json': offeringsData,
  './astryx-table-filter-jobs.json': tableFilterJobs,
  './astryx-table-template-data.json': tableTemplateData,
  './astryx/generated.json': generatedData,
  './astryx/chat-nav.json': chatNavData,
  './astryx/display.json': displayData,
  './astryx/inputs-data.json': inputsData,
  './astryx/overlays.json': overlaysData,
  './astryx/docs-component-catalog.json': componentCatalog,
  './astryx-collection-data.json': collectionData,
  '../src/internal/shell-layout': shellLayout as Record<string, unknown>,
}
let port: PreviewPort | undefined
let loaded = document.readyState === 'complete'
let currentApp: ReturnType<typeof createApp> | undefined
let rootInstance: { $?: { subTree?: VNode } } | null = null
let currentStyles: HTMLStyleElement[] = []
let latestVersion = 0
let targeting = false
let hovered: HTMLElement | undefined
let selectedNode: HTMLElement | undefined
let selectedNodeObserver: ResizeObserver | undefined
let selectedRectFrame = 0
let customTheme: ThemeInput | null = null
let currentPreset: StandardBrandPreset = 'neutral'
let appliedTokenNames = new Set<string>()
let appHost = document.querySelector<HTMLElement>('#app')!
let treeObserver: MutationObserver | undefined
let themeStyle: HTMLStyleElement | undefined

function send(payload: Record<string, unknown>) { port?.postMessage(payload) }
function reportError(version: number, phase: 'compile' | 'runtime', error: unknown) {
  send({ type: 'error', version, phase, message: error instanceof Error ? error.message : String(error) })
}

window.addEventListener('load', () => { loaded = true; if (port) send({ type: 'ready' }) }, { once: true })
window.addEventListener('message', event => {
  if (event.source !== window.parent || (event.data as { type?: string })?.type !== 'syntrofic-playground-connect' || !event.ports[0] || port) return
  port = event.ports[0]
  port.onmessage = message => {
    const data = message.data as FrameMessage
    if (data?.type === 'compile') void compileAndMount(data)
    else if (data?.type === 'state') applyState(data)
    else if (data?.type === 'clear-selection') clearSelectedNode(false)
  }
  port.start()
  if (loaded) send({ type: 'ready' })
})

const nonce = new URLSearchParams(location.hash.slice(1)).get('nonce')
function announce() {
  if (!port) window.parent.postMessage({ type: 'syntrofic-playground-hello', nonce }, '*')
}
announce()
const announceTimer = window.setInterval(() => { if (port) clearInterval(announceTimer); else announce() }, 350)

function applyState(state: Extract<FrameMessage, { type: 'state' }>) {
  document.documentElement.dataset.syTheme = state.mode
  document.body.dataset.viewport = state.viewport
  document.body.classList.toggle('pg-targeting', state.targeting)
  targeting = state.targeting
  customTheme = state.theme
  currentPreset = state.preset as StandardBrandPreset
  const theme = createStandardBrandTheme(currentPreset)
  const allTokens = playgroundPreviewTokens({ ...brandThemeStyle(theme, state.mode), ...(customTheme?.tokens ?? {}) })
  for (const name of appliedTokenNames) document.documentElement.style.removeProperty(name)
  appliedTokenNames = new Set()
  for (const [name, value] of Object.entries(allTokens)) {
    if (/^--sy-[\w-]+$/.test(name) && typeof value === 'string') {
      document.documentElement.style.setProperty(name, value)
      appliedTokenNames.add(name)
    }
  }
  updateThemeOverrides()
  updateTargetStyles()
}

function updateThemeOverrides() {
  themeStyle ??= document.createElement('style')
  const scope = '#app[data-pg-scope="preview"]'
  const theme = createStandardBrandTheme(currentPreset)
  themeStyle.textContent = `${brandPresetRules(theme, scope)}\n${playgroundOverrideRules(customTheme?.overrides ?? {}, scope)}`
  if (!themeStyle.isConnected) document.head.append(themeStyle)
}

function parseMeta(value?: string) {
  if (!value) return undefined
  try { return JSON.parse(value) as { start: number; end: number; name: string } } catch { return undefined }
}

function updateTargetStyles() {
  if (!targeting) {
    hovered?.removeAttribute('data-pg-hovered')
    hovered = undefined
    document.querySelectorAll('[data-pg-selected]').forEach(element => element.removeAttribute('data-pg-selected'))
  }
}

function reportSelectedRect() {
  if (!selectedNode?.isConnected) {
    clearSelectedNode()
    return
  }
  const rect = selectedNode.getBoundingClientRect()
  send({ type: 'selection-rect', rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } })
}

function clearSelectedNode(notify = true) {
  if (selectedNode && notify) send({ type: 'selection-lost' })
  selectedNode?.removeAttribute('data-pg-selected')
  selectedNode = undefined
  selectedNodeObserver?.disconnect()
  selectedNodeObserver = undefined
}

function scheduleSelectedRect() {
  if (!selectedNode || selectedRectFrame) return
  selectedRectFrame = requestAnimationFrame(() => {
    selectedRectFrame = 0
    reportSelectedRect()
  })
}

document.addEventListener('scroll', scheduleSelectedRect, true)
window.addEventListener('resize', scheduleSelectedRect)
window.visualViewport?.addEventListener('scroll', scheduleSelectedRect)
window.visualViewport?.addEventListener('resize', scheduleSelectedRect)

function selectable(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLElement>('[data-pg-node]') ?? undefined : undefined
}

document.addEventListener('pointermove', event => {
  if (!targeting) return
  const element = selectable(event.target)
  if (hovered === element) return
  hovered?.removeAttribute('data-pg-hovered')
  hovered = element
  hovered?.setAttribute('data-pg-hovered', '')
}, true)
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  if (targeting) {
    event.preventDefault()
    event.stopPropagation()
  }
  send({ type: 'escape' })
}, true)
document.addEventListener('pointerdown', event => {
  if (!targeting) return
  const element = selectable(event.target)
  const meta = parseMeta(element?.dataset.pgNode)
  if (!element || !meta) return
  event.preventDefault()
  event.stopImmediatePropagation()
  document.querySelectorAll('[data-pg-selected]').forEach(candidate => candidate.removeAttribute('data-pg-selected'))
  selectedNode = element
  selectedNodeObserver?.disconnect()
  if (typeof ResizeObserver !== 'undefined') {
    selectedNodeObserver = new ResizeObserver(scheduleSelectedRect)
    selectedNodeObserver.observe(element)
  }
  element.setAttribute('data-pg-selected', '')
  const rect = element.getBoundingClientRect()
  send({ type: 'select', ...meta, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } })
}, true)

const nodeTransform: NodeTransform = node => {
  if (node.type !== NodeTypes.ELEMENT || node.tagType !== ElementTypes.COMPONENT) return
  const sourceStart = Number(node.loc.start.offset)
  const sourceEnd = Number(node.loc.end.offset)
  const meta = JSON.stringify({ start: templateOffset + sourceStart, end: templateOffset + sourceEnd, name: node.tag })
  node.props.push({
    type: NodeTypes.ATTRIBUTE,
    name: 'data-pg-node',
    nameLoc: node.loc,
    loc: node.loc,
    value: { type: NodeTypes.TEXT, content: meta, loc: node.loc },
  })
}
let templateOffset = 0
appHost.dataset.pgScope = 'preview'

function importBindings(code: string, modules: Record<string, Record<string, unknown>>, normalScript = false) {
  const source = ts.createSourceFile('Playground.ts', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const replacements: Array<{ start: number; end: number; text: string }> = []
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      const specifier = ts.isStringLiteral(statement.moduleSpecifier) ? statement.moduleSpecifier.text : ''
      const clause = statement.importClause
      if (!clause || clause.isTypeOnly) throw new Error('Side-effect imports are outside the local preview scope.')
      const moduleName = specifier === 'vue' ? '__vue' : `__modules[${JSON.stringify(specifier)}]`
      if (specifier !== 'vue' && !modules[specifier]) throw new Error(`Import "${specifier}" is outside the local preview scope.`)
      const bindings: string[] = []
      if (clause.name) bindings.push(`const ${clause.name.text} = ${moduleName}.default;`)
      if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings)) bindings.push(`const ${clause.namedBindings.name.text} = ${moduleName};`)
      if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
        for (const element of clause.namedBindings.elements) {
          if (element.isTypeOnly) continue
          const imported = element.propertyName?.text ?? element.name.text
          bindings.push(`const ${element.name.text} = ${moduleName}[${JSON.stringify(imported)}];`)
        }
      }
      replacements.push({ start: statement.getStart(source), end: statement.end, text: bindings.join('\n') })
    } else if (ts.isExportAssignment(statement)) {
      replacements.push({ start: statement.getStart(source), end: statement.end, text: normalScript
        ? `const __sfc_main = (${statement.expression.getText(source)});`
        : `return (${statement.expression.getText(source)});` })
    } else if (ts.canHaveModifiers(statement) && ts.getModifiers(statement)?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) {
      throw new Error('Named module exports are not supported in the preview.')
    }
  }
  let body = code
  for (const replacement of replacements.reverse()) body = body.slice(0, replacement.start) + replacement.text + body.slice(replacement.end)
  return normalScript ? body + '\nreturn __sfc_main;' : body
}

async function resolveModule(specifier: string) {
  if (specifier in localModules) return localModules[specifier]
  if (specifier === '@syntrofic/ui' || specifier === '../src' || specifier === '../../src') return UI as unknown as Record<string, unknown>
  const templateSlug = /^@syntrofic\/ui\/templates\/([\w-]+)$/.exec(specifier)?.[1]
  if (templateSlug) {
    const template = templates.get(templateSlug)
    const load = template && templateDemos[template.island as keyof typeof templateDemos]
    if (!template || !load) throw new Error(`Unknown local template module "${templateSlug}".`)
    const module = await load()
    return { default: defineComponent({ name: 'PlaygroundTemplate', setup: () => () => h(module.default, { kind: templateSlug }) }) }
  }
  const sourceComponent = /^@syntrofic\/ui\/components\/(S\w+)(?:\.vue)?$/.exec(specifier)?.[1]
  if (sourceComponent && sourceComponent in UI) return { default: UI[sourceComponent as keyof typeof UI], [sourceComponent]: UI[sourceComponent as keyof typeof UI] }
  throw new Error(`Import "${specifier}" is outside the local preview scope.`)
}

async function compileAndMount(message: Extract<FrameMessage, { type: 'compile' }>) {
  clearSelectedNode()
  latestVersion = Math.max(latestVersion, message.version)
  const version = message.version
  let phase: 'compile' | 'runtime' = 'compile'
  try {
    const markedTemplate = /^\s*<!--\s*syntrofic-template:\s*([\w-]+)\s*-->/i.exec(message.source)?.[1]
    const templateKind = markedTemplate && templates.has(markedTemplate) ? markedTemplate : undefined
    const parsed = parse(message.source, { filename: 'Playground.vue' })
    if (parsed.errors.length) throw parsed.errors[0]
    const descriptor = parsed.descriptor
    if (!descriptor.template) throw new Error('Add a <template> block to your SFC.')
    if (descriptor.script?.src || descriptor.scriptSetup?.src || descriptor.styles.some(style => style.src)) throw new Error('External SFC sources are not supported in the sandbox.')
    if (descriptor.styles.some(style => /@import\b|url\(\s*['"]?https?:/i.test(style.content))) throw new Error('Remote CSS imports and assets are blocked in the sandbox.')
    const id = 'pg-' + version
    let normalScript = false
    let code: string
    if (descriptor.scriptSetup) {
      templateOffset = 0
      code = compileScript(descriptor, {
        id,
        inlineTemplate: true,
        templateOptions: { compilerOptions: { nodeTransforms: [nodeTransform] } },
      }).content
    } else {
      normalScript = true
      templateOffset = descriptor.template.loc.start.offset
      const template = compileTemplate({
        source: descriptor.template.content,
        filename: 'Playground.vue',
        id: 'data-v-' + id,
        scoped: descriptor.styles.some(style => style.scoped),
        compilerOptions: { nodeTransforms: [nodeTransform] },
      })
      if (template.errors.length) throw template.errors[0]
      code = (descriptor.script?.content ?? 'const __sfc_main = {};') + '\n'
        + template.code.replace(/export\s+function\s+render\b/, 'function render')
        + '\n__sfc_main.render = render;'
    }
    const modules: Record<string, Record<string, unknown>> = {}
    const moduleSource = ts.createSourceFile('Playground.ts', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
    for (const statement of moduleSource.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
      const specifier = statement.moduleSpecifier.text
      if (specifier !== 'vue' && !(specifier in modules)) modules[specifier] = await resolveModule(specifier)
    }
    if (version !== latestVersion) return
    const transpiled = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }, reportDiagnostics: true })
    const diagnostic = transpiled.diagnostics?.find(item => item.category === ts.DiagnosticCategory.Error)
    if (diagnostic) throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
    const executable = importBindings(transpiled.outputText, modules, normalScript)
    const component = new Function('__vue', '__modules', executable)(Vue, modules) as Component & { __scopeId?: string }
    component.__scopeId = 'data-v-' + id
    const nextStyles: HTMLStyleElement[] = []
    for (const style of descriptor.styles) {
      const result = compileStyle({ source: style.content, filename: 'Playground.vue', id: 'data-v-' + id, scoped: style.scoped })
      if (result.errors.length) throw result.errors[0]
      const node = document.createElement('style')
      node.textContent = result.code
      nextStyles.push(node)
    }
    if (version !== latestVersion) return
    currentApp?.unmount()
    currentStyles.splice(0).forEach(style => style.remove())
    treeObserver?.disconnect()
    nextStyles.forEach(style => document.head.append(style))
    currentStyles = nextStyles
    let runtimeError = false
    currentApp = createApp(component, templateKind ? { kind: templateKind } : undefined)
    for (const [name, definition] of Object.entries(UI)) {
      if (/^S[A-Z]/.test(name) && (typeof definition === 'function' || definition && typeof definition === 'object' && ('setup' in definition || 'render' in definition))) {
        currentApp.component(name, definition as Component)
      }
    }
    currentApp.config.errorHandler = error => { runtimeError = true; reportError(version, 'runtime', error) }
    phase = 'runtime'
    rootInstance = currentApp.mount(appHost) as typeof rootInstance
    await nextTick()
    annotateTree()
    const sample = appHost.firstElementChild
    const box = sample?.getBoundingClientRect()
    const stageWidth = appHost.clientWidth || window.innerWidth
    const stageHeight = appHost.clientHeight || window.innerHeight
    const centered = !templateKind && Boolean(box && box.width < stageWidth * 0.92 && box.height < stageHeight * 0.88)
    appHost.toggleAttribute('data-example-center', centered)
    treeObserver = new MutationObserver(annotateTree)
    treeObserver.observe(appHost, { childList: true, subtree: true })
    if (!runtimeError) send({ type: 'rendered', version })
  } catch (error) {
    if (version === latestVersion) reportError(version, phase, error)
  }
}

function annotateTree() {
  const root = rootInstance?.$?.subTree
  if (!root) return
  const walk = (vnode?: VNode) => {
    if (!vnode) return
    const meta = typeof vnode.props?.['data-pg-node'] === 'string' ? vnode.props['data-pg-node'] : undefined
    if (meta) {
      const subTree = vnode.component?.subTree as VNode | undefined
      const elements: Element[] = []
      const collect = (node?: VNode) => {
        if (!node) return
        if (node.el instanceof Element) elements.push(node.el)
        if (Array.isArray(node.children)) for (const child of node.children) if (typeof child === 'object') collect(child as VNode)
      }
      collect(subTree ?? vnode)
      for (const element of elements) {
        element.setAttribute('data-pg-node', meta)
        const parsed = parseMeta(meta)
        if (parsed) element.dataset.pgName = parsed.name
      }
    }
    if (vnode.component?.subTree) walk(vnode.component.subTree as VNode)
    if (Array.isArray(vnode.children)) for (const child of vnode.children) if (typeof child === 'object') walk(child as VNode)
  }
  walk(root)
}

document.head.insertAdjacentHTML('beforeend', `<style>
  html, body { height: 100%; margin: 0; }
  .pg-targeting, .pg-targeting * { cursor: crosshair !important; }
  [data-pg-hovered], [data-pg-selected] { outline: 2px solid #3178ff !important; outline-offset: 2px !important; }
  [data-pg-selected] { background-color: #1877f20f !important; }
  #app[data-example-center] { display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; background: var(--sy-canvas, var(--sy-astryx-color-background-body)); }
  #app[data-example-center] > * { flex: none; max-width: 100%; }
  body[data-viewport='mobile'] #app { width: min(100%, 402px); min-height: 100dvh; margin-inline: auto; }
  body[data-viewport='tablet'] #app { width: min(100%, 768px); min-height: 100dvh; margin-inline: auto; }
  body[data-viewport='desktop'] #app { width: 100%; min-height: 100dvh; }
</style>`)
