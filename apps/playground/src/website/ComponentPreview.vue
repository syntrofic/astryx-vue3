<script setup lang="ts">
/**
 * Static component-gallery thumbnail.
 *
 * Upstream server-renders the first twelve showcases with the real React
 * implementation and leaves every off-screen tile unloaded. The generated
 * example-block payloads preserve those exact upstream renders; keeping the
 * thumbnails static here also keeps the gallery's rendered text aligned with
 * the upstream index page.
 */
import './upstream-static.css';
import ButtonData from './data/example-blocks/Button.json';
import ButtonGroupData from './data/example-blocks/ButtonGroup.json';
import DropdownMenuData from './data/example-blocks/DropdownMenu.json';
import IconButtonData from './data/example-blocks/IconButton.json';
import LinkData from './data/example-blocks/Link.json';
import MoreMenuData from './data/example-blocks/MoreMenu.json';
import SegmentedControlData from './data/example-blocks/SegmentedControl.json';
import ToggleButtonData from './data/example-blocks/ToggleButton.json';
import ToggleButtonGroupData from './data/example-blocks/ToggleButtonGroup.json';
import ToolbarData from './data/example-blocks/Toolbar.json';
import ChatComposerData from './data/example-blocks/ChatComposer.json';
import ChatLayoutData from './data/example-blocks/ChatLayout.json';

const props = defineProps<{name: string}>();

const showcaseHtmlByName: Record<string, string | null> = {
  Button: ButtonData.showcase?.html ?? null,
  ButtonGroup: ButtonGroupData.showcase?.html ?? null,
  DropdownMenu: DropdownMenuData.showcase?.html ?? null,
  IconButton: IconButtonData.showcase?.html ?? null,
  Link: LinkData.showcase?.html ?? null,
  MoreMenu: MoreMenuData.showcase?.html ?? null,
  SegmentedControl: SegmentedControlData.showcase?.html ?? null,
  ToggleButton: ToggleButtonData.showcase?.html ?? null,
  ToggleButtonGroup: ToggleButtonGroupData.showcase?.html ?? null,
  Toolbar: ToolbarData.showcase?.html ?? null,
  ChatComposer: ChatComposerData.showcase?.html ?? null,
  ChatLayout: ChatLayoutData.showcase?.html ?? null,
};

const html = showcaseHtmlByName[props.name] ?? null;
</script>

<template>
  <div class="component-preview-stage" aria-hidden="true">
    <div v-if="html" class="component-preview-upstream" v-html="html" />
  </div>
</template>

<style scoped>
.component-preview-stage {
  position: absolute;
  inset: 0 auto auto 0;
  width: 200%;
  height: 200%;
  transform: scale(0.5);
  transform-origin: top left;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

.component-preview-upstream {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

/* The embedded markup is an upstream static render. Its StyleX atomic class
   names are intentionally inert here, so provide only the minimum geometry
   needed to keep text in the thumbnail rather than spilling across a tile. */
.component-preview-upstream :deep(*) {
  box-sizing: border-box;
}
.component-preview-upstream :deep(svg) {
  flex-shrink: 0;
}
</style>
