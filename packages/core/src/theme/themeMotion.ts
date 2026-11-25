// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/{motionKnobs,expandMotionScale,themeMotion}.ts
// （三文件合并为一个模块；数值/夹取/合并规则逐条一致）

/**
 * @file themeMotion.ts
 * @input 主题的 motion 配置：旋钮（`tempo`/`character`）、既有 `MotionScaleConfig`，
 *   或两者
 * @output 解析后的旋钮、它们生成的 motion 令牌、`resolveThemeMotion`（animator 与
 *   服务端读取的解析器）
 * @position theme 工具；被 defineTheme.ts 消费。纯函数：无 DOM、无 import 副作用、
 *   SSR 安全。
 *
 * `tempo` 缩放每个 motion duration 令牌（夹取到 0.75–1.5）；`character` 选择
 * entrance/move 曲线。每个主题都跟随读者自己的 Reduce Motion 设置
 * （`reducedMotion` 解析为 `'system'`；`'always'` 尚未公开）。animator 的 spring 跟随
 * `tempo`（motion/themeTempo.ts 读取 `--_astryx-motion-tempo`），但尚不跟随
 * `character`。默认值（tempo 1、`'standard'`、`'system'`）下每个令牌就是当前值。
 *
 * `MotionScaleConfig` 继续生成它的 duration 令牌，其字段对 `tempo` 优先（FR5）；
 * 显式 `tokens` 对两者都优先（见 defineTheme）。
 */

import {durationDefaults, easeDefaults} from './tokens.stylex';
import {resolveTokenReferences} from './tokenReferences';

/** 主题动效的活跃程度。 */
export type MotionCharacter = 'crisp' | 'standard' | 'expressive';

/**
 * 主题跟随谁的 Reduce Motion 设置：`'system'`（每个人自己的）或 `'always'`
 * （对所有人降级）。内部值：在 `'always'` 发布前每个主题都解析为 `'system'`。
 */
export type ThemeReducedMotion = 'system' | 'always';

/** 主题设置的 motion 旋钮。 */
export interface ThemeMotionKnobs {
  /** 缩放每个 motion duration：1 为 Astryx 自身，0.75 最快、1.5 最慢（越界夹取）。默认 1。 */
  tempo?: number;
  /** `'crisp'` 无过冲减速，`'standard'` 为 Astryx 自身，`'expressive'` entrance/move 略过冲。 */
  character?: MotionCharacter;
}

/** 填好默认值、夹取过 tempo 的旋钮。 */
export interface ResolvedMotionKnobs {
  readonly tempo: number;
  readonly character: MotionCharacter;
  readonly reducedMotion: ThemeReducedMotion;
  /** 主题是否自己设置了 `tempo`（只给 `MotionScaleConfig` 时 CSS 时长变、spring 不变）。 */
  readonly tempoIsSet: boolean;
}

/** `tempo` 的夹取范围。 */
export const TEMPO_RANGE = {min: 0.75, max: 1.5} as const;

const CHARACTERS: ReadonlyArray<MotionCharacter> = [
  'crisp',
  'standard',
  'expressive',
];

/** `config` 的旋钮，填好默认值、夹取 tempo。 */
export function resolveMotionKnobs(
  config: ThemeMotionConfig | undefined,
): ResolvedMotionKnobs {
  const tempoIsSet =
    typeof config?.tempo === 'number' && Number.isFinite(config.tempo);
  const tempo = tempoIsSet
    ? Math.min(
        TEMPO_RANGE.max,
        Math.max(TEMPO_RANGE.min, config.tempo as number),
      )
    : 1;
  const character =
    config?.character != null && CHARACTERS.includes(config.character)
      ? config.character
      : 'standard';
  return {tempo, character, reducedMotion: 'system', tempoIsSet};
}

/**
 * Motion scale 配置：把 `fast`/`medium`/`slow`/`ratio` 展开成 6 个 duration 令牌
 * （min = base × ratio，max = base ÷ ratio）。
 */
