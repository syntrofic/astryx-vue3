<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/components/TemplatePreviewDialog.tsx.

/**
 * @file TemplatePreviewDialog.vue
 * @input Template metadata, selected index, open state, and navigation callbacks.
 * @output A responsive dialog with live previews up to 1440×900, prev/next
 *   gutter arrows, ←/→/Esc keyboard control, install-command footer and
 *   template actions.
 * @position Shared preview controller for the templates gallery.
 *
 * The header surfaces template metadata (name, description) with the close
 * button. Install commands and the Open in Playground action live in the
 * footer, where the fullscreen (phone) variant stacks them at full width.
 *
 * The preview sits in a framed surface with compact spacing below the header.
 * The prev/next arrows are position:fixed inside the top-layer <dialog>, so
 * they sit in the backdrop gutters outside the dialog box.
 *
 * Replication addition (documented in the WS5 report): a source/preview
 * toggle in the footer command group — upstream only exposes the template
 * source inside the playground editor. The toggle shows the byte-exact
 * post-processed upstream source in a CodeBlock.
 */
import {computed, onBeforeUnmount, ref, watch} from 'vue';
import {Icon} from '@syntrofic/core/Icon';
import {Text, Heading} from '@syntrofic/core/Text';
import {Code} from '@syntrofic/core/Code';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Layout, LayoutHeader, LayoutContent, LayoutFooter} from '@syntrofic/core/Layout';
import {Button} from '@syntrofic/core/Button';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {Dialog} from '@syntrofic/core/Dialog';
import {Tooltip} from '@syntrofic/core/Tooltip';
import TemplatePreviewSurface from './TemplatePreviewSurface.vue';
import TemplateSourceView from './TemplateSourceView.vue';
import {buildTemplatePlaygroundHref} from './templateUrl';
import {isTemplateLoaded, preloadTemplate} from './templateComponents';
import {CodeIcon, EyeIcon} from '../../../templates/shared/templateIcons';
import type {TemplatePreviewItem} from './templatePreview.types';

const props = withDefaults(defineProps<{
  items: TemplatePreviewItem[];
  /** Index into `items` of the template to show. */
  index: number;
  isOpen: boolean;
  /** Dialog variant — pass 'fullscreen' on mobile for edge-to-edge preview. */
  variant?: 'fullscreen';
}>(), {
  variant: undefined,
});

const emit = defineEmits<{
  openChange: [open: boolean];
  'update:isOpen': [open: boolean];
  /** Request a different template (prev/next). */
  indexChange: [index: number];
}>();

const isFullscreen = computed(() => props.variant === 'fullscreen');
const count = computed(() => props.items.length);
const current = computed(() => props.items[props.index]);

// ---- Copy command state ------------------------------------------------------
const copiedCommand = ref(false);
let copyTimer: ReturnType<typeof setTimeout> | undefined;

const astryxCommand = computed(() =>
  current.value
    ? `npx @syntrofic/cli template ${current.value.slug} ./src/app/${current.value.slug}`
    : '',
);

function handleCopyCommand(): void {
  const command = astryxCommand.value;
  if (!command) return;
  const done = () => {
    copiedCommand.value = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copiedCommand.value = false;
    }, 2000);
  };
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(command).then(done, () => {});
  }
}

// Reset copied state + source toggle when switching templates.
watch(() => props.index, () => {
  copiedCommand.value = false;
  viewMode.value = 'preview';
});

onBeforeUnmount(() => clearTimeout(copyTimer));

// ---- Source / preview toggle (replication addition) --------------------------
const viewMode = ref<'preview' | 'code'>('preview');

function toggleViewMode(): void {
  viewMode.value = viewMode.value === 'preview' ? 'code' : 'preview';
}

// ---- Prev / next navigation ----------------------------------------------------
// Skeleton overlay while the target template chunk is still loading: the
// surface reports `rendered` once the component commits.
const isNavigationPending = ref(false);

function go(delta: number): void {
  if (count.value === 0) return;
  const nextIndex = (props.index + delta + count.value) % count.value;
  const target = props.items[nextIndex];
  if (target && !isTemplateLoaded(target.slug)) {
    isNavigationPending.value = true;
    preloadTemplate(target.slug);
  }
  emit('indexChange', nextIndex);
}

function handleSurfaceRendered(slug: string): void {
  if (current.value?.slug === slug) {
    isNavigationPending.value = false;
  }
}

// Arrow keys navigate; Escape is handled by the Dialog's shared dismissal
// stack (same upstream behavior — the dialog closes and the gallery strips
// the `preview` param).
function onKey(event: KeyboardEvent): void {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    go(-1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    go(1);
  }
}

watch(
  () => props.isOpen,
  open => {
    if (typeof window === 'undefined') return;
    if (open) {
      window.addEventListener('keydown', onKey);
    } else {
      window.removeEventListener('keydown', onKey);
    }
  },
  {immediate: true},
);

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener('keydown', onKey);
});

