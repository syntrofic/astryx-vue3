<script setup lang="ts">
/**
 * 官网 Themes 页：复刻官方左侧主题列表 + 右侧「Studio」实时预览。
 *
 * 7 套官方发行主题 CSS 已在 data/themes.ts 里 import（逐字节 vendor），
 * 这里用嵌套 `<Theme>` 切换 `data-astryx-theme`，预览区真实换肤。
 */
import {computed, ref} from 'vue';
import {Theme} from '@syntrofic/core/theme';
import type {DefinedTheme} from '@syntrofic/core/theme';
import {Button} from '@syntrofic/core/Button';
import {useToast} from '@syntrofic/core/Toast';
import {SITE_THEMES} from '../data/themes';
import ThemePreview from '../ThemePreview.vue';

const showToast = useToast();
const selectedName = ref('neutral');
const selected = computed(
  () => SITE_THEMES.find(theme => theme.name === selectedName.value) ?? SITE_THEMES[0],
);
const previewTheme = computed<DefinedTheme>(() => ({
  name: selected.value.name,
  __built: true,
  tokens: {},
}));

const useTheme = () => {
  showToast({
    body: `Demo: the ${selected.value.displayName} theme would be installed here.`,
    uniqueID: `use-theme-${selected.value.name}`,
  });
};
</script>

<template>
  <div class="s-page">
    <div class="site-container">
      <div class="s-themes-layout">
        <aside class="s-themes-side">
          <div class="s-themes-card">
            <h2>Themes</h2>
            <p>
              Astryx comes with a default theme built in. To make it your own, copy
              any theme you see here into a theme file you own.
              <a
                class="s-text-link"
                href="#/docs/getting-started"
                style="display: inline; font-size: inherit">
                Learn how theming works
              </a>.
            </p>
            <div class="s-themes-card__actions">
              <Button label="Use this theme" variant="primary" width="100%" @click="useTheme" />
              <Button
                label="Try in Playground"
                variant="secondary"
                width="100%"
                @click="showToast({
                  body: `Demo: the ${selected.displayName} theme would open in the playground.`,
                  uniqueID: 'try-theme',
                })" />
            </div>
            <p style="margin-block: 14px 0; font-size: 12px">
              Selected: <strong>{{ selected.displayName }}</strong> ·
              {{ selected.colorModes.join(' / ') }}
            </p>
          </div>

          <div class="s-theme-list" role="radiogroup" aria-label="Themes">
            <button
              v-for="theme in SITE_THEMES"
              :key="theme.name"
              class="s-theme-option"
              type="button"
              role="radio"
              :aria-checked="theme.name === selectedName ? 'true' : 'false'"
              :data-active="theme.name === selectedName ? 'true' : 'false'"
              @click="selectedName = theme.name">
              <span
                class="s-theme-option__swatch"
                :style="{background: theme.swatch, color: theme.swatchFg}">
                Aa
              </span>
              <span class="s-theme-option__meta">
                <span class="s-theme-option__name">{{ theme.displayName }}</span>
                <span class="s-theme-option__desc">{{ theme.description }}</span>
              </span>
            </button>
          </div>
        </aside>

        <div class="s-theme-preview">
          <Theme :key="previewTheme.name" :theme="previewTheme" mode="light">
            <ThemePreview :theme-name="selected.name" />
          </Theme>
        </div>
      </div>
    </div>
  </div>
</template>
