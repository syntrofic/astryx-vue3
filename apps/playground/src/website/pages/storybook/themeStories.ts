// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  defineComponent,
  h,
  Fragment,
  type PropType,
  type VNodeChild,
} from 'vue';
import {Theme, defineTheme, useTheme} from '@syntrofic/core/theme';
import {Card} from '@syntrofic/core/Card';
import {Stack} from '@syntrofic/core/Stack';
import {Heading} from '@syntrofic/core/Text';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {List, ListItem} from '@syntrofic/core/List';
import type {Fixture} from './storyCatalog';
import {neutralTheme} from './themeStoryPresets';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const CHART_DATA = [
  {label: 'Mon', value: 42},
  {label: 'Tue', value: 78},
  {label: 'Wed', value: 56},
  {label: 'Thu', value: 91},
  {label: 'Fri', value: 64},
  {label: 'Sat', value: 35},
  {label: 'Sun', value: 48},
];

const MULTI_SERIES = [
  {label: 'Q1', series: [120, 90, 70]},
  {label: 'Q2', series: [140, 110, 85]},
  {label: 'Q3', series: [100, 130, 95]},
  {label: 'Q4', series: [160, 105, 120]},
];

const ThemeAwareBarChart = defineComponent({
  props: {
    data: {type: Array as PropType<typeof CHART_DATA>, required: true},
    width: {type: Number, default: 400},
    height: {type: Number, default: 200},
  },
  setup(props) {
    const theme = useTheme();
    return () => {
      const {token} = theme;
      const {data, width, height} = props;

      const maxValue = Math.max(...data.map((d) => d.value));
      const barWidth = (width - 60) / data.length - 8;
      const chartHeight = height - 40;

      return h(
        'svg',
        {width: width, height: height, role: 'img', 'aria-label': 'Bar chart'},
        [
          [0.25, 0.5, 0.75, 1].map((pct) => {
            const y = chartHeight - chartHeight * pct + 20;
            return h('g', {key: pct}, [
              h('line', {
                x1: 50,
                y1: y,
                x2: width - 10,
                y2: y,
                stroke: token('--color-border'),
                'stroke-dasharray': '4 4',
              }),
              h(
                'text',
                {
                  x: 45,
                  y: y + 4,
                  'text-anchor': 'end',
                  'font-size': 10,
                  fill: token('--color-text-secondary'),
                },
                [Math.round(maxValue * pct)],
              ),
            ]);
          }),
          data.map((d, i) => {
            const barHeight = (d.value / maxValue) * chartHeight;
            const x = 55 + i * (barWidth + 8);
            const y = chartHeight - barHeight + 20;

            return h('g', {key: d.label}, [
              h('rect', {
                x: x,
                y: y,
                width: barWidth,
                height: barHeight,
                rx: 3,
                fill: token('--color-accent'),
              }),
              h(
                'text',
                {
                  x: x + barWidth / 2,
                  y: height - 5,
                  'text-anchor': 'middle',
                  'font-size': 11,
                  fill: token('--color-text-secondary'),
                },
                [d.label],
              ),
            ]);
          }),
        ],
      );
    };
  },
});