function requestClose(): void {
  emit('update:isOpen', false);
  emit('openChange', false);
}

function handleOpenChange(open: boolean): void {
  emit('update:isOpen', open);
  emit('openChange', open);
}

const playgroundHref = computed(() =>
  current.value ? buildTemplatePlaygroundHref(current.value.slug) : '#',
);

const previousItem = computed(() =>
  count.value > 1 ? props.items[(props.index - 1 + count.value) % count.value] : undefined,
);
const nextItem = computed(() =>
  count.value > 1 ? props.items[(props.index + 1) % count.value] : undefined,
);

const dialogXstyle = computed(() =>
  isFullscreen.value
    ? undefined
    : {
        height: 'min(1078px, calc(100dvh - 32px))',
        borderRadius: 'var(--radius-page)',
      },
);

</script>

<template>
  <Dialog
    v-if="current"
    :is-open="isOpen"
    :variant="variant"
    :width="isFullscreen ? undefined : 1472"
    :max-height="isFullscreen ? undefined : 'calc(100dvh - 32px)'"
    :xstyle="dialogXstyle"
    :aria-label="current.name"
    @update:is-open="handleOpenChange">
    <Layout height="fill">
      <template #header>
        <LayoutHeader :padding-block-end="2" class="tpl-dialog-header">
          <HStack :gap="4" vAlign="start" justify="between" class="tpl-dialog-header-row">
            <VStack
              :gap="0.5"
              :class="isFullscreen ? 'tpl-dialog-header-meta--mobile' : 'tpl-dialog-header-meta--desktop'">
              <Heading :level="2">{{ current.name }}</Heading>
              <Text v-if="current.description" type="body" color="secondary" :max-lines="2">
                {{ current.description }}
              </Text>
            </VStack>
            <Button
              variant="secondary"
              is-icon-only
              label="Close preview"
              size="lg"
              :class="isFullscreen ? 'tpl-dialog-close--mobile' : 'tpl-dialog-no-shrink'"
              @click="requestClose">
              <template #icon><Icon icon="close" color="inherit" /></template>
            </Button>
          </HStack>
        </LayoutHeader>
      </template>
      <template #content>
        <LayoutContent :is-scrollable="false" :padding="0">
          <div class="tpl-dialog-body">
            <template v-if="isOpen">
              <TemplateSourceView
                v-if="viewMode === 'code'"
                :key="`source-${current.slug}`"
                :slug="current.slug" />
              <TemplatePreviewSurface
                v-else
                :key="current.slug"
                :slug="current.slug"
                @rendered="handleSurfaceRendered" />
            </template>
            <div v-if="isNavigationPending" class="tpl-dialog-skeleton-overlay">
              <Skeleton width="100%" height="100%" />
            </div>
          </div>
        </LayoutContent>
      </template>
      <template #footer>
        <LayoutFooter>
          <!-- Fullscreen (phone) variant stacks the install commands and the
               playground action at full width, exactly as upstream. -->
          <VStack v-if="isFullscreen" :gap="2" class="tpl-dialog-footer-row">
            <VStack :gap="1" class="tpl-dialog-command-stack">
              <HStack :gap="2" vAlign="center" class="tpl-dialog-command-group">
                <Text type="supporting" color="secondary" class="tpl-dialog-command-label">
                  Astryx CLI
                </Text>
                <Code class="tpl-dialog-command-code">npx <span class="tpl-dialog-port-stem">@syntrofic/cli</span> template {{ current.slug }}</Code>
                <Button
                  variant="ghost"
                  is-icon-only
                  size="lg"
                  :label="copiedCommand ? 'Copied!' : 'Copy Astryx command'"
                  class="tpl-dialog-no-shrink"
                  @click="handleCopyCommand">
                  <template #icon><Icon :icon="copiedCommand ? 'check' : 'copy'" color="inherit" /></template>
                </Button>
                <Button
                  variant="ghost"
                  is-icon-only
                  size="lg"
                  :label="viewMode === 'code' ? 'View live preview' : 'View source'"
                  class="tpl-dialog-no-shrink"
                  @click="toggleViewMode">
                  <template #icon>
                    <Icon :icon="viewMode === 'code' ? EyeIcon : CodeIcon" color="inherit" />
                  </template>
                </Button>
              </HStack>
            </VStack>
            <Button
              label="Open in Playground"
              variant="primary"
              size="lg"
              :href="playgroundHref"
              width="100%"
              class="tpl-dialog-no-shrink" />
          </VStack>
          <HStack v-else :gap="4" vAlign="center" justify="between" class="tpl-dialog-footer-row">
            <VStack :gap="1" class="tpl-dialog-command-stack">
              <HStack :gap="2" vAlign="center" class="tpl-dialog-command-group">
                <Text type="supporting" color="secondary" class="tpl-dialog-command-label">
                  Astryx CLI
                </Text>
                <Code class="tpl-dialog-command-code">npx <span class="tpl-dialog-port-stem">@syntrofic/cli</span> template {{ current.slug }}</Code>
                <Button
                  variant="ghost"
                  is-icon-only
                  size="lg"
                  :label="copiedCommand ? 'Copied!' : 'Copy Astryx command'"
                  class="tpl-dialog-no-shrink"
                  @click="handleCopyCommand">
                  <template #icon><Icon :icon="copiedCommand ? 'check' : 'copy'" color="inherit" /></template>
                </Button>
                <Button
                  variant="ghost"
                  is-icon-only
                  size="lg"
                  :label="viewMode === 'code' ? 'View live preview' : 'View source'"
                  class="tpl-dialog-no-shrink"
                  @click="toggleViewMode">
                  <template #icon>
                    <Icon :icon="viewMode === 'code' ? EyeIcon : CodeIcon" color="inherit" />
                  </template>
                </Button>
              </HStack>
            </VStack>
            <Button
              label="Open in Playground"
              variant="primary"
              size="lg"
              :href="playgroundHref"
              class="tpl-dialog-no-shrink" />
          </HStack>
        </LayoutFooter>
      </template>
    </Layout>

    <template v-if="count > 1 && !isFullscreen">
      <div class="tpl-dialog-nav-arrow tpl-dialog-nav-prev">
        <Tooltip :content="`Previous: ${previousItem?.name}`" placement="end">
          <Button
            variant="secondary"
            size="lg"
            is-icon-only
            label="Previous template"
            class="tpl-dialog-nav-arrow-button"
            @click="go(-1)">
            <template #icon><Icon icon="chevronLeft" color="inherit" /></template>
          </Button>
        </Tooltip>
      </div>
      <div class="tpl-dialog-nav-arrow tpl-dialog-nav-next">
        <Tooltip :content="`Next: ${nextItem?.name}`" placement="start">
          <Button
            variant="secondary"
            size="lg"
            is-icon-only
            label="Next template"
            class="tpl-dialog-nav-arrow-button"
            @click="go(1)">
            <template #icon><Icon icon="chevronRight" color="inherit" /></template>
          </Button>
        </Tooltip>
      </div>
    </template>
  </Dialog>
