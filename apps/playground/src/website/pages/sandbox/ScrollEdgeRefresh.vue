<script setup lang="ts">
// Adapted from Astryx Sandbox and Lab RefreshControl v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {onScopeDispose, ref} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {List, ListItem} from '@syntrofic/core/List';
import {Spinner} from '@syntrofic/core/Spinner';
import {Text} from '@syntrofic/core/Text';
import {REFRESH_REVEAL_VAR, useRefreshControl} from '@syntrofic/lab';

const count = ref(0);
const lastTapped = ref<string>();
const rows = Array.from({length: 30}, (_, index) => `Item ${index + 1}`);
const revealed = {opacity: `var(${REFRESH_REVEAL_VAR}, 0)`};
let refreshTimeout: ReturnType<typeof setTimeout> | undefined;
let finishDelay: (() => void) | undefined;

const {contentRef, indicatorRef, isRefreshing} = useRefreshControl({
  announce: 'Refreshing',
  onRefresh: () => new Promise<void>(resolve => {
    finishDelay = resolve;
    refreshTimeout = setTimeout(() => {
      finishDelay = undefined;
      count.value++;
      resolve();
    }, 1000);
  }),
});
function attachContent(element: unknown) {
  contentRef(element as HTMLDivElement | null);
}
function attachIndicator(element: unknown) {
  indicatorRef(element as HTMLDivElement | null);
}
onScopeDispose(() => {
  clearTimeout(refreshTimeout);
  finishDelay?.();
});
</script>

<template>
  <Text role="status">{{ lastTapped ?? 'No row' }} tapped · Refreshed {{ count }} times</Text>
  <Card height="60dvh" :padding="0">
    <div class="scroll-edge-refresh__viewport" role="region" aria-label="Items" tabindex="0">
      <div :ref="attachContent" class="scroll-edge-refresh__content" :aria-busy="isRefreshing || undefined">
        <List has-dividers>
          <ListItem v-for="row in rows" :key="row" :label="row" :on-click="() => { lastTapped = row; }" />
        </List>
        <div class="scroll-edge-refresh__band" aria-hidden="true">
          <div :ref="attachIndicator" class="scroll-edge-refresh__indicator">
            <span :style="revealed"><Spinner size="lg" shade="subtle" /></span>
          </div>
        </div>
      </div>
    </div>
  </Card>
</template>

<style scoped>
.scroll-edge-refresh__viewport { height: 100%; overflow-y: auto; border-radius: inherit; }
.scroll-edge-refresh__content { position: relative; }
.scroll-edge-refresh__band { position: absolute; inset-inline: 0; bottom: 100%; height: 100lvh; overflow: hidden; pointer-events: none; }
.scroll-edge-refresh__indicator { position: absolute; inset-inline: 0; bottom: 0; height: 60px; display: grid; place-items: center; }
</style>
