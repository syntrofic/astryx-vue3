<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { SBadge, SBanner, SButton, SCard, SCheckbox, SCheckboxGroup, SComplexSelector, SDatePicker, SDialog, SFieldStatus, SFileInput, SFormWizard, SInput, SMetadataList, SMetadataListItem, SNumberStepper, SProgressBar, SRadio, SRadioGroup, SSelect, SStack, SSwitch, SText, STextArea, parseCalendarDate } from '../src'
import type { DateValue, WizardStep } from '../src'

type Kind = 'form-wizard' | 'form-wizard-vertical' | 'form-wizard-inline' | 'form-wizard-dialog'
const props = defineProps<{ kind: Kind }>()
const step = ref<string | undefined>(props.kind === 'form-wizard-vertical' ? 'book' : undefined)
const dialogOpen = ref(false)
const workspace = ref('Northwind Robotics')
const slug = ref('northwind-robotics')
const region = ref('us-east')
const visibility = ref('invite')
const members = ref('amara.diallo@northwind.dev\nfelix.tran@northwind.dev\nrosa.marchetti@northwind.dev')
const inviteEmails = computed(() => members.value.split(/[\n,]/).map(value => value.trim()).filter(Boolean))
const invalidInvites = computed(() => inviteEmails.value.filter(value => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)))
const role = ref('member')
const sendNow = ref(true)
const inviteNote = ref('')
const plan = ref('growth')
const seats = ref(8)
const addons = ref<string[]>(['audit'])
const usageDigest = ref(true)
const acceptedTerms = ref(false)

const authorName = ref('Imogen Hale')
const penName = ref('')
const bio = ref('Imogen Hale writes quiet thrillers about people who notice too much. She lives in Bristol with a badly behaved lurcher.')
const authorSite = ref('imogenhale.co.uk')
const bookTitle = ref('Words She Never Said')
const subtitle = ref('')
const edition = ref('')
const series = ref('The Aldergate Files')
const seriesNumber = ref(2)
const hasCover = ref(true)
const coverFiles = ref<File[]>([])
const blurb = ref('When a retired stenographer starts receiving transcripts of conversations she never had, the only person who believes her is the detective who put her husband away.')
const language = ref('en')
const categories = ref<string[]>(['mystery', 'literary'])
const scope = ref('worldwide')
const territories = ref<string[]>(['us', 'uk', 'eu'])
const releaseDate = ref<DateValue>(parseCalendarDate('2026-10-06'))
const bookPrice = ref(18.99)
const salesModel = ref('both')
const explicit = ref(false)
const lending = ref(true)
const stripeLinked = ref(false)
const currency = ref('usd')
const agreements = ref<string[]>([])
const audioConfirmed = ref(false)

const repoId = ref('web')
const triggers = ref<string[]>(['pr'])
const jobs = ref<string[]>(['lint', 'unit', 'build'])
const runnerId = ref('small')
const nodeVersion = ref('22')
const strictBranches = ref(true)
const repos = [
  { id: 'web', name: 'northwind/web', branch: 'main', packageManager: 'pnpm 11', lockfile: 'pnpm-lock.yaml', testRunner: 'Vitest', testCount: 1284, description: 'Marketing site and the signed-in dashboard.' },
  { id: 'api', name: 'northwind/api', branch: 'main', packageManager: 'npm 10', lockfile: 'package-lock.json', testRunner: 'Jest', testCount: 862, description: 'GraphQL gateway and the billing workers.' },
  { id: 'design', name: 'northwind/design-system', branch: 'trunk', packageManager: 'pnpm 11', lockfile: 'pnpm-lock.yaml', testRunner: 'Vitest', testCount: 431, description: 'Component library published to the internal registry.' },
]
const triggersList = [
  { value: 'pr', label: 'Pull requests' },
  { value: 'push', label: 'Pushes to the default branch' },
  { value: 'tag', label: 'Release tags' },
]
const jobsList = [
  { value: 'lint', label: 'Lint', memory: 1, seconds: 74, description: 'ESLint and Prettier over the changed files. Needs 1 GB.' },
  { value: 'unit', label: 'Unit tests', memory: 2, seconds: 203, description: 'The full suite, sharded across the available cores. Needs 2 GB.' },
  { value: 'build', label: 'Production build', memory: 2, seconds: 126, description: 'The build that would ship, with bundle size reported. Needs 2 GB.' },
  { value: 'e2e', label: 'End-to-end tests', memory: 4, seconds: 391, description: 'Playwright against a preview deployment. Needs 4 GB.' },
]
const runners = [
  { value: 'small', label: 'Small', memory: 2, cores: 2, rate: '$0.008' },
  { value: 'medium', label: 'Medium', memory: 4, cores: 4, rate: '$0.016' },
  { value: 'large', label: 'Large', memory: 8, cores: 8, rate: '$0.032' },
]
const nodeVersions = [{ value: '22', label: 'Node 22 · Active LTS' }, { value: '20', label: 'Node 20 · Maintenance' }, { value: '24', label: 'Node 24 · Current' }]
const repo = computed(() => repos.find(item => item.id === repoId.value) ?? repos[0])
const runner = computed(() => runners.find(item => item.value === runnerId.value) ?? runners[0])
const selectedJobs = computed(() => jobsList.filter(item => jobs.value.includes(item.value)))
const selectedTriggers = computed(() => triggersList.filter(item => triggers.value.includes(item.value)))
const starvingJob = computed(() => selectedJobs.value.find(item => item.memory > runner.value.memory))
const trialSeconds = computed(() => 38 + selectedJobs.value.reduce((sum, item) => sum + item.seconds, 0))
const ciSummary = computed(() => `${repo.value.name} · ${selectedJobs.value.length} jobs · ${runner.value.label.toLowerCase()} runner · Node ${nodeVersion.value}`)

