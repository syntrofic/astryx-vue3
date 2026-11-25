// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {MediaTheme, Theme, defineTheme} from '@syntrofic/core/theme';
import {Button} from '@syntrofic/core/Button';
import {Link} from '@syntrofic/core/Link';
import {Text} from '@syntrofic/core/Text';
import {Badge} from '@syntrofic/core/Badge';
import {Icon} from '@syntrofic/core/Icon';
import {Stack} from '@syntrofic/core/Stack';
import {Card} from '@syntrofic/core/Card';
import {useImageMode} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {neutralTheme, y2kTheme} from './themeStoryPresets';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

function OnDarkDemo() {
  return h(
    'div',
    {
      style: {
        backgroundColor:
          'var(--color-surface-inverted, light-dark(#0A1317, #FFFFFF))',
        borderRadius: 'var(--radius-container)',
        padding: '16px',
      },
    },
    [
      h(
        MediaTheme,
        {mode: 'dark'},
        {
          default: () => [
            h(
              Stack,
              {gap: 3},
              {
                default: () => [
                  h(Text, null, {
                    default: () => [
                      'Content on a dark surface: text, icons, and interactive elements automatically adapt.',
                    ],
                  }),
                  h(
                    Stack,
                    {
                      direction: 'horizontal',
                      gap: 2,
                      vAlign: 'center',
                      wrap: 'wrap',
                    },
                    {
                      default: () => [
                        h(Button, {label: 'Primary'}),
                        h(Button, {label: 'Secondary', variant: 'secondary'}),
                        h(Button, {label: 'Ghost', variant: 'ghost'}),
                        h(
                          Link,
                          {href: '#', hasUnderline: true},
                          {default: () => ['A link']},
                        ),
                      ],
                    },
                  ),
                  h(
                    Stack,
                    {
                      direction: 'horizontal',
                      gap: 2,
                      vAlign: 'center',
                      wrap: 'wrap',
                    },
                    {
                      default: () => [
                        h(Badge, {label: 'Badge'}),
                        h(Icon, {icon: 'info', size: 'md'}),
                        h(Icon, {icon: 'success', size: 'md'}),
                      ],
                    },
                  ),
                ],
              },
            ),
          ],
        },
      ),
    ],
  );
}

const renderOnDark = () => h(OnDarkDemo, null);

function OnLightDemo() {
  return h(
    Theme,
    {theme: neutralTheme, mode: 'dark'},
    {
      default: () => [
        h(
          'div',
          {
            style: {
              padding: '16px',
              backgroundColor: 'var(--color-background-surface)',
            },
          },
          [
            h(Text, null, {default: () => ['Dark mode page background']}),
            h(
              'div',
              {
                style: {
                  backgroundColor:
                    'var(--color-surface-inverted, light-dark(#0A1317, #FFFFFF))',
                  borderRadius: 'var(--radius-container)',
                  padding: '16px',
                  marginTop: '12px',
                },
              },
              [
                h(
                  MediaTheme,
                  {mode: 'light'},
                  {
                    default: () => [
                      h(
                        Stack,
                        {gap: 3},
                        {
                          default: () => [
                            h(Text, null, {
                              default: () => [
                                'Content on a light surface in dark mode: text and icons become dark.',
                              ],
                            }),
                            h(
                              Stack,
                              {
                                direction: 'horizontal',
                                gap: 2,
                                vAlign: 'center',
                                wrap: 'wrap',
                              },
                              {
                                default: () => [
                                  h(Button, {label: 'Primary'}),
                                  h(Button, {
                                    label: 'Secondary',
                                    variant: 'secondary',
                                  }),
                                  h(Button, {label: 'Ghost', variant: 'ghost'}),
                                  h(
                                    Link,
                                    {href: '#', hasUnderline: true},
                                    {default: () => ['A link']},
                                  ),
                                ],
                              },
                            ),
                          ],
                        },
                      ),
                    ],
                  },
                ),
              ],
            ),
          ],
        ),
      ],
    },
  );
}