export interface MotionScaleConfig {
  /** 微交互基础时长，ms（hover、toggle、checkbox）。 */
  fast: number;
  /** 入场/离场基础时长，ms（dialog、drawer、panel）。 */
  medium: number;
  /** 慢/持续动画基础时长，ms（spinner、progress）。 */
  slow?: number;
  /** min/max 变体的缩放比例（典型 0.65–0.85，默认 0.75）。 */
  ratio: number;
  /** 可选：覆盖 `--ease-standard`。 */
  easing?: string;
}

/** Token overrides produced by expandMotionScale. */
export type MotionScaleTokens = Record<string, string>;

/** 把时长四舍五入到 5ms（干净的令牌值）。 */
function roundMs(ms: number): number {
  return Math.round(ms / 5) * 5;
}

/** 把 `MotionScaleConfig` 展开为 duration / easing 令牌覆盖。 */
export function expandMotionScale(
  config: MotionScaleConfig,
): MotionScaleTokens {
  const {fast, medium, slow, ratio, easing} = config;
  const tokens: Record<string, string> = {
    '--duration-fast-min': `${roundMs(fast * ratio)}ms`,
    '--duration-fast': `${roundMs(fast)}ms`,
    '--duration-fast-max': `${roundMs(fast / ratio)}ms`,
    '--duration-medium-min': `${roundMs(medium * ratio)}ms`,
    '--duration-medium': `${roundMs(medium)}ms`,
    '--duration-medium-max': `${roundMs(medium / ratio)}ms`,
  };
  if (slow != null) {
    tokens['--duration-slow-min'] = `${roundMs(slow * ratio)}ms`;
    tokens['--duration-slow'] = `${roundMs(slow)}ms`;
    tokens['--duration-slow-max'] = `${roundMs(slow / ratio)}ms`;
  }
  if (easing) {
    tokens['--ease-standard'] = easing;
  }
  return tokens;
}

/**
 * 主题的 `motion`：旋钮、既有 `MotionScaleConfig`，或两者。`MotionScaleConfig`
 * 的字段对它设置的 duration 优先于 `tempo`。
 */
export type ThemeMotionConfig =
  | ThemeMotionKnobs
  | (MotionScaleConfig & ThemeMotionKnobs);

/**
 * 每个 character 下的 entrance/move 曲线。`'standard'` 是主题的
 * `--ease-standard`（主题覆盖该 easing 时 entrance 也跟随它）。
 */
export const CHARACTER_EASE = {
  crisp: 'cubic-bezier(0, 0, 0.2, 1)',
  standard: null,
  expressive: 'cubic-bezier(0.3, 1.2, 0.5, 1)',
} as const satisfies Record<MotionCharacter, string | null>;

function isScaleConfig(
  config: ThemeMotionConfig,
): config is MotionScaleConfig & ThemeMotionKnobs {
  return 'fast' in config && 'medium' in config && 'ratio' in config;
}

/** 一个 duration 令牌的毫秒数（`'175ms'` → 175）。 */
function msOf(value: string): number {
  return Number.parseFloat(value);
}

/**
 * 主题设置了 `tempo` 时，与 duration 令牌并列写入的私有自定义属性。animator 的
 * spring 读取它（motion/themeTempo.ts），自己的时钟按它缩放的样式也读取它。
 */
export const MOTION_TEMPO_PROPERTY = '--_astryx-motion-tempo';

/** 主题把 `reducedMotion` 解析为 `'always'` 时在根上写的自定义属性。 */
export const REDUCED_MOTION_PROPERTY = '--_astryx-reduced-motion';

/** 以 `var(...)` 引用的令牌无需写 tempo 值（它跟随被引用的令牌）。 */
const TIMED_DURATION_DEFAULTS = Object.entries(durationDefaults).filter(
  ([, value]) => !value.startsWith('var('),
);

/** `tempo` 下的 duration 令牌：当前值 × tempo，四舍五入到 ms。 */
export function durationTokensAt(tempo: number): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const [name, value] of TIMED_DURATION_DEFAULTS) {
    tokens[name] = `${Math.round(msOf(value) * tempo)}ms`;
  }
  return tokens;
}

/**
 * `tempo` 缩放前 duration 令牌的私有属性名（`--duration-slow` →
 * `--_astryx-pre-tempo-duration-slow`）。忙循环（Spinner、Skeleton）读它并回退到
 * 令牌，所以它们的节奏跟随 duration scale 或显式令牌、但永不跟随 `tempo`（FR4）。
 */
