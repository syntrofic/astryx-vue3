<!-- Table template examples ported from Astryx 00c318190dc79442e184382e1283dbad9561369d. MIT. -->
<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { SAppLayout, SBadge, SButton, SCard, SDataGrid, SDialog, SDisclosure, SInput, SLineChart, SListItem, SMarkdown, SMetadataList, SResizable, SSearchField, SSelect, SStatusDot, STable, STextArea,
  useTableRowExpansion, type DataGridColumn, type TableColumn, type TableKey } from '../src'
import fixtures from './astryx-table-template-data.json'

const props = defineProps<{ kind: string }>()
interface Member { id: string; name: string; email: string; role: string; team: string; status: string; lastActive: string; lastActiveISO: string }
interface LineItem { id: string; description: string; category: string; basis: string; quantity: number; unitPriceCents: number }
interface Task { id: string; taskId: string; title: string; subtitle: string; status: string; priority: string; project: string; tags: string[]; created: string; createdISO: string; updated: string; updatedISO: string; assignee: string }
interface RepoEntry { id: string; name: string; kind: string; commitMessage: string; committedAt: number; children?: RepoEntry[] }
interface Conversation { id: string; category: string; sender: string; senderEmail: string; subject: string; preview: string; tags: string[]; receivedAt: string; receivedFull: string; isUnread: boolean; priority: string; assignee: string | null; body: string[]; attachments: { id: string; name: string; src: string }[]; replies?: { id: string; sender: string; senderEmail: string; receivedFull: string; body: string[] }[] }
interface Account { id: string; name: string; institution?: string; issuer?: string; custodian?: string; merchantId?: string; mask?: string; kind?: string; availableCents?: number; balanceCents?: number; limitCents?: number; pendingPayoutCents?: number; feesMtdCents?: number; marketValueCents?: number; costBasisCents?: number; trend: number }
const allMembers = fixtures.members as Member[]
const allInvoices = fixtures.invoices as LineItem[]
const allTasks = fixtures.tasks as Task[]
const taskState = ref([...allTasks])
const repository = fixtures.repository as RepoEntry[]
const allConversations = ref((fixtures.conversations as Conversation[]).map(row => ({ ...row })))
const bankAccounts = fixtures.bankAccounts as Account[]
const creditCards = fixtures.creditCards as Account[]
const processors = fixtures.processors as Account[]
const investments = fixtures.investments as Account[]
const titles: Record<string, string> = { table: 'Workspace members', 'table-page': 'Invoice details', 'table-grouped': 'All Issues', 'table-collapsible': 'Connected accounts', 'table-tree': 'canvas-editor', 'table-inbox': 'Inbox' }
const title = computed(() => titles[props.kind] ?? 'Table')
const search = ref('')
const selected = ref<readonly TableKey[]>([])
const notice = ref('')

// Workspace members — source roster with role/status filters and selection actions.
const members = ref([...allMembers])
const memberStatus = ref('all')
const memberRole = ref('all')
const memberRows = computed(() => members.value.filter(row =>
  (memberStatus.value === 'all' || row.status === memberStatus.value)
  && (memberRole.value === 'all' || row.role === memberRole.value)
  && (!search.value || `${row.name} ${row.email} ${row.team}`.toLowerCase().includes(search.value.toLowerCase()))))
const memberColumns: TableColumn<Member>[] = [
  { key: 'name', label: 'Name', rowHeader: true, value: row => row.name, sortable: true },
  { key: 'email', label: 'Email', value: row => row.email, sortable: true },
  { key: 'role', label: 'Role', value: row => row.role, sortable: true },
  { key: 'team', label: 'Team', value: row => row.team, sortable: true },
  { key: 'status', label: 'Status', value: row => row.status, sortable: true },
  { key: 'lastActive', label: 'Last active', value: row => row.lastActive, sortable: true },
]
const memberStatuses = [{ value: 'all', label: 'All statuses' }, { value: 'active', label: 'Active' }, { value: 'invited', label: 'Invited' }, { value: 'suspended', label: 'Suspended' }]
const memberRoles = [{ value: 'all', label: 'All roles' }, ...['owner', 'admin', 'editor', 'viewer'].map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))]
function removeMembers() {
  const keys = new Set(selected.value)
  members.value = members.value.filter(member => !keys.has(member.id))
  notice.value = `Removed ${keys.size} workspace members.`
  selected.value = []
}