const renderOnLight = () => h(OnLightDemo, null);

function ToastDemo() {
  return h(
    Stack,
    {gap: 3},
    {
      default: () => [
        h(
          'div',
          {
            style: {
              backgroundColor:
                'var(--color-surface-inverted, light-dark(#0A1317, #FFFFFF))',
              borderRadius: 'var(--radius-container)',
              padding: '12px 16px',
              boxShadow: 'var(--shadow-med)',
              maxWidth: '400px',
              width: '100%',
            },
          },
          [
            h(
              MediaTheme,
              {mode: 'dark'},
              {
                default: () => [
                  h(
                    Stack,
                    {
                      direction: 'horizontal',
                      gap: 3,
                      vAlign: 'center',
                      wrap: 'wrap',
                    },
                    {
                      default: () => [
                        h(
                          Text,
                          {style: {flex: 1}},
                          {default: () => ['Changes saved successfully.']},
                        ),
                        h(Button, {
                          label: 'Undo',
                          variant: 'secondary',
                          size: 'sm',
                        }),
                        h(Button, {
                          label: 'Dismiss',
                          variant: 'ghost',
                          size: 'sm',
                          icon: h(Icon, {icon: 'close', size: 'sm'}),
                          isIconOnly: true,
                        }),
                      ],
                    },
                  ),
                ],
              },
            ),
          ],
        ),
        h(
          'div',
          {
            style: {
              backgroundColor:
                'var(--color-error-inverted, light-dark(#AA071E, #E3193B))',
              borderRadius: 'var(--radius-container)',
              padding: '12px 16px',
              boxShadow: 'var(--shadow-med)',
              maxWidth: '400px',
              width: '100%',
            },
          },
          [
            h(
              MediaTheme,
              {mode: 'dark'},
              {
                default: () => [
                  h(
                    Stack,
                    {
                      direction: 'horizontal',
                      gap: 3,
                      vAlign: 'center',
                      wrap: 'wrap',
                    },
                    {
                      default: () => [
                        h(
                          Text,
                          {style: {flex: 1}},
                          {
                            default: () => [
                              'Failed to save. Check your connection.',
                            ],
                          },
                        ),
                        h(Button, {
                          label: 'Dismiss',
                          variant: 'ghost',
                          size: 'sm',
                          icon: h(Icon, {icon: 'close', size: 'sm'}),
                          isIconOnly: true,
                        }),
                      ],
                    },
                  ),
                ],
              },
            ),
          ],
        ),
      ],
    },
  );
}

const renderToastExample = () => h(ToastDemo, null);

function ComponentOverrideBoundaryDemo() {
  return h(
    Theme,
    {theme: y2kTheme},
    {
      default: () => [
        h(
          Stack,
          {gap: 4},
          {
            default: () => [
              h(
                Text,
                {weight: 'semibold'},
                {
                  default: () => [
                    'Y2K theme, notice the component overrides: square buttons with visible borders, bordered button variants, pill-shaped badges.',
                  ],
                },
              ),
              h(Card, null, {
                default: () => [
                  h(
                    Stack,
                    {gap: 2, style: {padding: '16px'}},
                    {
                      default: () => [
                        h(
                          Text,
                          {type: 'supporting', weight: 'semibold'},
                          {
                            default: () => [
                              'Normal surface (themed overrides)',
                            ],
                          },
                        ),
                        h(
                          Stack,
                          {
                            direction: 'horizontal',
                            gap: 2,
                            vAlign: 'center',
                            wrap: 'wrap',
                          },
                          {
                            default: () => [
                              h(Button, {label: 'Primary'}),
                              h(Button, {
                                label: 'Secondary',
                                variant: 'secondary',
                              }),
                              h(Button, {label: 'Ghost', variant: 'ghost'}),
                              h(Badge, {label: 'Badge'}),
                            ],
                          },
                        ),
                      ],
                    },
                  ),
                ],
              }),
              h(
                'div',
                {
                  style: {
                    backgroundColor:
                      'var(--color-surface-inverted, light-dark(#0A1317, #FFFFFF))',
                    borderRadius: 'var(--radius-element)',
                    padding: '16px',
                  },
                },
                [
                  h(
                    MediaTheme,
                    {mode: 'dark'},
                    {
                      default: () => [
                        h(
                          Stack,
                          {gap: 2},
                          {
                            default: () => [
                              h(
                                Text,
                                {type: 'supporting', weight: 'semibold'},
                                {
                                  default: () => [
                                    'Dark surface (same overrides, inverted tokens)',
                                  ],
                                },
                              ),
                              h(
                                Stack,
                                {
                                  direction: 'horizontal',
                                  gap: 2,
                                  vAlign: 'center',
                                  wrap: 'wrap',
                                },
                                {
                                  default: () => [
                                    h(Button, {label: 'Primary'}),
                                    h(Button, {
                                      label: 'Secondary',
                                      variant: 'secondary',
                                    }),
                                    h(Button, {
                                      label: 'Ghost',
                                      variant: 'ghost',
                                    }),
                                    h(Badge, {label: 'Badge'}),
                                  ],
                                },
                              ),
                            ],
                          },
                        ),
                      ],
                    },
                  ),
                ],
              ),
            ],
          },
        ),
      ],
    },
  );
}

