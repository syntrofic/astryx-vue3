<script setup lang="ts">
// Adapted from Astryx Sandbox 0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h, onBeforeUnmount, ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {IconButton} from '@syntrofic/core/IconButton';
import {Item} from '@syntrofic/core/Item';
import {Pagination} from '@syntrofic/core/Pagination';
import {VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Text} from '@syntrofic/core/Text';
import PrototypePopover from './PrototypePopover.vue';
import PrototypeScreen from './PrototypeScreen.vue';
import PrototypeSheet from './PrototypeSheet.vue';
import PrototypeSheetMenu from './PrototypeSheetMenu.vue';

const props = defineProps<{id: string}>();
const titles: Readonly<Record<string, string>> = {
  popover: 'Popover', dropdownmenu: 'DropdownMenu', moremenu: 'MoreMenu', contextmenu: 'ContextMenu',
  hovercard: 'HoverCard', infotip: 'InfoTip', pagination: 'Pagination', tooltip: 'Tooltip',
};
const trashIcon = () => h('svg', {viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor',
  'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'}, [
  h('polyline', {points: '3 6 5 6 21 6'}), h('path', {d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6'}),
  h('path', {d: 'M10 11v6M14 11v6'}), h('path', {d: 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2'}),
]);
type SheetAction = {label: string; icon?: ReturnType<typeof trashIcon>; variant?: 'destructive'};
const menu = computed<SheetAction[]>(() => {
  if (props.id === 'dropdownmenu') return [
    {label: 'Duplicate'}, {label: 'Move to…'}, {label: 'Rename'}, {label: 'Delete', variant: 'destructive'},
  ];
  if (props.id === 'moremenu') return [
    {label: 'Open'}, {label: 'Share'}, {label: 'Add to favorites'}, {label: 'Remove', variant: 'destructive', icon: trashIcon()},
  ];
  return [{label: 'Reply'}, {label: 'Copy'}, {label: 'Forward'}, {label: 'Delete', variant: 'destructive'}];
});
const isMenu = computed(() => ['dropdownmenu', 'moremenu', 'contextmenu'].includes(props.id));
const anchor = ref<HTMLElement | null>(null);
const anchorRect = ref<{top: number; left: number; width: number; height: number} | null>(null);
const popover = ref(false);
const sheet = ref(false);
const preferences = ['Mentions', 'Comments', 'Assignments', 'Weekly digest', 'Product news', 'Security alerts'];

function openAnchored(): void {
  if (props.id === 'tooltip' && popover.value) {
    popover.value = false;
    return;
  }
  const element = anchor.value;
  const frame = element?.closest('.prototype-frame__screen');
  if (!element || !frame) return;
  const {top, left, width, height} = element.getBoundingClientRect();
  const origin = frame.getBoundingClientRect();
  anchorRect.value = {top: top - origin.top, left: left - origin.left, width, height};
  popover.value = true;
}

let pressTimer: ReturnType<typeof setTimeout> | undefined;
function cancelLongPress(): void { clearTimeout(pressTimer); }
function startLongPress(event: PointerEvent): void {
  if (!event.isPrimary || event.button !== 0) return;
  cancelLongPress();
  pressTimer = setTimeout(() => { sheet.value = true; }, 450);
}
function openMenu(): void {
  cancelLongPress();
  sheet.value = true;
}
onBeforeUnmount(cancelLongPress);

const slides = [
  {title: 'Welcome', body: 'A quick tour of what’s new in this release.'},
  {title: 'Faster search', body: 'Results now stream in as you type.'},
  {title: 'Offline mode', body: 'Keep working when the connection drops.'},
  {title: 'Shared spaces', body: 'Invite your team to collaborate in real time.'},
  {title: 'You’re set', body: 'Jump in and start exploring.'},
];
const page = ref(3);
const slide = ref(1);
const current = computed(() => slides[slide.value - 1]);
</script>

<template>
  <PrototypeScreen :title="titles[id]">
    <div class="prototype-enhancement__note">
      <Text v-if="id === 'popover'" type="supporting">
        Small popovers stay anchored to their trigger. When content is large, the popover <b>falls back to a bottom sheet</b>
        so it fits the viewport. The sheet defaults to <b>hug</b> height and takes up only the space it needs.
      </Text>
      <Text v-else-if="id === 'dropdownmenu'" type="supporting">
        An anchored dropdown becomes a <b>bottom sheet</b> on mobile. The sheet defaults to <b>hug</b> height and fits its commands.
      </Text>
      <Text v-else-if="id === 'moremenu'" type="supporting">
        The three-dot overflow menu opens a <b>bottom sheet</b>. It defaults to <b>hug</b> height and fits its commands.
      </Text>
      <Text v-else-if="id === 'contextmenu'" type="supporting">
        <b>Long-press</b> a row to open a <b>bottom sheet</b> of contextual actions.
      </Text>
      <Text v-else-if="id === 'hovercard'" type="supporting">
        Hover cards use an <b>explicit tap trigger</b> on touch.
      </Text>
      <Text v-else-if="id === 'infotip'" type="supporting">
        InfoTip is <b>tap-to-open</b> on touch, sharing the same contract as Tooltip.
      </Text>
      <Text v-else-if="id === 'pagination'" type="supporting">
        Pagination shows the <b>full page range</b>, including numbered pages and ellipsis, on phone and tablet.
      </Text>
      <Text v-else-if="id === 'tooltip'" type="supporting">
        Tooltips are suppressed on touch today. A text-only tooltip becomes <b>tap-to-toggle</b> so the hint stays reachable.
      </Text>
    </div>

    <template v-if="id === 'popover'">
      <div ref="anchor" class="prototype-enhancement__start">
        <Button label="Small popover" variant="secondary" :on-click="openAnchored" />
      </div>
      <Button label="Large content → sheet" variant="secondary" width="100%" :on-click="() => { sheet = true; }" />
    </template>
    <Button v-else-if="id === 'dropdownmenu'" label="Actions" variant="secondary" :on-click="openMenu">
      <template #icon>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
      </template>
    </Button>
    <Card v-else-if="id === 'moremenu'">
      <div class="prototype-enhancement__split">
        <div>
          <Text type="body" weight="semibold">Design Review</Text>
          <div><Text type="supporting">Shared folder</Text></div>
        </div>
        <IconButton label="More options" variant="ghost" size="sm" :icon="null" :on-click="openMenu">
          <template #icon>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="5" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="19" r="1.6" />
            </svg>
          </template>
        </IconButton>
      </div>
    </Card>
    <div v-else-if="id === 'contextmenu'" class="prototype-enhancement__long-press" role="button" tabindex="0"
      aria-haspopup="dialog" @pointerdown="startLongPress" @pointerup="cancelLongPress" @pointerleave="cancelLongPress"
      @pointercancel="cancelLongPress" @contextmenu.prevent="openMenu" @keydown.enter.prevent="openMenu" @keydown.space.prevent="openMenu">
      <Card>
        <Text type="body">Press and hold this card…</Text>
        <div><Text type="supporting">Long-press to reveal actions</Text></div>
      </Card>
    </div>
    <Text v-else-if="id === 'hovercard'" type="body" color="secondary">
      Assigned to <button ref="anchor" type="button" class="prototype-enhancement__person" @click="openAnchored">@grace</button>
    </Text>
    <div v-else-if="id === 'infotip'" class="prototype-enhancement__field">
      <Text type="label">API rate limit</Text>
      <span ref="anchor" class="prototype-enhancement__anchor">
        <IconButton label="More info" variant="ghost" size="sm" :icon="null" :on-click="openAnchored">
          <template #icon>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" /><path d="M12 16v-4m0-4h.01" />
            </svg>
          </template>
        </IconButton>
      </span>
    </div>
    <template v-else-if="id === 'pagination'">
      <div class="prototype-enhancement__results">
        <Card v-for="index in 4" :key="index"><Text type="body">Result {{ (page - 1) * 4 + index }}</Text></Card>
      </div>
      <div class="prototype-enhancement__pager">
        <Pagination :page="page" :on-change="value => { page = value; }" :total-pages="12" variant="pages" size="sm" />
      </div>
      <Text type="label">Carousel · dots</Text>
      <Card v-if="current">
        <div class="prototype-enhancement__slide">
          <Text type="large" weight="semibold">{{ current.title }}</Text>
          <Text type="body" color="secondary">{{ current.body }}</Text>
        </div>
      </Card>
      <div class="prototype-enhancement__pager">
        <Pagination :page="slide" :on-change="value => { slide = value; }" :total-pages="slides.length" variant="dots" />
      </div>
    </template>
    <span v-else-if="id === 'tooltip'" ref="anchor" class="prototype-enhancement__anchor prototype-enhancement__start">
      <IconButton label="Sync now" variant="secondary" :icon="null" :on-click="openAnchored">
        <template #icon>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </template>
      </IconButton>
    </span>
  </PrototypeScreen>

  <PrototypeSheet v-if="id === 'popover'" :open="sheet" title="Notification preferences" height="hug" @close="sheet = false">
    <div class="prototype-enhancement__switches">
      <Switch v-for="label in preferences" :key="label" :label="label" :value="true" label-position="start" label-spacing="spread" />
    </div>
  </PrototypeSheet>
  <PrototypeSheetMenu v-if="isMenu" :open="sheet" :title="id === 'moremenu' ? 'Design Review' : undefined" :actions="menu"
    @close="sheet = false" />

  <PrototypePopover v-if="anchorRect" :open="popover" :anchor-rect="anchorRect"
    :width="id === 'hovercard' ? 260 : id === 'infotip' ? 230 : id === 'tooltip' ? 160 : 240" @close="popover = false">
    <template v-if="id === 'popover'">
      <Text type="label" color="secondary">Quick actions</Text>
      <VStack class="prototype-enhancement__menu">
        <Item label="Copy link" :on-click="() => { popover = false; }" />
        <Item label="Share" :on-click="() => { popover = false; }" />
      </VStack>
    </template>
    <template v-else-if="id === 'hovercard'">
      <Item align="start" label="Grace Hopper" description="Staff Engineer · Compilers">
        <template #startContent><Avatar name="Grace Hopper" size="xl" /></template>
      </Item>
      <div class="prototype-enhancement__profile">
        <Button label="View profile" variant="secondary" size="sm" width="100%" :on-click="() => { popover = false; }" />
      </div>
    </template>
    <Text v-else-if="id === 'infotip'" type="supporting">Requests are capped at 5,000/hour per API key. Contact support to raise the limit.</Text>
    <Text v-else-if="id === 'tooltip'" type="supporting">Sync now</Text>
  </PrototypePopover>
</template>

<style scoped>
.prototype-enhancement__note { background: var(--color-background-muted); border-radius: var(--radius-element); padding: 10px 12px; }
.prototype-enhancement__start { align-self: flex-start; }
.prototype-enhancement__anchor { display: inline-flex; }
.prototype-enhancement__split, .prototype-enhancement__field { display: flex; align-items: center; }
.prototype-enhancement__split { justify-content: space-between; }
.prototype-enhancement__field { gap: 6px; }
.prototype-enhancement__person { border: 0; padding: 0; background: transparent; cursor: pointer;
  color: var(--color-text-accent); font: inherit; text-decoration: underline dashed; }
.prototype-enhancement__long-press { touch-action: none; user-select: none; }
.prototype-enhancement__results { display: grid; gap: 8px; }
.prototype-enhancement__pager { display: flex; justify-content: center; padding-block-start: 4px; }
.prototype-enhancement__slide { display: flex; flex-direction: column; gap: 6px; min-block-size: 96px; justify-content: center; }
.prototype-enhancement__switches { display: grid; gap: 12px; padding-block-start: 4px; }
.prototype-enhancement__menu { margin-block-start: 4px; margin-inline: -8px; }
.prototype-enhancement__profile { margin-block-start: 12px; }
</style>
