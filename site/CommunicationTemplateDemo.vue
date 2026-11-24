<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { SAppLayout, SBadge, SButton, SChatComposerDrawer, SChatComposerInput, SChatConversation, SChatDictationButton, SChatMessage, SChatMessageBubble, SChatSendButton, SChatSystemMessage, SChatTool, SCodeBlock, SCommand,
  SAvatar, SChatMessageMetadata, SChatToolCalls, SCodeEditor, SDialog, SFileTree, SMarkdown, SMoreMenu, SNavbar, SProgressBar, SPromptInput, SSearchField, SSidebar, SSkeleton, SStatusDot, STopNavMegaMenu, STopNavMegaMenuFeaturedCard, STopNavMegaMenuItem, STopNavMenu, type ChatComposerTrigger, type FileTreeNode, type PromptPayload } from '../src'

interface Message { id: string | number; author: string; text: string; role: 'user' | 'assistant'; tool?: boolean; streaming?: boolean; complete?: boolean; time?: string; delivery?: 'sent'|'delivered'|'read'|'error'; bubbles?: string[]; attachments?: {id:string;name:string;kind:'code'}[]; calls?: {id:string;name:string;target?:string;status:'complete'|'running';duration?:string;node?:string;additions?:number;deletions?:number}[] }
const props = defineProps<{ kind: string }>()
const shell = computed(() => props.kind.startsWith('shell-'))
const messaging = computed(() => props.kind === 'messaging-shell')
const landing = computed(() => props.kind === 'ai-chat-landing')
const nav = ref(props.kind === 'shell-side-nav' ? 'StyleX migration notes' : 'overview')
const navQuery = ref('')
const commandOpen = ref(false)
const projectFile = ref<readonly string[]>(['AppShell.tsx'])
const projectTab = ref('AppShell.tsx')
const projectCode = ref('export default function AppShell() {\n  return <WorkspaceNavigation />\n}\n')
const cartCount = ref(3)
const selectedDepartment = ref('New Arrivals')
const sections = [{ id: 'overview', label: '概览' }, { id: 'files', label: '资料' }, { id: 'review', label: '评审' }]
const workspaceFixture = [{ name: 'Personal', chats: [{ label: 'Weekend trip planning', status: 'Active' }, { label: 'Recipe ideas for the week', status: 'Idle' }, { label: 'Book recommendations', status: 'Needs review' }, { label: 'Home workout plan', status: 'Idle' }] },
  { name: 'Acme Corp', chats: [{ label: 'Q3 roadmap draft', status: 'In progress' }, { label: 'Customer onboarding flow', status: 'Active' }, { label: 'Pricing strategy review', status: 'Needs review' }, { label: 'Standup summary', status: 'Idle' }] },
  { name: 'Open Source', chats: [{ label: 'StyleX migration notes', status: 'In progress' }, { label: 'Skeleton loading states', status: 'Active' }, { label: 'Accessibility audit', status: 'Blocked' }, { label: 'Release notes v4.0', status: 'Idle' }] }]