const renderComponentOverrideBoundary = () =>
  h(ComponentOverrideBoundaryDemo, null);

function ThemedDemo() {
  return h(
    Stack,
    {gap: 4},
    {
      default: () => [
        [
          {theme: neutralTheme, label: 'Neutral Theme'},
          {theme: y2kTheme, label: 'Y2K Theme'},
        ].map(({theme, label}) =>
          h(
            Theme,
            {key: label, theme: theme},
            {
              default: () => [
                h(
                  Stack,
                  {gap: 2},
                  {
                    default: () => [
                      h(Text, {weight: 'semibold'}, {default: () => [label]}),
                      h(
                        Stack,
                        {direction: 'horizontal', gap: 3},
                        {
                          default: () => [
                            h(
                              'div',
                              {
                                style: {
                                  backgroundColor:
                                    'var(--color-background-card)',
                                  border: '1px solid var(--color-border)',
                                  borderRadius: 'var(--radius-container)',
                                  padding: '16px',
                                  flex: 1,
                                },
                              },
                              [
                                h(
                                  Stack,
                                  {gap: 2},
                                  {
                                    default: () => [
                                      h(
                                        Text,
                                        {type: 'supporting'},
                                        {default: () => ['Normal surface']},
                                      ),
                                      h(Button, {
                                        label: 'Button',
                                        variant: 'secondary',
                                      }),
                                      h(Button, {
                                        label: 'Ghost',
                                        variant: 'ghost',
                                      }),
                                      h(
                                        Link,
                                        {href: '#'},
                                        {default: () => ['Link']},
                                      ),
                                    ],
                                  },
                                ),
                              ],
                            ),
                            h(
                              'div',
                              {
                                style: {
                                  backgroundColor:
                                    'var(--color-surface-inverted, light-dark(#0A1317, #FFFFFF))',
                                  borderRadius: 'var(--radius-container)',
                                  padding: '16px',
                                  flex: 1,
                                },
                              },
                              [
                                h(
                                  MediaTheme,
                                  {mode: 'dark'},
                                  {
                                    default: () => [
                                      h(
                                        Stack,
                                        {gap: 2},
                                        {
                                          default: () => [
                                            h(
                                              Text,
                                              {type: 'supporting'},
                                              {default: () => ['Dark surface']},
                                            ),
                                            h(Button, {
                                              label: 'Button',
                                              variant: 'secondary',
                                            }),
                                            h(Button, {
                                              label: 'Ghost',
                                              variant: 'ghost',
                                            }),
                                            h(
                                              Link,
                                              {href: '#'},
                                              {default: () => ['Link']},
                                            ),
                                          ],
                                        },
                                      ),
                                    ],
                                  },
                                ),
                              ],
                            ),
                          ],
                        },
                      ),
                    ],
                  },
                ),
              ],
            },
          ),
        ),
      ],
    },
  );
}

