<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, nextTick, reactive, ref, useId } from 'vue'
import { SBadge, SButton, SCard, SCenter, SCheckbox, SDialog, SHeading, SIcon, SInput, SItem, SSelect, SSeparator,
  SSettingsWorkspace, SStack, SSwitch, STabs, SText, useImperativeAlertDialog, useMediaQuery, useToast,
  type SelectOption, type SettingSection, type SettingValue } from '../src'
import fixtures from './astryx-identity-data.json'

defineProps<{ kind: string }>()
const narrow = useMediaQuery('(max-width: 768px)')
const announce = useToast()
const { show: confirm, element: Confirm } = useImperativeAlertDialog()
const toast = (body: string) => announce({ body: 'Demo: ' + body })
const accountTabs = ['Profile', 'Account', 'Members', 'Billing', 'Invoices', 'API']
const personal = reactive({ username: 'nicol43', firstName: 'Stephanie', lastName: 'Nicol', email: 'stephanie_nicol@mail.com',
  currentPw: 'password123', newPw: 'password123', confirmPw: 'password123', dataExport: false, adminMembers: false, twoFactor: false })
const personalGroups = [
  { id: 'basic', label: 'Basic information', subtitle: 'View and update your personal details and account information.',
    fields: [{ key: 'username', label: 'Username' }, { key: 'firstName', label: 'First name' },
      { key: 'lastName', label: 'Last name' }, { key: 'email', label: 'Email address' }] },
  { id: 'password', label: 'Change password', subtitle: 'Update your password to keep your account secure.',
    fields: [{ key: 'currentPw', label: 'Verify current password' }, { key: 'newPw', label: 'New password' }, { key: 'confirmPw', label: 'Confirm password' }] },
  { id: 'advanced', label: 'Advanced settings', subtitle: 'Configure detailed account preferences and security options.',
    fields: [{ key: 'dataExport', label: 'Data Export Access', description: 'Allow export of personal data and backups.' },
      { key: 'adminMembers', label: 'Allow Admin to Add Members', description: 'Admins can invite and manage members.' },
      { key: 'twoFactor', label: 'Enable Two-Factor Authentication', description: 'Require 2FA for added account security.' }] },
] as const
const searchTarget = ref<string>()
const searchChoices = personalGroups.flatMap(group => group.fields.map(field => ({ value: field.key, label: field.label })))
const base = useId()
async function locateField(key: string | undefined) {
  searchTarget.value = undefined
  await nextTick()
  if (key) document.getElementById(base + key)?.focus()
}

const sidebar = fixtures['settings-sidebar']
const navItems = [
  { id: 'Personal information', icon: 'user' }, { id: 'Login & security', icon: 'template:lock-closed' },
  { id: 'Privacy', icon: 'template:shield-check' }, { id: 'Notifications', icon: 'template:bell' },
  { id: 'Taxes', icon: 'template:document' }, { id: 'Payments', icon: 'template:credit-card' },
  { id: 'Languages & currency', icon: 'template:globe-alt' }, { id: 'Travel for work', icon: 'template:briefcase' },
]
const active = ref<keyof typeof sidebar.SECTION_TITLES>('Personal information')
const mobileDetail = ref(false)
const securityTabs = [{ value: 'login', label: 'Login' }, { value: 'shared', label: 'Shared access' }]
const securityTab = ref('login')
const originalDevices = sidebar.DEVICE_ROWS.map(item => ({ ...item }))
const devices = ref(originalDevices)
const disconnected = ref(false)
const passwordCreated = ref(false)
const locale = reactive({ language: 'en-CA', currency: 'CAD', timezone: 'ET' })
const info = reactive({ legalName: 'Alex Johnson', preferredName: '', email: 'a***n@example.com', phone: '+1 ***-***-0123', address: '',
  mailingAddress: '', emergencyContact: 'Provided' })
