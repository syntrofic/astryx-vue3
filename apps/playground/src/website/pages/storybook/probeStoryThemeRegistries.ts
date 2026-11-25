// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h} from 'vue';
import {getIconRegistry, type IconRegistry, type IndicatorRegistry} from '@syntrofic/core';

const swapAttribute = 'data-astryx-probe-swap';

const ProbeGlyph = defineComponent({
  props: {size: {type: [String, Number], default: '1em'}},
  setup(props) {
    return () => h('svg', {
      [swapAttribute]: 'icon',
      'aria-hidden': 'true',
      width: props.size,
      height: props.size,
      viewBox: '0 0 16 16',
      fill: 'none',
    }, [
      h('rect', {x: 1, y: 1, width: 14, height: 14, fill: '#ff0080', stroke: '#00e0ff', 'stroke-width': 2}),
      h('path', {d: 'M4 8h8M8 4v8', stroke: '#f0ff00', 'stroke-width': 2}),
    ]);
  },
});

export const probeIconRegistry = Object.fromEntries(
  Object.keys(getIconRegistry()).map(name => [name, h(ProbeGlyph, {key: name})]),
) as IconRegistry;

function probeIndicator(kind: 'check' | 'checkbox' | 'radio') {
  return defineComponent({
    inheritAttrs: false,
    props: {
      state: String,
      size: {type: String, default: 'md'},
      isDisabled: Boolean,
    },
    setup(props, {attrs}) {
      return () => h('span', {
        ...attrs,
        [swapAttribute]: 'indicator',
        'data-probe-indicator': kind,
        'data-probe-state': String(props.state),
        'aria-hidden': 'true',
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: props.size === 'sm' ? '12px' : '16px',
          height: props.size === 'sm' ? '12px' : '16px',
          background: '#ff0080',
          color: '#f0ff00',
          border: '2px solid #00e0ff',
          fontSize: '9px',
          lineHeight: 1,
          opacity: props.isDisabled ? 0.4 : 1,
        },
      }, String(props.state).charAt(0).toUpperCase());
    },
  });
}

export const probeIndicatorRegistry: IndicatorRegistry = {
  check: probeIndicator('check'),
  radio: probeIndicator('radio'),
  checkbox: probeIndicator('checkbox'),
};
