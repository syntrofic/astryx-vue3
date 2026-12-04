<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref, type CSSProperties} from 'vue';
import {Badge, Button, Card, DropdownMenu, Heading, HStack, Text, VStack, useLongPress} from '@syntrofic/core';

type TriggerSource = 'long press' | 'right-click';

interface MenuPosition {
  x: number;
  y: number;
  surfaceHeight: number;
  source: TriggerSource;
}

const MENU_WIDTH = 180;
const SURFACE_MIN_HEIGHT = 216;

const surfaceRef = ref<HTMLElement | null>(null);
const actionsButtonRef = ref<HTMLButtonElement | null>(null);
const hasLongPressFired = ref(false);
const menu = ref<MenuPosition | null>(null);
const isActionsOpen = ref(false);
const isPinned = ref(false);
const lastAction = ref('Hold on touch, right-click, or use Actions.');

function openMenuAt(point: {x: number; y: number}, source: TriggerSource) {
  const surface = surfaceRef.value;
  if (!surface) return;
  isActionsOpen.value = false;
  const rect = surface.getBoundingClientRect();
  const x = Math.max(0, Math.round(point.x - rect.left));
  const y = Math.max(0, Math.round(point.y - rect.top));
  menu.value = {x, y, surfaceHeight: Math.round(rect.height), source};
}

const {onTouchStart, onTouchMove, onTouchEnd, onTouchCancel} = useLongPress({
  onLongPress: point => {
    hasLongPressFired.value = true;
    openMenuAt(point, 'long press');
  },
});

function handleTouchStart(e: TouchEvent) {
  hasLongPressFired.value = false;
  onTouchStart(e);
}

function handleTouchEnd(e: TouchEvent) {
  onTouchEnd(e);
  if (hasLongPressFired.value) e.preventDefault();
}

function closeMenu() {
  menu.value = null;
  actionsButtonRef.value?.focus();
}

function handleContextMenu(e: MouseEvent) {
  e.preventDefault();
  const pointerType = (e as PointerEvent).pointerType;
  if (pointerType === 'touch') return;
  openMenuAt({x: e.clientX, y: e.clientY}, 'right-click');
}

function handleKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && menu.value) closeMenu();
}

function runAction(action: 'copy' | 'pin', via: string) {
  if (action === 'pin') {
    const nextPinned = !isPinned.value;
    isPinned.value = nextPinned;
    lastAction.value = `${nextPinned ? 'Pinned' : 'Unpinned'} via ${via}.`;
  } else {
    lastAction.value = `Copied link via ${via}.`;
  }
}

function runPanelAction(action: 'copy' | 'pin') {
  const current = menu.value;
  if (!current) return;
  runAction(action, `${current.source} (${current.x}, ${current.y})`);
  closeMenu();
}

function onActionsOpenChange(isOpen: boolean) {
  isActionsOpen.value = isOpen;
  if (isOpen) menu.value = null;
}

const surfaceStyle: CSSProperties = {
  position: 'relative',
  width: '100%',
  maxWidth: '360px',
  minHeight: `${SURFACE_MIN_HEIGHT}px`,
  WebkitUserSelect: 'none',
};

function panelStyle(pos: MenuPosition): CSSProperties {
  return {
    position: 'absolute',
    left: `clamp(0px, ${pos.x}px, calc(100% - ${MENU_WIDTH}px))`,
    top: `${pos.y}px`,
    transform: `translateY(min(0px, max(-${pos.y}px, calc(${pos.surfaceHeight - pos.y}px - 100%))))`,
    zIndex: 1,
  };
}
</script>

<template>
  <VStack :gap="3">
    <VStack
      ref="surfaceRef"
      data-testid="long-press-surface"
      :style="surfaceStyle"
      @touchstart="handleTouchStart"
      @touchmove="onTouchMove"
      @touchend="handleTouchEnd"
      @touchcancel="onTouchCancel"
      @contextmenu="handleContextMenu"
      @keydown="handleKeyDown"
    >
      <Card :padding="4" style="flex-grow: 1">
        <VStack :gap="2">
          <HStack :gap="2" justify="between" vAlign="center" wrap="wrap">
            <HStack :gap="2" vAlign="center" wrap="wrap">
              <Heading :level="3">Q3 launch brief.pdf</Heading>
              <Badge v-if="isPinned" variant="success" label="Pinned" />
            </HStack>
            <DropdownMenu
              :is-menu-open="isActionsOpen"
              :on-open-change="onActionsOpenChange"
              :button="{
                ref: actionsButtonRef,
                label: 'Actions',
                variant: 'secondary',
              }"
              :items="[
                {label: 'Copy link', onClick: () => runAction('copy', 'the Actions menu')},
                {label: isPinned ? 'Unpin' : 'Pin draft', onClick: () => runAction('pin', 'the Actions menu')},
              ]"
            />
          </HStack>
          <Text type="body" color="secondary">
            Touch press-and-hold or right-click anywhere else on this card to
            open actions under your finger or cursor.
          </Text>
        </VStack>
      </Card>

      <Card
        v-if="menu"
        role="group"
        aria-label="Document actions"
        :padding="2"
        :width="MENU_WIDTH"
        :style="panelStyle(menu)"
      >
        <VStack :gap="1">
          <Text type="supporting" color="secondary">
            Opened by {{ menu.source }} at ({{ menu.x }}, {{ menu.y }})
          </Text>
          <Button label="Copy link" variant="ghost" :on-click="() => runPanelAction('copy')" />
          <Button :label="isPinned ? 'Unpin' : 'Pin draft'" variant="ghost" :on-click="() => runPanelAction('pin')" />
          <Button label="Dismiss" variant="ghost" :on-click="closeMenu" />
        </VStack>
      </Card>
    </VStack>
    <Text type="supporting" color="secondary">{{ lastAction }}</Text>
  </VStack>
</template>