const sideNavMessages = [{ role: 'assistant', width: '78%', height: 104 }, { role: 'user', width: '48%', height: 48 }, { role: 'assistant', width: '64%', height: 132 }, { role: 'user', width: '38%', height: 40 }]
const side = computed(() => {
  const query = navQuery.value.trim().toLowerCase()
  if (props.kind === 'shell-side-nav') return [
    { id: 'menu', label: 'Menu', items: [{ id: 'New chat', label: 'New chat' }, { id: 'Search', label: 'Search' }, { id: 'Library', label: 'Library' }].filter(item => item.label.toLowerCase().includes(query)) },
    { id: 'workspaces', label: 'Workspaces', items: workspaceFixture.map(workspace => ({ id: workspace.name, label: workspace.name, defaultExpanded: true,
      children: workspace.chats.filter(chat => `${chat.label} ${chat.status}`.toLowerCase().includes(query)).map(chat => ({ id: chat.label, label: chat.label })) })).filter(item => `${item.label} ${item.children.map(child => child.label).join(' ')}`.toLowerCase().includes(query)) },
    { id: 'account', label: 'Account', items: [{ id: 'Settings', label: 'Settings' }, { id: 'Sarah Chen', label: 'Sarah Chen' }].filter(item => item.label.toLowerCase().includes(query)) },
  ]
  return [{ id: 'workspace', label: '工作区', items: sections.filter(item => item.label.includes(navQuery.value.trim())), collapsible: true, defaultExpanded: true },
    { id: 'recent', label: '最近访问', items: [{ id: 'release', label: '发布清单', href: '/templates/work-item-detail/' }].filter(item => item.label.includes(navQuery.value.trim())) }]
})
const shopItems = [{ title: 'New Arrivals', description: 'The latest drops', icon: 'sparkles', href: '#new' }, { title: 'Womenswear', description: 'Dresses, knitwear & more', icon: 'swatch', href: '#women' }, { title: 'Menswear', description: 'Shirts, tailoring & more', icon: 'tag', href: '#men' }, { title: 'Home', description: 'Bedding, lighting & décor', icon: 'home', href: '#home' }, { title: 'Beauty', description: 'Skincare, fragrance & makeup', icon: 'sparkles', href: '#beauty' }, { title: 'Accessories', description: 'Bags, hats & sunglasses', icon: 'bag', href: '#accessories' }, { title: 'Sale', description: 'Up to 50% off', icon: 'tag', href: '#sale' }, { title: 'Gift Cards', description: 'The perfect present', icon: 'gift', href: '#gifts' }]
const brandItems = [{ title: 'Aether', description: 'Performance essentials', icon: 'sparkles', href: '#aether' }, { title: 'Northwind', description: 'Outdoor & technical', icon: 'cloud', href: '#northwind' }, { title: 'Loomwell', description: 'Everyday knitwear', icon: 'bolt', href: '#loomwell' }, { title: 'Verdant', description: 'Sustainable basics', icon: 'sun', href: '#verdant' }, { title: 'Studio Mara', description: 'Modern tailoring', icon: 'star', href: '#mara' }, { title: 'Atelier Kos', description: 'Limited ateliers', icon: 'sparkles', href: '#kos' }, { title: 'Rue & Co', description: 'City streetwear', icon: 'globe', href: '#rue' }, { title: 'Halden', description: 'Minimal staples', icon: 'moon', href: '#halden' }]
const editorFiles: FileTreeNode[] = [{ id: 'src', label: 'src', children: [{ id: 'components', label: 'components', children: [{ id: 'AppShell.tsx', label: 'AppShell.tsx' }, { id: 'TopNav.tsx', label: 'TopNav.tsx' }, { id: 'SideNav.tsx', label: 'SideNav.tsx' }] }, { id: 'hooks', label: 'hooks', children: [{ id: 'useTheme.ts', label: 'useTheme.ts' }, { id: 'useResizable.ts', label: 'useResizable.ts' }] }, { id: 'index.tsx', label: 'index.tsx' }, { id: 'App.tsx', label: 'App.tsx' }] }, { id: 'public', label: 'public', children: [{ id: 'favicon.ico', label: 'favicon.ico' }, { id: 'robots.txt', label: 'robots.txt' }] }, { id: 'package.json', label: 'package.json' }, { id: 'tsconfig.json', label: 'tsconfig.json' }, { id: 'README.md', label: 'README.md' }]
const editorTabs = ['AppShell.tsx', 'TopNav.tsx', 'theme.ts']
const editorMenus = {
  File: [['New File','⌘N'],['New Window','⇧⌘N'],['Open...','⌘O'],['Save','⌘S'],['Save As...','⇧⌘S'],['Close Editor','⌘W']],
  Edit: [['Undo','⌘Z'],['Redo','⇧⌘Z'],['Cut','⌘X'],['Copy','⌘C'],['Paste','⌘V'],['Find','⌘F']],
  View: [['Command Palette','⇧⌘P'],['Explorer','⇧⌘E'],['Search','⇧⌘F'],['Toggle Terminal','⌃`'],['Zen Mode','⌘K']],
  Window: [['Minimize','⌘M'],['Zoom',''],['Next Tab','⌃⇥'],['Previous Tab','⌃⇧⇥'],['Bring All to Front','']],
  Help: [['Documentation',''],['Release Notes',''],['Report Issue',''],['About','']],
}
const editorMenuNames = Object.keys(editorMenus) as (keyof typeof editorMenus)[]
function editorMenuOptions(menu: keyof typeof editorMenus) { return editorMenus[menu].map(([title,shortcut],id)=>({id:`${menu}-${id}`,title,description:shortcut?`Shortcut ${shortcut}`:'Editor action',href:`#${title.toLowerCase().replaceAll(' ','-')}`})) }
const commandItems = [{id:'new-file',label:'New File'},{id:'open-file',label:'Open File…'},{id:'save-all',label:'Save All'},{id:'find-in-files',label:'Find in Files'},{id:'toggle-terminal',label:'Toggle Terminal'},{id:'go-to-symbol',label:'Go to Symbol…'},{id:'appshell',label:'AppShell.tsx'},{id:'topnav',label:'TopNav.tsx'},{id:'sidenav',label:'SideNav.tsx'},{id:'use-theme',label:'useTheme.ts'},{id:'theme',label:'theme.ts'}]
const codeFixtures: Record<string, string> = {
  'AppShell.tsx': 'import { AppShell } from "@astryxdesign/core/AppShell";\n\nexport default function AppShellDemo() {\n  return <AppShell sideNav={<SideNav />}><Workspace /></AppShell>;\n}',
  'TopNav.tsx': 'import { TopNav } from "@astryxdesign/core/TopNav";\n\nexport function WorkspaceNavigation() {\n  return <TopNav label="Workspace navigation" />;\n}',
  'SideNav.tsx': 'import { SideNav } from "@astryxdesign/core/SideNav";\n\nexport function SideNavigation() {\n  return <SideNav collapsible resizable />;\n}',
  'useTheme.ts': 'export function useTheme() {\n  return { mode: "system", setMode: () => {} };\n}',
  'useResizable.ts': 'export function useResizable() {\n  return { width: 240, min: 180, max: 400 };\n}',
  'index.tsx': 'export { AppShell } from "./AppShell";\nexport { TopNav } from "./TopNav";\nexport { SideNav } from "./SideNav";',
  'App.tsx': 'export default function App() {\n  return <AppShell />;\n}',
  'package.json': '{\n  "name": "astryx-studio",\n  "dependencies": { "@astryxdesign/core": "latest" }\n}',
  'README.md': '# Astryx Studio\n\nAn app shell with responsive navigation and a flexible content area.',
}
const currentEditorCode = computed(() => codeFixtures[projectTab.value] ?? codeFixtures[projectFile.value.at(-1) ?? ''] ?? projectCode.value)
const departments = ['New Arrivals', 'Womenswear', 'Menswear', 'Home & Living', 'Beauty', 'Accessories']
const storeProducts = [{ name: 'The Autumn Edit', description: 'Layering staples in warm, earthy tones.', price: '$128' }, { name: 'Everyday Knit', description: 'Soft merino, made for the in-between.', price: '$96' }, { name: 'Studio Tote', description: 'A carryall for wherever the day goes.', price: '$74' }]
const shellNotice = ref('')
const deleteConversation = ref('')
const deleteDialogOpen = ref(false)
function conversationAction(item: { label: string }, action: string) {
  if (action === 'delete') { deleteConversation.value = item.label; deleteDialogOpen.value = true; return }
  shellNotice.value = `Demo: ${item.label} would be ${action} here.`
}
function isConversationItem(item: { label?: string }) {
  return workspaceFixture.some(workspace => workspace.chats.some(chat => chat.label === item.label))
}
function conversationStatus(item: { label?: string }) {
  const chat = workspaceFixture.flatMap(workspace => workspace.chats).find(entry => entry.label === item.label)
  const tone = chat?.status === 'Active' ? 'success' : chat?.status === 'Needs review' ? 'warning' : chat?.status === 'Blocked' ? 'danger' : chat?.status === 'In progress' ? 'accent' : 'neutral'
  return { tone, label: chat?.status ?? '' }
}
function handlePaletteShortcut(event: KeyboardEvent) {
  if (props.kind === 'shell-nav' && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); commandOpen.value = true }
}
let artifactBreakpoint: MediaQueryList | undefined
function syncArtifactBreakpoint(event: MediaQueryList | MediaQueryListEvent) {
  if (props.kind === 'ai-chat') asideOpen.value = !event.matches
}
onMounted(() => {
  window.addEventListener('keydown', handlePaletteShortcut)
  if (props.kind === 'ai-chat') {
    artifactBreakpoint = window.matchMedia('(max-width: 767px)')
    syncArtifactBreakpoint(artifactBreakpoint)
    artifactBreakpoint.addEventListener('change', syncArtifactBreakpoint)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handlePaletteShortcut)
  artifactBreakpoint?.removeEventListener('change', syncArtifactBreakpoint)
})
const channel = ref('design-systems')
const thread = ref<Message>()
const threadDrafts = ref<Record<string | number, string>>({})
const threadReply = computed({
  get: () => thread.value ? threadDrafts.value[thread.value.id] ?? '' : '',
  set: value => { if (thread.value) threadDrafts.value[thread.value.id] = value },
})
const replies = ref<Record<string | number, string[]>>({ m3: ['Compact for navigation surfaces. Balanced is for content lists where descriptions carry weight.', 'Agreed. The sidebar rows here are a good reference implementation.'] })
const asideOpen = ref(props.kind !== 'messaging-shell' && props.kind !== 'ai-chat')
const mobileAside = ref(false)
const artifactDialogOpen = ref(false)
const mobileSidebar = ref(false)
const unread = ref<Record<string, number>>({ 'design-systems': 0, 'frontend-guild': 4, releases: 12, random: 0, 'dm-mira': 0, 'dm-devon': 2, 'dm-sasha': 0 })
const channelFixtures = [{ id: 'design-systems', label: '# design-systems', description: 'Component APIs, tokens, and release coordination' },
  { id: 'frontend-guild', label: '# frontend-guild', description: 'Cross-team frontend practices' },
  { id: 'releases', label: '# releases', description: 'Release announcements and rollbacks' }, { id: 'random', label: '# random', description: 'Everything else' }]