// Invoice line items — source quantities, rates, category totals and basis controls.
const category = ref('all')
const basis = ref('all')
const invoiceRows = computed(() => allInvoices.filter(item => (category.value === 'all' || item.category === category.value)
  && (basis.value === 'all' || item.basis === basis.value)
  && (!search.value || `${item.description} ${item.category}`.toLowerCase().includes(search.value.toLowerCase())))
  .map(item => ({ ...item, amountCents: item.quantity * item.unitPriceCents })))
const invoiceColumns: TableColumn<LineItem & { amountCents: number }>[] = [
  { key: 'description', label: 'Description', rowHeader: true, value: row => row.description, sortable: true },
  { key: 'category', label: 'Category', value: row => row.category, sortable: true },
  { key: 'basis', label: 'Basis', value: row => row.basis, sortable: true },
  { key: 'quantity', label: 'Quantity', value: row => row.quantity, sortable: true, align: 'end' },
  { key: 'unitPriceCents', label: 'Rate', value: row => money(row.unitPriceCents), sortable: true, align: 'end' },
  { key: 'amountCents', label: 'Amount', value: row => money(row.amountCents), sortable: true, align: 'end' },
]
const invoiceTotal = computed(() => invoiceRows.value.reduce((sum, row) => sum + row.amountCents, 0))
const categories = [{ value: 'all', label: 'All categories' }, ...['design', 'development', 'content', 'project'].map(value => ({ value, label: value }))]
const bases = [{ value: 'all', label: 'All billing bases' }, { value: 'hourly', label: 'Hourly' }, { value: 'fixed', label: 'Fixed' }]
function money(cents: number) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100) }

// Grouped task tracker — source task rows grouped by a selectable field.
const groupBy = ref<'none' | 'status' | 'priority' | 'project' | 'assignee'>('status')
const groupOptions = [{ value: 'none', label: 'None' }, { value: 'status', label: 'Status' }, { value: 'priority', label: 'Priority' },
  { value: 'project', label: 'Project' }, { value: 'assignee', label: 'Assignee' }]
const taskStatuses = [{ value: 'in_progress', label: 'In Progress' }, { value: 'todo', label: 'Todo' },
  { value: 'backlog', label: 'Backlog' }, { value: 'done', label: 'Done' }]