const renderAcrossThemes = () => h(ThemedDemo, null);

const customTheme = defineTheme({
  name: 'custom-media',
  tokens: {
    '--color-accent': ['#7C3AED', '#A78BFA'],
  },
  onDark: {
    tokens: {
      // Custom: use a tinted accent color on dark surfaces instead of white
      '--color-accent': '#C4B5FD',
      '--color-text-accent': '#C4B5FD',
    },
  },
});

function CustomOverridesDemo() {
  return h(
    Theme,
    {theme: customTheme},
    {
      default: () => [
        h(
          Stack,
          {gap: 3},
          {
            default: () => [
              h(Text, null, {
                default: () => [
                  'This theme has a custom ',
                  h('code', null, ['onDark']),
                  ' config; the accent color on dark surfaces is a lighter purple instead of plain white.',
                ],
              }),
              h(
                'div',
                {
                  style: {
                    backgroundColor:
                      'var(--color-surface-inverted, light-dark(#0A1317, #FFFFFF))',
                    borderRadius: 'var(--radius-container)',
                    padding: '16px',
                  },
                },
                [
                  h(
                    MediaTheme,
                    {mode: 'dark'},
                    {
                      default: () => [
                        h(
                          Stack,
                          {
                            direction: 'horizontal',
                            gap: 2,
                            vAlign: 'center',
                            wrap: 'wrap',
                          },
                          {
                            default: () => [
                              h(Button, {label: 'Accent button'}),
                              h(Button, {
                                label: 'Secondary',
                                variant: 'secondary',
                              }),
                              h(
                                Link,
                                {href: '#', hasUnderline: true},
                                {default: () => ['Accent link']},
                              ),
                            ],
                          },
                        ),
                      ],
                    },
                  ),
                ],
              ),
            ],
          },
        ),
      ],
    },
  );
}

const renderCustomOverrides = () => h(CustomOverridesDemo, null);

const DEMO_IMAGES = [
  {
    label: 'Dark photo (night city)',
    url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=600&h=400&fit=crop',
  },
  {
    label: 'Light photo (beach)',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&h=400&fit=crop',
  },
  {
    label: 'Mixed (sunset)',
    url: 'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?w=600&h=400&fit=crop',
  },
  {
    label: 'Dark (forest)',
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=600&h=400&fit=crop',
  },
  {
    label: 'Light (snow)',
    url: 'https://images.unsplash.com/photo-1491002052546-bf38f186af56?w=600&h=400&fit=crop',
  },
];

const ImageCard = defineComponent({
  props: {
    url: {type: String, required: true},
    label: {type: String, required: true},
  },
  setup(props) {
    const surface = useImageMode(() => props.url);
    return () => {
      const {url, label} = props;
      return h(
        'div',
        {
          style: {
            position: 'relative',
            borderRadius: 'var(--radius-container, 12px)',
            overflow: 'hidden',
            maxWidth: '300px',
            width: '100%',
            height: '200px',
          },
        },
        [
          h('img', {
            src: url,
            alt: label,
            style: {
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            },
          }),
          h(
            'div',
            {
              style: {
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                padding: '12px 16px',
                background:
                  surface.value === 'light'
                    ? 'linear-gradient(transparent, rgba(255,255,255,0.8))'
                    : 'linear-gradient(transparent, rgba(0,0,0,0.7))',
              },
            },
            [
              h(
                MediaTheme,
                {mode: surface.value ?? 'dark'},
                {
                  default: () => [
                    h(
                      Stack,
                      {gap: 1},
                      {
                        default: () => [
                          h(
                            Text,
                            {weight: 'semibold'},
                            {default: () => [label]},
                          ),
                          h(
                            Text,
                            {type: 'supporting'},
                            {
                              default: () => [
                                'Detected: ',
                                h('strong', null, [
                                  surface.value ?? 'loading...',
                                ]),
                              ],
                            },
                          ),
                        ],
                      },
                    ),
                  ],
                },
              ),
            ],
          ),
        ],
      );
    };
  },
});

