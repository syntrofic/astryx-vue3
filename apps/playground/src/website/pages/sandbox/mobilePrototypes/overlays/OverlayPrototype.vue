<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {IconButton} from '@syntrofic/core/IconButton';
import {Item} from '@syntrofic/core/Item';
import {List, ListItem} from '@syntrofic/core/List';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import PrototypeDrawer from '../PrototypeDrawer.vue';
import PrototypeDrawerEdgeGrip from '../PrototypeDrawerEdgeGrip.vue';
import PrototypeScreen from '../PrototypeScreen.vue';
import PrototypeSheet from '../PrototypeSheet.vue';
import OverlayNote from './OverlayNote.vue';
import {BackIcon, ChevronRight, FilterIcon, MenuIcon} from './overlayIcons';

const props = defineProps<{id: string; tablet?: boolean; alternate?: boolean}>();

type SheetChoice = 'hug' | 'capped' | 'tall' | 'detents' | 'peek';
const activeSheet = ref<SheetChoice | null>(null);
const activeDrawer = ref<'start' | 'end' | null>(null);
const closeDrawer = () => { activeDrawer.value = null; };
const showProfile = ref(false);
const showDelete = ref(false);
const name = ref('Ada Lovelace');
const nav = ref(true);
const filters = ref(false);
const destinations = ['Home', 'Projects', 'Activity', 'Members', 'Settings'];
const filterLabels = ['Open issues', 'Assigned to me', 'Recently updated', 'Has attachments'];
const projects = ['API Gateway', 'Auth Service', 'Billing', 'Search'];
const documents = [
  {id: '1', name: 'Q3 Launch Plan', meta: 'Updated 2h ago'},
  {id: '2', name: 'Design Review Notes', meta: 'Updated yesterday'},
  {id: '3', name: 'Budget Forecast', meta: 'Updated 3d ago'},
];
const selected = ref<string | null>(props.tablet ? '1' : null);
const item = computed(() => documents.find(document => document.id === selected.value));

</script>