const plans = [
  { id: 'starter', label: 'Starter', price: 0, limit: 5, description: 'Up to 5 members, 3 projects, community support.' },
  { id: 'growth', label: 'Growth', price: 24, limit: 250, description: 'Unlimited projects, integrations, and standard support.' },
  { id: 'scale', label: 'Scale', price: 48, limit: 2000, description: 'Advanced controls, a 99.9% SLA, and a dedicated CSM.' },
]
const addonsList = [
  { value: 'sso', label: 'SSO / SAML — $3/seat', description: 'Single sign-on through Okta, Entra ID, or Google.' },
  { value: 'audit', label: 'Audit log export — $2/seat', description: 'Stream workspace audit events to your SIEM.' },
  { value: 'support', label: 'Priority support — $6/seat', description: 'Four-hour response target, 24/5.' },
]
const planInfo = computed(() => plans.find(item => item.id === plan.value) ?? plans[0])
const addonCost = computed(() => addonsList.filter(item => addons.value.includes(item.value)).reduce((sum, item) => sum + Number(item.value === 'sso' ? 3 : item.value === 'audit' ? 2 : 6), 0))
const monthlyTotal = computed(() => (planInfo.value.price + addonCost.value) * seats.value)
const workspaceErrors = computed(() => ({
  name: workspace.value.trim() ? '' : 'Enter a name for the workspace.',
  slug: !slug.value.trim() ? 'Enter a URL for the workspace.' : !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug.value) ? 'Use lowercase letters, numbers, and hyphens, starting and ending with a letter or number.' : ['admin', 'app', 'api', 'northwind', 'support'].includes(slug.value) ? `terrace.app/${slug.value} is already taken.` : '',
}))
const teamError = computed(() => invalidInvites.value.length ? `Not a valid email address: ${invalidInvites.value.join(', ')}` : '')
const planError = computed(() => seats.value < 1 ? 'A workspace needs at least one seat.' : seats.value > planInfo.value.limit ? `${planInfo.value.label} tops out at ${planInfo.value.limit} seats. Choose a larger plan or reduce the seat count.` : seats.value < inviteEmails.value.length + 1 ? `You are inviting ${inviteEmails.value.length} people plus yourself, so you need at least ${inviteEmails.value.length + 1} seats.` : '')
const reviewError = computed(() => acceptedTerms.value ? '' : 'Accept the terms to create the workspace.')
const workspaceAttempted = ref(false)
const teamAttempted = ref(false)
const planAttempted = ref(false)
const reviewAttempted = ref(false)

const report = ref('')
const cadence = ref('weekly')
const dataset = ref('pipeline')
const weekday = ref('mon')
const sendTime = ref('08:00')
const timezone = ref('pt')
const startDate = ref<DateValue>()
const sections = ref<string[]>(['summary', 'charts'])
const recipients = ref<string[]>(['exec'])
const attachmentFormat = ref('pdf')
const skipEmpty = ref(true)
const deliveryNote = ref('')
const dialogAttempted = ref<Set<string>>(new Set())
const datasets = [{ value: 'pipeline', label: 'Sales pipeline' }, { value: 'revenue', label: 'Revenue and bookings' }, { value: 'churn', label: 'Churn and retention' }, { value: 'support', label: 'Support tickets' }, { value: 'usage', label: 'Product usage' }]
const reportSections = [
  { value: 'summary', label: 'Executive summary', description: 'Headline numbers and week-over-week change.' },
  { value: 'charts', label: 'Trend charts', description: 'Twelve-week series for each headline metric.' },
  { value: 'breakdown', label: 'Segment breakdown', description: 'Split by region, plan, and account size.' },
  { value: 'anomalies', label: 'Anomaly callouts', description: 'Metrics more than two standard deviations off trend.' },
]
const reportRecipients = [
  { value: 'exec', label: 'exec-staff@northwind.dev' }, { value: 'sales', label: 'Sales leadership (9 people)' },
  { value: 'finance', label: 'finance@northwind.dev' }, { value: 'amara', label: 'Amara Diallo' }, { value: 'felix', label: 'Felix Tran' },
]
const timezones = [{ value: 'pt', label: 'Pacific Time (PT)' }, { value: 'et', label: 'Eastern Time (ET)' }, { value: 'gmt', label: 'Greenwich Mean Time (GMT)' }, { value: 'cet', label: 'Central European Time (CET)' }]
const weekdays = [{ value: 'mon', label: 'Monday' }, { value: 'tue', label: 'Tuesday' }, { value: 'wed', label: 'Wednesday' }, { value: 'thu', label: 'Thursday' }, { value: 'fri', label: 'Friday' }]
const timezoneAbbr = computed(() => timezones.find(item => item.value === timezone.value)?.label.match(/\(([^)]+)\)/)?.[1] ?? '')
const cadenceSummary = computed(() => cadence.value === 'daily' ? `Every weekday at ${sendTime.value || '—'}` : cadence.value === 'weekly' ? `${weekdays.find(item => item.value === weekday.value)?.label ?? weekday.value}s at ${sendTime.value || '—'}` : `1st of the month at ${sendTime.value || '—'}`)
const dialogErrors = computed(() => ({ report: !report.value.trim() ? 'Give the report a name.' : '', sections: sections.value.length ? '' : 'Include at least one section.', time: sendTime.value ? '' : 'Pick a send time.', startDate: startDate.value ? '' : 'Pick a start date.', recipients: recipients.value.length ? '' : 'Add at least one recipient.' }))

