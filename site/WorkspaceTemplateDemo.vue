<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { SButton, SCodeEditor, SDisclosure, SFileTree, SGrid, SInput, SMetadataList, SResizable, SRichTextEditor,
  SSearchField, SSegment, useAnimatedLayout, useOutlineFromMarkdown, type FileTreeNode, type ResizablePanel, type RichTextDocument } from '../src'
import { useShellCompact } from '../src/internal/shell-layout'

type PageBlock = { id: number; type: 'heading' | 'paragraph'; label: string; text: string; body: RichTextDocument }
const props = defineProps<{ kind: string }>()
const kind = props.kind
const root = useTemplateRef<HTMLElement>('root')
const compact = useShellCompact(root, () => 640)
const doc = (text: string): RichTextDocument => ({ type: 'doc', content: [{ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] }] })
const blocks = ref<PageBlock[]>([
  { id: 1, type: 'heading', label: 'Recent Transactions', text: 'Recent Transactions', body: doc('') },
  { id: 2, type: 'paragraph', label: 'Latest account activity', text: '', body: doc('Blue Bottle Coffee · Food & Drink · Today, 10:24 AM · −$6.50\nWhole Foods Market · Groceries · Yesterday · −$142.30\nStripe Payout · Income · Oct 12 · +$4,200.00\nUber Technologies · Transport · Oct 11 · −$24.10\nNetflix Subscription · Entertainment · Oct 10 · −$19.99') },
  { id: 3, type: 'heading', label: 'Syncing State', text: 'Syncing your accounts', body: doc('') },
  { id: 4, type: 'paragraph', label: 'Trust Notice', text: '', body: doc('Adding devices from people you trust. When you approve a request, you grant someone full access to your account. They can change reservations and send messages on your behalf.') },
])
const blockId = ref(1)
const blockPanel = ref('blocks')
const pageCanvas = useTemplateRef<HTMLElement>('pageCanvas')
const animateBlocks = useAnimatedLayout({ scope: pageCanvas })
const selectedBlock = computed(() => blocks.value.find(item => item.id === blockId.value))
const selectedIndex = computed(() => blocks.value.findIndex(item => item.id === blockId.value))
const blockTabs = [{ value: 'blocks', label: 'Blocks' }, { value: 'properties', label: 'Properties' }]
const viewport = ref('desktop')
const viewportSizes = [{value:'desktop',label:'Desktop'},{value:'tablet',label:'Tablet'},{value:'phone',label:'Phone'}]
let sequence = 4
function addBlock(type: PageBlock['type']) {
  const id = ++sequence
  blocks.value.push({ id, type, label: type === 'heading' ? 'Heading' : 'Paragraph', text: 'New heading', body: doc('Enter your text here.') })
  blockId.value = id
  blockPanel.value = 'properties'
}
async function moveBlock(direction: -1 | 1) {
  const current = selectedIndex.value
  const next = current + direction
  if (current < 0 || next < 0 || next >= blocks.value.length) return
  const play = animateBlocks()
  const copy = [...blocks.value]
  const block = copy[current]
  copy[current] = copy[next]
  copy[next] = block
  blocks.value = copy
  await nextTick()
  play()
}