const ThemeAwareGroupedChart = defineComponent({
  props: {
    data: {type: Array as PropType<typeof MULTI_SERIES>, required: true},
    width: {type: Number, default: 480},
    height: {type: Number, default: 220},
  },
  setup(props) {
    const theme = useTheme();
    return () => {
      const {token} = theme;
      const {data, width, height} = props;

      const seriesColors = [
        token('--color-accent'),
        token('--color-success'),
        token('--color-warning'),
      ];
      const seriesLabels = ['Revenue', 'Users', 'Sessions'];

      const maxValue = Math.max(...data.flatMap((d) => d.series));
      const groupWidth = (width - 80) / data.length;
      const barWidth = (groupWidth - 16) / 3;
      const chartHeight = height - 50;

      return h('div', null, [
        h(
          'svg',
          {
            width: width,
            height: height,
            role: 'img',
            'aria-label': 'Grouped bar chart',
          },
          [
            [0.25, 0.5, 0.75, 1].map((pct) => {
              const y = chartHeight - chartHeight * pct + 20;
              return h('line', {
                key: pct,
                x1: 55,
                y1: y,
                x2: width - 10,
                y2: y,
                stroke: token('--color-border'),
                'stroke-dasharray': '4 4',
              });
            }),
            data.map((group, gi) => {
              const groupX = 60 + gi * groupWidth;
              return h('g', {key: group.label}, [
                group.series.map((value, si) => {
                  const barHeight = (value / maxValue) * chartHeight;
                  const x = groupX + si * (barWidth + 2);
                  const y = chartHeight - barHeight + 20;
                  return h('rect', {
                    key: si,
                    x: x,
                    y: y,
                    width: barWidth,
                    height: barHeight,
                    rx: 2,
                    fill: seriesColors[si],
                    opacity: 0.85,
                  });
                }),
                h(
                  'text',
                  {
                    x: groupX + (groupWidth - 16) / 2,
                    y: height - 26,
                    'text-anchor': 'middle',
                    'font-size': 11,
                    fill: token('--color-text-secondary'),
                  },
                  [group.label],
                ),
              ]);
            }),
          ],
        ),
        h('div', {style: {display: 'flex', gap: '16px', paddingLeft: '55px'}}, [
          seriesLabels.map((label, i) =>
            h(
              'div',
              {
                key: label,
                style: {display: 'flex', alignItems: 'center', gap: '6px'},
              },
              [
                h('div', {
                  style: {
                    width: '10px',
                    height: '10px',
                    borderRadius: '2px',
                    backgroundColor: seriesColors[i],
                    opacity: 0.85,
                  },
                }),
                h(
                  'span',
                  {
                    style: {
                      fontSize: '11px',
                      color: token('--color-text-secondary'),
                    },
                  },
                  [label],
                ),
              ],
            ),
          ),
        ]),
      ]);
    };
  },
});

const TokenInspector = defineComponent({
  setup() {
    const theme = useTheme();
    return () => {
      const {token, mode, name} = theme;

      const inspectedTokens = [
        '--color-accent',
        '--color-success',
        '--color-warning',
        '--color-error',
        '--color-text-primary',
        '--color-text-secondary',
        '--color-background-surface',
        '--color-border',
        '--spacing-4',
        '--radius-element',
      ];

      return h(Card, null, {
        default: () => [
          h(
            Stack,
            {direction: 'vertical', gap: 2},
            {
              default: () => [
                h(
                  Stack,
                  {direction: 'horizontal', gap: 2, vAlign: 'center'},
                  {
                    default: () => [
                      h(
                        Heading,
                        {level: 4},
                        {default: () => ['Token Inspector']},
                      ),
                      h(Badge, {label: name}),
                      h(Badge, {
                        variant: mode === 'dark' ? 'neutral' : 'info',
                        label: mode,
                      }),
                    ],
                  },
                ),
                h(
                  'div',
                  {
                    style: {
                      display: 'grid',
                      gridTemplateColumns: '1fr auto',
                      gap: '4px 16px',
                      fontFamily: 'monospace',
                      fontSize: '12px',
                    },
                  },
                  [
                    inspectedTokens.map((tokenName) =>
                      h(
                        Fragment,
                        {key: tokenName},
                        {
                          default: () => [
                            h(
                              'span',
                              {style: {color: token('--color-text-secondary')}},
                              [tokenName],
                            ),
                            h(
                              'span',
                              {
                                style: {
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                },
                              },
                              [
                                tokenName.startsWith('--color-') &&
                                  h('span', {
                                    style: {
                                      display: 'inline-block',
                                      width: '14px',
                                      height: '14px',
                                      borderRadius: '3px',
                                      backgroundColor: token(tokenName),
                                      border: `1px solid ${token('--color-border-emphasized')}`,
                                    },
                                  }),
                                h('code', null, [token(tokenName)]),
                              ],
                            ),
                          ],
                        },
                      ),
                    ),
                  ],
                ),
              ],
            },
          ),
        ],
      });
    };
  },
});

const oceanTheme = defineTheme({
  name: 'ocean',
  tokens: {
    '--color-accent': ['#0077B6', '#48CAE4'],
    '--color-success': ['#2D6A4F', '#52B788'],
    '--color-warning': ['#E76F51', '#F4A261'],
    '--color-background-surface': ['#F0F8FF', '#0A1628'],
    '--color-text-primary': ['#023E8A', '#CAF0F8'],
    '--color-text-secondary': ['#4A7FB5', '#89C2D9'],
    '--color-border': ['#ADE8F433', '#02394A66'],
  },
  typography: {scale: {base: 14, ratio: 1.2}},
});

const renderBarChart = () =>
  h(
    Theme,
    {theme: neutralTheme, mode: 'light'},
    {
      default: () => [
        h(
          Stack,
          {direction: 'vertical', gap: 4},
          {
            default: () => [
              h(Heading, {level: 3}, {default: () => ['Weekly Activity']}),
              h(Card, null, {
                default: () => [h(ThemeAwareBarChart, {data: CHART_DATA})],
              }),
            ],
          },
        ),
      ],
    },
  );