const authorHelp = ['Everything here feeds search and the store page.', 'The cover and title are judged first.', 'All of it stays editable after publishing.']
const verticalHelp = computed(() => props.kind !== 'form-wizard-vertical' ? [] : step.value === 'author' ? ['Shared across every book you publish.', 'Edits here reach titles already on sale.', 'Readers see this before they see the book.'] : step.value === 'book' ? authorHelp : step.value === 'distribution' ? ['Territory and price take effect at release.', 'Moving a date earlier needs a fresh review.', 'Pre-orders open once the book clears review.'] : step.value === 'payouts' ? ['Royalties accrue from the release date.', 'They pay out only once an account is linked.', 'Linking late delays the money, never loses it.'] : ['Nothing is final until you submit.', 'Metadata stays editable during review.', 'Replacing the audio restarts the queue.'])
const fieldGuidance: Record<string, string[]> = {
  'display name': ['Shown on the book page and in search results.', 'Use the name readers already know you by.'],
  'pen name': ['Replaces your display name everywhere readers look.', 'Your legal name stays on the payout account.'],
  'author bio': ['The first sentence shows in search before readers expand it.', 'Lead with what you write, not where you studied.'],
  'book title': ['Matched against reader searches exactly as typed.', 'Leave series and volume out — they have their own fields.'],
  subtitle: ['Optional, and set in smaller type beneath the title.', 'Good for a hook, poor for a second title.'],
  edition: ['Only needed if an earlier edition is already in the store.', 'Editions are listed together rather than competing.'],
  language: ['The language of the audio, not of this form.', 'Decides which regional stores list the book.'],
  series: ['Books sharing a name are grouped and recommended in order.', 'The name has to match earlier books exactly.'],
  description: ['Readers see the first two lines before a “more” link.', 'The hook has to land early.'],
  'number in series': ['Sets the reading order within the series.', 'Readers of an earlier book are offered the next number.'],
  'release date': ['Review takes up to five business days, so leave room.', 'Pre-orders open as soon as the book clears review.'],
  'list price': ['Set before local tax and store adjustments.', 'Some territories will show a slightly different number.'],
  'payout currency': ['Conversion happens at the rate on the payout date.', 'Payouts are sent monthly.'],
  'connect stripe': ['Payouts run monthly, about 60 days after the month of sale.', 'You can link the account after submitting.'],
  'this is the final audio. i understand replacing it restarts review.': ['Confirming locks the audio for review.', 'Metadata stays editable; new audio restarts the queue.'],
}
function guidanceFor(field?: string) { return fieldGuidance[field?.toLowerCase() ?? ''] ?? verticalHelp.value }
const verticalErrors = computed(() => ({
  author: { name: authorName.value.trim() ? '' : 'Enter the name readers should see.', bio: bio.value.trim().length >= 40 ? '' : 'Write at least a sentence or two — 40 characters minimum.' },
  book: { title: bookTitle.value.trim() ? '' : 'Enter the title as it should appear in the store.', cover: hasCover.value || coverFiles.value.length ? '' : 'A book cannot go on sale without cover art.', blurb: blurb.value.trim().length >= 120 ? '' : `Descriptions need at least 120 characters. ${120 - blurb.value.trim().length} to go.`, categories: categories.value.length >= 1 && categories.value.length <= 3 ? '' : categories.value.length ? 'Pick at most 3 categories.' : 'Pick at least one category.', seriesNumber: series.value.trim() && seriesNumber.value < 1 ? 'Books in a series are numbered from 1.' : '' },
  distribution: { territories: scope.value === 'selected' && !territories.value.length ? 'Choose at least one territory.' : '', releaseDate: releaseDate.value ? '' : 'Pick a release date.', price: bookPrice.value >= .99 && bookPrice.value <= 99 ? '' : 'List price must be between $0.99 and $99.00.' },
  payouts: { stripe: stripeLinked.value ? '' : 'Link a Stripe account to receive payouts.', agreements: agreements.value.length === 3 ? '' : 'Accept all three agreements to continue.' },
  finalize: { confirm: audioConfirmed.value ? '' : 'Confirm the audio is final before submitting.' },
}))
const verticalAttempted = ref<Set<string>>(new Set(['author']))
const cancelNotice = ref(false)
const internalReportNote = ref('')
const verticalBookCategories = [{ value: 'mystery', label: 'Mystery & Thriller' }, { value: 'literary', label: 'Literary Fiction' }, { value: 'scifi', label: 'Science Fiction' }, { value: 'romance', label: 'Romance' }, { value: 'history', label: 'History' }, { value: 'biography', label: 'Biography & Memoir' }, { value: 'business', label: 'Business' }, { value: 'selfhelp', label: 'Self-help' }]
const agreementsList = [
  { value: 'distribution', label: 'Distribution Agreement', description: 'Grants non-exclusive rights to distribute in the territories you selected.' },
  { value: 'content', label: 'Content Policy', description: 'Confirms the recording is yours to publish and meets the content guidelines.' },
  { value: 'tax', label: 'Tax certification (W-9 / W-8BEN)', description: 'Required before the first payout can be released.' },
]
const currencyOptions = [{ value: 'usd', label: 'USD — US Dollar' }, { value: 'eur', label: 'EUR — Euro' }, { value: 'gbp', label: 'GBP — British Pound' }]
const territoryOptions = [{ value: 'us', label: 'United States' }, { value: 'ca', label: 'Canada' }, { value: 'uk', label: 'United Kingdom' }, { value: 'eu', label: 'European Union' }, { value: 'au', label: 'Australia & New Zealand' }, { value: 'jp', label: 'Japan' }]
const chapters = [{ title: 'Prologue — The Last Train', duration: '11:04' }, { title: '1. What Margot Knew', duration: '38:22' }, { title: '2. The Second Letter', duration: '41:15' }, { title: '3. Aldergate', duration: '35:48' }, { title: '4. A Very Ordinary Tuesday', duration: '44:03' }, { title: 'Epilogue', duration: '09:37' }]
const steps: Record<Kind, WizardStep[]> = {
  'form-wizard': [
    { id: 'workspace', title: 'Workspace', description: 'Name your workspace and choose its address.' },
    { id: 'team', title: 'Team', description: 'Invite teammates now or add them later.', optional: true, skip: () => { members.value = ''; inviteNote.value = '' } },
    { id: 'plan', title: 'Plan', description: 'Choose a plan for your team.' },
    { id: 'review', title: 'Review', description: 'Check the workspace before creating it.' },
  ],
  'form-wizard-vertical': [
    { id: 'author', title: 'Author profile', description: 'Create the profile readers see on your books.', indicator: 'number' },
    { id: 'book', title: 'Book details', description: 'Add the metadata that helps readers discover the book.', indicator: 'number' },
    { id: 'distribution', title: 'Distribution', description: 'Choose where, when, and at what price the book goes on sale.', indicator: 'number' },
    { id: 'payouts', title: 'Payouts and agreements', description: 'Link a payout account and accept the publishing terms.', indicator: 'number' },
    { id: 'finalize', title: 'Finalize and submit', description: 'Confirm the audio is ready and send the book for review.', indicator: 'number' },
  ],
  'form-wizard-inline': [
    { id: 'repository', title: 'Repository', description: 'Connect the repository for this workflow.' },
    { id: 'workflow', title: 'Pipeline', description: 'Choose the checks to run.' },
    { id: 'connect', title: 'Connect', autoSubmit: true },
    { id: 'inspect', title: 'Inspect the project', autoSubmit: true },
    { id: 'trial', title: 'Trial run', autoSubmit: true },
    { id: 'review', title: 'Review and enable', description: 'Confirm the workflow settings.' },
  ],
  'form-wizard-dialog': [
    { id: 'report', title: 'Report', description: 'Choose a dataset and the sections to include.' },
    { id: 'schedule', title: 'Schedule', description: 'Choose when the report runs.' },
    { id: 'delivery', title: 'Delivery', description: 'Choose who receives the report.' },
  ],
}
const currentSteps = computed(() => {
  const base = steps[props.kind]
  if (props.kind !== 'form-wizard-inline') return base
  const activeIndex = base.findIndex(item => item.id === step.value)
  const task = (id: string, title: string, failure?: () => string | undefined) => ({
    id, title,
    run: async () => { await new Promise(resolve => setTimeout(resolve, 700)); return failure?.() },
  })
  return base.map((item, index) => {
    const description = index < activeIndex
      ? item.id === 'repository' ? `${repo.value.name} · ${selectedTriggers.value.map(trigger => trigger.label.toLowerCase()).join(' and ')}`
        : item.id === 'workflow' ? `${selectedJobs.value.length} ${selectedJobs.value.length === 1 ? 'job' : 'jobs'} · ${runner.value.label.toLowerCase()} runner, ${runner.value.memory} GB · Node ${nodeVersion.value}`
          : item.id === 'connect' ? 'Connected · webhook #4471 · write access confirmed'
            : item.id === 'inspect' ? `${repo.value.packageManager} · ${repo.value.testRunner} · ${repo.value.testCount.toLocaleString()} tests found`
              : item.id === 'trial' ? `${selectedJobs.value.length} ${selectedJobs.value.length === 1 ? 'job' : 'jobs'} ${starvingJob.value ? 'failed' : 'passed'} in ${Math.floor(trialSeconds.value / 60)}m ${String(trialSeconds.value % 60).padStart(2, '0')}s`
                : `Enabled · ${selectedJobs.value.length} ${selectedJobs.value.length === 1 ? 'job' : 'jobs'} gate every merge`
      : undefined
    let tasks: WizardStep['tasks']
    if (item.id === 'connect') tasks = [
      task('auth', 'Authenticating as the Northwind CI app'),
      task('perms', `Confirming write access to ${repo.value.name}`),
      task('hook', 'Registering a webhook for selected events'),
    ]
    if (item.id === 'inspect') tasks = [
      task('manifest', 'Reading package.json'), task('pm', 'Detecting the package manager'),
      task('runner', 'Locating the test runner'), task('cache', `Hashing ${repo.value.lockfile} for the cache key`),
    ]
    if (item.id === 'trial') tasks = [
      task('provision', `Provisioning the ${runner.value.label.toLowerCase()} runner`),
      task('install', 'Restoring the cache and installing'),
      ...selectedJobs.value.map(job => task(job.value, `Running ${job.label.toLowerCase()}`, () => job.value === starvingJob.value?.value ? `${job.label} needs ${job.memory} GB, but the ${runner.value.label.toLowerCase()} runner has ${runner.value.memory} GB.` : undefined)),
    ]
    return { ...item, description, tasks }
  })
})
watch(() => props.kind, kind => { step.value = kind === 'form-wizard-vertical' ? 'book' : undefined })
watch(dialogOpen, open => {
  if (open) { step.value = 'report'; dialogAttempted.value = new Set(); return }
  step.value = undefined
  dialogAttempted.value = new Set()
  report.value = ''
  dataset.value = 'pipeline'
  sections.value = ['summary', 'charts']
  internalReportNote.value = ''
  cadence.value = 'weekly'
  weekday.value = 'mon'
  sendTime.value = '08:00'
  timezone.value = 'pt'
  startDate.value = undefined
  recipients.value = ['exec']
  attachmentFormat.value = 'pdf'
  skipEmpty.value = true
  deliveryNote.value = ''
})
const workspaceCreated = ref(false)
const workflowEnabled = ref(false)
const bookSubmitted = ref(false)
function finish() {
  if (props.kind === 'form-wizard-dialog') { dialogOpen.value = false; return }
  if (props.kind === 'form-wizard') workspaceCreated.value = true
  if (props.kind === 'form-wizard-inline') workflowEnabled.value = true
  if (props.kind === 'form-wizard-vertical') bookSubmitted.value = true
}
function cancelSetup() { cancelNotice.value = true }
function validateDialogStep(active: WizardStep) {
  dialogAttempted.value = new Set([...dialogAttempted.value, active.id])
  const problems = active.id === 'report' ? [dialogErrors.value.report, dialogErrors.value.sections].filter(Boolean)
    : active.id === 'schedule' ? [dialogErrors.value.time, dialogErrors.value.startDate].filter(Boolean)
      : [dialogErrors.value.recipients].filter(Boolean)
  if (!problems.length) return
  return problems.length === 1 ? 'One problem above needs fixing first.' : `${problems.length} problems above need fixing first.`
}