const dmFixtures = [{ id: 'dm-mira', label: 'Mira Chen · online' }, { id: 'dm-devon', label: 'Devon Park · busy' }, { id: 'dm-sasha', label: 'Sasha Ortiz · offline' }]
const channels = computed(() => {
  const query = navQuery.value.trim().toLowerCase()
  return [
    { id: 'channels', label: 'Channels', items: channelFixtures.filter(item => `${item.label} ${item.description}`.toLowerCase().includes(query)).map(item => ({ ...item, label: unread.value[item.id] ? `${item.label} · ${unread.value[item.id]}` : item.label })) },
    { id: 'direct', label: 'Direct messages', items: dmFixtures.filter(item => item.label.toLowerCase().includes(query)).map(item => ({ ...item, label: unread.value[item.id] ? `${item.label} · ${unread.value[item.id]}` : item.label })) },
  ]
})
const activeChannel = computed(() => channelFixtures.find(item => item.id === channel.value))
const conversations = ref<Record<string, Message[]>>({
  'design-systems': [
    { id: 'm1', author: 'Mira Chen', text: '', role: 'assistant', time: '2026-06-30T09:12:00', bubbles: ['Morning! The Timestamp component now supports a `system_date` format, worth switching the audit log over.', 'I put the migration notes in the wiki under Decisions.'] },
    { id: 'm2', author: 'Devon Park', text: '', role: 'assistant', time: '2026-06-30T09:15:00', bubbles: ['Nice. Does that unblock the incident console timeline work?'] },
    { id: 'm3', author: 'Riley Quinn', text: '', role: 'user', time: '2026-06-30T09:17:00', bubbles: ['It does. I will pick that up after the template review.', 'One question on the List density defaults: should channel sidebars use compact or balanced? The spec shows both.'] },
    { id: 'm4', author: 'Sasha Ortiz', text: '', role: 'assistant', time: '2026-06-30T09:24:00', bubbles: ['Heads up: the token sync job ran clean overnight, no drift between core and the theme packages.'] },
    { id: 'm5', author: 'Mira Chen', text: '', role: 'assistant', time: '2026-06-30T09:26:00', bubbles: ['Great, closing out the drift task then.'] },
  ],
  'frontend-guild': [{ id: 'g1', author: 'Devon Park', text: 'Guild sync moved to Thursday this week to avoid the release freeze.', role: 'assistant', time: '2026-06-30T08:40:00' }, { id: 'g2', author: 'Riley Quinn', text: 'Works for me. The agenda doc is updated.', role: 'user', time: '2026-06-30T08:44:00' }],
  releases: [{ id: 'r1', author: 'Mira Chen', text: 'Release candidate is ready for review.', role: 'assistant', time: '2026-06-30T10:02:00' }], random: [{ id: 'x1', author: 'Sasha Ortiz', text: 'Anyone have a favorite keyboard shortcut?', role: 'assistant', time: '2026-06-30T10:12:00' }],
  'dm-mira': [{ id: 'd1', author: 'Mira Chen', text: 'Can you review the density note before standup?', role: 'assistant', time: '2026-06-30T08:05:00' }, { id: 'd2', author: 'Riley Quinn', text: 'On it, I will leave comments inline.', role: 'user', time: '2026-06-30T08:07:00' }],
  'dm-devon': [{ id: 'd3', author: 'Devon Park', text: '', role: 'assistant', time: '2026-06-30T09:30:00', bubbles: ['Pushed the timeline fix to a branch.', 'Want to pair on the review after lunch?'] }],
  'dm-sasha': [{ id: 'd4', author: 'Sasha Ortiz', text: 'The token sync finished cleanly.', role: 'assistant', time: '2026-06-30T09:34:00' }],
})
const exchanges = ref<Message[]>(props.kind === 'ai-chat' ? [
  { id: 11, author: 'Riley Quinn', text: '@agent Can you review these auth files? The JWT refresh logic seems broken — tokens expire but the middleware doesn\'t catch it.', role: 'user', time:'2026-04-29T10:15:00', attachments: [{id:'auth-service',name:'auth-service.ts',kind:'code'},{id:'middleware',name:'middleware.ts',kind:'code'}] },
  { id: 12, author: 'Agent', text: 'Looking into the auth files now. Let me read through the code and trace the token refresh flow.\n\nFound the issue. In `middleware.ts`, the token validation runs **before** the refresh check. When a token expires, the middleware rejects the request immediately instead of attempting a refresh.\n\nHere\'s the problematic sequence:\n\n1. Request arrives with an expired access token\n2. `validateToken()` throws `TokenExpiredError`\n3. The catch block returns `401` — never reaching `refreshToken()`\n\nThe fix is to catch `TokenExpiredError` specifically and attempt a refresh before rejecting:\n\n```ts\nasync function authMiddleware(req: Request) {\n  try {\n    const decoded = validateToken(req.headers.authorization);\n    req.user = decoded;\n  } catch (err) {\n    if (err instanceof TokenExpiredError) {\n      const refreshed = await refreshToken(req.cookies.refreshToken);\n      if (refreshed) {\n        req.user = refreshed.user;\n        req.newAccessToken = refreshed.accessToken;\n        return next(req);\n      }\n    }\n    return new Response(\'Unauthorized\', { status: 401 });\n  }\n  return next(req);\n}\n```', role: 'assistant', time:'2026-04-29T10:15:30', tool: true, complete: true, calls: [{id:'read-auth',name:'read',target:'auth-service.ts',status:'complete',duration:'45ms'},{id:'read-middleware',name:'read',target:'middleware.ts',status:'complete',duration:'38ms'},{id:'grep-refresh',name:'bash',target:'grep -rn "refreshToken" src/',status:'complete',duration:'120ms',node:'cli:remote-server'},{id:'edit-middleware',name:'edit',target:'middleware.ts',status:'complete',duration:'85ms',additions:8,deletions:2}] },
  { id: 13, author: 'Riley Quinn', text: '', role: 'user', time:'2026-04-29T10:16:00', delivery:'delivered', bubbles: ['Nice catch, that makes sense', 'Can you also add a test for the refresh path?'] },
  { id: 14, author: 'Agent', text: 'Added a test for the refresh flow. All **4 tests** pass:\n\n| Test | Status |\n| --- | --- |\n| Valid token passes through | ✅ |\n| Expired token triggers refresh | ✅ |\n| Expired token with invalid refresh returns 401 | ✅ |\n| Malformed token returns 401 immediately | ✅ |\n\n```ts\ndescribe(\'authMiddleware\', () => {\n  it(\'refreshes an expired token silently\', async () => {\n    const expiredToken = createExpiredJWT(mockUser);\n    const validRefresh = createRefreshToken(mockUser);\n    const req = mockRequest({ authorization: `Bearer ${expiredToken}`, cookies: { refreshToken: validRefresh } });\n    const res = await authMiddleware(req);\n    expect(res.status).toBe(200);\n    expect(req.user.id).toBe(mockUser.id);\n    expect(req.newAccessToken).toBeDefined();\n  });\n});\n```', role: 'assistant', time:'2026-04-29T10:16:45', tool: true, complete: true, calls: [{id:'read-test',name:'read',target:'middleware.test.ts',status:'complete',duration:'32ms'},{id:'edit-test',name:'edit',target:'middleware.test.ts',status:'complete',duration:'110ms',additions:24,deletions:0},{id:'run-tests',name:'bash',target:'yarn test middleware',status:'complete',duration:'3.2s',node:'cli:remote-server'}] },
  { id: 16, author: 'Riley Quinn', text: 'Looks solid. Before I open the PR, can you write up a short design doc explaining the token-refresh flow for the team?', role: 'user', time:'2026-04-29T10:18:00' },
  { id: 17, author: 'Agent', text: "I've drafted a design doc covering the problem, the fix, and the test matrix — pulling straight from the changes we just made.\n\nOpen the document below to review it. Want me to expand any section?", role: 'assistant', time:'2026-04-29T10:18:40', complete: true },
  { id: 18, author: 'Riley Quinn', text: 'This is great. Can you add a section on rollout and monitoring at the end?', role: 'user', time:'2026-04-29T10:20:00', delivery:'delivered' },
  { id: 19, author: 'Agent', text: 'On it — adding a **Rollout & Monitoring** section with a staged flag ramp and the alert thresholds. Updating the document now.', role: 'assistant', time:'2026-04-29T10:20:30', tool: true, calls: [{id:'edit-doc',name:'edit',target:'docs/token-refresh.md',status:'running',node:'cli:remote-server'}] },
] : [])
const messages = computed(() => messaging.value ? conversations.value[channel.value] ?? [] : exchanges.value)
const prompt = ref('')
const running = ref(false)
const artifact = ref(props.kind === 'ai-chat' ? '{\n  "title": "JWT Token Refresh: Design & Rollout",\n  "status": "ready",\n  "checks": ["valid token", "valid refresh", "invalid refresh", "malformed token"]\n}' : '')
const artifactVersion = ref('v2')
const artifactNotice = ref('')
const artifactDocument = `## Overview

Our API gateway authenticates every request with a short-lived JWT access token. Until now, an expired token meant an immediate \`401\` — even when the user still held a valid refresh token. This document describes the silent-refresh flow we just shipped and how we're rolling it out.

## The Problem

Token validation ran **before** any refresh logic, so the middleware rejected expired tokens outright:

1. A request arrives with an expired access token
2. \`validateToken()\` throws \`TokenExpiredError\`
3. The catch block returns \`401\` — \`refreshToken()\` is never reached

The result was users getting logged out whenever an access token lapsed mid-session.

## The Fix

The middleware now catches \`TokenExpiredError\` specifically and attempts a silent refresh before rejecting. On success it reissues an access token and continues the request; on failure it falls back to \`401\`.

- **Transparent** — valid sessions never see an interruption
- **Safe** — a missing or invalid refresh token still returns \`401\`
- **Cheap** — refresh only runs on the expiry path, not on every request

## Testing

The refresh path is covered end to end:

| Scenario | Expected |
|----------|----------|
| Valid token passes through | \`200\` |
| Expired token, valid refresh | \`200\` + new access token |
| Expired token, invalid refresh | \`401\` |
| Malformed token | \`401\` |

## Rollout & Monitoring

1. Ship behind the \`silent_refresh\` flag at 5% of traffic
2. Watch the \`auth.refresh.success\` and \`auth.refresh.failure\` counters
3. Alert if the failure rate exceeds **2%** over any 5-minute window
4. Ramp to 100% once metrics hold steady for 24 hours`
const landingCategory = ref('')
const landingMode = ref('Auto')
const landingAttachments = ref(['project_brief.pdf', 'wireframes_v2.fig', 'api_spec.yaml', 'user_research.csv', 'brand_guidelines.pdf'])
const suggestionSets: Record<string, { title: string; description: string; prompt: string }[]> = {
  writing: [{ title: 'Draft a professional email', description: 'Compose a clear, polished email for any audience', prompt: 'Help me draft a professional email' }, { title: 'Improve my writing', description: 'Enhance the clarity, tone, and flow of my text', prompt: 'Review and improve the following text:' }, { title: 'Create a project proposal', description: 'Write a proposal with goals, timeline, and deliverables', prompt: 'Help me write a project proposal for' }, { title: 'Summarize a document', description: 'Condense a long document into key takeaways', prompt: 'Summarize the following document into key points:' }],
  coding: [{ title: 'Debug my code', description: 'Find and fix issues in a code snippet', prompt: 'Help me debug the following code:' }, { title: 'Write a function', description: 'Generate a well-typed function with error handling', prompt: 'Write a function that' }, { title: 'Explain this code', description: 'Break down complex code into understandable pieces', prompt: 'Explain what the following code does:' }, { title: 'Review my pull request', description: 'Check for bugs, performance, and best practices', prompt: 'Review this code for bugs and improvements:' }],
  research: [{ title: 'Compare options', description: 'Analyze pros and cons of different approaches', prompt: 'Compare the pros and cons of' }, { title: 'Explain a concept', description: 'Break down a complex topic in simple terms', prompt: 'Explain the concept of' }, { title: 'Find best practices', description: 'Research standards and recommended approaches', prompt: 'What are the best practices for' }, { title: 'Summarize findings', description: 'Compile research into a structured overview', prompt: 'Summarize the key findings on' }],
  creative: [{ title: 'Brainstorm ideas', description: 'Generate creative concepts for a project', prompt: 'Brainstorm ideas for' }, { title: 'Write a story', description: 'Create an engaging narrative with characters', prompt: 'Write a short story about' }, { title: 'Design a concept', description: 'Explore product or visual design ideas', prompt: 'Help me design a concept for' }, { title: 'Create a tagline', description: 'Craft a memorable phrase for a brand or product', prompt: 'Create a catchy tagline for' }],
}
const landingSuggestions = computed(() => suggestionSets[landingCategory.value] ?? [])
const landingTriggers: ChatComposerTrigger[] = [
  { character: '@', search: query => [{ id: 'cindy', value: '@cindy', label: 'Cindy Zhang · Design Systems' }, { id: 'alex', value: '@alex', label: 'Alex Johnson · Frontend' }, { id: 'sam', value: '@sam', label: 'Sam Rivera · Backend' }, { id: 'jordan', value: '@jordan', label: 'Jordan Lee · Product' }, { id: 'taylor', value: '@taylor', label: 'Taylor Kim · Design' }, { id: 'morgan', value: '@morgan', label: 'Morgan Chen · Infrastructure' }].filter(item => item.label.toLowerCase().includes(query.toLowerCase())) },
  { character: '/', search: query => [{ id: 'summarize', value: '/summarize', label: 'summarize' }, { id: 'translate', value: '/translate', label: 'translate' }, { id: 'search', value: '/search', label: 'search' }, { id: 'code', value: '/code', label: 'code' }, { id: 'help', value: '/help', label: 'help' }].filter(item => item.value.slice(1).startsWith(query.toLowerCase())) },
]
function chooseLandingMode(mode: string) {
  landingMode.value = mode
  if (mode === 'Sensitive' || mode === 'Deep Mode') prompt.value = `${prompt.value}${prompt.value ? ' ' : ''}${mode === 'Sensitive' ? '/sensitive' : '/deep-mode'}`
  else if (['Writing','Coding','Research','Creative'].includes(mode)) landingCategory.value = mode.toLowerCase()
}
let sequence = 20
let stream: ReturnType<typeof setInterval> | undefined
const response = 'The refresh path now handles expired access tokens before rejecting the request. I added tests for valid refresh, invalid refresh, and malformed-token cases.\n\nRoll out behind `silent_refresh` at 5%, then watch `auth.refresh.success` and `auth.refresh.failure` before increasing traffic.'
function stop(complete = false) {
  clearInterval(stream)
  stream = undefined
  running.value = false
  const last = exchanges.value.at(-1)
  if (last?.streaming) {
    last.streaming = false
    last.complete = complete
    if (complete) artifact.value = JSON.stringify({ checks: 3, status: 'ready', message: last.id }, null, 2)
  }
}
onBeforeUnmount(() => stop())
function submit(payload: PromptPayload) {
  if (!payload.text.trim()) return
  if (messaging.value) {
    const next: Message = { id: ++sequence, author: '你', text: payload.text, role: 'user' }
    conversations.value[channel.value] = [...messages.value, next]
    return
  }
  stop()
  const result: Message = { id: ++sequence, author: '助手', text: '', role: 'assistant', streaming: true, tool: true }
  exchanges.value.push({ id: ++sequence, author: '你', text: payload.text, role: 'user' }, result)
  running.value = true
  let index = 0
  stream = setInterval(() => {
    const item = exchanges.value.at(-1)
    if (!item || item.id !== result.id) { stop(); return }
    index += 12
    item.text = response.slice(0, index)
    if (index >= response.length) stop(true)
  }, 55)
}
function selectChannel(value?: string) {
  if (!value || !Object.hasOwn(conversations.value, value)) return
  channel.value = value
  unread.value[value] = 0
  thread.value = undefined
  asideOpen.value = false
  mobileAside.value = false
  mobileSidebar.value = false
}
function openThread(message: Message) { thread.value = message; asideOpen.value = true; mobileAside.value = true }
function formatMessageTime(value?: string) {
  if (!value) return undefined
  const [hour, minute] = value.slice(11, 16).split(':').map(Number)
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`
}
async function copyArtifact() {
  try { await navigator.clipboard.writeText(artifactDocument); artifactNotice.value = 'Document copied.' }
  catch { artifactNotice.value = 'Clipboard access is unavailable in this browser.' }
}
function shareArtifact() { artifactNotice.value = 'Demo: a share link for this document is ready.' }
function openArtifact() {
  if (props.kind === 'ai-chat' && window.matchMedia('(max-width: 767px)').matches) artifactDialogOpen.value = true
  else { asideOpen.value = true; mobileAside.value = false }
}
function sendReply(payload: PromptPayload) {
  if (!thread.value || !payload.text.trim()) return
  const id = thread.value.id
  replies.value[id] = [...replies.value[id] ?? [], payload.text]
}
</script>

<template>
  <SAppLayout v-if="shell" v-model:mobile-sidebar-open="mobileSidebar" :breakpoint="630" resize-sidebar :sidebar-size="186"
    scroll-mode="content" height="25rem" sidebar-title="工作区导航" main-label="工作区内容" dismiss-label="关闭">
    <template v-if="kind !== 'shell-side-nav'" #navbar>
      <SNavbar v-if="kind==='shell-top-nav'" brand="Lumen" label="Lumen storefront navigation" menu-label="Browse categories">
        <template #menus>
          <li><STopNavMegaMenu label="Shop"><template #items><STopNavMegaMenuItem v-for="item in shopItems" :key="item.title" :title="item.title" :description="item.description" :icon="item.icon" :href="item.href"/></template><template #featured><STopNavMegaMenuFeaturedCard title="The Autumn Edit" description="Layering staples in warm, earthy tones." action-label="Shop the edit" href="#autumn-edit"><template #media><img class="store-feature-image" src="/astryx-assets/texture-beige-horizontal-1.png" alt="Autumn collection lookbook"></template></STopNavMegaMenuFeaturedCard></template></STopNavMegaMenu></li>
          <li><STopNavMegaMenu label="Brands"><template #items><STopNavMegaMenuItem v-for="item in brandItems" :key="item.title" :title="item.title" :description="item.description" :icon="item.icon" :href="item.href"/></template><template #featured><STopNavMegaMenuFeaturedCard title="Meet Studio Mara" description="Modern tailoring, made to last." action-label="Discover the label" href="#studio-mara"><template #media><img class="store-feature-image" src="/astryx-assets/texture-beige-horizontal-2.png" alt="Studio Mara lookbook"></template></STopNavMegaMenuFeaturedCard></template></STopNavMegaMenu></li>
          <li><a href="#sale">Sale</a></li><li><a href="#service">Service</a></li>
        </template>
        <template #end><SButton size="sm" variant="ghost" @click="shellNotice='Product search is ready.'">Search</SButton><SButton size="sm" variant="ghost" @click="shellNotice='Sign-in is a demo action.'">Sign in</SButton><SButton size="sm" variant="primary" @click="shellNotice=`Checkout contains ${cartCount} items.`">Checkout · {{cartCount}}</SButton></template>
      </SNavbar>
      <SNavbar v-else brand="Astryx Studio" label="Astryx Studio menu bar" menu-label="Menu">
        <template #menus><li v-for="name in editorMenuNames" :key="name"><STopNavMenu :label="name" :items="editorMenuOptions(name)" @select="shellNotice=`${$event.title} selected`"/></li></template>
        <template #end><SButton size="sm" variant="ghost" @click="commandOpen=true">Search files and commands · ⌘K</SButton><SButton size="sm" variant="ghost" @click="shellNotice='Project run requested.'">Run</SButton><SButton size="sm" variant="secondary" @click="shellNotice='Share link copied.'">Share</SButton></template>
      </SNavbar>
    </template>
    <template v-if="kind !== 'shell-top-nav'" #sidebar>
      <div class="communication-demo__pane">
        <template v-if="kind==='shell-side-nav'"><h2>AI Assistant</h2><SSearchField v-model="navQuery" label="Search chats and workspaces" placeholder="Search"/><SSidebar v-model="nav" :groups="side" label="Workspaces and conversations" show-toggle toggle-label="Collapse navigation" @activate="mobileSidebar=false"><template #item-end="{item}"><SStatusDot v-if="isConversationItem(item)" :tone="conversationStatus(item).tone" :label="conversationStatus(item).label"/></template><template #item-actions="{item}"><SMoreMenu v-if="isConversationItem(item)" label="Conversation options" :items="[{id:'pin',label:'Pin'},{id:'rename',label:'Rename'},{id:'archive',label:'Archive'},{id:'delete',label:'Delete',tone:'danger'}]" @action="action=>conversationAction(item,action)"/></template></SSidebar><SDialog v-model:open="deleteDialogOpen" title="Delete conversation?" :description="`Demo only. ${deleteConversation} will not be deleted.`"><template #footer="{close}"><SButton variant="secondary" @click="close">Cancel</SButton><SButton variant="destructive" @click="deleteDialogOpen=false;shellNotice=`Demo: ${deleteConversation} would be deleted here.`">Delete</SButton></template></SDialog></template>
        <template v-else><SSearchField v-model="navQuery" label="Search project files" placeholder="Search files"/><SFileTree v-model:selected="projectFile" :items="editorFiles" :default-expanded="['src','components']" label="Project files" @update:selected="value=>{projectTab=value.at(-1)??projectTab}"/></template>
      </div>
    </template>
    <div v-if="kind==='shell-top-nav'" class="storefront-demo"><div class="storefront-content-placeholder" aria-label="Storefront page content"><div class="storefront-hero-placeholder"></div><section v-for="section in 3" :key="section" class="storefront-category-placeholder"><div class="placeholder-heading"></div><div class="placeholder-tiles"><article v-for="tile in 6" :key="tile"><div></div><span></span></article></div></section></div><p v-if="shellNotice" role="status">{{shellNotice}}</p></div>
    <div v-else-if="kind==='shell-nav'" class="ide-demo"><div class="editor-tabs"><button v-for="tab in editorTabs" :key="tab" :aria-pressed="projectTab===tab" @click="projectTab=tab">{{tab}}</button></div><div class="editor-pane"><SCodeEditor :model-value="currentEditorCode" :label="projectTab" language="tsx" readonly/><aside><strong>Outline</strong><p>AppShell</p><p>Navigation</p><p>Workspace</p></aside></div><footer><span>{{shellNotice||`Editing ${projectFile.at(-1)??projectTab}`}}</span><span>TypeScript · UTF-8 · Ln 1, Col 1</span></footer><SCommand v-model:open="commandOpen" title="Command Palette" input-label="Search commands" dismiss-label="Close" :groups="[{id:'commands',label:'Commands',items:commandItems}]" placeholder="Search files and commands…" @select="item=>{nav=String(item.id);if(item.id==='run')shellNotice='Project run requested.';if(item.id==='files')projectTab='AppShell.tsx'}"/></div>
    <div v-else class="side-nav-template-content" aria-label="Conversation skeleton preview"><div v-for="(message,index) in sideNavMessages" :key="index" class="side-nav-template-row" :data-role="message.role"><SSkeleton :width="message.width" :height="message.height" :radius="3"/></div><SSkeleton width="100%" height="56" :radius="3"/></div>
  </SAppLayout>

  <div v-else-if="landing && !messages.length" class="communication-demo__landing">
    <div class="landing-greeting"><span aria-hidden="true">✦</span><p>Hi, Andrew</p><h2>Where should we start?</h2></div>
    <div class="landing-composer">
      <SChatComposerInput v-model="prompt" :triggers="landingTriggers" label="Ask anything" placeholder="Ask anything" @files="files=>landingAttachments=[...landingAttachments,...files.map(file=>file.name)]" @submit="text => submit({ text })" />
      <SChatComposerDrawer v-if="landingAttachments.length" label="Attachments" :count="landingAttachments.length" default-collapsed>
        <div class="attachment-list"><span v-for="file in landingAttachments" :key="file">📄 {{ file }} <button :aria-label="`Remove ${file}`" @click="landingAttachments=landingAttachments.filter(item=>item!==file)">×</button></span></div>
      </SChatComposerDrawer>
      <div class="landing-actions"><div class="mode-actions"><SButton v-for="mode in ['Auto','Writing','Coding','Research','Creative','Sensitive','Deep Mode']" :key="mode" :variant="landingMode===mode?'secondary':'ghost'" size="sm" @click="chooseLandingMode(mode)">{{ mode }}</SButton></div><div class="send-actions"><SChatDictationButton :hide-when-unsupported="false" label="Dictate" @transcript="(text)=>prompt+=text"/><SChatSendButton :can-send="!!prompt.trim()" @send="submit({ text: prompt })"/></div></div>
    </div>
    <div class="category-row" role="group" aria-label="Suggestion categories"><SButton v-for="category in ['writing','coding','research','creative']" :key="category" :variant="landingCategory===category?'secondary':'ghost'" size="sm" @click="landingCategory=category">{{ category }}</SButton></div>
    <div class="suggestion-grid" aria-label="Suggested prompts"><button v-for="suggestion in landingSuggestions" :key="suggestion.title" class="suggestion-card" @click="prompt=suggestion.prompt"><strong>{{ suggestion.title }}</strong><span>{{ suggestion.description }}</span></button></div>
  </div>

  <SAppLayout v-else v-model:aside-open="asideOpen" v-model:mobile-aside-open="mobileAside" v-model:mobile-sidebar-open="mobileSidebar"
    :breakpoint="kind==='ai-chat'?767:640" :sidebar-size="kind==='shell-side-nav'?300:185" :sidebar-min="220" :sidebar-max="420" :aside-size="kind==='ai-chat'?640:255" :aside-min="kind==='ai-chat'?480:160" :aside-max="kind==='ai-chat'?960:340" :aside-mobile="kind==='ai-chat'?'hide':'drawer'" resize-aside scroll-mode="content" :height="kind==='ai-chat'?'100dvh':'29rem'" dismiss-label="Close"
    sidebar-title="消息频道" :aside-title="messaging ? '消息讨论串' : '生成的资料'" main-label="对话">
    <template v-if="messaging" #sidebar>
      <div class="communication-demo__pane"><SSearchField v-model="navQuery" label="Search channels and people" placeholder="Search"/><SSidebar :model-value="channel" :groups="channels" label="Channels and direct messages" @update:model-value="selectChannel" /></div>
    </template>
    <div class="communication-demo__pane">
      <header class="communication-demo__toolbar">
        <SButton v-if="messaging" size="sm" variant="secondary" @click="mobileSidebar = !mobileSidebar">消息频道</SButton>
        <div v-if="messaging" class="conversation-heading"><h2>{{ activeChannel?.label ?? 'Conversation' }}</h2><p>{{ activeChannel?.description ?? 'Direct message' }}</p></div><h2 v-else>助手对话</h2>
        <SButton v-if="!messaging" size="sm" variant="secondary" @click="openArtifact">{{props.kind==='ai-chat'?'Open document':'Generated artifact'}}</SButton>
      </header>
      <SChatConversation label="消息记录" height="18rem" jump-label="回到最新消息" :data-messaging="messaging || undefined">
          <SChatSystemMessage v-if="props.kind==='ai-chat'" text="Today" variant="divider"/>
          <template v-for="entry in messages" :key="entry.id"><SChatMessage :source="entry.text" :author="entry.author" :message-role="entry.role" :show-avatar="entry.role==='assistant'" :delivery="entry.delivery"
          :attachments="entry.attachments" :tokens="entry.id===11?[{value:'@agent',label:'@Agent',tone:'info'}]:undefined" :time="formatMessageTime(entry.time)" :datetime="entry.time" :format="entry.tool ? 'markdown' : 'text'" :status="entry.streaming ? 'streaming' : 'ready'">
          <template v-if="entry.bubbles?.length" #bubbles><SChatMessageBubble v-for="(bubble,index) in entry.bubbles" :key="index" :group="entry.bubbles.length===1?'middle':index===0?'first':index===entry.bubbles.length-1?'last':'middle'">{{ bubble }}</SChatMessageBubble></template>
          <template v-if="entry.id===17" #footer><SButton size="sm" variant="secondary" @click="openArtifact">Open JWT Token Refresh: Design &amp; Rollout</SButton><SChatMessageMetadata :timestamp="formatMessageTime(entry.time)" :datetime="entry.time"/></template>
          <template v-else-if="entry.calls?.length" #footer><SChatToolCalls :calls="entry.calls" default-open/><SChatMessageMetadata :timestamp="formatMessageTime(entry.time)" :datetime="entry.time"><template #footer>Agent</template></SChatMessageMetadata></template>
          <template v-else-if="entry.time && !entry.delivery" #footer><SChatMessageMetadata :timestamp="formatMessageTime(entry.time)" :datetime="entry.time"/></template>
          <template v-if="messaging" #actions>
            <SButton variant="ghost" size="sm" @click="openThread(entry)">回复{{ replies[entry.id]?.length ? ` · ${replies[entry.id].length}` : '' }}</SButton>
          </template>
        </SChatMessage><SChatSystemMessage v-if="props.kind==='ai-chat' && entry.id===14">Changes saved to workspace</SChatSystemMessage></template>
      </SChatConversation>
      <SPromptInput v-model="prompt" :allow-attachments="false" :status="running ? 'streaming' : 'ready'"
        :label="messaging ? '发送频道消息' : '发送给助手'" placeholder="输入消息" :labels="{ send: '发送', stop: '停止' }" @submit="submit" @stop="stop()" />
    </div>
    <template #aside>
      <div class="communication-demo__pane">
        <template v-if="messaging && thread">
          <h3>消息讨论串</h3><p>{{ thread.text }}</p>
          <SChatMessage v-for="(reply, index) in replies[thread.id] ?? []" :key="index" :source="reply" author="你" message-role="user" />
          <SPromptInput v-model="threadReply" :allow-attachments="false" label="回复讨论串" :labels="{ send: '发送回复' }" @submit="sendReply" />
        </template>
        <p v-else-if="messaging">选择一条消息查看回复。</p>
        <template v-else><div class="artifact-title"><div><h3>{{props.kind==='ai-chat'?'JWT Token Refresh: Design & Rollout':'Generated artifact'}}</h3><p v-if="props.kind==='ai-chat'">Document · Updated just now</p></div><div v-if="props.kind==='ai-chat'" class="artifact-actions"><SButton v-for="version in ['v1','v2']" :key="version" size="sm" :variant="artifactVersion===version?'secondary':'ghost'" @click="artifactVersion=version">{{version}}</SButton><SButton size="sm" variant="ghost" @click="copyArtifact">Copy</SButton><SButton size="sm" variant="ghost" @click="shareArtifact">Share</SButton></div></div>
          <SProgressBar v-if="running" label="Generating artifact" indeterminate />
          <template v-if="artifact">
            <SBadge tone="success">Document</SBadge>
            <SMarkdown v-if="props.kind==='ai-chat'" :source="artifactDocument" heading-ids heading-prefix="artifact-"/>
            <SCodeBlock v-else label="Artifact contents" :code="artifact" language="json" copy-label="Copy" />
          </template>
          <p v-if="artifactNotice" role="status">{{artifactNotice}}</p>
        </template>
      </div>
    </template>
  </SAppLayout>

  <SDialog v-if="props.kind==='ai-chat'" v-model:open="artifactDialogOpen" title="JWT Token Refresh: Design &amp; Rollout" description="Document · Updated just now" size="lg" max-height="90dvh">
    <div class="artifact-dialog-actions"><SButton v-for="version in ['v1','v2']" :key="version" size="sm" :variant="artifactVersion===version?'secondary':'ghost'" @click="artifactVersion=version">{{version}}</SButton><SButton size="sm" variant="ghost" @click="copyArtifact">Copy</SButton><SButton size="sm" variant="ghost" @click="shareArtifact">Share</SButton></div>
    <SMarkdown :source="artifactDocument" heading-ids heading-prefix="artifact-dialog-"/><p v-if="artifactNotice" role="status">{{artifactNotice}}</p>
  </SDialog>
</template>

<style scoped>
.communication-demo__pane, .communication-demo__landing { display: grid; align-content: start; min-width: 0; gap: var(--sy-space-3); padding: var(--sy-space-3); }
.side-nav-template-content { display: grid; width: min(100%, 48rem); margin-inline: auto; align-content: space-between; gap: 1rem; min-height: 100%; padding: 1.5rem; }
.side-nav-template-row { display: flex; }
.side-nav-template-row[data-role="user"] { justify-content: end; }
.artifact-dialog-actions { display: flex; justify-content: end; align-items: center; gap: .25rem; padding-block-end: 1rem; }
.communication-demo__pane :is(h2, h3, p), .communication-demo__landing h2 { margin: 0; }
.communication-demo__toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: var(--sy-space-2); }
.conversation-heading { min-width: 0; display: grid; gap: .2rem; }
.conversation-heading h2, .conversation-heading p { margin: 0; }
.conversation-heading p { color: var(--sy-text-secondary); font-size: .82rem; }
.communication-demo__pane [data-messaging] :deep(.sy-chat-message__body) { padding-inline: 0; background: transparent; }
.communication-demo__pane [data-messaging] :deep(.sy-chat-message) { padding-block: var(--sy-space-2); border-block-end: 1px solid var(--sy-border); }
.communication-demo__landing { margin-inline: auto; width: min(100%, 34rem); align-items: start; }
.communication-demo__landing { padding-block: var(--sy-space-6); }
.landing-greeting { display: grid; justify-items: center; gap: var(--sy-space-1); width: 100%; }
.landing-greeting > span { color: var(--sy-accent); font-size: 1.4rem; }
.landing-greeting p, .landing-greeting h2 { margin: 0; }
.landing-greeting h2 { text-align: center; font-size: clamp(1.5rem, 4vw, 2.25rem); }
.landing-composer { display: grid; width: 100%; gap: var(--sy-space-2); padding: var(--sy-space-3); border: 1px solid var(--sy-border); border-radius: var(--sy-radius-lg); background: var(--surface); }
.landing-actions, .send-actions, .mode-actions, .category-row { display: flex; align-items: center; flex-wrap: wrap; gap: var(--sy-space-1); }
.landing-actions { justify-content: space-between; }
.send-actions { margin-inline-start: auto; }
.attachment-list { display: flex; flex-wrap: wrap; gap: var(--sy-space-2); }
.attachment-list > span { display: inline-flex; align-items: center; gap: .35rem; padding: .25rem .5rem; border-radius: var(--sy-radius-sm); background: var(--soft); font-size: .75rem; }
.attachment-list button { border: 0; background: transparent; cursor: pointer; font: inherit; }
.suggestion-grid { display: grid; width: 100%; grid-template-columns: repeat(2,minmax(0,1fr)); gap: var(--sy-space-2); }
.suggestion-card { min-width: 0; display: grid; gap: .35rem; padding: var(--sy-space-3); border: 1px solid var(--sy-border); border-radius: var(--sy-radius-md); background: var(--surface); color: inherit; text-align: start; cursor: pointer; }
.suggestion-card span { color: var(--sy-text-secondary); font-size: .85rem; }
.storefront-demo { display: grid; gap: var(--sy-space-5); padding: var(--sy-space-4); min-width: 0; overflow: auto; }
.storefront-content-placeholder { width: min(100%, 68.75rem); margin-inline: auto; display: grid; gap: 2.5rem; }
.storefront-hero-placeholder { height: 22.5rem; border-radius: var(--sy-radius-md); background: var(--sy-surface-muted, var(--surface)); }
.storefront-category-placeholder { display: grid; gap: 1rem; }
.placeholder-heading { width: 12.5rem; height: 1.5rem; border-radius: .35rem; background: var(--sy-surface-muted, var(--surface)); }
.placeholder-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem,1fr)); gap: 1rem; }
.placeholder-tiles article { display: grid; gap: .75rem; }
.placeholder-tiles article div { height: 7.5rem; border-radius: var(--sy-radius-md); background: var(--sy-surface-muted, var(--surface)); }
.placeholder-tiles article span { width: 60%; height: .875rem; border-radius: .3rem; background: var(--sy-surface-muted, var(--surface)); }
.store-feature-image { display: block; width: 100%; aspect-ratio: 2 / 1; object-fit: cover; border-radius: var(--sy-radius-sm); }
.storefront-hero { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: var(--sy-space-4); padding: var(--sy-space-4); border-radius: var(--sy-radius-lg); background: linear-gradient(120deg,#eee6d8,#d6c7b3 52%,#bba98f); color: #28251f; }
.storefront-hero h2 { margin: .5rem 0; font-size: clamp(1.5rem,4vw,2.6rem); }
.storefront-hero p { max-width: 28rem; }
.storefront-hero > div:first-child > span { font-size: .75rem; letter-spacing: .14em; }
.lookbook { display: grid; min-height: 12rem; place-items: end; padding: 1rem; background: linear-gradient(155deg,#bda98e,#e1d3bd 48%,#847563); font-size: .72rem; letter-spacing: .12em; }
.storefront-toolbar { display: grid; gap: .75rem; }
.storefront-toolbar h3 { margin: 0; }
.storefront-toolbar > div { display: flex; flex-wrap: wrap; gap: .25rem; }
.product-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: var(--sy-space-3); }
.product-grid article { min-width: 0; display: grid; align-content: start; gap: .35rem; }
.product-image { display: grid; min-height: 8rem; place-items: center; background: linear-gradient(140deg,#e8e0d4,#c8b9a5); color: #524b40; text-align: center; }
.product-grid h4,.product-grid p { margin: 0; }
.product-grid p { color: var(--sy-text-secondary); font-size: .85rem; }
.product-footer { display: flex; justify-content: space-between; align-items: center; gap: .5rem; }
.ide-demo { display: grid; grid-template-rows: auto minmax(0,1fr) auto; min-width: 0; min-height: 20rem; height: 100%; }
.editor-tabs { display: flex; gap: .25rem; padding: .4rem; border-bottom: 1px solid var(--sy-border); }
.editor-tabs button { padding: .35rem .65rem; border: 0; border-radius: var(--sy-radius-sm); background: transparent; color: inherit; cursor: pointer; }
.editor-tabs button[aria-pressed="true"] { background: var(--soft); }
.editor-pane { display: grid; grid-template-columns: minmax(0,1fr) 10rem; min-height: 0; }
.editor-pane aside { padding: .75rem; border-inline-start: 1px solid var(--sy-border); font-size: .82rem; }
.ide-demo footer { display: flex; justify-content: space-between; gap: .75rem; padding: .4rem .75rem; border-top: 1px solid var(--sy-border); font-size: .75rem; color: var(--sy-text-secondary); }
.ide-demo :deep(.sy-code-editor) { min-height: 16rem; }
@media (max-width: 520px) { .suggestion-grid { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .storefront-hero { grid-template-columns: 1fr; } .lookbook { min-height: 8rem; } .product-grid { grid-template-columns: 1fr; } .editor-pane { grid-template-columns: 1fr; } .editor-pane aside { display: none; } }
</style>
