<script setup lang="ts">
import {computed, type Component, ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import AppShellContentOnly from '../../pages/sandbox/blocks/AppShell/AppShellContentOnly.vue';
import AppShellMobileHookUsage from '../../pages/sandbox/blocks/AppShell/AppShellMobileHookUsage.vue';
import AppShellShowcase from '../../pages/sandbox/blocks/AppShell/AppShellShowcase.vue';
import AppShellSideNavOnly from '../../pages/sandbox/blocks/AppShell/AppShellSideNavOnly.vue';
import AppShellTopNavOnly from '../../pages/sandbox/blocks/AppShell/AppShellTopNavOnly.vue';
import AppShellTopNavWithSideNav from '../../pages/sandbox/blocks/AppShell/AppShellTopNavWithSideNav.vue';
import AppShellWithBanner from '../../pages/sandbox/blocks/AppShell/AppShellWithBanner.vue';
import DialogConfirmationDialog from '../../pages/sandbox/blocks/Dialog/DialogConfirmationDialog.vue';
import DialogFormDialog from '../../pages/sandbox/blocks/Dialog/DialogFormDialog.vue';
import DialogScrollingContent from '../../pages/sandbox/blocks/Dialog/DialogScrollingContent.vue';
import DialogWithSubtitle from '../../pages/sandbox/blocks/Dialog/DialogWithSubtitle.vue';
import SideNavEndContent from '../../pages/sandbox/blocks/SideNav/SideNavEndContent.vue';
import SideNavNestedItems from '../../pages/sandbox/blocks/SideNav/SideNavNestedItems.vue';
import SideNavShowcase from '../../pages/sandbox/blocks/SideNav/SideNavShowcase.vue';
import SideNavWithHeaderMenu from '../../pages/sandbox/blocks/SideNav/SideNavWithHeaderMenu.vue';
import useImageModeHookUsage from '../../pages/sandbox/blocks/Hooks/useImageModeHookUsage.vue';
import RichTextEditorShowcase from '../../pages/sandbox/blocks/RichTextEditor/RichTextEditorShowcase.vue';
import TableTreeTable from '../../pages/sandbox/blocks/Table/TableTreeTable.vue';
import TableCustomRowTable from '../../pages/sandbox/blocks/Table/TableCustomRowTable.vue';
import TableLeadingMarkSelection from '../../pages/sandbox/blocks/Table/TableLeadingMarkSelection.vue';
import TableSelectableTable from '../../pages/sandbox/blocks/Table/TableSelectableTable.vue';
import TableBulkActionsTable from '../../pages/sandbox/blocks/Table/TableBulkActionsTable.vue';
import TableFloatingBulkActionsTable from '../../pages/sandbox/blocks/Table/TableFloatingBulkActionsTable.vue';
import TableRowExpansionTable from '../../pages/sandbox/blocks/Table/TableRowExpansionTable.vue';
import useScrollableAreaHookUsage from '../../pages/sandbox/blocks/Hooks/useScrollableAreaHookUsage.vue';
import usePressFeedbackHookUsage from '../../pages/sandbox/blocks/Hooks/usePressFeedbackHookUsage.vue';
import useLongPressHookUsage from '../../pages/sandbox/blocks/Hooks/useLongPressHookUsage.vue';
import SideNavCollapseButtonShowcase from '../../pages/sandbox/blocks/SideNavCollapseButton/SideNavCollapseButtonShowcase.vue';
import SideNavCollapseButtonBasic from '../../pages/sandbox/blocks/SideNavCollapseButton/SideNavCollapseButtonBasic.vue';
import NavHeadingMenuShowcase from '../../pages/sandbox/blocks/NavHeadingMenu/NavHeadingMenuShowcase.vue';
import InfiniteScrollHookUsage from '../../pages/sandbox/blocks/Table/InfiniteScrollHookUsage.vue';
import LayerHookUsage from '../../pages/sandbox/blocks/Layer/LayerHookUsage.vue';
import useMultiComboboxHookUsage from '../../pages/sandbox/blocks/MultiSelector/useMultiComboboxHookUsage.vue';
import InternationalizationProvider01ShippedLocale from '../../pages/sandbox/blocks/InternationalizationProvider/InternationalizationProvider01ShippedLocale.vue';
import InternationalizationProvider02Overrides from '../../pages/sandbox/blocks/InternationalizationProvider/InternationalizationProvider02Overrides.vue';
import InternationalizationProvider03RtlDirection from '../../pages/sandbox/blocks/InternationalizationProvider/InternationalizationProvider03RtlDirection.vue';
import InternationalizationProvider04Calendar from '../../pages/sandbox/blocks/InternationalizationProvider/InternationalizationProvider04Calendar.vue';
import ThumbnailShowcase from '../../pages/sandbox/blocks/Thumbnail/ThumbnailShowcase.vue';
import ThumbnailDisabled from '../../pages/sandbox/blocks/Thumbnail/ThumbnailDisabled.vue';
import ThumbnailGallery from '../../pages/sandbox/blocks/Thumbnail/ThumbnailGallery.vue';
import ThumbnailRemovable from '../../pages/sandbox/blocks/Thumbnail/ThumbnailRemovable.vue';
import ThumbnailStates from '../../pages/sandbox/blocks/Thumbnail/ThumbnailStates.vue';

/**
 * Live Vue stand-in for upstream example/showcase HTML that was prerendered
 * at desktop width. Official docs remount the React example, so stacks and
 * shells actually respond to the viewport. Fall back to the captured HTML
 * when no live recipe is registered.
 */
const props = defineProps<{
  registryItemPath?: string | null;
  html?: string | null;
}>();

const revokeLoading = ref(false);

async function runRevoke(): Promise<void> {
  revokeLoading.value = true;
  await new Promise(resolve => setTimeout(resolve, 2000));
  revokeLoading.value = false;
}

const liveByPath: Record<string, Component> = {
  'showcases/app-shell/default': AppShellShowcase,
  'examples/app-shell/content-only': AppShellContentOnly,
  'examples/app-shell/side-nav-only': AppShellSideNavOnly,
  'examples/app-shell/top-nav-only': AppShellTopNavOnly,
  'examples/app-shell/top-nav-with-side-nav': AppShellTopNavWithSideNav,
  'examples/app-shell/with-banner': AppShellWithBanner,
  'examples/use-app-shell-mobile/custom-mobile-trigger': AppShellMobileHookUsage,
  'showcases/side-nav/default': SideNavShowcase,
  'examples/side-nav/end-content': SideNavEndContent,
  'examples/side-nav/header-with-menu': SideNavWithHeaderMenu,
  'examples/side-nav/nested-items': SideNavNestedItems,
  'examples/use-image-mode/photo-caption': useImageModeHookUsage,
  'examples/dialog/confirmation': DialogConfirmationDialog,
  'examples/dialog/form': DialogFormDialog,
  'examples/dialog/required': DialogWithSubtitle,
  'examples/dialog/scrollable': DialogScrollingContent,
  'showcases/rich-text-editor/default': RichTextEditorShowcase,
  'examples/use-table-tree-data/tree-table': TableTreeTable,
  'examples/table/custom-row': TableCustomRowTable,
  'examples/use-table-selection-state/table-selection-in-the-leading-mark': TableLeadingMarkSelection,
  'examples/table/row-selection': TableSelectableTable,
  'examples/use-table-selection/table-bulk-actions': TableBulkActionsTable,
  'examples/use-table-selection/table-floating-bulk-actions': TableFloatingBulkActionsTable,
  'examples/use-table-row-expansion/tree-table': TableRowExpansionTable,
  'examples/use-scrollable-area/activity-log-panel': useScrollableAreaHookUsage,
  'examples/use-press-feedback/pressable-card': usePressFeedbackHookUsage,
  'examples/use-long-press/touch-and-right-click-context-actions': useLongPressHookUsage,
  'showcases/side-nav-collapse-button/default': SideNavCollapseButtonShowcase,
  'examples/side-nav-collapse-button/basic': SideNavCollapseButtonBasic,
  'showcases/nav-heading-menu/default': NavHeadingMenuShowcase,
  'examples/use-table-infinite-scroll/load-more-products': InfiniteScrollHookUsage,
  'examples/use-layer/anchored-layer': LayerHookUsage,
  'examples/use-multi-combobox/issue-labels': useMultiComboboxHookUsage,
  'examples/internationalization-provider/shipped-locale': InternationalizationProvider01ShippedLocale,
  'examples/internationalization-provider/rtl-direction': InternationalizationProvider03RtlDirection,
  'examples/internationalization-provider/overrides': InternationalizationProvider02Overrides,
  'examples/internationalization-provider/calendar': InternationalizationProvider04Calendar,
  'showcases/thumbnail/default': ThumbnailShowcase,
  'examples/thumbnail/disabled': ThumbnailDisabled,
  'examples/thumbnail/gallery': ThumbnailGallery,
  'examples/thumbnail/removable': ThumbnailRemovable,
  'examples/thumbnail/states': ThumbnailStates,
};

const live = computed(() => {
  const path = props.registryItemPath;
  return path ? liveByPath[path] ?? null : null;
});
</script>

<template>
  <AlertDialog
    v-if="registryItemPath === 'showcases/alert-dialog/delete'"
    :is-open="true"
    :is-inline="true"
    title="Delete item?"
    description="This action cannot be undone. The item and all its data will be permanently removed."
    action-label="Delete"
    :on-open-change="() => {}"
    :on-action="() => {}" />
  <AlertDialog
    v-else-if="registryItemPath === 'examples/alert-dialog/loading'"
    :is-open="true"
    :is-inline="true"
    title="Revoke access?"
    description="This user will immediately lose access to all shared resources."
    action-label="Revoke"
    :is-action-loading="revokeLoading"
    :on-open-change="() => {}"
    :on-action="runRevoke" />
  <component :is="live" v-else-if="live" />
  <div v-else v-html="html ?? ''" />
</template>