function validateWorkspace(active: WizardStep) {
  if (active.id === 'workspace') { workspaceAttempted.value = true; return Object.values(workspaceErrors.value).find(Boolean) }
  if (active.id === 'team') { teamAttempted.value = true; return teamError.value || undefined }
  if (active.id === 'plan') { planAttempted.value = true; return planError.value || undefined }
  if (active.id === 'review') {
    reviewAttempted.value = true
    const firstBroken = workspaceErrors.value.name || workspaceErrors.value.slug ? 'workspace' : teamError.value ? 'team' : planError.value ? 'plan' : undefined
    if (firstBroken) {
      if (firstBroken === 'workspace') workspaceAttempted.value = true
      if (firstBroken === 'team') teamAttempted.value = true
      if (firstBroken === 'plan') planAttempted.value = true
      step.value = firstBroken
      return
    }
    return reviewError.value || undefined
  }
}
function validateVertical(active: WizardStep) {
  verticalAttempted.value = new Set([...verticalAttempted.value, active.id])
  if (active.id === 'finalize') {
    const earlier = ['author', 'book', 'distribution', 'payouts'] as const
    const firstBroken = earlier.find(id => Object.values(verticalErrors.value[id]).some(Boolean))
    if (firstBroken) {
      verticalAttempted.value = new Set([...verticalAttempted.value, ...earlier.slice(0, earlier.indexOf(firstBroken) + 1), 'finalize'])
      step.value = firstBroken
      return
    }
  }
  return Object.values(verticalErrors.value[active.id as keyof typeof verticalErrors.value] ?? {}).find(Boolean)
}
function validateCI(active: WizardStep) {
  if (active.id === 'repository' && !triggers.value.length) return 'Pick at least one event, or nothing would ever start a run.'
  if (active.id === 'workflow' && !jobs.value.length) return 'Pick at least one job for the pipeline to run.'
}
function selectedVerticalError(key: string) {
  const stepId = step.value ?? 'author'
  return verticalAttempted.value.has(stepId) ? verticalErrors.value[stepId as keyof typeof verticalErrors.value]?.[key] || undefined : undefined
}
function formatMoney(value: number) { return value === 0 ? '$0' : `$${value.toLocaleString()}` }
</script>