const renderBarChartDark = () =>
  h(
    Theme,
    {theme: neutralTheme, mode: 'dark'},
    {
      default: () => [
        h(
          Stack,
          {direction: 'vertical', gap: 4},
          {
            default: () => [
              h(Heading, {level: 3}, {default: () => ['Weekly Activity']}),
              h(Card, null, {
                default: () => [h(ThemeAwareBarChart, {data: CHART_DATA})],
              }),
            ],
          },
        ),
      ],
    },
  );

const renderGroupedChart = () =>
  h(
    Theme,
    {theme: neutralTheme, mode: 'light'},
    {
      default: () => [
        h(
          Stack,
          {direction: 'vertical', gap: 4},
          {
            default: () => [
              h(Heading, {level: 3}, {default: () => ['Quarterly Metrics']}),
              h(Card, null, {
                default: () => [
                  h(ThemeAwareGroupedChart, {data: MULTI_SERIES}),
                ],
              }),
            ],
          },
        ),
      ],
    },
  );

const renderThemeComparison = () =>
  h(
    'div',
    {style: {display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px'}},
    [
      h(
        Theme,
        {theme: neutralTheme, mode: 'light'},
        {
          default: () => [
            h(
              Stack,
              {direction: 'vertical', gap: 2},
              {
                default: () => [
                  h(Heading, {level: 4}, {default: () => ['Default Theme']}),
                  h(Card, null, {
                    default: () => [
                      h(ThemeAwareGroupedChart, {
                        data: MULTI_SERIES,
                        width: 360,
                      }),
                    ],
                  }),
                ],
              },
            ),
          ],
        },
      ),
      h(
        Theme,
        {theme: oceanTheme, mode: 'light'},
        {
          default: () => [
            h(
              Stack,
              {direction: 'vertical', gap: 2},
              {
                default: () => [
                  h(Heading, {level: 4}, {default: () => ['Ocean Theme']}),
                  h(Card, null, {
                    default: () => [
                      h(ThemeAwareGroupedChart, {
                        data: MULTI_SERIES,
                        width: 360,
                      }),
                    ],
                  }),
                ],
              },
            ),
          ],
        },
      ),
    ],
  );

const renderTokenInspectorStory = () =>
  h(
    'div',
    {style: {display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px'}},
    [
      h(
        Theme,
        {theme: neutralTheme, mode: 'light'},
        {default: () => [h(TokenInspector, null)]},
      ),
      h(
        Theme,
        {theme: oceanTheme, mode: 'dark'},
        {default: () => [h(TokenInspector, null)]},
      ),
    ],
  );

const pressTheme = defineTheme({
  name: 'themed-press',
  components: {
    button: {
      base: {':active': {backgroundColor: '#7c3aed', color: '#ffffff'}},
    },
    item: {
      base: {':active': {backgroundColor: '#ede9fe'}},
    },
  },
});

const PRESS_ROWS = Array.from({length: 30}, (_, index) => `Row ${index + 1}`);

const renderThemedPress = () =>
  h(
    Theme,
    {theme: pressTheme, mode: 'light'},
    {
      default: () => [
        h(
          Stack,
          {direction: 'vertical', gap: 3},
          {
            default: () => [
              h(Button, {
                label: 'Themed button',
                variant: 'secondary',
                onClick: () => {},
              }),
              h('div', {style: {height: '320px', overflowY: 'auto'}}, [
                h(
                  List,
                  {'aria-label': 'Themed rows'},
                  {
                    default: () => [
                      PRESS_ROWS.map((row) =>
                        h(ListItem, {key: row, label: row, onClick: () => {}}),
                      ),
                    ],
                  },
                ),
              ]),
            ],
          },
        ),
      ],
    },
  );

const stories: readonly Fixture[] = [
  {name: 'BarChart', view: storyView(renderBarChart)},
  {name: 'BarChartDark', view: storyView(renderBarChartDark)},
  {name: 'GroupedChart', view: storyView(renderGroupedChart)},
  {name: 'ThemeComparison', view: storyView(renderThemeComparison)},
  {
    name: 'TokenInspectorStory',
    title: 'Token Inspector',
    view: storyView(renderTokenInspectorStory),
  },
  {
    name: 'ThemedPress',
    title: 'Themed press',
    view: storyView(renderThemedPress),
  },
];
export default stories;