const editRows = [
  { key: 'legalName', label: 'Legal name' }, { key: 'preferredName', label: 'Preferred first name' }, { key: 'email', label: 'Email address' },
  { key: 'phone', label: 'Phone number' }, { key: 'address', label: 'Residential address' },
  { key: 'mailingAddress', label: 'Mailing address' }, { key: 'emergencyContact', label: 'Emergency contact' },
] as const
const edited = ref<string>()
const draft = ref('')
function openSide(id: string) {
  if (!Object.hasOwn(sidebar.SECTION_TITLES, id)) {
    toast(id + ' settings would open here')
    return
  }
  active.value = id as typeof active.value
  edited.value = undefined
  mobileDetail.value = true
}
const privacyRows = [
  { label: 'Read receipts', switches: [{ id: 'read', label: "Show people when I've read their messages." }] },
  { label: 'Search engines', switches: [{ id: 'search', label: 'Include my listing(s) in search engines',
    description: 'Turning this on means search engines, like Google, will display your listing page(s) in search results.' }] },
  { label: 'Reviews', switches: [{ id: 'city', label: 'Show my home city and country', description: 'Ex: City and country' },
    { id: 'trip', label: 'Show my trip type', description: 'Ex: Stayed with kids or pets' },
    { id: 'stay', label: 'Show my length of stay', description: 'Ex: A few nights, about a week, etc.' },
    { id: 'services', label: 'Show my booked services', description: 'Ex: Gourmet brunch or tasting menu' }] },
  { label: 'AI features', switches: [{ id: 'ai', label: 'Enable AI features' }] },
]
const privacy = reactive<Record<string, boolean>>(Object.fromEntries(privacyRows.flatMap(group => group.switches.map(field => [field.id, true]))))

const modal = fixtures['settings-dialog']
const settings = ref<Record<string, SettingValue>>({ ...modal.INITIAL_SETTINGS, ...Object.fromEntries(modal.SHORTCUTS.map(item =>
  [item.id, [item.binding.mod ? 'Meta' : '', 'shift' in item.binding && item.binding.shift ? 'Shift' : '', item.binding.key.toUpperCase()].filter(Boolean).join(' + ')])) })
const fontChoices = modal.INTERFACE_FONTS.map(({ value, label }) => ({ value, label }))
const options = (entries: string[]) => entries.map(label => ({ value: label.toLowerCase().replaceAll(' ', '-'), label }))
const typedSelect = (id: string, label: string, options: SelectOption[], description?: string) => ({ id, label, type: 'select' as const, options, description })
const textField = (id: string, label: string, description?: string, type: 'text' | 'email' | 'url' = 'text') => ({ id, label, description, type })
const toggle = (id: string, label: string, description?: string) => ({ id, label, type: 'switch' as const, description })
const custom = (id: string, label: string, description?: string) => ({ id, label, type: 'custom' as const, description })
const modalFields: Record<string, SettingSection['fields']> = {
  profile: [
    textField('displayName', 'Display name', 'Shown on your posts, comments, and mentions.'),
    textField('jobTitle', 'Job title', 'Appears under your name on your profile card.'),
    typedSelect('pronouns', 'Pronouns', [{ value: 'they', label: 'They/them' }, { value: 'she', label: 'She/her' }, { value: 'he', label: 'He/him' }]),
    toggle('showLocalTime', 'Show my local time', 'Helps people across time zones pick a sane hour.'),
    typedSelect('presence', 'Presence', options(['Available', 'Away', 'Do not disturb'])),
  ],
  security: [custom('password', 'Password', 'Last changed 4 months ago.'),
    toggle('twoFactor', 'Two-factor authentication', 'Ask for a code from your authenticator app at sign-in.'),
    custom('passkeys', 'Passkeys', 'No passkeys yet.'), custom('sessions', 'Active sessions')],
  billing: [custom('plan', 'Current plan', '$12 per seat, per month. Renews on April 1.'), custom('seats', 'Seats', '18 of 25 seats in use.'),
    textField('billingEmail', 'Billing email', 'Where receipts and payment failures are sent.', 'email'),
    toggle('emailInvoices', 'Email invoices', 'Send a PDF copy every time we charge the card.'),
    custom('payment', 'Payment method', 'Visa ending 4242 · Expires 09/28')],
  appearance: [
    custom('theme', 'Color theme', 'Applies to this browser only.'), typedSelect('accent', 'Accent color', options(['Blue', 'Purple', 'Green', 'Orange', 'Pink'])),
    typedSelect('font', 'Interface font', fontChoices, 'Menus, labels, and message text.'),
    typedSelect('density', 'Interface density', options(['Comfortable', 'Compact'])), toggle('reduceMotion', 'Reduce motion', 'Skip transitions and animated transforms.'),
  ],
  notifications: [
    toggle('emailMentions', 'Mentions', 'Someone types your name.'), toggle('emailComments', 'Comments', 'Replies on threads you are part of.'),
    toggle('weeklyDigest', 'Weekly digest', 'One summary every Monday morning.'), toggle('desktopAlerts', 'Desktop notifications'),
    toggle('notificationSounds', 'Play a sound'), typedSelect('quietHours', 'Quiet hours', [
      { value: 'none', label: 'Off' }, { value: '22-07', label: '10 pm – 7 am' }, { value: '18-09', label: '6 pm – 9 am' }]),
  ],
  shortcuts: modal.SHORTCUTS.map(({ id, label }) => ({ id, label, type: 'shortcut' })),
  language: [typedSelect('language', 'Language', sidebar.LANGUAGES), typedSelect('region', 'Region format', [
    { value: 'US', label: 'United States' }, { value: 'CA', label: 'Canada' }, { value: 'GB', label: 'United Kingdom' }, { value: 'JP', label: 'Japan' },
  ]), typedSelect('timezone', 'Time zone', sidebar.TIMEZONES), typedSelect('weekStart', 'Start the week on', [
    { value: 'sun', label: 'Sunday' }, { value: 'mon', label: 'Monday' }])],
  privacy: [toggle('discoverable', 'Discoverable by email', 'Let people find your profile by searching your address.'),
    toggle('readReceipts', 'Read receipts', 'Show people when you have read their message.'),
    toggle('activityStatus', 'Activity status', 'Show a green dot while you are online.'),
    toggle('personalization', 'Personalized suggestions', 'Use your activity to rank what you see first.'),
    custom('export', 'Export my data', 'We will email a download link within 24 hours.'), custom('delete', 'Delete my account')],
  integrations: [custom('calendar', 'Calendar', 'Connected as alex@example.com'), custom('storage', 'File storage', 'Attach files straight from your drive.'),
    custom('chat', 'Chat', 'Post updates to a channel when work ships.')],
  developer: [toggle('apiAccess', 'API access', 'Issue tokens that act on your behalf.'),
    textField('webhookUrl', 'Webhook URL', 'We POST an event here whenever something changes.', 'url'),
    toggle('earlyAccess', 'Early access features', 'Unfinished work, turned on for your account only.'),
    toggle('verboseLogging', 'Verbose logging', 'Write a detailed trace to the browser console.')],
}
const panels = modal.PANEL_GROUPS.flatMap(group => group.panels.map(panel => ({ ...panel, fields: modalFields[panel.id] })))
const selected = ref('profile')
const themeOptions = [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]
const actions: Record<string, string> = {
  password: 'Change', passkeys: 'Add passkey', plan: 'Upgrade', seats: 'Manage seats', payment: 'Update', export: 'Request export',
  delete: 'Delete', calendar: 'Disconnect', storage: 'Connect', chat: 'Connect',
}
const sessionRows = ref([
  { id: 'mac', label: 'MacBook Pro · Chrome', description: 'San Francisco, California · Active now' },
  { id: 'phone', label: 'iPhone 15 · Safari', description: 'San Francisco, California · 2 hours ago' },
  { id: 'windows', label: 'Windows · Edge', description: 'Austin, Texas · March 30 at 19:31' },
])
function settingsAction(id: string, label: string) {
  if (['delete', 'calendar'].includes(id)) confirm({ title: label, confirmLabel: actions[id],
    description: 'Confirm this action for the demo account.', onConfirm: () => toast(label + ' would continue here') })
  else toast(label + ' would open here')
}
</script>

