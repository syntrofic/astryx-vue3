// Copyright (c) Meta Platforms, Inc. and affiliates.
// Astryx 0.7.17 swizzle-proof sample data, adapted for Vue default slots.
// Functions must be self-contained: the proof serializes each render factory.

export const labChartSamples = {
  lab__ChartArea: (C, copied, pkg, h) => {
    const chart = copied.Chart ?? pkg.Chart;
    return h('div', {style: {width: '480px', height: '320px'}}, h(chart, {
      data: [
        {month: 'Jan', v: 1, upper: 30, lower: 10},
        {month: 'Feb', v: 3, upper: 40, lower: 20},
        {month: 'Mar', v: 2, upper: 50, lower: 30},
      ],
      xKey: 'month',
      yKeys: ['v', 'upper', 'lower'],
    }, {default: () => h(C, {yUpper: 'upper', yLower: 'lower', color: '#0064E0'})}));
  },
  lab__ChartBar: (C, copied, pkg, h) => {
    const chart = copied.Chart ?? pkg.Chart;
    return h('div', {style: {width: '480px', height: '320px'}}, h(chart, {
      data: [
        {month: 'Jan', v: 1, upper: 30, lower: 10},
        {month: 'Feb', v: 3, upper: 40, lower: 20},
        {month: 'Mar', v: 2, upper: 50, lower: 30},
      ],
      xKey: 'month',
      yKeys: ['v', 'upper', 'lower'],
    }, {default: () => h(C, {dataKey: 'v', color: '#0064E0'})}));
  },
  lab__ChartLine: (C, copied, pkg, h) => {
    const chart = copied.Chart ?? pkg.Chart;
    return h('div', {style: {width: '480px', height: '320px'}}, h(chart, {
      data: [
        {month: 'Jan', v: 1, upper: 30, lower: 10},
        {month: 'Feb', v: 3, upper: 40, lower: 20},
        {month: 'Mar', v: 2, upper: 50, lower: 30},
      ],
      xKey: 'month',
      yKeys: ['v', 'upper', 'lower'],
    }, {default: () => h(C, {dataKey: 'v', color: '#0064E0'})}));
  },
  lab__ChartDot: (C, copied, pkg, h) => {
    const chart = copied.Chart ?? pkg.Chart;
    return h('div', {style: {width: '480px', height: '320px'}}, h(chart, {
      data: [{x: 0, y: 1}, {x: 1, y: 2}, {x: 2, y: 3}],
      xKey: 'x',
      yKeys: ['y'],
    }, {default: () => h(C, {dataKey: 'y', color: '#0064E0'})}));
  },
  lab__ChartDotGL: (C, copied, pkg, h) => {
    const chart = copied.Chart ?? pkg.Chart;
    return h('div', {style: {width: '480px', height: '320px'}}, h(chart, {
      data: [{x: 0, y: 1}, {x: 1, y: 2}, {x: 2, y: 3}],
      xKey: 'x',
      yKeys: ['y'],
    }, {default: () => h(C, {dataKey: 'y', color: '#0064E0'})}));
  },
  lab__ChartDotGLInteractive: (C, copied, pkg, h) => {
    const chart = copied.Chart ?? pkg.Chart;
    return h('div', {style: {width: '480px', height: '320px'}}, h(chart, {
      data: [{x: 0, y: 1}, {x: 1, y: 2}, {x: 2, y: 3}],
      xKey: 'x',
      yKeys: ['y'],
    }, {default: () => h(C, {dataKey: 'y', color: '#0064E0'})}));
  },
  lab__ChartCandlestick: (C, copied, pkg, h) => {
    const chart = copied.Chart ?? pkg.Chart;
    return h('div', {style: {width: '480px', height: '320px'}}, h(chart, {
      data: [
        {day: '1', open: 1, close: 2, high: 3, low: 0.5},
        {day: '2', open: 2, close: 1.5, high: 2.5, low: 1},
        {day: '3', open: 1.5, close: 3, high: 3.5, low: 1.2},
      ],
      xKey: 'day',
      yKeys: ['high', 'low'],
    }, {default: () => h(C, {high: 'high', low: 'low', open: 'open', close: 'close'})}));
  },
  lab__ChartHeatmapGL: (C, copied, pkg, h) => {
    const chart = copied.Chart ?? pkg.Chart;
    return h('div', {style: {width: '480px', height: '320px'}}, h(chart, {
      data: [
        {month: 'Jan', row: 'A', value: 1},
        {month: 'Jan', row: 'B', value: 2},
        {month: 'Feb', row: 'A', value: 3},
        {month: 'Feb', row: 'B', value: 4},
      ],
      xKey: 'month',
      yKeys: ['value'],
    }, {default: () => h(C, {xKey: 'month', yKey: 'row', valueKey: 'value', colorRange: ['#000000', '#ffffff']})}));
  },
  lab__ChartStreamGL: (C, copied, pkg, h) => {
    const chart = copied.Chart ?? pkg.Chart;
    return h('div', {style: {width: '480px', height: '320px'}}, h(chart, {
      data: [], xKey: 't', yKeys: ['v'], xDomain: [0, 10], yDomain: [0, 1],
    }, {default: () => h(C, {color: '#0064E0'})}));
  },
  // The fixed proof has no RadialChart override. Use its pinned PieChart example.
  lab__RadialChart: (C, copied, pkg, h) => {
    const data = [
      {region: 'North America', revenue: 42},
      {region: 'Europe', revenue: 28},
      {region: 'Asia Pacific', revenue: 18},
      {region: 'Latin America', revenue: 8},
      {region: 'Africa', revenue: 4},
    ];
    const colors = ['blue', 'orange', 'purple', 'green', 'pink']
      .map(hue => `var(--color-data-categorical-${hue})`);
    const Slice = copied.RadialSlice ?? pkg.RadialSlice;
    return h('div', {style: {width: '480px', height: '400px'}}, h(C, {
      data, valueKey: 'revenue', labelKey: 'region', height: 400,
    }, {default: () => h(Slice, {colors})}));
  },
  lab__SankeyChart: (C, copied, pkg, h) => {
    const Node = copied.SankeyNode ?? pkg.SankeyNode;
    return h('div', {style: {width: '480px', height: '320px'}}, h(C, {
      nodes: [
        {id: 'a', label: 'A', value: 10},
        {id: 'b', label: 'B', value: 10},
        {id: 'c', label: 'C', value: 10},
      ],
      links: [
        {source: 'a', target: 'b', value: 5},
        {source: 'b', target: 'c', value: 5},
      ],
    }, {default: () => h(Node)}));
  },
  lab__ThreeDBar: (C, copied, pkg, h) => {
    const chart = copied.ThreeDChart ?? pkg.ThreeDChart;
    const mark = C;
    return h('div', {style: {width: '600px', height: '400px'}}, h(chart, {
      data: [{x: 0, y: 1, z: 0}, {x: 2, y: 2, z: 2}, {x: 1, y: 3, z: 1}],
      xKey: 'x',
      yKey: 'y',
      zKey: 'z',
    }, {default: () => h(mark, {color: '#00aa00'})}));
  },
  lab__ThreeDScatter: (C, copied, pkg, h) => {
    const chart = copied.ThreeDChart ?? pkg.ThreeDChart;
    const mark = C;
    return h('div', {style: {width: '600px', height: '400px'}}, h(chart, {
      data: [{x: 0, y: 1, z: 0}, {x: 2, y: 2, z: 2}, {x: 1, y: 3, z: 1}],
      xKey: 'x',
      yKey: 'y',
      zKey: 'z',
    }, {default: () => h(mark, {color: '#00aa00'})}));
  },
  lab__ThreeDScatterGL: (C, copied, pkg, h) => {
    const chart = copied.ThreeDChart ?? pkg.ThreeDChart;
    const mark = C;
    return h('div', {style: {width: '600px', height: '400px'}}, h(chart, {
      data: [{x: 0, y: 1, z: 0}, {x: 2, y: 2, z: 2}, {x: 1, y: 3, z: 1}],
      xKey: 'x',
      yKey: 'y',
      zKey: 'z',
    }, {default: () => h(mark, {color: '#00aa00'})}));
  },
  lab__ThreeDSurface: (C, copied, pkg, h) => {
    const chart = copied.ThreeDChart ?? pkg.ThreeDChart;
    const mark = C;
    return h('div', {style: {width: '600px', height: '400px'}}, h(chart, {
      data: [{x: 0, y: 1, z: 0}, {x: 2, y: 2, z: 2}, {x: 1, y: 3, z: 1}],
      xKey: 'x',
      yKey: 'y',
      zKey: 'z',
    }, {default: () => h(mark, {color: '#00aa00'})}));
  },
  lab__ThreeDChart: (C, copied, pkg, h) => {
    const chart = C;
    const mark = copied.ThreeDBar ?? pkg.ThreeDBar;
    return h('div', {style: {width: '600px', height: '400px'}}, h(chart, {
      data: [{x: 0, y: 1, z: 0}, {x: 2, y: 2, z: 2}, {x: 1, y: 3, z: 1}],
      xKey: 'x',
      yKey: 'y',
      zKey: 'z',
    }, {default: () => h(mark, {color: '#00aa00'})}));
  },
};