<template>
  <template v-if="id === 'bottom-sheet'">
    <PrototypeScreen title="Bottom Sheet">
      <OverlayNote>
        The base surface for most mobile overlays. Slides up from the bottom edge and dismisses by dragging the grabber down.
        Sheets are modal by default (a scrim dims and blocks the page). Non-modal is scenario-specific — see the peek below.
      </OverlayNote>
      <VStack :gap="2">
        <Text type="body" color="secondary">Three fixed height behaviors — the developer picks one per use case:</Text>
        <Button label="Hug content" variant="secondary" class="prototype-overlay__full-button" :on-click="() => activeSheet = 'hug'" />
        <Button label="Capped (scrolls)" variant="secondary" class="prototype-overlay__full-button" :on-click="() => activeSheet = 'capped'" />
        <Button label="Pinned tall" variant="secondary" class="prototype-overlay__full-button" :on-click="() => activeSheet = 'tall'" />
      </VStack>
      <VStack :gap="2">
        <Text type="body" color="secondary">Opt-in draggable detents — for browse-style content only:</Text>
        <Button label="Detents (medium ↔ full)" variant="secondary" class="prototype-overlay__full-button" :on-click="() => activeSheet = 'detents'" />
      </VStack>
      <VStack :gap="2">
        <Text type="body" color="secondary">Min-height peek — the Apple Maps / Music sheet (non-modal):</Text>
        <Button label="Peek (min-height, non-modal)" variant="secondary" class="prototype-overlay__full-button" :on-click="() => activeSheet = 'peek'" />
      </VStack>
    </PrototypeScreen>

    <PrototypeSheet :open="activeSheet === 'hug'" title="Hug content" height="hug" @close="activeSheet = null">
      <Text type="body" color="secondary">
        Height fits the content exactly. Use for short, bounded content like a confirmation or a handful of options.
      </Text>
    </PrototypeSheet>

    <PrototypeSheet :open="activeSheet === 'capped'" title="Capped (scrolls)" height="capped" @close="activeSheet = null">
      <List has-dividers density="spacious">
        <ListItem v-for="i in 20" :key="i" :label="`List row ${i}`" />
      </List>
    </PrototypeSheet>

    <PrototypeSheet :open="activeSheet === 'tall'" title="Pinned tall" height="tall" @close="activeSheet = null">
      <Text type="body" color="secondary">
        Fixed tall height (~92%). Use when content streams in or resizes so the sheet doesn't jump — search, typeahead, filter builders.
      </Text>
    </PrototypeSheet>

    <PrototypeSheet :open="activeSheet === 'detents'" title="Detents" :snap-points="[0.5, 0.92]" :default-snap="0" @close="activeSheet = null">
      <VStack :gap="2">
        <Text type="body" color="secondary">
          Opens at the <strong>medium</strong> detent (the default). Drag the grabber up to expand to full, drag it down (or flick)
          to collapse and dismiss. Content scrolls once you're expanded and the finger is inside the list.
        </Text>
        <List has-dividers density="spacious">
          <ListItem v-for="i in 18" :key="i" :label="`Result ${i}`" />
        </List>
      </VStack>
    </PrototypeSheet>

    <PrototypeSheet :open="activeSheet === 'peek'" title="Nearby" :snap-points="[0.14, 0.5, 0.92]" :default-snap="1" :scrim="false" @close="activeSheet = null">
      <VStack :gap="2">
        <Text type="body" color="secondary">
          Three detents: <strong>peek → medium → full</strong>, like the Maps / Music sheet. The peek is the lowest resting height —
          drag the handle down and a casual drag parks there. Keep dragging (or flick) past the peek and the handle closes it —
          no separate close button needed. It's non-modal, so the screen behind stays live.
        </Text>
        <List has-dividers density="spacious">
          <ListItem v-for="i in 16" :key="i" :label="`Place ${i}`" />
        </List>
      </VStack>
    </PrototypeSheet>
  </template>

  <template v-else-if="id === 'drawer' && !tablet">
    <PrototypeScreen title="Drawer">
      <OverlayNote>
        A full-height edge panel over a scrim (it doesn't push page content on mobile). Start-side for navigation,
        end-side for contextual panels like filters. Swipe the panel toward its edge to dismiss.
      </OverlayNote>
      <Text type="body" color="secondary">Navigation lives on the start edge:</Text>
      <Button label="Open navigation (start)" variant="secondary" class="prototype-overlay__full-button" :on-click="() => activeDrawer = 'start'" />
      <Text type="supporting" color="secondary">
        …or swipe in from the left edge (the grip). A navigation drawer has <b> no close (×)</b> — it's paired with the menu button
        and dismissed by swiping the panel, tapping the scrim, or pressing Back.
      </Text>
      <div style="height: 8px" />
      <Text type="body" color="secondary">Contextual panels open from the end edge:</Text>
      <Button label="Open filters (end)" variant="secondary" class="prototype-overlay__full-button" :on-click="() => activeDrawer = 'end'" />
      <Text type="supporting" color="secondary">
        A contextual side sheet <b>does</b> get a header close (×) — it isn't tied to one launcher — alongside swipe, scrim-tap, and Back.
      </Text>
    </PrototypeScreen>

    <PrototypeDrawerEdgeGrip side="start" @open="activeDrawer = 'start'" />

    <PrototypeDrawer :open="activeDrawer === 'start'" side="start" title="Menu" @close="closeDrawer">
      <SideNavSection title="Navigation" is-header-hidden>
        <SideNavItem v-for="(label, i) in destinations" :key="label" :label="label" :is-selected="i === 0" :on-click="closeDrawer" />
      </SideNavSection>
    </PrototypeDrawer>

    <PrototypeDrawer :open="activeDrawer === 'end'" side="end" title="Filters" @close="closeDrawer">
      <VStack :gap="3" height="100%" justify="between">
        <VStack :gap="3">
          <Switch v-for="label in filterLabels" :key="label" :label="label" :value="false" label-position="start" label-spacing="spread" />
        </VStack>
        <Button label="Apply filters" variant="primary" class="prototype-overlay__full-button" :on-click="closeDrawer" />
      </VStack>
    </PrototypeDrawer>
  </template>

  <div v-else-if="id === 'drawer'" class="prototype-overlay__columns">
    <SideNav v-if="nav" style="flex-shrink: 0; height: 100%">
      <template #header><SideNavHeading heading="Menu" /></template>
      <SideNavSection title="Navigation" is-header-hidden>
        <SideNavItem v-for="(label, i) in destinations" :key="label" :label="label" :is-selected="i === 1" />
      </SideNavSection>
    </SideNav>

    <div class="prototype-overlay__column">
      <div class="prototype-overlay__toolbar prototype-overlay__toolbar--spread">
        <div class="prototype-overlay__toolbar-title">
          <IconButton :label="nav ? 'Collapse navigation' : 'Expand navigation'" variant="ghost" size="sm"
            :icon="MenuIcon()" :on-click="() => nav = !nav" />
          <Text type="large" weight="semibold">Projects</Text>
        </div>
        <Button :label="filters ? 'Hide filters' : 'Show filters'" variant="secondary" size="sm"
          :icon="FilterIcon({width: 16, height: 16})" :on-click="() => filters = !filters" />
      </div>
      <div class="prototype-overlay__projects">
        <OverlayNote>
          On a wide screen the drawer stops being a modal overlay. The start-side navigation is <b>standard / permanent</b> —
          always visible, no scrim — and the main content reflows to sit beside it. There's no modal close (×): instead the menu
          toggle <b>collapses</b> the panel (and the end-side panel docks the same way), reclaiming space rather than dismissing.
        </OverlayNote>
        <Card v-for="project in projects" :key="project">
          <Text type="body" weight="semibold">{{ project }}</Text>
          <div><Text type="supporting">Service · healthy</Text></div>
        </Card>
      </div>
    </div>

    <div v-if="filters" class="prototype-overlay__filters">
      <div class="prototype-overlay__panel-title"><Text type="large" weight="semibold">Filters</Text></div>
      <div class="prototype-overlay__filter-content">
        <Switch v-for="label in filterLabels" :key="label" :label="label" :value="false" label-position="start" label-spacing="spread" />
      </div>
    </div>
  </div>

  <template v-else-if="id === 'dialog'">
    <PrototypeScreen title="Dialog">
      <OverlayNote>
        Standard dialogs become bottom sheets on mobile. Alert dialogs stay centered modals —
        they demand a decision and shouldn't be swipe-dismissible.
      </OverlayNote>
      <Button label="Edit profile (dialog → sheet)" variant="secondary" class="prototype-overlay__full-button" :on-click="() => showProfile = true" />
      <Button label="Delete account (alert dialog)" variant="destructive" class="prototype-overlay__full-button" :on-click="() => showDelete = true" />
    </PrototypeScreen>

    <PrototypeSheet :open="showProfile" title="Edit profile" height="hug" @close="showProfile = false">
      <template #footer>
        <Button label="Save changes" variant="primary" class="prototype-overlay__full-button" :on-click="() => showProfile = false" />
      </template>
      <div class="prototype-overlay__form">
        <TextInput label="Display name" :value="name" :on-change="value => name = value" />
        <TextInput label="Email" type="email" value="ada@analytical.co" :on-change="() => {}" />
      </div>
    </PrototypeSheet>

    <template v-if="showDelete">
      <div class="prototype-overlay__scrim" @click="showDelete = false" />
      <div class="prototype-overlay__center-dialog">
        <Heading :level="3">Delete account?</Heading>
        <Text type="body" color="secondary">This permanently removes your account and all data. This can't be undone.</Text>
        <div class="prototype-overlay__dialog-actions">
          <Button label="Cancel" variant="ghost" :on-click="() => showDelete = false" />
          <Button label="Delete" variant="destructive" :on-click="() => showDelete = false" />
        </div>
      </div>
    </template>
  </template>

  <template v-else-if="id === 'layout-panel' && !tablet">
    <PrototypeScreen title="Layout / Panel">
      <OverlayNote>
        A side-by-side list + detail panel can't fit below the breakpoint. The panel is hidden (server-safe <code>hideBelow</code>)
        and detail becomes a pushed full-screen view.
      </OverlayNote>
      <div class="prototype-overlay__list">
        <Item v-for="doc in documents" :key="doc.id" :label="doc.name" :description="doc.meta" density="spacious"
          class="prototype-overlay__row" :end-content="ChevronRight({style: {color: 'var(--color-icon-secondary)'}})"
          :on-click="() => selected = doc.id" />
      </div>
    </PrototypeScreen>

    <div class="prototype-overlay__pushed-panel" :data-open="!!item" :inert="!item">
      <div class="prototype-overlay__toolbar">
        <IconButton label="Back" variant="ghost" size="sm" :icon="BackIcon()" :on-click="() => selected = null" />
        <Text type="large" weight="semibold">{{ item?.name ?? '' }}</Text>
      </div>
      <div class="prototype-overlay__detail">
        <Text type="body" color="secondary">{{ item?.meta }}</Text>
        <Text type="body" color="secondary">
          Detail content lives here. On desktop this renders in a right-hand LayoutPanel; below the breakpoint
          it's a pushed view with a back affordance.
        </Text>
      </div>
    </div>
  </template>

  <div v-else-if="id === 'layout-panel'" class="prototype-overlay__columns">
    <div class="prototype-overlay__documents">
      <div class="prototype-overlay__panel-title"><Text type="large" weight="semibold">Documents</Text></div>
      <div class="prototype-overlay__documents-list">
        <Item v-for="doc in documents" :key="doc.id" :label="doc.name" :description="doc.meta" density="spacious"
          :is-selected="doc.id === selected" class="prototype-overlay__row" :on-click="() => selected = doc.id" />
      </div>
    </div>
    <div class="prototype-overlay__column">
      <div class="prototype-overlay__panel-title prototype-overlay__panel-title--detail">
        <Text type="large" weight="semibold">{{ item?.name ?? '' }}</Text>
      </div>
      <div class="prototype-overlay__detail">
        <OverlayNote>
          Above the breakpoint the list and detail sit <b>side by side</b> in a LayoutPanel — selecting a row updates
          the right pane in place instead of pushing a full-screen view.
        </OverlayNote>
        <Text type="body" color="secondary">{{ item?.meta }}</Text>
        <Text type="body" color="secondary">Detail content for {{ item?.name }} renders in the right-hand panel.</Text>
      </div>
    </div>
  </div>
</template>

<style scoped>
.prototype-overlay__full-button { width: 100%; }

.prototype-overlay__columns,
.prototype-overlay__column,
.prototype-overlay__documents-list { flex: 1; }

.prototype-overlay__columns { display: flex; min-height: 0; }
.prototype-overlay__column { display: flex; min-width: 0; overflow-y: auto; flex-direction: column; }
.prototype-overlay__toolbar,
.prototype-overlay__toolbar-title { display: flex; align-items: center; gap: 8px; }
.prototype-overlay__toolbar { padding: 10px 16px; border-bottom: 1px solid var(--color-border); }
.prototype-overlay__toolbar--spread { justify-content: space-between; }
.prototype-overlay__toolbar-title { min-width: 0; }

.prototype-overlay__projects,
.prototype-overlay__filter-content,
.prototype-overlay__detail,
.prototype-overlay__form,
.prototype-overlay__list { display: flex; flex-direction: column; }
.prototype-overlay__projects { padding: 16px; gap: 12px; }
.prototype-overlay__filter-content { flex: 1; overflow-y: auto; padding: 12px; gap: 12px; }
.prototype-overlay__filters { width: 240px; flex-shrink: 0; border-left: 1px solid var(--color-border); display: flex; flex-direction: column; background: var(--color-background-surface); }
.prototype-overlay__panel-title { padding: 12px 16px; border-bottom: 1px solid var(--color-border); }
.prototype-overlay__panel-title--detail { padding-inline: 20px; }
.prototype-overlay__documents { width: 300px; flex-shrink: 0; border-right: 1px solid var(--color-border); display: flex; flex-direction: column; }
.prototype-overlay__documents-list { overflow-y: auto; }
.prototype-overlay__detail { padding: 20px; gap: 12px; }
.prototype-overlay__form { padding-top: 4px; gap: 14px; }
.prototype-overlay__row { border-bottom: 1px solid var(--color-border); }

.prototype-overlay__scrim { position: absolute; inset: 0; z-index: 10; background: var(--color-overlay); }
.prototype-overlay__center-dialog {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 11;
  transform: translate(-50%, -50%);
  width: min(90%, 320px);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  background: var(--color-background-surface);
  border-radius: var(--radius-container);
  box-shadow: var(--shadow-high);
}
.prototype-overlay__dialog-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px; }
.prototype-overlay__pushed-panel {
  position: absolute;
  inset: 0;
  z-index: 11;
  display: flex;
  flex-direction: column;
  padding-top: 44px;
  padding-bottom: 22px;
  background: var(--color-background-body);
  transform: translateX(100%);
  transition: transform 0.3s cubic-bezier(0.32, 0.72, 0, 1);
}
.prototype-overlay__pushed-panel[data-open='true'] { transform: translateX(0); box-shadow: var(--shadow-high); }
</style>
