// Copyright (c) Meta Platforms, Inc. and affiliates.
// Text 的 parity fixtures（docs/02 §7）：同一份 props 供 React 官方版与 Vue 版渲染比对。

/**
 * @file Text.fixtures.ts
 * @output 覆盖每个枚举值与每个条件渲染分支的 fixtures
 * @position parity-dom 的输入；props 必须可 JSON 序列化，children 走 slots 简写。
 */

export const fixtures = [
  // ---- 默认 / 每个 type ----
  {name: 'default', props: {}, slots: {default: 'The quick brown fox jumps over the lazy dog.'}},
  {name: 'type-body', props: {type: 'body'}, slots: {default: 'Body text'}},
  {name: 'type-large', props: {type: 'large'}, slots: {default: 'Large body text'}},
  {name: 'type-label', props: {type: 'label'}, slots: {default: 'Form label'}},
  {name: 'type-supporting', props: {type: 'supporting'}, slots: {default: 'Helper text'}},
  {name: 'type-code', props: {type: 'code'}, slots: {default: 'const x = 1;'}},
  {name: 'type-display-1', props: {type: 'display-1'}, slots: {default: 'Hero Title'}},
  {name: 'type-display-2', props: {type: 'display-2'}, slots: {default: '$1.2M Revenue'}},
  {name: 'type-display-3', props: {type: 'display-3'}, slots: {default: 'Display 3'}},
  {name: 'type-inherit', props: {type: 'inherit'}, slots: {default: 'Inherited'}},

  // ---- 每个 size ----
  {name: 'size-4xs', props: {size: '4xs'}, slots: {default: 'Size 4xs'}},
  {name: 'size-3xs', props: {size: '3xs'}, slots: {default: 'Size 3xs'}},
  {name: 'size-2xs', props: {size: '2xs'}, slots: {default: 'Size 2xs'}},
  {name: 'size-xsm', props: {size: 'xsm'}, slots: {default: 'Size xsm'}},
  {name: 'size-sm', props: {size: 'sm'}, slots: {default: 'Size sm'}},
  {name: 'size-base', props: {size: 'base'}, slots: {default: 'Size base'}},
  {name: 'size-lg', props: {size: 'lg'}, slots: {default: 'Size lg'}},
  {name: 'size-xl', props: {size: 'xl'}, slots: {default: 'Size xl'}},
  {name: 'size-2xl', props: {size: '2xl'}, slots: {default: 'Size 2xl'}},
  {name: 'size-3xl', props: {size: '3xl'}, slots: {default: 'Size 3xl'}},
  {name: 'size-4xl', props: {size: '4xl'}, slots: {default: 'Size 4xl'}},

  // ---- 每个 color ----
  {name: 'color-primary', props: {color: 'primary'}, slots: {default: 'Primary'}},
  {name: 'color-secondary', props: {color: 'secondary'}, slots: {default: 'Secondary'}},
  {name: 'color-disabled', props: {color: 'disabled'}, slots: {default: 'Disabled'}},
  {name: 'color-placeholder', props: {color: 'placeholder'}, slots: {default: 'Placeholder'}},
  {name: 'color-accent', props: {color: 'accent'}, slots: {default: 'Accent'}},
  {name: 'color-inherit', props: {color: 'inherit'}, slots: {default: 'Inherit'}},

  // ---- 每个 weight ----
  {name: 'weight-normal', props: {weight: 'normal'}, slots: {default: 'Normal'}},
  {name: 'weight-medium', props: {weight: 'medium'}, slots: {default: 'Medium'}},
  {name: 'weight-semibold', props: {weight: 'semibold'}, slots: {default: 'Semibold'}},
  {name: 'weight-bold', props: {weight: 'bold'}, slots: {default: 'Bold'}},

  // ---- display / justify / textWrap ----
  {name: 'display-block', props: {display: 'block'}, slots: {default: 'Block'}},
  {name: 'justify-center', props: {justify: 'center'}, slots: {default: 'Centered'}},
  {name: 'justify-end', props: {justify: 'end'}, slots: {default: 'End'}},
  {name: 'text-wrap-wrap', props: {textWrap: 'wrap'}, slots: {default: 'Wrap'}},
  {name: 'text-wrap-nowrap', props: {textWrap: 'nowrap'}, slots: {default: 'Nowrap'}},
  {name: 'text-wrap-balance', props: {textWrap: 'balance'}, slots: {default: 'Balance'}},
  {name: 'text-wrap-pretty', props: {textWrap: 'pretty'}, slots: {default: 'Pretty'}},

  // ---- 截断分支：单行 / 多行 / 关闭 tooltip / 指定方位 ----
  {
    name: 'max-lines-1',
    props: {maxLines: 1},
    slots: {default: 'A very long single line that is clamped'},
  },
  {
    name: 'max-lines-2',
    props: {maxLines: 2},
    slots: {default: 'A very long multi line text that is clamped after two lines'},
  },
  {
    name: 'max-lines-3',
    props: {maxLines: 3},
    slots: {default: 'A very long multi line text that is clamped after three lines'},
  },
  {
    name: 'max-lines-1-no-tooltip',
    props: {maxLines: 1, hasTruncateTooltip: false},
    slots: {default: 'Clamped without tooltip'},
  },
  {
    name: 'max-lines-2-tooltip-below',
    props: {maxLines: 2, hasTruncateTooltip: 'below'},
    slots: {default: 'Clamped with tooltip below'},
  },
  {
    name: 'max-lines-2-break-all',
    props: {maxLines: 2, wordBreak: 'break-all'},
    slots: {default: 'Clamped break all'},
  },
  {
    name: 'max-lines-2-break-word',
    props: {maxLines: 2, wordBreak: 'break-word'},
    slots: {default: 'Clamped break word'},
  },

  // ---- 装饰 / 光学对齐 / 数字 ----
  {name: 'capsize', props: {hasCapsize: true}, slots: {default: 'Capsize'}},
  {name: 'strikethrough', props: {hasStrikethrough: true}, slots: {default: 'Struck'}},
  {name: 'tabular-numbers', props: {hasTabularNumbers: true}, slots: {default: '1,234.56'}},
  {name: 'code-tabular', props: {type: 'code', hasTabularNumbers: true}, slots: {default: '0x1F'}},

  // ---- 多态 as（每个允许的标签） ----
  {name: 'as-span', props: {as: 'span'}, slots: {default: 'Span'}},
  {name: 'as-p', props: {as: 'p'}, slots: {default: 'Paragraph'}},
  {name: 'as-div', props: {as: 'div'}, slots: {default: 'Div'}},
  {name: 'as-label', props: {as: 'label'}, slots: {default: 'Label'}},
  {name: 'as-h1', props: {as: 'h1'}, slots: {default: 'H1'}},
  {name: 'as-h2', props: {as: 'h2'}, slots: {default: 'H2'}},
  {name: 'as-h3', props: {as: 'h3'}, slots: {default: 'H3'}},

  // ---- 组合 ----
  {
    name: 'display-1-size-lg-accent',
    props: {type: 'display-1', size: 'lg', color: 'accent'},
    slots: {default: 'Combo'},
  },
] as const;
