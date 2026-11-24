<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, defineComponent, h, ref } from 'vue'
import { SBadge, SBrandTheme, SButton, SCard, SGrid, SHeading, SSection, SSelect, SStack, SText,
  defineBrandTheme, useTheme, useThemeName, useToast } from '../../../src'

const props = defineProps<{ example: string }>()
const sectionPadding = 'var(--sy-astryx-spacing-4)'
const gap = 'var(--sy-astryx-spacing-3)'
const nestedGap = 'var(--sy-astryx-spacing-2)'
const warm = defineBrandTheme({
  id: 'warm-docs', radius: 20,
  modes: {
    light: { accent: '#D97706', surface: '#FFF7ED', 'surface-subtle': '#FFFBEB', text: '#3B2F15', 'text-muted': '#92400E', border: '#FED7AA' },
    dark: { accent: '#FBBF24', surface: '#1F1300', 'surface-subtle': '#2A1A05', text: '#FEF3C7', 'text-muted': '#FCD34D', border: '#92400E66' },
  },
})
const forest = defineBrandTheme({
  id: 'forest-docs', radius: 8,
  modes: {
    light: { accent: '#15803D', surface: '#F0FDF4', 'surface-subtle': '#FFFFFF', text: '#052E16', 'text-muted': '#166534', border: '#BBF7D0' },
    dark: { accent: '#86EFAC', surface: '#052E16', 'surface-subtle': '#0F3D24', text: '#DCFCE7', 'text-muted': '#BBF7D0', border: '#15803D66' },
  },
})
const forestApply = defineBrandTheme({ id: 'forest-docs', modes: {
  light: { ...forest.modes.light, surface: undefined },
  dark: { ...forest.modes.dark, surface: undefined },
} })
const harbor = defineBrandTheme({ id: 'harbor', modes: {
  light: { accent: '#1D4ED8', 'surface-subtle': '#FFFFFF', text: '#0F172A' },
  dark: { accent: '#93C5FD', 'surface-subtle': '#0F172A', text: '#E2E8F0' },
} })
const themes = { Warm: warm, Forest: forest }
const options = Object.keys(themes).map(value => ({ value, label: value }))
const selection = ref('Warm')
const active = computed(() => selection.value === 'Forest' ? forest : warm)
const buttons = [{ label: 'Primary', value: 'primary' }, { label: 'Secondary', value: 'secondary' }, { label: 'Ghost', value: 'ghost' }] as const
const toast = useToast()
function say(body: string) { toast({ body }) }

const ThemeName = defineComponent({
  setup() {
    const name = useThemeName()
    return () => h(SText, { type: 'body' }, () => name.value ?? 'No theme')
  },
})
const { name, mode, token } = useTheme()
const accent = computed(() => token('--color-accent'))
const muted = computed(() => token('--color-accent-muted'))
const text = computed(() => token('--color-text-primary'))
</script>

<template>
  <SCard v-if="example === 'useThemeHookUsage'" :width="360" max-width="100%" :padding="sectionPadding">
    <SStack :gap="gap">
      <SText type="body" weight="bold">{{ name }} · {{ mode }}</SText>
      <svg width="300" height="120" viewBox="0 0 300 120" style="max-width: 100%" role="img" aria-label="Themed bar chart">
        <rect x="24" y="20" width="64" height="80" rx="8" :fill="accent" />
        <rect x="118" y="48" width="64" height="52" rx="8" :fill="muted" />
        <rect x="212" y="32" width="64" height="68" rx="8" :fill="accent" opacity=".72" />
        <text x="24" y="114" :fill="text" font-size="12">Resolved token values</text>
      </svg>
      <SStack direction="horizontal" :gap="nestedGap">
        <SText type="code">--color-accent</SText><SText type="code" color="secondary">{{ accent }}</SText>
      </SStack>
    </SStack>
  </SCard>
  <SBrandTheme v-else-if="example === 'useThemeNameHookUsage'" :theme="harbor" :mode="mode">
    <SCard :width="280" max-width="100%" :padding="sectionPadding"><ThemeName /></SCard>
  </SBrandTheme>
  <SSection v-else-if="example === 'ThemeShowcase'" variant="muted" :padding="sectionPadding" :max-width="600">
    <SGrid :min-column-width="240" :gap="gap" width="100%">
      <SBrandTheme v-for="(theme, label) in themes" :key="label" :theme="theme" :mode="mode">
        <SCard :padding="sectionPadding" width="100%">
          <SStack :gap="gap">
            <SStack direction="horizontal" :gap="nestedGap" v-align="center">
              <SHeading :level="4">{{ label }}</SHeading>
              <SBadge label="Active" tone="success" />
            </SStack>
            <SText type="body" color="secondary">The same content inherits this provider's colors, typography, radius, and component treatment.</SText>
            <SStack direction="horizontal" :gap="nestedGap" wrap>
              <SButton v-for="button in buttons" :key="button.value" :label="button.label" :variant="button.value" size="sm"
                @click="say('Demo: the ' + button.value + ' action would run here')" />
            </SStack>
          </SStack>
        </SCard>
      </SBrandTheme>
    </SGrid>
  </SSection>
  <SSection v-else-if="example === 'ThemeNested'" variant="muted" :padding="sectionPadding" :max-width="460">
    <SBrandTheme :theme="warm" :mode="mode">
      <SCard :padding="sectionPadding" width="100%">
        <SStack :gap="sectionPadding">
          <SStack :gap="nestedGap">
            <SHeading :level="4">Outer Warm theme</SHeading>
            <SText type="body" color="secondary">The parent section uses Warm.</SText>
          </SStack>
          <SBrandTheme :theme="forest" :mode="mode">
            <SCard :padding="gap" width="100%">
              <SStack :gap="nestedGap">
                <SText type="body" weight="bold">Nested Forest section</SText>
                <SButton label="Nested action" size="sm" @click="say('Demo: the nested action would run here')" />
              </SStack>
            </SCard>
          </SBrandTheme>
        </SStack>
      </SCard>
    </SBrandTheme>
  </SSection>
  <SSection v-else variant="muted" :padding="sectionPadding" :max-width="420">
    <SStack :gap="gap">
      <SSelect v-if="example === 'ThemeSwitcher'" v-model="selection" label="Theme" :options="options" />
      <SBrandTheme :theme="example === 'ThemeSwitcher' ? active : forestApply" :mode="mode">
        <SCard :padding="sectionPadding" width="100%">
          <SStack :gap="gap">
            <SHeading :level="4">{{ example === 'ThemeSwitcher' ? selection + ' preview' : 'Forest workspace' }}</SHeading>
            <SText type="body" color="secondary">{{ example === 'ThemeSwitcher'
              ? 'Switching the theme object updates all tokens and component styles below the provider.'
              : 'Wrap any subtree to apply a theme locally.' }}</SText>
            <SButton v-if="example === 'ThemeSwitcher'" label="Save changes" @click="say('Demo: your changes would be saved here')" />
            <SButton v-else label="Create project" @click="say('Demo: a new project would be created here')" />
          </SStack>
        </SCard>
      </SBrandTheme>
    </SStack>
  </SSection>
</template>
