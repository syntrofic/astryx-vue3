<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, defineComponent, h, nextTick, onBeforeUnmount, ref, useTemplateRef, watch, watchEffect } from 'vue'
import {
  SButton, SCard, SDialog, SHeading, SInput, SItem, SKbd, SLink, SList, SListItem, SPopover, SStack, SSwitch, SText,
  useAnnounce, useClickableContainer, useClipboard, useContainerReveal, useFocusTrap, useHotkeys, useImperativeAlertDialog,
  useInteractiveRole, useMergedRefs, usePressFeedback, useToast,
} from '../../../src'

const props = defineProps<{ example: string }>()
const products = ['Desk lamp', 'Desk organizer', 'Standing desk', 'Office chair', 'Chair mat', 'Monitor arm', 'Monitor stand', 'Keyboard tray']
const files = ['report.pdf', 'budget.xlsx', 'notes.txt']
const invite = 'https://example.com/invite/q7x2k9'
const query = ref('')
const matches = computed(() => products.filter(name => name.toLowerCase().includes(query.value.trim().toLowerCase())))
const announce = useAnnounce()
let announceTimer: ReturnType<typeof setTimeout> | undefined
watch(query, value => {
  clearTimeout(announceTimer)
  if (props.example !== 'useAnnounceHookUsage' || !value) return
  announceTimer = setTimeout(() => {
    const count = matches.value.length
    announce(count ? count + (count === 1 ? ' result' : ' results') : 'No results')
  }, 500)
})
onBeforeUnmount(() => clearTimeout(announceTimer))

const opened = ref(0)
const starred = ref(false)
const projectLink = '#project-design-tokens'
const projectAnchor = useTemplateRef<HTMLAnchorElement>('project')
const clickable = useClickableContainer(() => ({ interactive: projectAnchor.value }))
const { state: copyState, copy } = useClipboard()
const editOpen = ref(false)
const title = ref('Update onboarding guide')
const draft = ref(title.value)
const { containerRef, focusFirst } = useFocusTrap({ isActive: editOpen, onEscape: () => { editOpen.value = false } })
async function startEdit() {
  draft.value = title.value
  editOpen.value = true
  await nextTick()
  focusFirst()
}
const help = ref(false)
const shortcuts = ref(true)
const search = useTemplateRef<InstanceType<typeof SInput>>('search')
useHotkeys(() => props.example === 'useHotkeysHookUsage' && shortcuts.value ? [
  { key: '/', handler: event => { event.preventDefault(); search.value?.focus() } },
  { key: '?', shift: true, handler: event => { event.preventDefault(); help.value = true } },
  { key: '?', handler: event => { event.preventDefault(); help.value = true } },
] : [])

const toast = useToast()
const { show: confirm, element: Confirmation } = useImperativeAlertDialog()
function deleteFile(name: string) {
  confirm({ title: 'Delete ' + name + '?', description: "This demo won't delete anything.", confirmLabel: 'Delete',
    onConfirm: () => toast({ body: 'Demo: ' + name + ' would be deleted here' }) })
}
const FileRow = defineComponent({
  props: { name: { type: String, required: true } },
  setup(props) {
    const { getContainerProps, getContentRevealProps } = useContainerReveal()
    return () => h(SItem, { ...getContainerProps(), label: props.name, description: 'Edited 2 hours ago' }, {
      end: () => h(SStack, { direction: 'horizontal', gap: 4, ...getContentRevealProps() }, () => [
        h(SButton, { icon: 'template:pencil-square', iconOnly: true, variant: 'ghost', label: 'Edit ' + props.name,
          onClick: () => toast({ body: 'Demo: ' + props.name + ' would open for editing here' }) }),
        h(SButton, { icon: 'trash', iconOnly: true, variant: 'ghost', label: 'Delete ' + props.name, onClick: () => deleteFile(props.name) }),
      ]),
    })
  },
})
const Tile = defineComponent({
  inheritAttrs: false,
  props: { href: String, actionable: Boolean, popup: Boolean },
  setup(props, { attrs, slots }) {
    const role = useInteractiveRole(() => ({ href: props.href, onActivate: props.actionable, triggerRole: props.popup ? 'button' : undefined }))
    return () => {
      const body = h(SCard, { width: 200, padding: 12 }, () => h(SText, { type: 'body' }, slots.default))
      if (role.semantic.value === 'link') return h(SLink, { ...attrs, href: props.href }, () => body)
      if (role.semantic.value === 'button') return h('button', { ...attrs, class: 'astryx-demo-tile', type: 'button' }, body)
      return body
    }
  },
})
const area = ref<HTMLTextAreaElement | null>(null)
const measureArea = ref<HTMLTextAreaElement | null>(null)
const merged = useMergedRefs(area, measureArea)
const note = ref('This box keeps its own ref to measure and grow. The button focuses it through the forwarded ref.')
watchEffect(() => {
  const node = measureArea.value
  void note.value
  if (!node) return
  node.style.height = 'auto'
  node.style.height = node.scrollHeight + 'px'
}, { flush: 'post' })
const press = usePressFeedback()
const faceDown = ref(false)
</script>