function AutoDetectDemo() {
  return h(
    Stack,
    {gap: 3},
    {
      default: () => [
        h(Text, null, {
          default: () => [
            'Each card auto-detects whether the image is dark or light using',
            ' ',
            h('code', null, ['useImageMode']),
            ', then applies the correct',
            ' ',
            h('code', null, ['MediaTheme']),
            ' surface. Text color adapts automatically.',
          ],
        }),
        h(
          Stack,
          {direction: 'horizontal', gap: 3, style: {flexWrap: 'wrap'}},
          {
            default: () => [
              DEMO_IMAGES.map((img) => h(ImageCard, {key: img.url, ...img})),
            ],
          },
        ),
      ],
    },
  );
}

const renderAutoDetectFromImage = () => h(AutoDetectDemo, null);

const RegionalDetectDemo = defineComponent({
  setup() {
    const url =
      'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?w=600&h=400&fit=crop';
    // Sample just the bottom strip where text overlays
    const bottomSurface = useImageMode(url, {
      region: {x: 0, y: 0.7, width: 1, height: 0.3},
    });
    const fullSurface = useImageMode(url);

    return () => {
      return h(
        Stack,
        {gap: 3},
        {
          default: () => [
            h(Text, null, {
              default: () => [
                'The sunset image has a light sky and dark horizon. Full-image detection says ',
                h('strong', null, [fullSurface.value ?? '...']),
                ', but sampling just the bottom 30% (where text sits) says',
                ' ',
                h('strong', null, [bottomSurface.value ?? '...']),
                '.',
              ],
            }),
            h(
              'div',
              {
                style: {
                  position: 'relative',
                  borderRadius: 'var(--radius-container, 12px)',
                  overflow: 'hidden',
                  maxWidth: '400px',
                  width: '100%',
                  height: '260px',
                },
              },
              [
                h('img', {
                  src: url,
                  alt: 'Sunset',
                  style: {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                  },
                }),
                h('div', {
                  style: {
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: '30%',
                    border: '2px dashed rgba(255,255,255,0.5)',
                    borderBottom: 'none',
                    pointerEvents: 'none',
                  },
                }),
                h(
                  'div',
                  {
                    style: {
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      padding: '12px 16px',
                    },
                  },
                  [
                    h(
                      MediaTheme,
                      {mode: bottomSurface.value ?? 'dark'},
                      {
                        default: () => [
                          h(
                            Stack,
                            {gap: 1},
                            {
                              default: () => [
                                h(
                                  Text,
                                  {weight: 'semibold'},
                                  {default: () => ['Regional sampling']},
                                ),
                                h(
                                  Text,
                                  {type: 'supporting'},
                                  {
                                    default: () => [
                                      'Bottom 30% → ',
                                      bottomSurface.value ?? 'loading...',
                                    ],
                                  },
                                ),
                              ],
                            },
                          ),
                        ],
                      },
                    ),
                  ],
                ),
              ],
            ),
          ],
        },
      );
    };
  },
});

const renderRegionalDetection = () => h(RegionalDetectDemo, null);

const stories: readonly Fixture[] = [
  {name: 'OnDark', view: storyView(renderOnDark)},
  {name: 'OnLight', view: storyView(renderOnLight)},
  {name: 'ToastExample', view: storyView(renderToastExample)},
  {
    name: 'ComponentOverrideBoundary',
    view: storyView(renderComponentOverrideBoundary),
  },
  {name: 'AcrossThemes', view: storyView(renderAcrossThemes)},
  {name: 'CustomOverrides', view: storyView(renderCustomOverrides)},
  {name: 'AutoDetectFromImage', view: storyView(renderAutoDetectFromImage)},
  {name: 'RegionalDetection', view: storyView(renderRegionalDetection)},
];
export default stories;
