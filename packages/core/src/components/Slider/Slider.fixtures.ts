// Copyright (c) Meta Platforms, Inc. and affiliates.
// Slider parity fixtures（parity-dom 的输入；每个枚举值 + 每个条件分支至少一例）。

/**
 * @file Slider.fixtures.ts
 * @output Slider 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs Slider` 的输入。
 *
 * 覆盖：单值默认（valueDisplay 默认 tooltip：thumb 锚点 span + 惰性 `<template>`
 * 哨兵 + 悬空 `aria-describedby`）、text / none 展示、范围值（role=group + 双 thumb
 * 的 ARIA 边界）、min/max/step、marks（单值/范围/带标签/垂直）、禁用（含
 * disabledMessage 的悬空 tooltip id）、required（VisuallyHidden + describedby）、
 * status（aria-invalid + 状态消息）、description（describedby 顺序）、htmlName
 * 隐藏 input、垂直方向、调用方 aria-labelledby、data-testid、id 透传。
 *
 * 不放进 fixtures 的输入（由单测覆盖）：`formatValue`（函数，不可 JSON 序列化）、
 * `defaultValue`（Vue 增补的非受控 prop，官方没有）、`xstyle`/函数事件。
 */

export const fixtures = [
  {name: 'default', props: {label: 'Volume', value: 50}},
  {name: 'value-min', props: {label: 'Volume', value: 0}},
  {name: 'value-max', props: {label: 'Volume', value: 100}},
  {name: 'valueDisplay-none', props: {label: 'Volume', value: 50, valueDisplay: 'none'}},
  {name: 'valueDisplay-text', props: {label: 'Volume', value: 50, valueDisplay: 'text'}},
  {
    name: 'min-max-step',
    props: {label: 'Temperature', value: 20, min: -10, max: 40, step: 5},
  },
  {
    name: 'step-fractional',
    props: {label: 'Opacity', value: 0.3, min: 0, max: 1, step: 0.1},
  },
  {
    name: 'description',
    props: {label: 'Volume', value: 50, description: 'Adjust the output level'},
  },
  {
    name: 'isLabelHidden',
    props: {label: 'Volume', value: 50, isLabelHidden: true, description: 'Hidden label'},
  },
  {name: 'isRequired', props: {label: 'Volume', value: 50, isRequired: true}},
  {name: 'isOptional', props: {label: 'Volume', value: 50, isOptional: true}},
  // labelTooltip：Field/FieldLabel 渲染 InfoTip（Tooltip/Layer）。关闭态层只输出
  // 惰性 `<template>` + 悬空 `aria-describedby`，`normalize.mjs` 按出现顺序归一化
  // 悬空引用后两侧可比；漂浮表面的形态差异不在 SSR 首帧。
  {
    name: 'label-tooltip',
    props: {label: 'Volume', value: 50, labelTooltip: 'The output level in percent'},
  },
  {
    name: 'label-tooltip-required',
    props: {
      label: 'Volume',
      value: 50,
      labelTooltip: 'The output level in percent',
      isRequired: true,
    },
  },
  {
    name: 'status-error',
    props: {label: 'Volume', value: 50, status: {type: 'error', message: 'Too loud'}},
  },
  {
    name: 'status-warning',
    props: {label: 'Volume', value: 50, status: {type: 'warning', message: 'Check level'}},
  },
  {
    name: 'status-success',
    props: {label: 'Volume', value: 50, status: {type: 'success', message: 'Good'}},
  },
  {
    name: 'disabled',
    props: {label: 'Volume', value: 50, isDisabled: true},
  },
  {
    name: 'disabled-message',
    props: {
      label: 'Volume',
      value: 50,
      isDisabled: true,
      disabledMessage: 'Volume is locked while sharing your screen',
    },
  },
  {
    name: 'marks-labels',
    props: {
      label: 'Volume',
      value: 50,
      marks: [
        {value: 0, label: 'Mute'},
        {value: 25, label: 'Low'},
        {value: 50, label: 'Mid'},
        {value: 75},
        {value: 100, label: 'Max'},
      ],
    },
  },
  {
    name: 'marks-no-labels',
    props: {
      label: 'Volume',
      value: 30,
      marks: [{value: 0}, {value: 50}, {value: 100}],
    },
  },
  {
    name: 'html-name-single',
    props: {label: 'Volume', value: 50, htmlName: 'volume'},
  },
  {
    name: 'html-name-disabled',
    props: {label: 'Volume', value: 50, htmlName: 'volume', isDisabled: true},
  },
  {
    name: 'aria-labelledby-caller',
    props: {label: 'Volume', value: 50, 'aria-labelledby': 'external-label'},
  },
  {
    name: 'data-testid-id',
    props: {label: 'Volume', value: 50, 'data-testid': 'volume-slider', id: 'volume-control'},
  },
  {name: 'range-default', props: {label: 'Price range', value: [20, 80]}},
  {name: 'range-min', props: {label: 'Price range', value: [0, 0]}},
  {
    name: 'range-minStepsBetweenThumbs',
    props: {label: 'Price range', value: [20, 80], minStepsBetweenThumbs: 2},
  },
  {
    name: 'range-description-required',
    props: {
      label: 'Price range',
      value: [20, 80],
      description: 'Pick a range',
      isRequired: true,
    },
  },
  {
    name: 'range-valueDisplay-text',
    props: {label: 'Price range', value: [20, 80], valueDisplay: 'text'},
  },
  {
    name: 'range-disabled',
    props: {label: 'Price range', value: [20, 80], isDisabled: true},
  },
  {
    name: 'range-marks',
    props: {
      label: 'Price range',
      value: [20, 80],
      marks: [
        {value: 0, label: '$0'},
        {value: 50},
        {value: 100, label: '$100'},
      ],
    },
  },
  {
    name: 'range-html-name',
    props: {label: 'Price range', value: [20, 80], htmlName: 'price'},
  },
  {
    name: 'vertical',
    props: {label: 'Volume', value: 50, orientation: 'vertical'},
  },
  {
    name: 'vertical-marks-labels',
    props: {
      label: 'Volume',
      value: 50,
      orientation: 'vertical',
      marks: [{value: 0, label: 'Mute'}, {value: 100, label: 'Max'}],
      valueDisplay: 'none',
    },
  },
  {
    name: 'width-number',
    props: {label: 'Volume', value: 50, width: 240},
  },
  {
    name: 'width-string',
    props: {label: 'Volume', value: 50, width: '60%'},
  },
] as const;