<template>
  <SCard v-if="example === 'useAnnounceHookUsage'" :width="360" max-width="100%" :padding="16">
    <SStack direction="vertical" :gap="12">
      <SInput v-model="query" label="Filter products" clearable />
      <SList v-if="matches.length" density="compact" label="Products">
        <SListItem v-for="name in matches" :key="name" :label="name" />
      </SList>
      <SText v-else type="body" color="secondary">No results</SText>
    </SStack>
  </SCard>
  <SStack v-else-if="example === 'useClickableContainerHookUsage'" direction="vertical" :gap="12">
    <SCard v-bind="clickable" :width="360" max-width="100%" :padding="16" style="cursor: pointer;">
      <SStack direction="vertical" :gap="8">
        <SStack direction="horizontal" justify="between" align="center" :gap="8">
          <SHeading :level="4"><a ref="project" class="sy-link" :href="projectLink" @click="opened++">Design tokens</a></SHeading>
          <SButton variant="secondary" @click="starred = !starred">{{ starred ? 'Starred' : 'Star' }}</SButton>
        </SStack>
        <SText type="body" color="secondary">Color, spacing and type tokens shared by every product surface.</SText>
        <SText type="supporting">Owned by <SLink href="#team-design-systems" color="inherit">Design Systems</SLink></SText>
      </SStack>
    </SCard>
    <SText type="supporting">Project opened {{ opened }} {{ opened === 1 ? 'time' : 'times' }}</SText>
  </SStack>
  <SCard v-else-if="example === 'useClipboardHookUsage'" :width="420" max-width="100%" :padding="16">
    <SStack direction="vertical" :gap="12">
      <SText type="body" weight="bold">Share</SText>
      <SStack direction="horizontal" :gap="8" align="end">
        <SInput :model-value="invite" label="Invite link" readonly style="flex: 1;" />
        <SButton @click="copy(invite).then(success => { if (success) announce('Link copied') })">{{ copyState === 'copied' ? 'Copied' : 'Copy' }}</SButton>
      </SStack>
    </SStack>
  </SCard>
  <SCard v-else-if="example === 'useContainerRevealHookUsage'" :width="420" max-width="100%" :padding="8">
    <SStack direction="vertical">
      <SText type="supporting" style="padding: 0 12px 8px;">Hover a row — or Tab into it — to reveal its actions. Under a coarse primary pointer (a phone or tablet) they stay visible.</SText>
      <FileRow v-for="name in files" :key="name" :name="name" />
      <Confirmation />
    </SStack>
  </SCard>
  <SStack v-else-if="example === 'useFocusTrapHookUsage'" direction="horizontal" :gap="16" align="start" wrap>
    <SStack direction="vertical" :gap="8" align="start">
      <SText type="body" weight="bold">{{ title }}</SText>
      <SButton @click="startEdit">Quick edit</SButton>
    </SStack>
    <div v-if="editOpen" :ref="element => { containerRef = element as HTMLElement }" role="dialog" aria-label="Quick edit">
      <SCard :width="280" max-width="100%" :padding="16">
        <SStack direction="vertical" :gap="12">
          <SInput v-model="draft" label="Title" />
          <SStack direction="horizontal" :gap="8" justify="end">
            <SButton variant="secondary" @click="editOpen = false">Cancel</SButton>
            <SButton variant="primary" @click="title = draft; editOpen = false">Save</SButton>
          </SStack>
        </SStack>
      </SCard>
    </div>
  </SStack>
  <SCard v-else-if="example === 'useHotkeysHookUsage'" :width="480" max-width="100%" :padding="16">
    <SStack direction="vertical" :gap="12">
      <SStack direction="horizontal" :gap="8" align="center">
        <SInput ref="search" v-model="query" label="Search" hide-label placeholder="Search projects" style="flex: 1;" />
        <SButton @click="help = true">Shortcuts</SButton>
      </SStack>
      <SSwitch v-model="shortcuts" label="Single-key shortcuts" />
    </SStack>
    <SDialog v-model:open="help" title="Keyboard shortcuts">
      <SStack direction="vertical" :gap="8">
        <SStack direction="horizontal" align="center" :gap="8"><SKbd keys="/" /><SText type="body">Focus search</SText></SStack>
        <SStack direction="horizontal" align="center" :gap="8"><SKbd keys="?" /><SText type="body">Show this help</SText></SStack>
      </SStack>
    </SDialog>
  </SCard>
  <SStack v-else-if="example === 'useInteractiveRoleHookUsage'" width="100%" direction="vertical" :gap="12" align="center">
    <Tile href="https://example.com/docs">Renders as a link</Tile>
    <Tile actionable>Renders as a button</Tile>
    <SPopover label="Tile details">
      <template #trigger><Tile popup>Trigger via context</Tile></template>
      <SCard :padding="12"><SText type="body">Opened through the tile's context role</SText></SCard>
    </SPopover>
    <Tile>Plain content</Tile>
  </SStack>
  <SCard v-else-if="example === 'useMergedRefsHookUsage'" :width="360" max-width="100%" :padding="16">
    <SStack direction="vertical" :gap="12" align="start">
      <textarea :ref="merged" v-model="note" class="autogrow" rows="1" aria-label="Auto-growing message" placeholder="Type — the box grows itself" />
      <SButton size="sm" @click="area?.focus()">Focus via forwarded ref</SButton>
    </SStack>
  </SCard>
  <SStack v-else direction="vertical" :gap="12" align="center">
    <SText type="supporting">Press and hold the card to see the press; tap, click, Enter or Space to flip it.</SText>
    <button type="button" v-bind="press" class="astryx-playing-card sy-press-background" aria-label="Flip card" :aria-pressed="faceDown" @click="faceDown = !faceDown">
      <span v-if="faceDown" class="astryx-playing-card__back" aria-hidden="true" />
      <span v-else class="astryx-playing-card__face" aria-hidden="true"><span>Q ♥</span><strong>♥</strong><span>Q ♥</span></span>
    </button>
  </SStack>
</template>

<style>
.astryx-demo-tile {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}
</style>

<style scoped>
.autogrow {
  width: 100%;
  padding: 8px;
  border: 1px solid currentColor;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: 20px;
  resize: none;
  overflow: hidden;
}
.astryx-playing-card {
  width: 120px;
  aspect-ratio: 5 / 7;
  padding: 4px;
  border: 1px solid var(--sy-border);
  border-radius: var(--sy-radius-md);
  background-color: var(--sy-surface);
  cursor: pointer;
}
.astryx-playing-card__face {
  display: grid;
  height: 100%;
  padding: 5px;
  color: var(--sy-astryx-color-red-foreground);
  text-align: start;
}
.astryx-playing-card__face strong { place-self: center; font-size: 44px; }
.astryx-playing-card__face span:last-child { rotate: 180deg; }
.astryx-playing-card__back {
  display: block;
  height: 100%;
  border-radius: 6px;
  background: repeating-linear-gradient(45deg, var(--sy-accent) 0 5px, var(--sy-accent-soft) 5px 9px);
}
</style>