<template>
  <SStack v-if="kind === 'form-wizard-dialog'" direction="vertical" :gap="16" align="start">
    <SText type="supporting">Schedule a recurring report without leaving the reports page.</SText>
    <SCard class="report-row"><div><strong>Monthly infrastructure spend</strong><p>Last sent Nov 1 · 4 recipients</p></div><SBadge>Active</SBadge></SCard>
    <SButton @click="dialogOpen = true">Schedule report</SButton>
    <SDialog v-model:open="dialogOpen" title="Schedule a report" description="Create a recurring report for your team." size="md" dismiss-label="Close">
      <SFormWizard v-model="step" :steps="currentSteps" :validate="validateDialogStep" label="Report setup progress" layout="horizontal" navigation="disabled" error-placement="footer-inline" next-label="Continue" previous-label="Back" finish-label="Schedule report" @finish="finish">
        <template #error-footer="{ message }"><SFieldStatus type="error" variant="detached" :message="message" /></template>
        <template #default="{ step: active }">
          <template v-if="active.id === 'report'"><SInput v-model="report" label="Report name" name="report" :error="dialogAttempted.has('report') ? dialogErrors.report : undefined" /><SSelect v-model="dataset" label="Dataset" name="dataset" :options="datasets" /><SCheckboxGroup label="Sections to include" :model-value="sections" :status="dialogAttempted.has('report') && dialogErrors.sections ? {type:'error',message:dialogErrors.sections} : undefined" @update:model-value="sections = [...$event]"><SCheckbox v-for="item in reportSections" :key="item.value" :value="item.value" :label="item.label" :description="item.description" /></SCheckboxGroup><STextArea v-model="internalReportNote" label="Internal note" name="note" placeholder="Optional note for report viewers." :rows="2" :maxlength="200" /></template>
          <template v-else-if="active.id === 'schedule'"><SRadioGroup v-model="cadence" label="How often" name="cadence" orientation="horizontal"><SRadio value="daily" label="Weekdays" /><SRadio value="weekly" label="Weekly" /><SRadio value="monthly" label="Monthly" /></SRadioGroup><SSelect v-if="cadence === 'weekly'" v-model="weekday" label="Day of the week" name="weekday" :options="weekdays" /><div class="dialog-fields"><SInput v-model="sendTime" label="Send at" name="time" type="time" :error="dialogAttempted.has('schedule') ? dialogErrors.time : undefined" /><SSelect v-model="timezone" label="Time zone" name="timezone" :options="timezones" /></div><SDatePicker v-model="startDate" label="First run" :status="dialogAttempted.has('schedule') && dialogErrors.startDate ? {type:'error',message:dialogErrors.startDate} : undefined" /><SBanner tone="info" :title="cadenceSummary" description="Data is cut at the send time, so a report at 08:00 covers everything up to 08:00." /></template>
          <template v-else><SComplexSelector v-model="recipients" label="Recipients" placeholder="Choose recipients" required :status="dialogAttempted.has('delivery') && dialogErrors.recipients ? {type:'error',message:dialogErrors.recipients} : undefined" description="Groups resolve at send time, so new members are included automatically."><template #value="{value}">{{ Array.isArray(value) && value.length ? value.map(id => reportRecipients.find(item => item.value === id)?.label).filter(Boolean).join(', ') : 'Choose recipients' }}</template><template #default="{close}"><div class="recipient-options"><SCheckbox v-for="item in reportRecipients" :key="item.value" :label="item.label" :model-value="recipients.includes(item.value)" @update:model-value="checked => recipients = checked ? [...new Set([...recipients,item.value])] : recipients.filter(value => value !== item.value)" /></div><SButton variant="secondary" @click="close()">Done</SButton></template></SComplexSelector><SRadioGroup v-model="attachmentFormat" label="Attachment format" name="format"><SRadio value="pdf" label="PDF" description="Best for reading. Charts render as images." /><SRadio value="csv" label="CSV" description="Raw rows, no charts or summary." /><SRadio value="both" label="Both" description="PDF in the body, CSV attached." /></SRadioGroup><SSwitch v-model="skipEmpty" label="Skip the send when there is no new data" /><STextArea v-model="deliveryNote" label="Note in the email" :rows="2" :maxlength="200" placeholder="Numbers are provisional until finance closes the month." /><SMetadataList><SMetadataListItem label="Report">{{ report || 'Untitled' }}</SMetadataListItem><SMetadataListItem label="Runs">{{ cadenceSummary }} {{ timezoneAbbr }}</SMetadataListItem><SMetadataListItem label="Sent to">{{ recipients.length ? `${recipients.length} ${recipients.length === 1 ? 'recipient' : 'recipients'}` : '—' }}</SMetadataListItem></SMetadataList></template>
        </template>
      </SFormWizard>
    </SDialog>
  </SStack>

  <section v-else class="wizard-page" :class="`wizard-page--${kind}`">
    <header class="wizard-header"><div><SText type="supporting">ASTRYX · SETUP</SText><h1>{{ kind === 'form-wizard' ? 'Create workspace' : kind === 'form-wizard-vertical' ? 'Publish an audiobook' : 'Set up continuous integration' }}</h1><p>{{ kind === 'form-wizard' ? 'Bring your team and projects together.' : kind === 'form-wizard-vertical' ? 'Prepare your audiobook for distribution and review.' : 'Connect a repository and configure a reliable workflow.' }}</p></div><SButton variant="ghost" @click="cancelSetup">Cancel</SButton></header>
    <SBanner v-if="cancelNotice" tone="info" title="Demo: leaving setup would return you to the app here." />
    <SBanner v-if="workspaceCreated" tone="success" title="Demo: your workspace would be created here." />
    <SBanner v-if="bookSubmitted" tone="success" title="Demo: your audiobook would be submitted for review here." />
    <SBanner v-if="workflowEnabled" tone="success" title="Continuous integration is on." />
    <div class="wizard-layout">
      <main>
        <SFormWizard v-model="step" :steps="currentSteps" :validate="kind === 'form-wizard' ? validateWorkspace : kind === 'form-wizard-vertical' ? validateVertical : kind === 'form-wizard-inline' ? validateCI : undefined" error-placement="footer-inline" :label="kind === 'form-wizard' ? 'Create workspace progress' : kind === 'form-wizard-vertical' ? 'Publishing progress' : 'Continuous integration setup progress'" :layout="kind === 'form-wizard-vertical' ? 'vertical' : kind === 'form-wizard-inline' ? 'inline' : 'horizontal'" :navigation="kind === 'form-wizard-inline' ? 'sequential' : 'free'" previous-label="Back" :next-label="kind === 'form-wizard' ? 'Next' : 'Continue'" :finish-label="kind === 'form-wizard' ? 'Create workspace' : kind === 'form-wizard-vertical' ? 'Submit for review' : 'Enable workflow'" :show-step-count="kind === 'form-wizard'" complete-label="Complete" pending-label="Not started" @finish="finish">
          <template #error-footer="{ message }"><SFieldStatus v-if="kind === 'form-wizard-inline'" type="error" variant="detached" :message="message" /></template>
          <template v-if="kind === 'form-wizard-vertical'" #guide="{ step: active, field }"><h3>{{ field ? `About ${field}` : active.title }}</h3><ul><li v-for="tip in guidanceFor(field)" :key="tip">{{ tip }}</li></ul></template>
          <template #default="{ step: active }">
            <template v-if="kind === 'form-wizard' && active.id === 'workspace'"><h3>Workspace details</h3><p>Name your workspace and pick where its data lives. The region is permanent — moving data later means a migration.</p><SInput v-model="workspace" label="Workspace name" name="workspace" placeholder="Acme Inc." :error="workspaceAttempted ? workspaceErrors.name || undefined : undefined" /><SInput v-model="slug" label="Workspace URL" name="workspace-url" placeholder="northwind-robotics" :description="`terrace.app/${slug.trim() || 'your-workspace'}`" :error="workspaceAttempted ? workspaceErrors.slug || undefined : undefined" /><SSelect v-model="region" label="Data region" name="region" description="Where projects, files, and audit logs are stored at rest." :options="[{value:'us-east',label:'US East (N. Virginia)'}, {value:'us-west',label:'US West (Oregon)'}, {value:'eu-central',label:'EU Central (Frankfurt)'}, {value:'ap-southeast',label:'Asia Pacific (Singapore)'}]" /><SRadioGroup v-model="visibility" label="Who can join" name="visibility"><SRadio value="invite" label="Invite only" description="People join only when an admin invites them." /><SRadio value="domain" label="Same domain" description="Anyone with a verified @northwind.dev address can join without an invite." /><SRadio value="open" label="Anyone" description="Anyone with the workspace link can request to join." /></SRadioGroup></template>
            <template v-else-if="kind === 'form-wizard' && active.id === 'team'"><h3>Invite your team</h3><p>Teammates get an email when the workspace is created. You can skip this and invite people later from settings.</p><STextArea v-model="members" label="Email addresses" name="invites" :rows="4" placeholder="jordan@acme.com&#10;priya@acme.com" description="One address per line, or separate them with commas." :error="teamAttempted ? teamError || undefined : undefined" /><SText v-if="inviteEmails.length && !teamError" type="supporting">{{ inviteEmails.length }} {{ inviteEmails.length === 1 ? 'address' : 'addresses' }} ready to invite.</SText><SRadioGroup v-model="role" label="Default role for invitees" name="role" description="Each person's role can be changed individually after they join."><SRadio value="admin" label="Admin" description="Manage billing, members, and workspace settings." /><SRadio value="member" label="Member" description="Create and edit projects. No access to admin settings." /><SRadio value="guest" label="Guest" description="View and comment on projects they are added to." /></SRadioGroup><SSwitch v-model="sendNow" label="Send invites as soon as the workspace is created" description="Turn this off to create the workspace now and send invites yourself later." /><STextArea v-if="sendNow" v-model="inviteNote" label="Add a note to the invite" :rows="2" :maxlength="280" placeholder="We're moving planning off email — join us here." /></template>
            <template v-else-if="kind === 'form-wizard' && active.id === 'plan'"><h3>Choose a plan</h3><p>Billed monthly per seat. Change plans or add capabilities at any time from workspace settings.</p><SRadioGroup v-model="plan" label="Plan" name="plan"><SRadio v-for="option in plans" :key="option.id" :value="option.id" :label="`${option.label}${option.id === 'growth' ? ' · Recommended' : ''} · ${option.price ? `$${option.price}/seat` : 'Free'}`" :description="option.description" /></SRadioGroup><SNumberStepper v-model="seats" label="Seats" name="seats" :min="1" :max="planInfo.limit" :description="`Includes you. ${planInfo.label} allows up to ${planInfo.limit}.`" :error="planAttempted ? planError || undefined : undefined" /><SCheckboxGroup v-model="addons" label="Add-ons" description="Billed per seat alongside the plan."><SCheckbox v-for="item in addonsList" :key="item.value" :value="item.value" :label="item.label" :description="item.description" /></SCheckboxGroup><SSwitch v-model="usageDigest" label="Weekly usage digest" description="Email admins a summary of seats and activity every Monday." /><SCard class="review-card"><div><strong>Estimated monthly cost</strong><p>{{ seats }} {{ seats === 1 ? 'seat' : 'seats' }} × {{ formatMoney(planInfo.price + addonCost) }}{{ addonCost ? ` (${formatMoney(planInfo.price)} plan + ${formatMoney(addonCost)} add-ons)` : '' }}</p></div><strong>{{ formatMoney(monthlyTotal) }}</strong></SCard></template>
            <template v-else-if="kind === 'form-wizard' && active.id === 'review'"><h3>Review and create</h3><p>Nothing is saved until you create the workspace. Use the steps above to go back and edit.</p><SBanner v-if="workspaceAttempted && Object.values(workspaceErrors).some(Boolean) || teamAttempted && teamError || planAttempted && planError" tone="danger" :collapsible="false" :title="'Workspace setup needs attention'"><div class="issue-summary"><p v-if="workspaceAttempted && workspaceErrors.name">Workspace: {{ workspaceErrors.name }}</p><p v-if="workspaceAttempted && workspaceErrors.slug">Workspace: {{ workspaceErrors.slug }}</p><p v-if="teamAttempted && teamError">Team: {{ teamError }}</p><p v-if="planAttempted && planError">Plan: {{ planError }}</p><SButton variant="secondary" size="sm" @click="step = workspaceAttempted && Object.values(workspaceErrors).some(Boolean) ? 'workspace' : teamAttempted && teamError ? 'team' : 'plan'">Go to first issue</SButton></div></SBanner><SMetadataList><SMetadataListItem label="Workspace name">{{ workspace.trim() || '—' }}</SMetadataListItem><SMetadataListItem label="Workspace URL">terrace.app/{{ slug || '—' }}</SMetadataListItem><SMetadataListItem label="Data region">{{ region }}</SMetadataListItem><SMetadataListItem label="Who can join">{{ visibility === 'domain' ? 'Anyone at northwind.dev' : visibility === 'open' ? 'Anyone with the link' : 'Invite only' }}</SMetadataListItem><SMetadataListItem label="Invitations">{{ inviteEmails.length ? `${inviteEmails.length} ${inviteEmails.length === 1 ? 'person' : 'people'} as ${role === 'admin' ? 'Admin' : role === 'guest' ? 'Guest' : 'Member'}${sendNow ? '' : ', sent later'}` : 'None' }}</SMetadataListItem><SMetadataListItem label="Plan">{{ planInfo.price === 0 ? `${planInfo.label} (Free)` : `${planInfo.label} · $${planInfo.price}/seat` }}</SMetadataListItem><SMetadataListItem label="Add-ons">{{ addons.length ? addonsList.filter(item => addons.includes(item.value)).map(item => item.label.split(' —')[0]).join(', ') : 'None' }}</SMetadataListItem><SMetadataListItem label="Estimated monthly cost">{{ formatMoney(monthlyTotal) }} · {{ seats }} {{ seats === 1 ? 'seat' : 'seats' }}</SMetadataListItem></SMetadataList><SCheckbox v-model="acceptedTerms" label="I agree to the Terms of Service and the Data Processing Addendum" :status="reviewAttempted && reviewError ? {type:'error',message:reviewError} : undefined" /></template>
            <template v-else-if="kind === 'form-wizard-inline' && active.id === 'repository'"><SSelect v-model="repoId" label="Repository" :options="repos.map(item => ({value:item.id,label:item.name}))" /><p>{{ repo.description }}</p><SCheckboxGroup v-model="triggers" label="Run workflow on" description="Pick at least one event, or nothing would ever start a run."><SCheckbox v-for="item in triggersList" :key="item.value" :value="item.value" :label="item.label" /></SCheckboxGroup></template>
            <template v-else-if="kind === 'form-wizard-inline' && active.id === 'workflow'"><SCheckboxGroup v-model="jobs" label="Jobs" description="Pick at least one job for the pipeline to run."><SCheckbox v-for="item in jobsList" :key="item.value" :value="item.value" :label="item.label" :description="item.description" /></SCheckboxGroup><SSelect v-model="runnerId" label="Runner size" :options="runners.map(item => ({value:item.value,label:`${item.label} · ${item.memory} GB · ${item.cores} cores · ${item.rate}/min`}))" /><SSelect v-model="nodeVersion" label="Node version" :options="nodeVersions" /><SSwitch v-model="strictBranches" label="Require checks before merging" description="Block merges while a required check is failing." /></template>
            <template v-else-if="kind === 'form-wizard-inline' && active.id === 'connect'"><p>Authorize the Northwind CI app to connect {{ repo.name }} and register a webhook for {{ selectedTriggers.map(item => item.label.toLowerCase()).join(', ') }}.</p></template>
            <template v-else-if="kind === 'form-wizard-inline' && active.id === 'inspect'"><p>Project inspection detects {{ repo.packageManager }}, {{ repo.lockfile }}, {{ repo.testRunner }}, and {{ repo.testCount.toLocaleString() }} tests.</p></template>
            <template v-else-if="kind === 'form-wizard-inline' && active.id === 'trial'"><p>Trial run uses the {{ runner.label.toLowerCase() }} runner ({{ runner.memory }} GB, {{ runner.cores }} cores). Estimated run time: {{ Math.floor(trialSeconds / 60) }}m {{ trialSeconds % 60 }}s.</p><SBanner v-if="starvingJob" tone="warning" :title="`${starvingJob.label} needs ${starvingJob.memory} GB; this runner has ${runner.memory} GB.`" /></template>
            <template v-else-if="kind === 'form-wizard-inline' && active.id === 'review'"><h3>Review and enable</h3><SMetadataList><SMetadataListItem label="Repository">{{ repo.name }} · {{ repo.branch }}</SMetadataListItem><SMetadataListItem label="Triggers">{{ selectedTriggers.map(item => item.label.toLowerCase()).join(', ') }}</SMetadataListItem><SMetadataListItem label="Pipeline">{{ selectedJobs.length }} jobs · {{ runner.label.toLowerCase() }} runner, {{ runner.memory }} GB · Node {{ nodeVersion }}</SMetadataListItem><SMetadataListItem label="Merge policy">{{ strictBranches ? 'Require checks before merging' : 'Checks are advisory' }}</SMetadataListItem></SMetadataList></template>
            <template v-else-if="kind === 'form-wizard-vertical' && active.id === 'author'"><p>Fields marked required must be filled before you can continue.</p><SInput v-model="authorName" label="Display name" description="The name shown on the book page and in search results." :error="selectedVerticalError('name')" /><SInput v-model="penName" label="Pen name" placeholder="Used instead of your display name on this book" /><STextArea v-model="bio" label="Author bio" :rows="4" :maxlength="600" description="Shown on your author page. Two or three sentences is plenty." :error="selectedVerticalError('bio')" /><SInput v-model="authorSite" label="Website" placeholder="example.com" /></template>
            <template v-else-if="kind === 'form-wizard-vertical' && active.id === 'book'"><p>Fields marked required must be filled before you can continue.</p><SInput v-model="bookTitle" label="Book title" description="Enter the title exactly as it should appear in the store." :error="selectedVerticalError('title')" /><SCard class="cover-placeholder"><img v-if="hasCover" src="/astryx-assets/illustrative-vertical-1.png" :alt="`Current cover art for ${bookTitle || 'this book'}`"><div><strong>Cover image {{ hasCover ? '· Current art ready' : '· Required' }}</strong><p>1200 × 1800 px or larger, JPG or PNG, under 5 MB.</p><SFileInput v-model="coverFiles" label="Replace cover image" mode="dropzone" accept="image/png,image/jpeg" :max-size="5 * 1024 * 1024" @update:model-value="hasCover = $event.length > 0 || hasCover" /><SFieldStatus v-if="selectedVerticalError('cover')" type="error" :message="selectedVerticalError('cover')" /><SButton v-if="hasCover" variant="ghost" @click="hasCover=false">Remove cover</SButton></div></SCard><SInput v-model="subtitle" label="Subtitle" placeholder="A short line that complements the title." /><div class="dialog-fields"><SInput v-model="edition" label="Edition" placeholder="Second edition" /><SSelect v-model="language" label="Language" :options="[{value:'en',label:'English'},{value:'es',label:'Spanish'},{value:'fr',label:'French'},{value:'de',label:'German'},{value:'pt',label:'Portuguese'},{value:'ja',label:'Japanese'}]" /></div><div class="dialog-fields"><SInput v-model="series" label="Series" description="We create the series if it does not exist yet." /><SNumberStepper v-model="seriesNumber" label="Number in series" :min="1" :max="99" :disabled="!series.trim()" description="Where this book falls in the reading order." :error="selectedVerticalError('seriesNumber')" /></div><STextArea v-model="blurb" label="Description" :rows="5" :maxlength="2000" description="The blurb readers see. Lead with the hook, not the genre." :error="selectedVerticalError('blurb')" /><SCheckboxGroup v-model="categories" label="Categories" description="Choose up to 3. The first one decides which charts the book appears in." :status="selectedVerticalError('categories') ? {type:'error',message:selectedVerticalError('categories')!} : undefined"><SCheckbox v-for="item in verticalBookCategories" :key="item.value" :value="item.value" :label="item.label" /></SCheckboxGroup></template>
            <template v-else-if="kind === 'form-wizard-vertical' && active.id === 'distribution'"><SRadioGroup v-model="scope" label="Where the book is sold" name="scope"><SRadio value="worldwide" label="Worldwide" description="Available everywhere the store operates." /><SRadio value="selected" label="Selected territories" description="Useful when print or audio rights are already licensed elsewhere." /><SRadio value="exclusive" label="Exclusive to this store" description="Higher revenue share, but the book cannot be sold elsewhere for 12 months." /></SRadioGroup><SCheckboxGroup v-if="scope === 'selected'" v-model="territories" label="Territories" :status="selectedVerticalError('territories') ? {type:'error',message:selectedVerticalError('territories')!} : undefined"><SCheckbox v-for="item in territoryOptions" :key="item.value" :value="item.value" :label="item.label" /></SCheckboxGroup><div class="dialog-fields"><SDatePicker v-model="releaseDate" label="Release date" description="Review takes up to 5 business days." :min-value="parseCalendarDate('2026-09-01')" :status="selectedVerticalError('releaseDate') ? {type:'error',message:selectedVerticalError('releaseDate')!} : undefined" /><SNumberStepper v-model="bookPrice" label="List price" :min="0.99" :max="99" :step="1" :format-options="{style:'currency',currency:'USD'}" description="Before local tax and store adjustments." :error="selectedVerticalError('price')" /></div><SRadioGroup v-model="salesModel" label="Sales model" name="sales-model"><SRadio value="purchase" label="Purchase" /><SRadio value="subscription" label="Subscription" /><SRadio value="both" label="Both" /></SRadioGroup><SText type="supporting">{{ salesModel === 'purchase' ? 'Readers buy the book outright at your list price.' : salesModel === 'subscription' ? 'Included in the subscription catalog; you earn per minute listened.' : 'Available to buy and included in the subscription catalog.' }}</SText><SSwitch v-model="explicit" label="Contains explicit content" description="Adds an advisory label and excludes the book from all-ages recommendations." /><SSwitch v-model="lending" label="Allow library lending" description="Libraries can license the audiobook for time-limited loans." /></template>
            <template v-else-if="kind === 'form-wizard-vertical' && active.id === 'payouts'"><SCard class="stripe-card"><div><strong>Stripe account · {{ stripeLinked ? 'Linked' : 'Not linked' }}</strong><p>{{ stripeLinked ? 'Payouts go to Imogen Hale · **** 4417, on the 15th of each month.' : 'Royalties are held until an account is linked. Linking takes about two minutes.' }}</p></div><SButton variant="secondary" @click="stripeLinked=!stripeLinked">{{ stripeLinked ? 'Manage' : 'Connect Stripe' }}</SButton></SCard><SFieldStatus v-if="selectedVerticalError('stripe')" type="error" variant="detached" :message="selectedVerticalError('stripe')" /><SSelect v-model="currency" label="Payout currency" :options="currencyOptions" description="Conversion happens at the rate on the payout date." /><SCheckboxGroup v-model="agreements" label="Agreements" description="All three are required before a book can be submitted." :status="selectedVerticalError('agreements') ? {type:'error',message:selectedVerticalError('agreements')!} : undefined"><SCheckbox v-for="item in agreementsList" :key="item.value" :value="item.value" :label="item.label" :description="item.description" /></SCheckboxGroup></template>
            <template v-else-if="kind === 'form-wizard-vertical' && active.id === 'finalize'"><SBanner tone="info" title="Review takes up to 5 business days" description="You can keep editing metadata while your book is in review. Replacing the audio restarts it." /><section class="audio-progress"><div class="audio-progress__heading"><strong>Audio processing</strong><SText type="supporting">6 chapters · 3 h 20 m</SText></div><SProgressBar label="Audio processing" :value="100" tone="success" show-value /><ul><li v-for="chapter in chapters" :key="chapter.title"><span>{{ chapter.title }}</span><span>{{ chapter.duration }}</span></li></ul></section><SMetadataList><SMetadataListItem label="Title">{{ bookTitle || '—' }}</SMetadataListItem><SMetadataListItem label="Author">{{ penName || authorName || '—' }}</SMetadataListItem><SMetadataListItem label="Series">{{ series ? `${series}, book ${seriesNumber}` : 'Standalone' }}</SMetadataListItem><SMetadataListItem label="Language">{{ language }}</SMetadataListItem><SMetadataListItem label="Categories">{{ categories.join(', ') }}</SMetadataListItem><SMetadataListItem label="Availability">{{ scope === 'worldwide' ? 'Worldwide' : scope === 'exclusive' ? 'Exclusive, 12 months' : `${territories.length} territories` }}</SMetadataListItem><SMetadataListItem label="Release date">{{ releaseDate || '—' }}</SMetadataListItem><SMetadataListItem label="List price">${{ bookPrice.toFixed(2) }} {{ currency }}</SMetadataListItem><SMetadataListItem label="Advisory">{{ explicit ? 'Explicit content' : 'None' }}</SMetadataListItem><SMetadataListItem label="Library lending">{{ lending ? 'Allowed' : 'Not allowed' }}</SMetadataListItem></SMetadataList><SCheckbox v-model="audioConfirmed" label="This is the final audio. I understand replacing it restarts review." :status="selectedVerticalError('confirm') ? {type:'error',message:selectedVerticalError('confirm')!} : undefined" /></template>
            <template v-else><SInput label="Release title" name="release-title" required /><SSelect label="Storefront" name="storefront" :options="[{value:'global',label:'Global'}, {value:'us',label:'United States'}]" /></template>
          </template>
          <template #summary="{ step: item }">{{ item.id === 'repository' ? repo : item.id === 'workflow' ? runner : 'Done' }}</template>
        </SFormWizard>
      </main>
    </div>
  </section>
