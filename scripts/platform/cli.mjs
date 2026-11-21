#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { access, readFile, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { basename, resolve } from 'node:path'
import { component, docsBundle, documentEntry, matchRecords } from './catalog.mjs'
import { installPro } from './pro-install.mjs'
import { designKit } from './design-kit.mjs'
import { migrationPlan, updateLegacyImports } from './migration.mjs'
import { emitFiles, scaffold } from './scaffold.mjs'

const { positionals: [command = 'help', ...params], values } = parseArgs({
  allowPositionals: true, options: {
    json: { type: 'boolean' }, id: { type: 'string' }, ci: { type: 'boolean' }, write: { type: 'boolean' }, native: { type: 'boolean' }, out: { type: 'string' }, source: { type: 'string' },
    manager: { type: 'string' }, 'dry-run': { type: 'boolean' },
  },
})
const directory = resolve(values.out ?? process.cwd())
const packageName = values.native ? '@syntrofic/ui-native' : '@syntrofic/ui'
const source = values.source ?? '^0.1.0'
const summary = value => console.log(JSON.stringify(value, null, 2))
try {
  if (command === 'init') {
    const type = values.native ? 'native' : params[0] ?? 'vue'
    if (!['vue', 'nuxt', 'native'].includes(type)) throw new Error('Unknown starter: ' + type)
    const name = basename(directory).toLowerCase().replace(/[^a-z0-9-]/g, '-') || 'syntrofic-app'
    const files = scaffold(type, name, source)
    if (!values['dry-run']) await emitFiles(directory, files)
    summary({ type, directory, files: Object.keys(files) })
  } else if (command === 'list' || command === 'search') {
    const matches = matchRecords(params.join(' '))
    if (values.json) summary(matches)
    else console.log(matches.map(entry => `${entry.id}\t${entry.name}`).join('\n'))
  } else if (command === 'info' || command === 'docs') {
    if (command === 'docs' && params[0] === 'export') {
      const files = docsBundle()
      if (!values['dry-run']) await emitFiles(directory, files)
      summary(Object.keys(files))
    } else {
      const entry = component(params.join(' '))
      if (!entry) throw new Error('Unknown catalog entry')
      if (values.json) summary(entry)
      else console.log(documentEntry(entry))
    }
  } else if (command === 'install-pro') {
    summary(await installPro(directory, params[0] ?? '', params[1] ?? '', {
      manager:values.manager, channel:values.ci?'ci':'personal', dryRun:values['dry-run'],
    }))
  } else if (['install', 'upgrade', 'remove'].includes(command)) {
    const manager = values.manager ?? 'pnpm'
    if (!['pnpm', 'npm', 'yarn', 'bun'].includes(manager)) throw new Error('Unsupported package manager')
    const verb = command === 'remove' ? (manager === 'npm' ? 'uninstall' : 'remove') : manager === 'npm' ? 'install' : 'add'
    const args = [verb, command === 'remove' ? packageName : `${packageName}@${source}`]
    if (values['dry-run']) summary({ manager, args, directory })
    else {
      const run = spawnSync(manager, args, { cwd: directory, stdio: 'inherit' })
      if (run.error || run.status) throw run.error ?? new Error(`Package manager exited with status ${run.status}`)
    }
  } else if (command === 'figma') {
    if (!/^\d{6,24}$/.test(values.id ?? '')) throw new Error('Specify the ID of the local Figma development plugin using --id')
    const config = { name: 'Syntrofic Theme Sync', id: values.id, api: '1.0.0', main: 'code.js', ui: 'ui.html',
      editorType: ['figma'], documentAccess: 'dynamic-page', networkAccess: { allowedDomains: ['none'] } }
    const files = { 'manifest.json': JSON.stringify(config, null, 2) + '\n',
      'code.js': await readFile(new URL('./figma/code.js', import.meta.url),'utf8'),
      'ui.html': await readFile(new URL('./figma/ui.html', import.meta.url),'utf8'),
      'design-kit.json': JSON.stringify(designKit(), null, 2) + '\n' }
    if (!values['dry-run']) await emitFiles(directory, files)
    summary({ directory, files: Object.keys(files) })
  } else if (command === 'migrate') {
    if (!params[0]) throw new Error('Specify a source file')
    const path = resolve(directory, params[0])
    const input = await readFile(path, 'utf8')
    const updated = updateLegacyImports(input)
    if (values.write && !values['dry-run'] && updated !== input) await writeFile(path, updated)
    summary({ entries: migrationPlan(input), changed: updated !== input && Boolean(values.write && !values['dry-run']) })
  } else if (command === 'doctor') {
    const check = { node: process.version, manifest: false, ui: false, vue: false }
    try {
      await access(resolve(directory, 'package.json'))
      const pkg = JSON.parse(await readFile(resolve(directory, 'package.json'), 'utf8'))
      const deps = { ...pkg.dependencies, ...pkg.devDependencies }
      check.manifest = true
      check.ui = Boolean(deps[packageName])
      check.vue = Boolean(deps[values.native ? 'nativescript-vue' : 'vue'])
    } catch (error) { if (error.code !== 'ENOENT') throw error }
    summary(check)
  } else if (command === 'design' || command === 'agents') {
    const name = command === 'design' ? 'DESIGN.md' : 'AGENTS.md'
    const content = command === 'design' ? '# Syntrofic UI\n\n使用低饱和色、圆角与紧凑的平面布局。\n'
      : '# Syntrofic UI\n\n优先查组件目录和可运行示例。重用控件语义，支持键盘、读屏和减少动效。\n'
    if (!values['dry-run']) await emitFiles(directory, { [name]: content })
    console.log(name)
  } else console.log('syntrofic <init|install|install-pro|remove|upgrade|list|info|docs|figma|migrate|doctor|design|agents> [entry] [--native] [--out path] [--json] [--dry-run]')
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