</template>

<style>
/* Upstream stylex styles, projected to plain CSS (values byte-identical). */
.tpl-dialog-body {
  position: relative;
  display: flex;
  height: 100%;
  min-height: 0;
  box-sizing: border-box;
  padding-inline: 16px;
  padding-block-end: 16px;
}
.tpl-dialog-header {
  box-sizing: border-box;
  padding-inline-start: 8px;
}
.tpl-dialog-header-row {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  position: relative;
}
.tpl-dialog-close--mobile {
  position: absolute;
  top: 0;
  inset-inline-end: 0;
  flex-shrink: 0;
}
.tpl-dialog-header-meta--desktop {
  flex-grow: 1;
  flex-shrink: 1;
  max-width: 800px;
  min-width: 0;
}
.tpl-dialog-header-meta--mobile {
  max-width: 800px;
  min-width: 0;
  padding-inline-end: 48px;
}
.tpl-dialog-footer-row {
  width: 100%;
  min-width: 0;
}
.tpl-dialog-command-stack {
  flex-grow: 1;
  flex-shrink: 1;
  min-width: 0;
}
/* The CLI command shrinks before the buttons do, and stays on one line. */
.tpl-dialog-command-group {
  flex-shrink: 1;
  min-width: 0;
}
.tpl-dialog-command-label {
  flex-shrink: 0;
}
.tpl-dialog-command-code {
  flex-shrink: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* @syntrofic/cli is 3 monospace chars shorter than upstream's @astryxdesign/cli;
 * hidden glyphs keep the chip width (and ellipsis point) identical. */
.tpl-dialog-port-stem::after {
  content: 'xxx' / '';
  visibility: hidden;
}
.tpl-dialog-no-shrink {
  flex-shrink: 0;
}
.tpl-dialog-skeleton-overlay {
  position: absolute;
  inset-inline: 16px;
  inset-block-end: 16px;
  inset-block-start: 0;
  z-index: 5;
  border-radius: var(--radius-container);
  overflow: hidden;
}
.tpl-dialog-nav-arrow {
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  z-index: 1000;
}
.tpl-dialog-nav-prev {
  inset-inline-start: var(--spacing-5);
}
.tpl-dialog-nav-next {
  inset-inline-end: var(--spacing-5);
}
.tpl-dialog-nav-arrow-button {
  border-radius: var(--radius-full);
  background-color: var(--color-background-card);
  box-shadow: var(--shadow-high);
}
/* The site's unlayered `.site a` reset beats the layered core rule that
 * colors primary link-buttons, so the footer anchor inherits dark ink on a
 * dark fill. Restate the variant color unlayered (consumer override — the
 * exact escape hatch the cascade layering exists for). */
.tpl-dialog-footer-row a.astryx-button[data-variant='primary'] {
  color: var(--color-on-accent);
}
</style>