</template>

<style scoped>
.wizard-page{max-width:1100px;margin:0 auto;padding:32px 24px;color:var(--sy-text)}.wizard-header{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;padding-bottom:28px;border-bottom:1px solid var(--sy-border)}h1{font-size:30px;line-height:1.2;margin:8px 0}p{color:var(--sy-text-muted)}.wizard-layout{display:grid;grid-template-columns:minmax(0,1fr);gap:40px;padding-top:28px}.wizard-layout main{min-width:0}.plan-grid{display:grid;gap:12px}.plan-option{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;padding:16px;border:1px solid var(--sy-border);border-radius:var(--sy-radius-md);cursor:pointer}.plan-option.selected{border-color:var(--sy-accent);box-shadow:0 0 0 1px var(--sy-accent)}.plan-option small{grid-column:2/-1;display:block;margin-top:5px;color:var(--sy-text-muted);line-height:1.4}.slug-field{display:flex;gap:4px;align-items:center;padding:10px 12px;border:1px solid var(--sy-border);border-radius:var(--sy-radius-md);color:var(--sy-text-muted)}.slug-field strong{color:var(--sy-text)}.review-card{padding:18px}.review-card h3{margin:0}.task-card{display:flex;align-items:center;gap:14px;padding:18px}.task-card p,.report-row p{margin:4px 0}.task-spinner{width:22px;height:22px;border:2px solid var(--sy-border);border-top-color:var(--sy-accent);border-radius:50%;animation:spin .8s linear infinite}.report-row{display:flex;justify-content:space-between;align-items:center;gap:24px;width:min(520px,100%);padding:16px}.report-row p{font-size:13px}.wizard-page--form-wizard-inline{max-width:820px}.wizard-page--form-wizard-inline .wizard-layout{display:block}.wizard-page--form-wizard-inline main{max-width:620px}@keyframes spin{to{transform:rotate(360deg)}}@media(max-width:680px){.wizard-header{flex-direction:column}.wizard-page{padding:24px 16px}}
</style>
