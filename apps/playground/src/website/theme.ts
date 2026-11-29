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
    "--font-family-body": "Figtree,\"Figtree Variable\",system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif",
    "--font-size-4xs": "min(calc(0.375rem * 1), min(calc(0.4375rem * 1), min(calc(0.5rem * 1), min(calc(0.625rem * 1), min(calc(0.75rem * 1), min(calc(0.875rem * 1), min(calc(1.0625rem * 1), min(calc(1.25rem * 1), min(calc(1.5rem * 1), min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1))))))))))))",
    "--color-icon-accent": "light-dark(#15110C,#DFE2E5)",
    "--color-icon-info": "light-dark(#042F97,#AFD7FF)",
    "--color-icon-primary": "light-dark(#15110C,#DFE2E5)",
    "--font-size-4xl": "min(calc(2.1875rem * 1), calc(2.625rem * 1))",
    "--color-icon-warning": "light-dark(#753F07,#FBCE03)",
    "--color-on-warning-muted": "light-dark(#753F07,#FBCE03)",
    "--color-accent": "light-dark(#15110C,#DFE2E5)",
    "--color-text-accent": "light-dark(#15110C,#DFE2E5)",
    "--radius-container": "16px",
    "--font-size-xs": "min(calc(0.625rem * 1), min(calc(0.75rem * 1), min(calc(0.875rem * 1), min(calc(1.0625rem * 1), min(calc(1.25rem * 1), min(calc(1.5rem * 1), min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1)))))))))",
    "--color-on-error-muted": "light-dark(#7B0210,#FFB2B8)",
    "--font-size-2xl": "min(calc(1.5rem * 1), min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1))))",
    "--color-icon-error": "light-dark(#7B0210,#FFB2B8)",
    "--font-size-2xs": "min(calc(0.5rem * 1), min(calc(0.625rem * 1), min(calc(0.75rem * 1), min(calc(0.875rem * 1), min(calc(1.0625rem * 1), min(calc(1.25rem * 1), min(calc(1.5rem * 1), min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1))))))))))",
    "--font-size-5xl": "calc(2.625rem * 1)",
    "--color-text-info": "light-dark(#042F97,#AFD7FF)",
    "--color-text-warning": "light-dark(#753F07,#FBCE03)",
    "--font-size-3xl": "min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1)))",
    "--font-family-heading": "Figtree,\"Figtree Variable\",system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif",
    "--text-display-1-weight": "var(--font-weight-semibold)",
    "--text-display-2-weight": "var(--font-weight-semibold)",
    "--text-display-3-weight": "var(--font-weight-semibold)",
    "--font-size-lg": "min(calc(1.0625rem * 1), min(calc(1.25rem * 1), min(calc(1.5rem * 1), min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1))))))",
    "--color-accent-muted": "light-dark(rgba(21,17,12,0.08),rgba(223,226,229,0.14))",
    "--color-on-info-muted": "light-dark(#042F97,#AFD7FF)",
    "--color-on-success-muted": "light-dark(#09441F,#A5F690)",
    "--color-border-success": "light-dark(#09441F,#A5F690)",
    "--radius-inner": "8px",
    "--radius-element": "12px",
    "--color-border-info": "light-dark(#042F97,#AFD7FF)",
    "--color-border-error": "light-dark(#7B0210,#FFB2B8)",
    "--font-size-base": "min(calc(0.875rem * 1), min(calc(1.0625rem * 1), min(calc(1.25rem * 1), min(calc(1.5rem * 1), min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1)))))))",
    "--color-border-warning": "light-dark(#753F07,#FBCE03)",
    "--radius-chat": "28px",
    "--color-text-primary": "light-dark(#15110C,#DFE2E5)",
    "--color-background-body": "light-dark(#F8F4ED,#111112)",
    "--radius-page": "32px",
    "--font-size-sm": "min(calc(0.75rem * 1), min(calc(0.875rem * 1), min(calc(1.0625rem * 1), min(calc(1.25rem * 1), min(calc(1.5rem * 1), min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1))))))))",
    "--font-size-3xs": "min(calc(0.4375rem * 1), min(calc(0.5rem * 1), min(calc(0.625rem * 1), min(calc(0.75rem * 1), min(calc(0.875rem * 1), min(calc(1.0625rem * 1), min(calc(1.25rem * 1), min(calc(1.5rem * 1), min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1)))))))))))",
    "--color-text-success": "light-dark(#09441F,#A5F690)",
    "--color-text-error": "light-dark(#7B0210,#FFB2B8)",
    "--color-brand": "light-dark(#225BFF, #3D87FF)",
    "--color-on-accent": "light-dark(#FFFFFF,#15110C)",
    "--font-size-xl": "min(calc(1.25rem * 1), min(calc(1.5rem * 1), min(calc(1.8125rem * 1), min(calc(2.1875rem * 1), calc(2.625rem * 1)))))",
    "--color-icon-success": "light-dark(#09441F,#A5F690)",
  },
});