const folders: FileTreeNode[] = [
  {
    id: 'applications',
    label: 'Applications',
    kind: 'folder',
    children: [
      {
        id: 'chrome-apps',
        label: 'Chrome Apps',
        kind: 'folder',
        children: [
          {id: 'component-lab', label: 'Component Lab.app', kind: 'file'},
          {id: 'google-chat', label: 'Google Chat.app', kind: 'file'},
          {id: 'workchat', label: 'Workchat.app', kind: 'file'},
        ],
      },
      {id: 'figma', label: 'Figma.app', kind: 'file'},
      {id: 'safari', label: 'Safari.app', kind: 'file'},
      {id: 'slack', label: 'Slack.app', kind: 'file'},
      {id: 'terminal', label: 'Terminal.app', kind: 'file'},
      {id: 'vscode', label: 'Visual Studio Code.app', kind: 'file'},
      {id: 'xcode', label: 'Xcode.app', kind: 'file'},
    ],
  },
  {id: 'debug-log', label: 'debug-storybook.log', kind: 'file'},
  {
    id: 'desktop',
    label: 'Desktop',
    kind: 'folder',
    children: [
      {id: 'screenshot1', label: 'Screenshot 2026-03-28.png', kind: 'file'},
      {id: 'notes-txt', label: 'meeting-notes.txt', kind: 'file'},
      {
        id: 'projects',
        label: 'Projects',
        kind: 'folder',
        children: [
          {id: 'readme-proj', label: 'README.md', kind: 'file'},
          {
            id: 'src-folder',
            label: 'src',
            kind: 'folder',
            children: [
              {id: 'index-ts', label: 'index.ts', kind: 'file'},
              {id: 'app-tsx', label: 'App.tsx', kind: 'file'},
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'documents',
    label: 'Documents',
    kind: 'folder',
    children: [
      {id: 'design-spec', label: 'design-spec.pdf', kind: 'file'},
      {id: 'resume', label: 'resume.docx', kind: 'file'},
      {
        id: 'work',
        label: 'Work',
        kind: 'folder',
        children: [
          {id: 'q1-report', label: 'Q1-report.xlsx', kind: 'file'},
          {id: 'presentation', label: 'team-presentation.pptx', kind: 'file'},
        ],
      },
    ],
  },
  {
    id: 'downloads',
    label: 'Downloads',
    kind: 'folder',
    children: [
      {id: 'archive', label: 'archive.zip', kind: 'file'},
      {id: 'installer', label: 'installer.dmg', kind: 'file'},
      {id: 'photo', label: 'photo-2026.jpg', kind: 'file'},
    ],
  },
  {id: 'login-screenshot', label: 'login-02-screenshot.png', kind: 'file'},
  {
    id: 'movies',
    label: 'Movies',
    kind: 'folder',
    children: [{id: 'recording', label: 'screen-recording.mov', kind: 'file'}],
  },
  {
    id: 'music',
    label: 'Music',
    kind: 'folder',
    children: [{id: 'playlist', label: 'favorites.m3u', kind: 'file'}],
  },
  {
    id: 'node-modules',
    label: 'node_modules',
    kind: 'folder',
    children: [
      {
        id: 'react',
        label: 'react',
        kind: 'folder',
        children: [{id: 'react-index', label: 'index.js', kind: 'file'}],
      },
      {
        id: 'react-dom',
        label: 'react-dom',
        kind: 'folder',
        children: [{id: 'react-dom-index', label: 'index.js', kind: 'file'}],
      },
    ],
  },
  {
    id: 'pictures',
    label: 'Pictures',
    kind: 'folder',
    children: [
      {
        id: 'vacation',
        label: 'vacation-2026',
        kind: 'folder',
        children: [
          {id: 'img1', label: 'IMG_0001.jpg', kind: 'file'},
          {id: 'img2', label: 'IMG_0002.jpg', kind: 'file'},
          {id: 'img3', label: 'IMG_0003.jpg', kind: 'file'},
        ],
      },
      {
        id: 'screenshots-folder',
        label: 'Screenshots',
        kind: 'folder',
        children: [
          {id: 'ss1', label: 'Screen Shot 1.png', kind: 'file'},
          {id: 'ss2', label: 'Screen Shot 2.png', kind: 'file'},
        ],
      },
    ],
  },
  {
    id: 'public',
    label: 'Public',
    kind: 'folder',
    children: [
      {id: 'drop-box', label: 'Drop Box', kind: 'folder', children: []},
    ],
  },
  {
    id: 'astryx',
    label: 'astryx',
    kind: 'folder',
    children: [
      {id: 'astryx-readme', label: 'README.md', kind: 'file'},
      {id: 'astryx-pkg', label: 'package.json', kind: 'file'},
      {
        id: 'astryx-packages',
        label: 'packages',
        kind: 'folder',
        children: [
          {
            id: 'astryx-core',
            label: 'core',
            kind: 'folder',
            children: [
              {
                id: 'core-src',
                label: 'src',
                kind: 'folder',
                children: [
                  {id: 'button-tsx', label: 'Button.tsx', kind: 'file'},
                  {id: 'card-tsx', label: 'Card.tsx', kind: 'file'},
                  {id: 'text-tsx', label: 'Text.tsx', kind: 'file'},
                ],
              },
            ],
          },
          {
            id: 'astryx-cli',
            label: 'cli',
            kind: 'folder',
            children: [{id: 'cli-index', label: 'index.ts', kind: 'file'}],
          },
        ],
      },
      {
        id: 'astryx-apps',
        label: 'apps',
        kind: 'folder',
        children: [
          {
            id: 'storybook',
            label: 'storybook',
            kind: 'folder',
            children: [
              {
                id: 'sb-config',
                label: '.storybook',
                kind: 'folder',
                children: [],
              },
            ],
          },
          {
            id: 'sandbox-app',
            label: 'sandbox',
            kind: 'folder',
            children: [
              {
                id: 'sandbox-src',
                label: 'src',
                kind: 'folder',
                children: [],
              },
            ],
          },
        ],
      },
    ],
  },
];
const content: Record<string, string> = {
  'readme-proj': '# Counter App\n\nA small React counter demonstrating state and callbacks.\n\n## Features\n- Increment the counter\n- Reset to zero',
  'index-ts': 'export { default } from "./components/Counter"\n',
  'app-tsx': 'import { useState, useCallback } from "react";\nimport { Button } from "@astryxdesign/core/Button";\n\nexport default function Counter() {\n  const [count, setCount] = useState(0);\n  const increment = useCallback(() => setCount(value => value + 1), []);\n  const reset = useCallback(() => setCount(0), []);\n  return (\n    <main>\n      <h1>Counter</h1>\n      <output>{count}</output>\n      <Button label="Increment" onClick={increment} />\n      <Button label="Reset" variant="secondary" onClick={reset} />\n    </main>\n  );\n}',
  'notes-txt': 'Meeting notes\n\n- Review the project layout\n- Share the counter component with the team',
  'design-spec': 'Project component lab\n\nA compact counter view with a large tabular number and two actions.',
  'q1-report': 'Project report\n\nThe counter prototype is ready for review.',
  'presentation': 'Counter App\n\n1. State\n2. Increment\n3. Reset',
  'debug-log': 'Component Lab started successfully.\nNo runtime errors.',
}
function flatten(nodes: readonly FileTreeNode[]): FileTreeNode[] {
  return nodes.flatMap(node => [node, ...flatten(node.children ?? [])])
}
const lookup = new Map(flatten(folders).map(item => [item.id, item]))
const selectedFile = ref<readonly string[]>(['readme-proj'])
const file = computed(() => lookup.get(selectedFile.value[0]))
const fileText = computed(() => content[file.value?.id ?? ''] ?? '')
const fileOutline = useOutlineFromMarkdown(fileText)
const fileView = ref('columns')
const fileViews = [{ value: 'columns', label: 'Columns' }, { value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }]
const trail = ref<FileTreeNode[]>([])
const fileQuery = ref('')
const fileTerm = computed(() => fileQuery.value.trim().toLowerCase())
function showsFile(item: FileTreeNode): boolean {
  return item.label.toLowerCase().includes(fileTerm.value) || Boolean(item.children?.some(showsFile))
}
const browsable = (items: readonly FileTreeNode[]) => items.filter(showsFile)
const explorerColumns = computed(() => [folders, ...trail.value.map(folder => folder.children ?? [])].map(browsable))
const plainItems = computed(() => browsable(trail.value.at(-1)?.children ?? folders))
const ideFiles: FileTreeNode[] = [{ id: 'src', label: 'src', kind: 'folder', children: [
  { id: 'components', label: 'components', kind: 'folder', children: [
    { id: 'Counter.tsx', label: 'Counter.tsx' }, { id: 'Header.tsx', label: 'Header.tsx' }, { id: 'Layout.tsx', label: 'Layout.tsx' },
  ] },
  { id: 'pages', label: 'pages', kind: 'folder', children: [{ id: 'index.tsx', label: 'index.tsx' }, { id: 'about.tsx', label: 'about.tsx' }] },
  { id: 'styles', label: 'styles', kind: 'folder', children: [{ id: 'tokens.ts', label: 'tokens.ts' }, { id: 'theme.ts', label: 'theme.ts' }] },
] }, { id: 'package.json', label: 'package.json' }, { id: 'tsconfig.json', label: 'tsconfig.json' }, { id: 'next.config.mjs', label: 'next.config.mjs' }]
const ideContent: Record<string, string> = {
  'Counter.tsx': `import {useState, useCallback} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Text} from '@astryxdesign/core/Text';

export default function Counter() {
  const [count, setCount] = useState(0);
  const increment = useCallback(() => setCount(value => value + 1), []);
  const reset = useCallback(() => setCount(0), []);
  return <main><Text type="label">Counter</Text><output>{count}</output>
    <Button label="Increment" onClick={increment} />
    <Button label="Reset" variant="secondary" onClick={reset} />
  </main>;
}`,
  'Header.tsx': 'export function Header({title}: {title: string}) {\n  return <header><h1>{title}</h1></header>;\n}',
  'Layout.tsx': 'export function Layout({children}: {children: React.ReactNode}) {\n  return <main>{children}</main>;\n}',
  'index.tsx': 'export { default } from "../components/Counter";\n',
  'about.tsx': 'export default function About() {\n  return <p>About this app</p>;\n}',
  'tokens.ts': 'export const spacing = {small: 8, medium: 16, large: 24};\n',
  'theme.ts': 'export const theme = {accent: "#425849", surface: "#ffffff"};\n',
  'package.json': '{\n  "name": "counter-app",\n  "scripts": {"dev": "next dev"}\n}',
  'tsconfig.json': '{\n  "compilerOptions": {"strict": true}\n}',
  'next.config.mjs': 'export default {};\n',
}
const ideLookup = new Map(ideFiles.flatMap(function flattenIde(node): FileTreeNode[] { return [node, ...(node.children ?? []).flatMap(flattenIde)] }).map(item => [item.id, item]))
const ideSelectedFile = ref<readonly string[]>(['Counter.tsx'])
const ideFile = computed(() => ideLookup.get(ideSelectedFile.value[0]))
const ideText = computed(() => ideContent[ideFile.value?.id ?? ''] ?? '')
const ideMeta = computed(() => ideFile.value ? [
  { id: 'kind', label: 'Type', value: ideFile.value.children ? 'Folder' : 'React component' },
  { id: 'language', label: 'Language', value: ideFile.value.label.endsWith('.tsx') ? 'TypeScript' : 'Text' },
  { id: 'lines', label: 'Lines', value: ideText.value.split('\n').length },
  { id: 'imports', label: 'Imports', value: ideText.value.split('\n').filter(line => line.startsWith('import')).length },
] : [])
const ideOutline = useOutlineFromMarkdown(ideText)
const ideLanguage = computed(() => ideFile.value?.label.endsWith('.json') ? 'json' : ideFile.value?.label.endsWith('.tsx') ? 'typescript' : 'text')
const terminalOutput = `$ yarn dev
$ next dev
  ▲ Next.js 15.5.15
  - Local: http://localhost:3000

✓ Ready in 2.4s
○ Compiling /counter ...
✓ Compiled /counter in 1.2s (847 modules)
GET /counter 200 in 1340ms`

const panels: ResizablePanel[] = [
  { id: 'files', label: 'Files', defaultSize: 23, minSize: '128px', collapsible: true },
  { id: 'code', label: 'Code', defaultSize: 53, minSize: '240px' },
  { id: 'inspector', label: 'Inspector', defaultSize: 24, minSize: '140px', collapsible: true },
]
const editorPanels: ResizablePanel[] = [{ id: 'editor', label: 'Editor', defaultSize: 76, minSize: 50 }, { id: 'console', label: 'Terminal', defaultSize: 24, minSize: '74px', collapsible: true }]
function browse(item: FileTreeNode, depth: number) {
  selectedFile.value = [item.id]
  if (item.children) trail.value = [...trail.value.slice(0, depth), item]
  else trail.value = trail.value.slice(0, depth)
}
function navigateFolder(index: number) { trail.value = trail.value.slice(0, index) }
const fileMeta = computed(() => file.value ? [
  { id: 'name', label: 'Name', value: file.value.label }, { id: 'type', label: 'Kind', value: file.value.children ? 'Folder' : 'File' },
  { id: 'size', label: file.value.children ? 'Items' : 'Characters', value: file.value.children?.length ?? fileText.value.length },
] : [])
const language = computed(() => file.value?.label.endsWith('.css') ? 'css' : file.value?.label.endsWith('.md') ? 'markdown' : file.value?.label.endsWith('.json') ? 'json' : file.value?.label.endsWith('.tsx') ? 'typescript' : 'text')
</script>

<template>
  <section ref="root" class="workspace-demo" :aria-label="kind === 'editor' ? 'Page editor' : kind === 'ide' ? 'IDE workspace' : 'File explorer'">
    <template v-if="kind === 'editor'">
      <div class="workspace-demo__grid">
        <aside class="workspace-demo__pane" aria-label="Block settings">
          <SSegment v-model="blockPanel" :items="blockTabs" label="Editor panel" />
          <div v-if="blockPanel === 'blocks'" class="workspace-demo__controls">
            <SButton size="sm" variant="secondary" @click="addBlock('heading')">Add heading</SButton>
            <SButton size="sm" variant="secondary" @click="addBlock('paragraph')">Add paragraph</SButton>
          </div>
          <div v-else-if="selectedBlock" class="workspace-demo__controls">
            <SInput v-model="selectedBlock.label" label="Block name" />
            <SInput v-if="selectedBlock.type === 'heading'" v-model="selectedBlock.text" label="Heading text" />
            <SRichTextEditor v-else :key="selectedBlock.id" v-model="selectedBlock.body" label="Paragraph text" :show-count="false" />
            <SButton size="sm" variant="secondary" :disabled="selectedIndex <= 0" @click="moveBlock(-1)">Move up</SButton>
            <SButton size="sm" variant="secondary" :disabled="selectedIndex >= blocks.length - 1" @click="moveBlock(1)">Move down</SButton>
          </div>
        </aside>
        <div class="workspace-demo__pane workspace-demo__canvas-shell"><SSegment v-model="viewport" :items="viewportSizes" label="Preview viewport"/><div ref="pageCanvas" class="workspace-demo__page-canvas" :data-viewport="viewport" role="region" aria-label="Page canvas">
          <article v-for="block in blocks" :key="block.id" class="workspace-demo__block" :data-selected="block.id === blockId || undefined">
            <SButton size="sm" variant="ghost" :aria-pressed="block.id === blockId" @click="blockId = block.id; blockPanel = 'properties'">Edit · {{ block.label }}</SButton>
            <h2 v-if="block.type === 'heading'">{{ block.text }}</h2>
            <SRichTextEditor v-else :model-value="block.body" readonly :show-count="false" :label="block.label" />
          </article>
        </div></div>
      </div>
    </template>

    <template v-else-if="kind === 'file-explorer'">
      <div class="workspace-demo__toolbar">
        <SSearchField v-model="fileQuery" label="Search files" />
        <SSegment v-model="fileView" :items="fileViews" label="View" />
      </div>
      <nav class="workspace-demo__toolbar" aria-label="File path">
        <SButton size="sm" variant="ghost" @click="navigateFolder(0)">Workspace</SButton>
        <SButton v-for="(folder, index) in trail" :key="folder.id" size="sm" variant="ghost" @click="navigateFolder(index + 1)">{{ folder.label }}</SButton>
      </nav>
      <div class="workspace-demo__grid workspace-demo__grid--files">
        <div v-if="fileView === 'columns'" class="workspace-demo__file-columns" aria-label="Column view" role="region" tabindex="0">
          <div v-for="(items, depth) in explorerColumns" :key="depth" class="workspace-demo__pane">
            <p v-if="!items.length" role="status">No matching items.</p>
            <SButton v-for="item in items" :key="item.id" size="sm" variant="ghost" :aria-pressed="selectedFile.includes(item.id)"
              @click="browse(item, depth)">{{ item.label }}<span v-if="item.children" aria-hidden="true"> ›</span></SButton>
          </div>
        </div>
        <div v-else-if="fileView === 'list'" class="workspace-demo__pane" aria-label="List view" role="region">
          <p v-if="!plainItems.length" role="status">No matching items.</p>
          <SButton v-for="item in plainItems" :key="item.id" size="sm" variant="ghost" :aria-pressed="selectedFile.includes(item.id)"
            @click="browse(item, trail.length)">{{ item.label }}<span v-if="item.children" aria-hidden="true"> ›</span></SButton>
        </div>
        <SGrid v-else min-column-width="8rem">
          <p v-if="!plainItems.length" role="status">No matching items.</p>
          <SButton v-for="item in plainItems" :key="item.id" variant="secondary" :aria-pressed="selectedFile.includes(item.id)"
            @click="browse(item, trail.length)">{{ item.label }}</SButton>
        </SGrid>
        <aside class="workspace-demo__pane" aria-label="File properties"><SMetadataList :items="fileMeta" /></aside>
      </div>
    </template>

    <SResizable v-else :panels="editorPanels" orientation="vertical" height="29rem" label="IDE workspace">
      <template #default="{ panel }">
        <SResizable v-if="panel.id === 'editor' && !compact" :panels="panels" label="Code workspace" height="100%">
          <template #default="{ panel: part }">
            <SFileTree v-if="part.id === 'files'" v-model:selected="ideSelectedFile" :items="ideFiles" :default-expanded="['src','components']" label="Files" />
            <SCodeEditor v-else-if="part.id === 'code'" :model-value="ideText" :label="ideFile?.label ?? 'Counter.tsx'" :language="ideLanguage" readonly />
            <div v-else class="workspace-demo__pane"><SMetadataList :items="ideMeta" title="Properties" />
              <ul v-if="ideOutline.length"><li v-for="item in ideOutline" :key="item.id">{{ item.label }}</li></ul></div>
          </template>
        </SResizable>
        <div v-else-if="panel.id === 'editor'" class="workspace-demo__pane">
          <SDisclosure title="Files"><SFileTree v-model:selected="ideSelectedFile" :items="ideFiles" :default-expanded="['src','components']" label="Files" /></SDisclosure>
          <SCodeEditor :model-value="ideText" :label="ideFile?.label ?? 'Counter.tsx'" :language="ideLanguage" readonly />
        </div>
        <div v-else class="workspace-demo__pane"><strong>Terminal</strong><pre>{{ terminalOutput }}</pre></div>
      </template>
    </SResizable>
  </section>
</template>

<style scoped>
.workspace-demo, .workspace-demo__pane, .workspace-demo__controls { display: grid; gap: var(--sy-space-3); align-content: start; min-width: 0; }
.workspace-demo__grid { display: grid; grid-template-columns: minmax(10rem, 1fr) minmax(0, 2fr); gap: var(--sy-space-3); }
.workspace-demo__grid--files { grid-template-columns: minmax(0, 3fr) minmax(10rem, 1fr); }
.workspace-demo__pane { border: 1px solid var(--sy-border); border-radius: var(--sy-radius-md); padding: var(--sy-space-3); }
.workspace-demo__toolbar { display: flex; flex-wrap: wrap; gap: var(--sy-space-2); align-items: end; }
.workspace-demo__block { padding: var(--sy-space-2); border: 1px solid var(--sy-border); border-radius: var(--sy-radius-sm); }
.workspace-demo__block[data-selected] { border-color: var(--sy-accent); }
.workspace-demo__canvas-shell { justify-items: center; }
.workspace-demo__page-canvas { display: grid; gap: var(--sy-space-3); width: 100%; min-height: 30rem; align-content: start; padding: var(--sy-space-4); background: var(--sy-surface); border: 1px solid var(--sy-border); border-radius: var(--sy-radius-md); transition: max-width .2s ease; }
.workspace-demo__page-canvas[data-viewport="desktop"] { max-width: 960px; }
.workspace-demo__page-canvas[data-viewport="tablet"] { max-width: 768px; }
.workspace-demo__page-canvas[data-viewport="phone"] { max-width: 375px; }
.workspace-demo h2, .workspace-demo p { margin: 0; }
.workspace-demo__file-columns { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(8rem, 1fr); gap: var(--sy-space-2); overflow: auto; }
@media (max-width: 650px) { .workspace-demo__grid { grid-template-columns: minmax(0, 1fr); } }
</style>