const taskPriorities = [{ value: 'urgent', label: 'Urgent' }, { value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' }, { value: 'none', label: 'No priority' }]
const statusLabel = (value: string) => taskStatuses.find(status => status.value === value)?.label ?? value
const taskStatus = ref('all')
const taskPriority = ref('all')
const currentTask = ref('')
const activeTask = computed(() => taskState.value.find(task => task.id === currentTask.value))
const createOpen = ref(false)
const issueForm = useId()
const draftIssue = ref({ title: '', status: 'todo', priority: 'none', project: '' })
function startIssue() {
  draftIssue.value = { title: '', status: 'todo', priority: 'none', project: '' }
  createOpen.value = true
}
function createIssue() {
  const title = draftIssue.value.title.trim()
  if (!title) return
  const today = new Date()
  const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(today)
  const iso = today.toISOString().slice(0, 10)
  const id = String(Math.max(...taskState.value.map(task => Number(task.id))) + 1)
  taskState.value.push({ ...draftIssue.value, id, taskId: 'TASK-' + (1000 + Number(id)), title, subtitle: '',
    tags: [], assignee: 'Unassigned', created: date, createdISO: iso, updated: date, updatedISO: iso })
  createOpen.value = false
  currentTask.value = id
}
const tasks = computed(() => taskState.value.filter(task => (taskStatus.value === 'all' || task.status === taskStatus.value)
  && (taskPriority.value === 'all' || task.priority === taskPriority.value)
  && (!search.value || `${task.taskId} ${task.title} ${task.subtitle} ${task.project} ${task.assignee}`.toLowerCase().includes(search.value.toLowerCase()))))
const taskGroups = computed(() => {
  const field = groupBy.value
  if (field === 'none') return [{ label: 'All issues', rows: tasks.value }]
  const groups = new Map<string, Task[]>()
  for (const task of tasks.value) {
    const value = field === 'status' ? statusLabel(task.status) : task[field] || 'No project'
    groups.set(value, [...groups.get(value) ?? [], task])
  }
  return [...groups].map(([label, rows]) => ({ label, rows }))
})
const taskColumns: TableColumn<Task>[] = [
  { key: 'taskId', label: 'ID', value: row => row.taskId, sortable: true },
  { key: 'title', label: 'Task', rowHeader: true, value: row => row.title, sortable: true },
  { key: 'status', label: 'Status', value: row => statusLabel(row.status), sortable: true },
  { key: 'priority', label: 'Priority', value: row => row.priority, sortable: true },
  { key: 'assignee', label: 'Assignee', value: row => row.assignee, sortable: true },
  { key: 'updated', label: 'Updated', value: row => row.updated, sortable: true },
]
function completeSelectedTasks() {
  const keys = new Set(selected.value)
  taskState.value = taskState.value.map(task => keys.has(task.id) ? { ...task, status: 'done' } : task)
  notice.value = `Completed ${keys.size} selected tasks.`
  selected.value = []
}

// Account panels — separate source datasets and balances for four account types.
const accountGroups = computed(() => [
  { id: 'bank', label: 'Bank accounts', rows: bankAccounts.map(row => ({ ...row, provider: row.institution, amount: row.availableCents ?? 0, detail: `${row.kind} · ${row.mask}` })) },
  { id: 'cards', label: 'Credit cards', rows: creditCards.map(row => ({ ...row, provider: row.issuer, amount: row.balanceCents ?? 0, detail: `${row.mask} · limit ${money(row.limitCents ?? 0)}` })) },
  { id: 'processors', label: 'Payment processors', rows: processors.map(row => ({ ...row, provider: row.merchantId, amount: row.pendingPayoutCents ?? 0, detail: `${money(row.feesMtdCents ?? 0)} fees this month` })) },
  { id: 'investments', label: 'Investments', rows: investments.map(row => ({ ...row, provider: row.custodian, amount: row.marketValueCents ?? 0, detail: `Cost basis ${money(row.costBasisCents ?? 0)}` })) },
])
const accountColumns: TableColumn<Account & { provider?: string; amount: number; detail: string }>[] = [
  { key: 'name', label: 'Account', rowHeader: true, value: row => row.name },
  { key: 'provider', label: 'Institution', value: row => row.provider ?? '' },
  { key: 'amount', label: 'Balance', value: row => money(row.amount), align: 'end', sortable: true },
  { key: 'detail', label: 'Details', value: row => row.detail },
]
const expandedAccounts = ref<ReadonlySet<TableKey>>(new Set())
const accountExpansion = useTableRowExpansion(() => ({
  expandedKeys: expandedAccounts.value,
  getRowKey: (row: Account) => row.id,
  getIsItemExpandable: () => true,
  getToggleLabel: (row: Account, open: boolean) => `${open ? 'Collapse' : 'Expand'} balance trend · ${row.name}`,
  onToggle(key: TableKey) {
    const next = new Set(expandedAccounts.value)
    if (!next.delete(key)) next.add(key)
    expandedAccounts.value = next
  },
  panelVariant: 'muted',
}))

// Repository tree — actual nested file paths and commit messages.
const treeColumns: DataGridColumn<RepoEntry>[] = [
  { key: 'name', label: 'Name', value: row => row.name, width: 240, pinned: 'start' },
  { key: 'kind', label: 'Type', value: row => row.kind, width: 120 },
  { key: 'commitMessage', label: 'Latest commit', value: row => row.commitMessage, width: '1fr' },
  { key: 'committedAt', label: 'Updated', value: row => row.committedAt ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(row.committedAt) : '—', width: 140 },
]
const treeSelection = ref<readonly TableKey[]>([])
const activePath = computed({ get: () => String(treeSelection.value[0] ?? ''), set: value => { treeSelection.value = value ? [value] : [] } })
const activeFile = computed(() => findRepo(repository, activePath.value))
function findRepo(rows: RepoEntry[], id: string): RepoEntry | undefined { for (const row of rows) { if (row.id === id) return row; const found = row.children && findRepo(row.children, id); if (found) return found } }
const repositoryFilter = computed(() => { const q = search.value.toLowerCase().trim(); return q ? (row: RepoEntry) => `${row.name} ${row.kind} ${row.commitMessage}`.toLowerCase().includes(q) : undefined })

// Support inbox — source conversations, category tabs, message detail and reply composer.
const inboxCategory = ref('inbox')
const conversation = ref('')
const drafts = ref<Record<string, string>>({})
const sent = ref<Record<string, string[]>>({})
const inboxCategories = ['inbox', 'escalations', 'waiting', 'resolved'].map(id => ({ id, label: id[0].toUpperCase() + id.slice(1) }))
const inboxRows = computed(() => allConversations.value.filter(row => (inboxCategory.value === 'inbox' || row.category === inboxCategory.value)
  && (!search.value || `${row.subject} ${row.sender} ${row.preview} ${row.tags.join(' ')}`.toLowerCase().includes(search.value.toLowerCase()))))
const activeConversation = computed(() => inboxRows.value.find(row => row.id === conversation.value) ?? inboxRows.value[0])
const inboxDraft = computed({ get: () => drafts.value[activeConversation.value?.id ?? ''] ?? '', set: value => {
  if (activeConversation.value) drafts.value[activeConversation.value.id] = value
} })
function selectConversation(row: Conversation) { conversation.value = row.id; row.isUnread = false }
function sendReply() {
  const id = activeConversation.value?.id
  const message = inboxDraft.value.trim()
  if (!id || !message) return
  sent.value[id] = [...(sent.value[id] ?? []), message]
  inboxDraft.value = ''
}
const panels = [{ id: 'list', label: 'Conversations', defaultSize: 40, minSize: '220px' }, { id: 'detail', label: 'Message detail', defaultSize: 60, minSize: '280px' }]
</script>

<template>
  <section class="table-template" :aria-label="title">
    <header class="table-template__header"><h2>{{ title }}</h2><p v-if="notice" role="status">{{ notice }}</p>
      <SButton v-if="kind === 'table-grouped'" label="Create issue" variant="primary" size="lg" @click="startIssue" />
    </header>

    <template v-if="kind === 'table'">
      <div class="table-template__toolbar">
        <SSearchField v-model="search" label="Search members" />
        <SSelect v-model="memberStatus" label="Status" :options="memberStatuses" />
        <SSelect v-model="memberRole" label="Role" :options="memberRoles" />
        <SButton variant="secondary" size="sm" @click="members.push({ id: `invite-${Date.now()}`, name: 'New teammate', email: 'invite@example.com', role: 'viewer', team: 'Workspace', status: 'invited', lastActive: 'Never', lastActiveISO: '' })">Invite member</SButton>
      </div>
      <div v-if="selected.length" class="table-template__selection"><span>{{ selected.length }} selected</span><SButton size="sm" variant="danger" @click="removeMembers">Remove members</SButton><SButton size="sm" variant="ghost" @click="selected = []">Clear</SButton></div>
      <STable v-model:selected="selected" label="Workspace members" :rows="memberRows" :columns="memberColumns" :row-key="row => row.id" selection-mode="multiple" />
    </template>

    <template v-else-if="kind === 'table-page'">
      <SMetadataList :items="[{ id: 'invoice', label: 'Invoice', value: 'INV-2025-014' }, { id: 'client', label: 'Client', value: 'Northstar Studio' }, { id: 'due', label: 'Due', value: 'Aug 15, 2025' }]" orientation="horizontal" layout="inline" />
      <div class="table-template__toolbar"><SSearchField v-model="search" label="Search line items" /><SSelect v-model="category" label="Category" :options="categories" /><SSelect v-model="basis" label="Billing basis" :options="bases" /></div>
      <STable v-model:selected="selected" label="Invoice line items" :rows="invoiceRows" :columns="invoiceColumns" :row-key="row => row.id" selection-mode="multiple" />
      <div class="table-template__total"><span>{{ invoiceRows.length }} line items</span><strong>Total {{ money(invoiceTotal) }}</strong></div>
    </template>

    <template v-else-if="kind === 'table-grouped'">
      <div class="table-template__toolbar"><SSearchField v-model="search" label="Filter issues" placeholder="Filter issues…" />
        <SSelect v-model="taskStatus" label="Status" :options="[{ value: 'all', label: 'All statuses' }, ...taskStatuses]" />
        <SSelect v-model="taskPriority" label="Priority" :options="[{ value: 'all', label: 'All priorities' }, ...taskPriorities]" />
        <SSelect v-model="groupBy" label="Group by" :options="groupOptions" />
      </div>
      <div v-if="selected.length" class="table-template__selection"><span>{{ selected.length }} selected</span><SButton size="sm" variant="secondary" @click="completeSelectedTasks">Complete selected</SButton><SButton size="sm" variant="ghost" @click="selected = []">Clear</SButton></div>
      <SAppLayout sidebar-mode="none" :aside-open="Boolean(activeTask)" :mobile-aside-open="Boolean(activeTask)" :aside-size="340"
        :aside-min="280" :aside-max="480" resize-aside aside-title="Task details" @update:mobile-aside-open="open => { if (!open) currentTask = '' }">
        <component :is="groupBy === 'none' ? 'div' : SDisclosure" v-for="group in taskGroups" :key="group.label"
          v-bind="groupBy === 'none' ? {} : { title: `${group.label} · ${group.rows.length}`, defaultOpen: true }">
          <STable v-model:selected="selected" :label="group.label" :rows="group.rows" :columns="taskColumns" :row-key="row => row.id" selection-mode="multiple" dividers="rows" highlight-on-hover>
            <template #cell="{ row, column, value }"><button v-if="column.key === 'title'" class="table-template__task-link" type="button" @click="currentTask = row.id">{{ value }}</button><template v-else>{{ value }}</template></template>
          </STable>
        </component>
        <template #aside>
          <aside v-if="activeTask" class="table-template__message" aria-label="Task details">
            <div class="table-template__header"><small>{{ activeTask.taskId }}</small><SButton label="Close panel" icon="close" icon-only variant="ghost" size="sm" @click="currentTask = ''" /></div>
            <div><h3>{{ activeTask.title }}</h3><p>{{ activeTask.subtitle }}</p></div>
            <SMetadataList :items="[{ id: 'status', label: 'Status', value: statusLabel(activeTask.status) }, { id: 'priority', label: 'Priority', value: activeTask.priority },
              { id: 'assignee', label: 'Assignee', value: activeTask.assignee }, { id: 'project', label: 'Project', value: activeTask.project || '—' },
              { id: 'created', label: 'Created', value: activeTask.created }, { id: 'updated', label: 'Updated', value: activeTask.updated }]" />
            <div v-if="activeTask.tags.length" class="table-template__tags"><SBadge v-for="tag in activeTask.tags" :key="tag">{{ tag }}</SBadge></div>
          </aside>
        </template>
      </SAppLayout>
      <SDialog v-model:open="createOpen" title="Create Issue" show-close-button>
        <form class="table-template__issue-form" :id="issueForm" @submit.prevent="createIssue">
          <SInput v-model="draftIssue.title" label="Title" placeholder="Issue title" />
          <SSelect v-model="draftIssue.status" label="Status" :options="taskStatuses.filter(option => option.value !== 'done')" />
          <SSelect v-model="draftIssue.priority" label="Priority" :options="taskPriorities" />
          <SInput v-model="draftIssue.project" label="Project" placeholder="Project name" />
        </form>
        <template #footer><SButton variant="secondary" label="Cancel" @click="createOpen = false" /><SButton type="submit" :form="issueForm" variant="primary" label="Create" :disabled="!draftIssue.title.trim()" /></template>
      </SDialog>
    </template>

    <template v-else-if="kind === 'table-collapsible'">
      <div class="table-template__account-summary"><SBadge tone="success">13 connected accounts</SBadge><span>Updated moments ago</span></div>
      <SDisclosure v-for="group in accountGroups" :key="group.id" :title="`${group.label} · ${group.rows.length}`" :default-open="group.id === 'bank'">
        <STable :label="group.label" :rows="group.rows" :columns="accountColumns" :row-key="row => row.id" :row-expansion="accountExpansion">
          <template #expanded="{ row }">
            <SLineChart :label="row.name + ' balance trend'" :series="[{ key: 'balance', label: 'Balance' }]" :data="Array.from({ length: 7 }, (_, index) => ({ label: `Week ${index + 1}`, values: { balance: Math.round(row.amount * (0.94 + index * row.trend * 15)) } }))" :height="120" data-label="Balance history" />
          </template>
        </STable>
      </SDisclosure>
    </template>

    <template v-else-if="kind === 'table-tree'">
      <div class="table-template__toolbar"><SSearchField v-model="search" label="Search repository" /><span>main · {{ repository.length }} top-level entries</span></div>
      <nav class="table-template__path" aria-label="Repository path"><span>canvas-editor</span><template v-if="activeFile"><span aria-hidden="true">/</span><span>{{ activeFile.name }}</span></template></nav>
      <SDataGrid v-model:selected="treeSelection" :label="title" :rows="repository" :columns="treeColumns" :row-key="row => row.id" :get-children="row => row.children ?? []" :filter="repositoryFilter" column-resize :scroll-height="520" selection-mode="single" selection-behavior="replace" :show-selection-checkboxes="false" :toggle-label="(row, open) => `${open ? 'Collapse' : 'Expand'} ${row.name}`" :resize-label="column => `Resize ${column.label}`" empty-text="No matching paths." />
      <SCard v-if="activeFile" padding="md"><h3>{{ activeFile.name }}</h3><p>{{ activeFile.commitMessage || 'Directory contents' }}</p><small>{{ activeFile.kind }} · {{ activeFile.committedAt ? new Date(activeFile.committedAt).toLocaleString() : 'Contains nested files' }}</small></SCard>
      <SMarkdown v-else source="## canvas-editor\n\nBrowse the repository tree to inspect files and their latest commit messages." />
    </template>

    <template v-else-if="kind === 'table-inbox'">
      <div class="table-template__toolbar"><SSearchField v-model="search" label="Search conversations" /></div>
      <nav class="table-template__inbox-tabs" aria-label="Conversation category">
        <SButton v-for="category in inboxCategories" :key="category.id" variant="ghost" :aria-current="inboxCategory === category.id || undefined" @click="inboxCategory = category.id">{{ category.label }}</SButton>
      </nav>
      <SResizable :label="title" :panels="panels" height="34rem" resize-label="Resize message list and detail">
        <template #default="area">
          <div v-if="!area?.panel || area.panel.id === 'list'" class="table-template__inbox-list">
            <SListItem v-for="row in inboxRows" :key="row.id" :label="row.subject" :description="`${row.sender} · ${row.receivedAt}`" :selected="activeConversation?.id === row.id" interactive @activate="selectConversation(row)">
              <template #end><SStatusDot v-if="row.isUnread" tone="accent" label="Unread" /></template>
            </SListItem>
            <p v-if="!inboxRows.length">No conversations in this view.</p>
          </div>
          <article v-if="!area?.panel || area.panel.id === 'detail'" class="table-template__message">
            <template v-if="activeConversation">
              <div class="table-template__message-heading"><div><h3>{{ activeConversation.subject }}</h3><p>{{ activeConversation.sender }} · {{ activeConversation.senderEmail }}</p></div><SBadge :tone="activeConversation.priority === 'urgent' ? 'danger' : activeConversation.priority === 'high' ? 'warning' : 'neutral'">{{ activeConversation.priority }}</SBadge></div>
              <p v-for="(paragraph, index) in activeConversation.body" :key="index">{{ paragraph }}</p>
              <SDisclosure v-if="activeConversation.replies?.length" title="Earlier replies"><p v-for="reply in activeConversation.replies" :key="reply.id"><strong>{{ reply.sender }}</strong> · {{ reply.body.join(' ') }}</p></SDisclosure>
              <SDisclosure v-if="activeConversation.attachments.length" title="Attachments">
                <a v-for="attachment in activeConversation.attachments" :key="attachment.id" class="table-template__attachment" :href="attachment.src" target="_blank" rel="noopener">{{ attachment.name }}</a>
              </SDisclosure>
              <form @submit.prevent="sendReply"><STextArea v-model="inboxDraft" label="Reply" placeholder="Write a reply…" /><SButton type="submit" size="sm" :disabled="!inboxDraft.trim()">Send reply</SButton></form>
              <p v-for="(reply, index) in sent[activeConversation.id]" :key="index" class="table-template__sent-reply" role="status">{{ reply }}</p>
            </template>
            <p v-else>Select a conversation to read it.</p>
          </article>
        </template>
      </SResizable>
    </template>
  </section>
</template>

<style scoped>
.table-template{display:grid;gap:1rem;min-width:0;align-content:start}
.table-template h2,.table-template h3,.table-template p{margin:0}
.table-template__header,.table-template__toolbar,.table-template__selection,.table-template__total,.table-template__account-summary{display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap}
.table-template__toolbar{justify-content:flex-start;padding:.75rem;border:1px solid var(--sy-border);border-radius:var(--sy-radius-md);background:var(--sy-surface)}
.table-template__selection,.table-template__total,.table-template__account-summary{padding:.75rem;border-radius:var(--sy-radius-md);background:var(--sy-surface-subtle)}
.table-template__path{display:flex;gap:.5rem;color:var(--sy-text-secondary)}
.table-template__inbox-list{display:grid;align-content:start;gap:.25rem;min-width:0;padding:.5rem;overflow:auto}
.table-template__message{display:grid;align-content:start;gap:1rem;min-width:0;height:100%;padding:1rem;overflow:auto;background:var(--sy-surface)}
.table-template__message-heading{display:flex;align-items:start;justify-content:space-between;gap:.75rem}
.table-template__message-heading p,.table-template__message small{color:var(--sy-text-secondary)}
.table-template__message form{display:grid;justify-items:start;gap:.75rem;margin-top:auto}
.table-template__sent-reply{padding:.75rem;border-radius:var(--sy-radius-md);background:var(--sy-surface-subtle)}
.table-template__issue-form{display:grid;gap:var(--sy-space-4)}
.table-template__tags,.table-template__inbox-tabs{display:flex;gap:var(--sy-space-2);flex-wrap:wrap}
.table-template__inbox-tabs{border-block-end:1px solid var(--sy-border)}
.table-template__inbox-tabs [aria-current]{box-shadow:inset 0 -2px var(--sy-accent)}
.table-template__task-link{background:transparent;border:0;color:inherit;font:inherit;text-align:start;cursor:pointer;padding:0}
.table-template__task-link:hover{text-decoration:underline}
.table-template__attachment{display:block;color:var(--sy-accent-text)}
@media(max-width:700px){.table-template__toolbar{align-items:stretch}.table-template__message{min-height:18rem}}
</style>
