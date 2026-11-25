// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, watchPostEffect} from 'vue';
import {
  Chart,
  bar,
  line,
  ChartGrid,
  useChartColors,
  type ChartColorsAPI,
} from '@syntrofic/charts';
import {Stack, Text} from '@syntrofic/core';
import {useLocale} from '@syntrofic/core/i18n';
import {useTheme} from '@syntrofic/core/theme';
import {monthlyData} from './chartsStoryData';
import {chartFixture, axes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

const renderAutoPalette = () =>
  h(Chart, {
    data: monthlyData,
    xKey: 'month',
    title: 'Auto palette',
    subtitle:
      "No colors passed — assigned from the theme's categorical palette",
    series: [
      bar('revenue', {group: 'g'}),
      bar('costs', {group: 'g'}),
      line('trend'),
    ],
    legend: true,
    grid: h(ChartGrid, null),
    axes: axes(),
    height: 320,
  });

const REVENUE_WITH_PROJECTION = [
  {month: 'Apr', revenue: 182, projected: false},
  {month: 'May', revenue: 191, projected: false},
  {month: 'Jun', revenue: 204, projected: false},
  {month: 'Jul*', revenue: 212, projected: true},
  {month: 'Aug*', revenue: 219, projected: true},
  {month: 'Sep*', revenue: 227, projected: true},
];

const AccessorColorView = defineComponent({
  setup() {
    const colors = useChartColors();
    return () => {
      const [actualColor] = colors.categorical(1);
      const projectedColor = colors.semantic.neutral;
      return h(Chart, {
        data: REVENUE_WITH_PROJECTION,
        xKey: 'month',
        title: 'Monthly revenue, actual and projected',
        subtitle: 'Thousands · months marked * are projected',
        series: [
          bar('revenue', {
            label: 'Revenue',
            color: (d) => (d.projected ? projectedColor : actualColor),
          }),
        ],
        legend: {
          items: [
            {label: 'Actual', color: actualColor, type: 'bar'},
            {label: 'Projected (*)', color: projectedColor, type: 'bar'},
          ],
        },
        tooltip: true,
        grid: h(ChartGrid, null),
        axes: axes(),
        height: 320,
      });
    };
  },
});

const ACTIVE_USERS_BY_REGION = [
  {
    month: 'Jan',
    northAmerica: 412,
    europe: 356,
    asiaPacific: 248,
    latinAmerica: 118,
    middleEastAfrica: 62,
  },
  {
    month: 'Feb',
    northAmerica: 418,
    europe: 361,
    asiaPacific: 262,
    latinAmerica: 124,
    middleEastAfrica: 66,
  },
  {
    month: 'Mar',
    northAmerica: 425,
    europe: 368,
    asiaPacific: 279,
    latinAmerica: 129,
    middleEastAfrica: 71,
  },
  {
    month: 'Apr',
    northAmerica: 431,
    europe: 372,
    asiaPacific: 297,
    latinAmerica: 137,
    middleEastAfrica: 75,
  },
  {
    month: 'May',
    northAmerica: 440,
    europe: 381,
    asiaPacific: 318,
    latinAmerica: 144,
    middleEastAfrica: 81,
  },
  {
    month: 'Jun',
    northAmerica: 452,
    europe: 390,
    asiaPacific: 341,
    latinAmerica: 152,
    middleEastAfrica: 88,
  },
];

const REGIONS = [
  {key: 'northAmerica', label: 'North America'},
  {key: 'europe', label: 'Europe'},
  {key: 'asiaPacific', label: 'Asia Pacific'},
  {key: 'latinAmerica', label: 'Latin America'},
  {key: 'middleEastAfrica', label: 'Middle East & Africa'},
];

const TICKETS_BY_WEEK = [
  {week: 'W1', under1h: 410, h1to4: 300, h4to8: 170, h8to24: 90, over24h: 35},
  {week: 'W2', under1h: 395, h1to4: 312, h4to8: 182, h8to24: 96, over24h: 41},
  {week: 'W3', under1h: 430, h1to4: 288, h4to8: 160, h8to24: 84, over24h: 30},
  {week: 'W4', under1h: 452, h1to4: 276, h4to8: 151, h8to24: 77, over24h: 26},
  {week: 'W5', under1h: 418, h1to4: 305, h4to8: 174, h8to24: 92, over24h: 38},
  {week: 'W6', under1h: 440, h1to4: 290, h4to8: 158, h8to24: 80, over24h: 29},
];

const RESPONSE_TIME_BUCKETS = [
  {key: 'under1h', label: 'Under 1 h'},
  {key: 'h1to4', label: '1–4 h'},
  {key: 'h4to8', label: '4–8 h'},
  {key: 'h8to24', label: '8–24 h'},
  {key: 'over24h', label: 'Over 24 h'},
];

const MRR_MOVEMENTS = [
  {month: 'Jan', new: 42, expansion: 18, contraction: -9, churn: -14},
  {month: 'Feb', new: 38, expansion: 21, contraction: -11, churn: -17},
  {month: 'Mar', new: 45, expansion: 19, contraction: -8, churn: -12},
  {month: 'Apr', new: 51, expansion: 24, contraction: -12, churn: -19},
  {month: 'May', new: 47, expansion: 26, contraction: -10, churn: -15},
  {month: 'Jun', new: 55, expansion: 23, contraction: -9, churn: -13},
];

const COMFORT_BY_WING = [
  {
    wing: 'North',
    muchTooCold: 18,
    tooCold: 26,
    aboutRight: 38,
    tooWarm: 12,
    muchTooWarm: 6,
  },
  {
    wing: 'South',
    muchTooCold: 4,
    tooCold: 9,
    aboutRight: 37,
    tooWarm: 31,
    muchTooWarm: 19,
  },
  {
    wing: 'East',
    muchTooCold: 8,
    tooCold: 17,
    aboutRight: 49,
    tooWarm: 18,
    muchTooWarm: 8,
  },
  {
    wing: 'West',
    muchTooCold: 6,
    tooCold: 12,
    aboutRight: 40,
    tooWarm: 27,
    muchTooWarm: 15,
  },
  {
    wing: 'Annex',
    muchTooCold: 22,
    tooCold: 30,
    aboutRight: 33,
    tooWarm: 10,
    muchTooWarm: 5,
  },
];

const COMFORT_ANSWERS = [
  {key: 'muchTooCold', label: 'Much too cold'},
  {key: 'tooCold', label: 'Too cold'},
  {key: 'aboutRight', label: 'About right'},
  {key: 'tooWarm', label: 'Too warm'},
  {key: 'muchTooWarm', label: 'Much too warm'},
];

const AGREEMENT_BY_TEAM = [
  {
    team: 'Eng',
    stronglyDisagree: 4,
    disagree: 9,
    neutral: 17,
    agree: 41,
    stronglyAgree: 29,
  },
  {
    team: 'Ops',
    stronglyDisagree: 8,
    disagree: 15,
    neutral: 22,
    agree: 35,
    stronglyAgree: 20,
  },
  {
    team: 'Sales',
    stronglyDisagree: 15,
    disagree: 24,
    neutral: 26,
    agree: 25,
    stronglyAgree: 10,
  },
  {
    team: 'Legal',
    stronglyDisagree: 12,
    disagree: 21,
    neutral: 30,
    agree: 27,
    stronglyAgree: 10,
  },
  {
    team: 'HR',
    stronglyDisagree: 6,
    disagree: 14,
    neutral: 28,
    agree: 34,
    stronglyAgree: 18,
  },
];

const AGREEMENT_ANSWERS = [
  {key: 'stronglyDisagree', label: 'Strongly disagree'},
  {key: 'disagree', label: 'Disagree'},
  {key: 'neutral', label: 'Neutral'},
  {key: 'agree', label: 'Agree'},
  {key: 'stronglyAgree', label: 'Strongly agree'},
];

const HEALTH_CHECKS_BY_DAY = [
  {day: 'Mon', passing: 182, warning: 10, failing: 3, notRun: 5},
  {day: 'Tue', passing: 176, warning: 14, failing: 6, notRun: 4},
  {day: 'Wed', passing: 188, warning: 8, failing: 2, notRun: 2},
  {day: 'Thu', passing: 160, warning: 22, failing: 12, notRun: 6},
  {day: 'Fri', passing: 179, warning: 12, failing: 5, notRun: 4},
  {day: 'Sat', passing: 90, warning: 4, failing: 1, notRun: 105},
  {day: 'Sun', passing: 92, warning: 3, failing: 1, notRun: 104},
];

const REQUESTS_BY_HOUR = [
  220, 180, 150, 130, 140, 190, 320, 540, 780, 910, 960, 990, 1010, 980, 950,
  920, 880, 820, 700, 560, 450, 380, 310, 260,
];

const CategoricalView = defineComponent({
  setup() {
    const colors = useChartColors();
    return () => {
      const palette = colors.categorical(REGIONS.length);
      return h(Chart, {
        data: ACTIVE_USERS_BY_REGION,
        xKey: 'month',
        title: 'Monthly active users by region',
        subtitle:
          'Thousands of users, January to June · colors: categorical(5)',
        series: REGIONS.map(({key, label}, i) =>
          line(key, {label, color: palette[i], dots: true}),
        ),
        legend: true,
        tooltip: true,
        grid: h(ChartGrid, null),
        axes: axes(),
        height: 320,
      });
    };
  },
});

const SequentialView = defineComponent({
  setup() {
    const colors = useChartColors();
    return () => {
      const ramp = colors.sequential.blue(RESPONSE_TIME_BUCKETS.length);
      return h(Chart, {
        data: TICKETS_BY_WEEK,
        xKey: 'week',
        title: 'Support tickets by first-response time',
        subtitle: 'Tickets per week · colors: sequential.blue(5)',
        series: RESPONSE_TIME_BUCKETS.map(({key, label}, i) =>
          bar(key, {label, stack: 'tickets', color: ramp[i]}),
        ),
        legend: true,
        tooltip: true,
        grid: h(ChartGrid, null),
        axes: axes(),
        height: 320,
      });
    };
  },
});

const DivergingPositiveNegativeView = defineComponent({
  setup() {
    const colors = useChartColors();
    return () => {
      const [newColor, expansionColor, contractionColor, churnColor] =
        colors.diverging.positiveNegative(4);
      return h(Chart, {
        data: MRR_MOVEMENTS,
        xKey: 'month',
        title: 'Monthly recurring revenue movements',
        subtitle:
          'Change in MRR, thousands · colors: diverging.positiveNegative(4)',
        series: [
          bar('expansion', {
            label: 'Expansion',
            stack: 'gains',
            color: expansionColor,
          }),
          bar('new', {label: 'New', stack: 'gains', color: newColor}),
          bar('contraction', {
            label: 'Contraction',
            stack: 'losses',
            color: contractionColor,
          }),
          bar('churn', {label: 'Churn', stack: 'losses', color: churnColor}),
        ],
        legend: true,
        tooltip: true,
        grid: h(ChartGrid, null),
        axes: axes(),
        height: 320,
      });
    };
  },
});

const DivergingColdHotView = defineComponent({
  setup() {
    const colors = useChartColors();
    return () => {
      const scale = colors.diverging.coldHot(COMFORT_ANSWERS.length);
      return h(Chart, {
        data: COMFORT_BY_WING,
        xKey: 'wing',
        title: 'Office temperature survey by building wing',
        subtitle: '% of responses · colors: diverging.coldHot(5)',
        series: COMFORT_ANSWERS.map(({key, label}, i) =>
          bar(key, {label, stack: 'answers', color: scale[i]}),
        ),
        legend: true,
        tooltip: true,
        grid: h(ChartGrid, null),
        axes: axes(),
        height: 320,
      });
    };
  },
});

const DivergingCustomView = defineComponent({
  setup() {
    const colors = useChartColors();
    return () => {
      const scale = colors.diverging.custom(
        'purple',
        'teal',
        AGREEMENT_ANSWERS.length,
        colors.semantic.neutral,
      );
      return h(Chart, {
        data: AGREEMENT_BY_TEAM,
        xKey: 'team',
        title: '“The release notes are clear”',
        subtitle:
          "% of responses by team · colors: diverging.custom('purple', 'teal', 5, semantic.neutral)",
        series: AGREEMENT_ANSWERS.map(({key, label}, i) =>
          bar(key, {label, stack: 'answers', color: scale[i]}),
        ),
        legend: true,
        tooltip: true,
        grid: h(ChartGrid, null),
        axes: axes(),
        height: 320,
      });
    };
  },
});

const SemanticView = defineComponent({
  setup() {
    const colors = useChartColors();
    return () => {
      const {semantic} = colors;
      return h(Chart, {
        data: HEALTH_CHECKS_BY_DAY,
        xKey: 'day',
        title: 'Health checks by outcome',
        subtitle: 'Checks per day, last week · colors: semantic',
        series: [
          bar('passing', {
            label: 'Passing',
            stack: 'outcome',
            color: semantic.positive,
          }),
          bar('warning', {
            label: 'Warning',
            stack: 'outcome',
            color: semantic.warning,
          }),
          bar('failing', {
            label: 'Failing',
            stack: 'outcome',
            color: semantic.negative,
          }),
          bar('notRun', {
            label: 'Not run',
            stack: 'outcome',
            color: semantic.neutral,
          }),
        ],
        legend: {position: 'bottom', alignment: 'center'},
        grid: h(ChartGrid, null),
        axes: axes(),
        height: 320,
      });
    };
  },
});

const PLOT_INSET = {top: 8, end: 8, bottom: 28, start: 44};

const GRID_VALUES = [300, 600, 900, 1200];

const REQUESTS_MAX = 1200;

function drawRequestRate(
  canvas: HTMLCanvasElement,
  colors: ChartColorsAPI,
  font: string,
  locale: string,
) {
  const context = canvas.getContext('2d');
  if (context == null) {
    return;
  }
  const ratio = canvas.ownerDocument.defaultView?.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);

  const plotWidth = width - PLOT_INSET.start - PLOT_INSET.end;
  const plotHeight = height - PLOT_INSET.top - PLOT_INSET.bottom;
  const baseline = PLOT_INSET.top + plotHeight;
  const xAt = (hour: number) =>
    Math.round(PLOT_INSET.start + (plotWidth * hour) / 23);
  const yAt = (value: number) =>
    PLOT_INSET.top + plotHeight * (1 - value / REQUESTS_MAX);

  // Lines are 1px filled rectangles on whole pixels, so they paint the exact
  // color with no anti-aliasing.
  context.fillStyle = colors.structural.grid;
  for (const value of GRID_VALUES) {
    context.fillRect(PLOT_INSET.start, Math.round(yAt(value)), plotWidth, 1);
  }
  context.fillStyle = colors.structural.axis;
  context.fillRect(PLOT_INSET.start, baseline, plotWidth, 1);
  context.font = font;
  context.fillStyle = colors.structural.label;
  context.textAlign = 'right';
  context.textBaseline = 'middle';
  for (const value of [0, ...GRID_VALUES]) {
    context.fillText(
      new Intl.NumberFormat(locale).format(value),
      PLOT_INSET.start - 8,
      Math.round(yAt(value)),
    );
  }
  context.textBaseline = 'top';
  for (const hour of [0, 6, 12, 18]) {
    context.fillStyle = colors.structural.tick;
    context.fillRect(xAt(hour), baseline + 1, 1, 5);
    context.fillStyle = colors.structural.label;
    context.textAlign = hour === 0 ? 'left' : 'center';
    context.fillText(
      `${String(hour).padStart(2, '0')}:00`,
      xAt(hour),
      baseline + 9,
    );
  }

  context.strokeStyle = colors.categorical(1)[0];
  context.lineWidth = 2;
  context.lineJoin = 'round';
  context.beginPath();
  REQUESTS_BY_HOUR.forEach((value, hour) => {
    if (hour === 0) {
      context.moveTo(xAt(hour), yAt(value));
    } else {
      context.lineTo(xAt(hour), yAt(value));
    }
  });
  context.stroke();
}

