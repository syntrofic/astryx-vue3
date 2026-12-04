/**
 * 官网品牌主题：官方 astryx.atmeta.com 的 `data-astryx-theme="astryx"` 主题快照。
 *
 * 官方站点本身也是 Astryx 构建的，站点主题名为 `astryx`（不在 7 套发行主题内）。
 * 这里用 `defineTheme` 运行时注入同一套令牌：数值从官方站点计算样式逐项读取，
 * 并与 `packages/core/src/styles/tokens.css` 的基准令牌做 diff，只保留差异项，
 * 因此按钮（黑）、品牌蓝、暖米色背景、圆角、字号与官网一致。
 *
 * 数据来源：官方站点 :root 的 295 个 CSS 变量（浅色计算值已含 light-dark 对）。
 */
import {defineTheme} from '@syntrofic/core/theme';

export const astryxTheme = defineTheme({
  name: 'astryx',
  tokens: {
    "--font-figtree": "\"Astryx Figtree\"",
    "--font-family-body": "var(--font-figtree, Figtree), \"Figtree Variable\", system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif",
    "--font-size-4xs": "0.375rem",
    "--color-icon-accent": "light-dark(#15110C,#DFE2E5)",
    "--color-icon-info": "light-dark(#042F97,#AFD7FF)",
    "--color-icon-primary": "light-dark(#15110C,#DFE2E5)",
    "--font-size-4xl": "2.1875rem",
    "--color-icon-warning": "light-dark(#753F07,#FBCE03)",
    "--color-on-warning-muted": "light-dark(#753F07,#FBCE03)",
    "--color-accent": "light-dark(#15110C,#DFE2E5)",
    "--color-text-accent": "light-dark(#15110C,#DFE2E5)",
    "--radius-container": "16px",
    "--font-size-xs": "0.625rem",
    "--color-on-error-muted": "light-dark(#7B0210,#FFB2B8)",
    "--font-size-2xl": "1.5rem",
    "--color-icon-error": "light-dark(#7B0210,#FFB2B8)",
    "--font-size-2xs": "0.5rem",
    "--font-size-5xl": "2.625rem",
    "--color-text-info": "light-dark(#042F97,#AFD7FF)",
    "--color-text-warning": "light-dark(#753F07,#FBCE03)",
    "--font-size-3xl": "1.8125rem",
    "--font-family-heading": "var(--font-figtree, Figtree), \"Figtree Variable\", system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif",
    "--text-display-1-weight": "var(--font-weight-semibold)",
    "--text-display-2-weight": "var(--font-weight-semibold)",
    "--text-display-3-weight": "var(--font-weight-semibold)",
    "--font-size-lg": "1.0625rem",
    "--color-accent-muted": "light-dark(rgba(21,17,12,0.08),rgba(223,226,229,0.14))",
    "--color-on-info-muted": "light-dark(#042F97,#AFD7FF)",
    "--color-on-success-muted": "light-dark(#09441F,#A5F690)",
    "--color-border-success": "light-dark(#09441F,#A5F690)",
    "--radius-inner": "8px",
    "--radius-element": "12px",
    "--color-border-info": "light-dark(#042F97,#AFD7FF)",
    "--color-border-error": "light-dark(#7B0210,#FFB2B8)",
    "--font-size-base": "0.875rem",
    "--color-border-warning": "light-dark(#753F07,#FBCE03)",
    "--radius-chat": "28px",
    "--color-text-primary": "light-dark(#15110C,#DFE2E5)",
    "--color-background-body": "light-dark(#F8F4ED,#111112)",
    "--radius-page": "32px",
    "--font-size-sm": "0.75rem",
    "--font-size-3xs": "0.4375rem",
    "--color-text-success": "light-dark(#09441F,#A5F690)",
    "--color-text-error": "light-dark(#7B0210,#FFB2B8)",
    "--color-brand": "light-dark(#225BFF, #3D87FF)",
    "--color-on-accent": "light-dark(#FFFFFF,#15110C)",
    "--font-size-xl": "1.25rem",
    "--color-icon-success": "light-dark(#09441F,#A5F690)",
  },
  // Docsite theme component layer (live astryx-theme CSS): outlined 10px
  // pagination dots whose active dot stretches into a pill.
  components: {
    'pagination-dot': {
      base: {
        width: '10px', height: '10px', backgroundColor: 'initial',
        borderWidth: '2px', borderStyle: 'solid',
        borderColor: 'color-mix(in srgb,var(--color-accent) 60%,transparent)',
        boxSizing: 'border-box',
        transitionProperty: 'width, background-color, border-color',
        transitionDuration: 'var(--duration-fast)',
        transitionTimingFunction: 'var(--ease-standard)',
        ':hover': {backgroundColor: 'var(--color-accent-muted)'},
      },
      'active:active': {
        width: 'var(--spacing-7)', backgroundColor: 'var(--color-accent)',
        borderColor: 'var(--color-accent)', borderRadius: 'var(--radius-full)',
        ':hover': {backgroundColor: 'var(--color-accent)'},
      },
    },
  },
});