<template>
  <SStack v-if="kind === 'settings'" direction="vertical" :gap="16" class="settings-page">
    <SStack direction="horizontal" justify="between" align="center" :gap="8" wrap>
      <SHeading :level="1">Settings</SHeading>
      <SSelect :model-value="searchTarget" label="Search" hide-label placeholder="Search settings..." :options="searchChoices"
        @update:model-value="locateField" />
    </SStack>
    <SSeparator />
    <div class="settings-shell">
      <nav class="settings-nav" aria-label="Settings">
        <SButton v-for="name in accountTabs" :key="name" :label="name" variant="ghost"
          :aria-current="name === 'Profile' ? 'page' : undefined" @click="name !== 'Profile' && toast(name + ' settings would open here')" />
      </nav>
      <SStack direction="vertical" :gap="16">
        <template v-for="(group, index) in personalGroups" :key="group.id">
          <SSeparator v-if="index" />
          <div class="settings-block">
            <SStack direction="vertical" :gap="4">
              <SHeading :level="3" :accessibility-level="2">{{ group.label }}</SHeading>
              <SText type="supporting">{{ group.subtitle }}</SText>
            </SStack>
            <SStack direction="vertical" :gap="16" align="start">
              <template v-if="group.id === 'advanced'">
                <SCheckbox v-for="field in group.fields" :id="base + field.key" :key="field.key"
                  v-model="personal[field.key]" :label="field.label" :description="field.description" />
              </template>
              <template v-else>
                <SInput v-for="field in group.fields" :id="base + field.key" :key="field.key" v-model="personal[field.key]"
                  :label="field.label" :type="group.id === 'password' ? 'password' : field.key === 'email' ? 'email' : 'text'" />
              </template>
              <SButton label="Save" @click="toast(group.label + ' would be saved here')" />
            </SStack>
          </div>
        </template>
      </SStack>
    </div>
  </SStack>

  <SStack v-else-if="kind === 'settings-sidebar'" direction="vertical" :gap="16" class="settings-page">
    <SHeading :level="1">Account settings</SHeading>
    <SSeparator />
    <div class="settings-shell" :data-drilldown="narrow || undefined">
      <nav v-if="!narrow || !mobileDetail" class="settings-nav" aria-label="Account settings">
        <SButton v-for="item in navItems" :key="item.id" :label="item.id" :icon="item.icon" variant="ghost"
          :aria-current="active === item.id ? 'page' : undefined" @click="openSide(item.id)" />
      </nav>
      <SStack v-if="!narrow || mobileDetail" direction="vertical" :gap="16">
        <SStack direction="horizontal" :gap="8" align="center">
          <SButton v-if="narrow" label="Back" icon="template:arrow-left" variant="ghost" @click="mobileDetail = false" />
          <SHeading :level="2">{{ sidebar.SECTION_TITLES[active] }}</SHeading>
        </SStack>
        <template v-if="active === 'Personal information'">
          <div v-for="row in editRows" :key="row.key" class="settings-row">
            <SItem :label="row.label" :description="info[row.key] || 'Not provided'">
              <template #end><SButton label="Edit" variant="ghost" size="sm" @click="edited = row.key; draft = info[row.key]" /></template>
            </SItem>
            <SStack v-if="edited === row.key" direction="vertical" :gap="8">
              <SInput v-model="draft" :label="row.label" />
              <SStack direction="horizontal" :gap="8">
                <SButton label="Save" @click="info[row.key] = draft; edited = undefined" /><SButton label="Cancel" variant="ghost" @click="edited = undefined" />
              </SStack>
            </SStack>
          </div>
          <SItem label="Identity verification" description="Verified"><template #end><SBadge tone="success">Verified</SBadge></template></SItem>
        </template>
        <template v-else-if="active === 'Languages & currency'">
          <SSelect v-model="locale.language" label="Preferred language" :options="sidebar.LANGUAGES" />
          <SSelect v-model="locale.currency" label="Preferred currency" :options="sidebar.CURRENCIES" />
          <SSelect v-model="locale.timezone" label="Time zone" :options="sidebar.TIMEZONES" />
          <SStack direction="horizontal"><SButton label="Save" @click="toast('language and currency settings would be saved here')" /></SStack>
        </template>
        <STabs v-else-if="active === 'Login & security'" v-model="securityTab" :tabs="securityTabs" label="Login & security" divider>
          <template #panel="{ tab }">
            <SStack v-if="tab.value === 'login'" direction="vertical" :gap="12" class="settings-security">
              <SHeading :level="3">Login</SHeading>
              <SItem :label="sidebar.LOGIN_ROWS[0].label" :description="passwordCreated ? 'Created' : sidebar.LOGIN_ROWS[0].value">
                <template #end><SButton :label="passwordCreated ? 'Change' : 'Create'" variant="ghost" @click="passwordCreated = true; toast('password settings would open here')" /></template>
              </SItem>
              <SSeparator /><SHeading :level="3">Social accounts</SHeading>
              <SItem :label="sidebar.SOCIAL_ROWS[0].label" :description="disconnected ? 'Not connected' : sidebar.SOCIAL_ROWS[0].value">
                <template #end><SButton :label="disconnected ? 'Connect' : 'Disconnect'" variant="ghost" @click="disconnected = !disconnected" /></template>
              </SItem>
              <SSeparator /><SHeading :level="3">Device history</SHeading>
              <SItem v-for="item in devices" :key="item.location" :label="item.label" :description="item.location">
                <template #end>
                  <SBadge v-if="'badge' in item && item.badge">{{ item.badge }}</SBadge>
                  <SButton v-else label="Log out" variant="ghost" @click="devices = devices.filter(device => device.location !== item.location)" />
                </template>
              </SItem>
            </SStack>
            <SStack v-else direction="vertical" :gap="12" class="settings-security">
              <SHeading :level="3">Shared access</SHeading><SText type="body">Manage people who can access your account.</SText>
              <SStack direction="horizontal"><SButton label="Manage access" variant="secondary" @click="toast('shared access would open here')" /></SStack>
            </SStack>
          </template>
        </STabs>
        <template v-else>
          <SStack v-for="group in privacyRows" :key="group.label" direction="vertical" :gap="12">
            <SHeading :level="3">{{ group.label }}</SHeading>
            <SSwitch v-for="field in group.switches" :key="field.id" v-model="privacy[field.id]" :label="field.label" :description="field.description" />
            <SSeparator />
          </SStack>
        </template>
      </SStack>
    </div>
  </SStack>

  <SCenter v-else axis="both" class="settings-dialog-page">
    <SDialog inline :open="true" title="Settings" :width="1120" :max-height="'min(800px, calc(100dvh - 2rem))'">
      <SSettingsWorkspace v-model="settings" v-model:section="selected" label="Settings" :sections="panels" layout="sidebar">
        <template #field="{ field, value, update }">
          <SStack direction="vertical" :gap="8">
            <SText type="label">{{ field.label }}</SText>
            <SText v-if="field.description" type="supporting">{{ field.description }}</SText>
            <div v-if="field.id === 'theme'" class="settings-theme-choices" role="group" aria-label="Color theme">
              <button v-for="option in themeOptions" :key="option.value" type="button" :aria-pressed="value === option.value"
                :data-mode="option.value" @click="update(option.value)">
                <span class="settings-theme-mock"><i /><i /><i /></span>{{ option.label }}
              </button>
            </div>
            <template v-else-if="field.id === 'sessions'">
              <SItem v-for="session in sessionRows" :key="session.id" :label="session.label" :description="session.description">
                <template #end><SBadge v-if="session.id === 'mac'">This device</SBadge>
                  <SButton v-else label="Sign out" size="sm" variant="ghost" @click="sessionRows = sessionRows.filter(item => item.id !== session.id)" />
                </template>
              </SItem>
            </template>
            <SStack v-else direction="horizontal"><SButton size="sm" :label="actions[field.id]" :variant="field.id === 'delete' ? 'danger' : 'secondary'"
              @click="settingsAction(field.id, field.label)" /></SStack>
          </SStack>
        </template>
        <template #section="{ section }">
          <SCard v-if="section.id === 'appearance'" :padding="16" :style="{ fontFamily: modal.INTERFACE_FONTS.find(font => font.value === settings.font)?.stack }">
            <SHeading :level="4">Preview</SHeading><SText type="body">The quick brown fox jumps over the lazy dog.</SText>
          </SCard>
        </template>
      </SSettingsWorkspace>
    </SDialog>
    <Confirm />
  </SCenter>