const RequestRateCanvas = defineComponent({
  setup() {
    const colors = useChartColors();
    const {token} = useTheme();
    const locale = useLocale();
    const canvas = ref<HTMLCanvasElement | null>(null);
    watchPostEffect((cleanup) => {
      const element = canvas.value;
      if (!element) return;
      const font = `${token('--text-supporting-size')} ${token('--font-family-body')}`;
      const language = locale.value;
      const structural = colors.structural;
      const draw = () =>
        drawRequestRate(element, {...colors, structural}, font, language);
      draw();
      const ResizeObserver = element.ownerDocument.defaultView?.ResizeObserver;
      if (!ResizeObserver) return;
      const observer = new ResizeObserver(draw);
      observer.observe(element);
      cleanup(() => observer.disconnect());
    });
    return () =>
      h('canvas', {
        ref: canvas,
        style: {
          display: 'block',
          height: '180px',
          maxWidth: '560px',
          width: '100%',
        },
        role: 'img',
        'aria-label':
          'Requests per hour over one day. The rate is lowest at 03:00, with 130 requests, and highest at 12:00, with 1,010 requests.',
      });
  },
});

const renderStructural = () =>
  h(
    Stack,
    {direction: 'vertical', gap: 2},
    {
      default: () => [
        h(
          Stack,
          {direction: 'vertical', gap: 0},
          {
            default: () => [
              h(
                Text,
                {type: 'body', weight: 'semibold', display: 'block'},
                {default: () => ['Requests per hour']},
              ),
              h(
                Text,
                {type: 'supporting', display: 'block'},
                {
                  default: () => [
                    'Requests, one day · chrome colors: structural',
                  ],
                },
              ),
            ],
          },
        ),
        h(RequestRateCanvas, null),
      ],
    },
  );

const stories: readonly Fixture[] = [
  chartFixture('AutoPalette', renderAutoPalette),
  {name: 'AccessorColor', view: AccessorColorView},
  {name: 'Categorical', view: CategoricalView, title: 'Categorical'},
  {name: 'Sequential', view: SequentialView, title: 'Sequential'},
  {
    name: 'DivergingPositiveNegative',
    view: DivergingPositiveNegativeView,
    title: 'Diverging: positive/negative',
  },
  {
    name: 'DivergingColdHot',
    view: DivergingColdHotView,
    title: 'Diverging: cold/hot',
  },
  {
    name: 'DivergingCustom',
    view: DivergingCustomView,
    title: 'Diverging: custom',
  },
  {name: 'Semantic', view: SemanticView, title: 'Semantic'},
  chartFixture('Structural', renderStructural, 'Structural'),
];
export default stories;