export function preTempoName(token: string): string {
  return token.replace(/^--duration-/, '--_astryx-pre-tempo-duration-');
}

/**
 * `config` 生成的 motion 令牌（FR2、FR5）：`--duration-*` × `tempo`，`MotionScaleConfig`
 * 自己的时长优先；以及按 character 得到的 `--ease-entrance`/`--ease-move`。
 * 配置没写的旋钮不写令牌（extend 时保留基主题的值）；写了就写（哪怕默认值），
 * 让子主题能把基主题的 tempo 设回 1。
 */
export function expandThemeMotion(
  config: ThemeMotionConfig,
): Record<string, string> {
  const knobs = resolveMotionKnobs(config);
  const tokens: Record<string, string> = {};
  if (knobs.tempoIsSet) {
    Object.assign(tokens, durationTokensAt(knobs.tempo));
    for (const [name, value] of TIMED_DURATION_DEFAULTS) {
      tokens[preTempoName(name)] = value;
    }
    tokens[MOTION_TEMPO_PROPERTY] = String(knobs.tempo);
  }
  if (isScaleConfig(config)) {
    const scale = expandMotionScale(config);
    Object.assign(tokens, scale);
    if (knobs.tempoIsSet) {
      for (const [name, value] of Object.entries(scale)) {
        if (name.startsWith('--duration-')) {
          tokens[preTempoName(name)] = value;
        }
      }
    }
  }
  const scaleEasing =
    isScaleConfig(config) && config.easing != null ? config.easing : null;
  const ease =
    CHARACTER_EASE[knobs.character] ??
    (config.character != null
      ? (scaleEasing ?? easeDefaults['--ease-standard'])
      : scaleEasing);
  if (ease != null) {
    tokens['--ease-entrance'] = ease;
    tokens['--ease-move'] = ease;
  }
  return tokens;
}

/** `resolveThemeMotion` 的返回值。 */
export interface ThemeMotion {
  /** 填好默认值的旋钮。 */
  readonly knobs: ResolvedMotionKnobs;
  /** 每个 `--duration-*` 令牌的值。 */
  readonly durations: Readonly<Record<string, string>>;
  /** `--ease-standard`、`--ease-entrance`、`--ease-move`。 */
  readonly easings: Readonly<Record<string, string>>;
}

/**
 * 一个主题的 motion 值，供 animator 与服务端代码读取：旋钮，以及应用主题显式令牌
 * 后它们解析出的 duration/easing 令牌。写成引用（`var(--name)`）的令牌按主题令牌
 * 解析。纯函数：只读 `theme`。
 */
export function resolveThemeMotion(theme: {
  readonly motion?: ThemeMotionConfig;
  readonly __axes?: {readonly motion?: ThemeMotionConfig};
  readonly tokens?: Readonly<Record<string, unknown>>;
  readonly localTokens?: Readonly<Record<string, unknown>>;
}): ThemeMotion {
  const config = theme.__axes?.motion ?? theme.motion;
  const knobs = resolveMotionKnobs(config);
  const generated = config ? expandThemeMotion(config) : {};
  const graph: Record<string, string> = {
    ...durationDefaults,
    ...easeDefaults,
    ...generated,
  };
  for (const tokens of [theme.localTokens, theme.tokens]) {
    for (const [name, value] of Object.entries(tokens ?? {})) {
      if (typeof value === 'string') {
        graph[name] = value;
      }
    }
  }
  const explicit = (name: string): boolean =>
    typeof theme.tokens?.[name] === 'string' || name in generated;
  const resolved = resolveTokenReferences(graph);
  const durations: Record<string, string> = {};
  for (const name of Object.keys(durationDefaults)) {
    durations[name] = resolved[name] as string;
  }
  const standard = resolved['--ease-standard'] as string;
  return {
    knobs,
    durations,
    easings: {
      '--ease-standard': standard,
      '--ease-entrance': explicit('--ease-entrance')
        ? (resolved['--ease-entrance'] as string)
        : standard,
      '--ease-move': explicit('--ease-move')
        ? (resolved['--ease-move'] as string)
        : standard,
    },
  };
}