</template>

<style scoped>
.settings-page { padding-inline: var(--sy-astryx-spacing-3); container: astryx-settings / inline-size; }
.settings-shell, .settings-block { display: grid; grid-template-columns: minmax(0, 230px) minmax(0, 1fr); gap: 24px; }
.settings-block { grid-template-columns: minmax(0, 320px) minmax(0, 420px); gap: 40px; }
.settings-nav { display: grid; gap: 4px; align-content: start; }
.settings-nav :deep(.sy-button) { justify-content: start; }
.settings-nav :deep([aria-current='page']) { background: var(--sy-astryx-color-background-selected); }
.settings-row { padding-block-end: 10px; border-block-end: 1px solid var(--sy-border); }
.settings-security { padding-block: 16px; }
.settings-dialog-page { min-height: 28rem; }
.settings-theme-choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.settings-theme-choices button {
  display: grid; gap: 6px; min-width: 0; padding: 6px; border: 1px solid var(--sy-border); border-radius: var(--sy-radius-md);
  background: var(--sy-surface); color: var(--sy-text); cursor: pointer; font: inherit;
}
.settings-theme-choices button[aria-pressed='true'] { border-color: var(--sy-accent); outline: 1px solid var(--sy-accent); }
.settings-theme-mock { display: grid; gap: 3px; min-height: 66px; padding: 8px; border-radius: 6px; background: #ebedef; }
.settings-theme-mock i { display: block; height: 6px; width: 65%; border-radius: 4px; background: #c2c9cd; }
[data-mode='dark'] .settings-theme-mock { background: #242e35; }
[data-mode='dark'] .settings-theme-mock i { background: #4d6371; }
[data-mode='system'] .settings-theme-mock { background: linear-gradient(90deg, #ebedef 50%, #242e35 50%); }
@container astryx-settings (max-width: 720px) {
  .settings-shell, .settings-block { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .settings-shell:not([data-drilldown]) > .settings-nav { display: flex; overflow: auto; }
}
</style>
