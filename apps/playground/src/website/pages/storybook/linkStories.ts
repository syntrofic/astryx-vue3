// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';
import {link, linkArgs, linkStory as story} from './linkStoryHelpers';

const column = {display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '600px'} as const;
const row = {display: 'flex', gap: '16px', alignItems: 'center'} as const;
const forms = ['anchor', 'button'] as const;
const action = () => {};

const fixtures: readonly Fixture[] = [
  linkArgs('Default', 'Documentation', {href: '/docs'}),
  linkArgs('Secondary', 'Privacy Policy', {href: '/privacy', color: 'secondary'}),
  linkArgs('Primary', 'Learn more', {href: '/learn', color: 'primary'}),
  linkArgs('WithUnderline', 'Always underlined', {href: '/underlined', hasUnderline: true}),
  linkArgs('Disabled', 'Disabled link', {href: '/disabled', isDisabled: true}),
  linkArgs('ExternalLink', 'GitHub', {href: 'https://github.com', isExternalLink: true}),
  linkArgs('WithTooltip', 'Settings', {href: '/settings', tooltip: 'Configure your preferences'}),
  linkArgs('Standalone', 'Standalone Link', {href: '/standalone', isStandalone: true}),
  story('InlineWithText', record => h(Text, {type: 'body'}, {default: () => [
    'Read the ', link('documentation', {href: '/docs'}, record),
    ' for more information about using Astryx components.',
  ]})),
  story('TruncatedInConstrainedLine', record => h('div', {
    style: {display: 'grid', gap: '12px', width: '220px'}, 'data-truncation-host': '',
  }, forms.map(form => h('p', {
    key: form,
    'data-truncation-line': form,
    style: {margin: 0, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis'},
  }, [link('Weekly design review with the product and research teams', {
    href: form === 'anchor' ? '/meetings/weekly' : undefined,
    onClick: form === 'button' ? action : undefined,
    maxLines: 1,
  }, record)])))),
  story('WrappedLines', record => h('div', {
    style: {display: 'grid', gap: '16px', width: '180px'},
  }, ([
    ['start', 'ltr', undefined],
    ['rtl', 'rtl', undefined],
    ['center', 'ltr', 'center'],
  ] as const).flatMap(([alignment, dir, textAlign]) => forms.map(form => {
    const key = `${alignment}-${form}`;
    return h('p', {key, dir, 'data-wrapped-line': key, style: {margin: 0, textAlign}}, [
      link('Send the phone interview invitation now', {
        href: form === 'anchor' ? '/invitations/phone' : undefined,
        onClick: form === 'button' ? action : undefined,
      }, record),
    ]);
  })))),
  story('LongUnbrokenLabel', record => h('div', {style: {width: '200px'}},
    (['anchor', 'button', 'external'] as const).map(form =>
      h('p', {key: form, 'data-long-label': form, style: {margin: '0 0 16px'}}, [
        link('https://www.example.com/groups/1234567890/permalink/98765432101234', {
          href: form === 'button' ? undefined : 'https://example.com/a',
          onClick: form === 'button' ? action : undefined,
          isExternalLink: form === 'external',
        }, record),
      ]),
    ),
  )),
  story('ClampedByAncestorText', record => h('div', {
    style: {display: 'grid', gap: '24px', width: '220px'},
  }, [
    h(Text, {maxLines: 2, 'data-testid': 'ancestor-clamp-text'}, {default: () => [
      link('Quarterly planning review with the product and research teams across every region, plus the follow up retrospective notes and the rollout summary', {href: '/changelog'}, record),
      ' and the closing remarks that follow the link in the same paragraph',
    ]}),
    h(Text, {maxLines: 1, 'data-testid': 'ancestor-clamp-one-line'}, {default: () => [
      link('Roadmap for the next two quarters with every milestone', {href: '/roadmap'}, record),
      ' and the owners',
    ]}),
    h('p', {style: {margin: 0}, 'data-testid': 'composed-host'}, [
      link([h('strong', 'Team'), ' directory and roster listing for the whole org'], {
        href: '/team', 'data-testid': 'composed-link',
      }, record),
    ]),
  ])),
  story('AllVariants', record => h('div', {style: column}, [
    h('div', {style: row}, [
      link('Active (default)', {href: '/active', isStandalone: true}, record),
      link('Primary', {href: '/primary', color: 'primary', isStandalone: true}, record),
      link('Secondary', {href: '/secondary', color: 'secondary', isStandalone: true}, record),
      link('Inherit', {href: '/inherit', color: 'inherit', isStandalone: true}, record),
    ]),
    h('div', {style: row}, [
      link('With underline', {href: '/underlined', hasUnderline: true, isStandalone: true}, record),
      link('External', {href: 'https://example.com', isExternalLink: true, isStandalone: true}, record),
      link('With tooltip', {href: '/tooltip', tooltip: 'Helpful info', isStandalone: true}, record),
    ]),
    h('div', {style: row}, [
      link('Disabled active', {href: '/disabled', isDisabled: true, isStandalone: true}, record),
      link('Disabled secondary', {href: '/disabled', color: 'secondary', isDisabled: true, isStandalone: true}, record),
    ]),
  ])),
  story('ExternalLinks', record => h('div', {style: {...column, gap: '8px'}}, [
    link('GitHub', {href: 'https://github.com', isExternalLink: true, isStandalone: true}, record),
    link('MDN Web Docs', {href: 'https://developer.mozilla.org', isExternalLink: true, isStandalone: true}, record),
    link('React Documentation', {href: 'https://react.dev', isExternalLink: true, hasUnderline: true, isStandalone: true}, record),
  ])),
  story('LinksWithTooltips', record => h('div', {style: row}, [
    link('Settings', {href: '/settings', tooltip: 'Configure your account settings', isStandalone: true}, record),
    link('Profile', {href: '/profile', tooltip: 'View and edit your profile', isStandalone: true}, record),
    link('Help', {href: '/help', tooltip: 'Get help and support', color: 'secondary', isStandalone: true}, record),
  ])),
  linkArgs('ButtonFallback', 'Click me (no href)', {}, 'Clicked!'),
  linkArgs('ButtonFallbackDisabled', 'Disabled action', {isDisabled: true}),
  story('ButtonFallbackVariants', () => h('div', {style: column}, [
    h('div', {style: row}, [
      link('Active (default)', {onClick: action, isStandalone: true}),
      link('Primary', {onClick: action, color: 'primary', isStandalone: true}),
      link('Secondary', {onClick: action, color: 'secondary', isStandalone: true}),
      link('Inherit', {onClick: action, color: 'inherit', isStandalone: true}),
    ]),
    h('div', {style: row}, [
      link('With underline', {onClick: action, hasUnderline: true, isStandalone: true}),
      link('With tooltip', {onClick: action, tooltip: 'Action tooltip', isStandalone: true}),
      link('Disabled', {onClick: action, isDisabled: true, isStandalone: true}),
    ]),
  ])),
  story('ButtonFallbackInline', record => h(Text, {type: 'body'}, {default: () => [
    'You can ', link('undo this action', {onClick: () => record('Undo!')}), ' if you change your mind.',
  ]})),
  story('LinkVsButtonComparison', record => {
    const cell = {...column, gap: '4px', alignItems: 'center'};
    const caption = (label: string) => h(Text, {type: 'body', size: 'sm', color: 'secondary'}, {default: () => label});
    return h('div', {style: {...column, gap: '16px'}}, [
      h(Text, {type: 'large', size: 'sm'}, {default: () => 'Link (with href) vs Button (without href)'}),
      h('div', {style: {...row, gap: '24px'}}, [
        h('div', {style: cell}, [
          link('I navigate', {href: '/destination', isStandalone: true}, record),
          caption('<a href="/destination">'),
        ]),
        h('div', {style: cell}, [
          link('I act', {onClick: () => record('Action!'), isStandalone: true}),
          caption('<button type="button">'),
        ]),
      ]),
      caption('Both look the same, but inspect the DOM to see the semantic difference.'),
    ]);
  }),
  story('PressedState', () => h(Text, {}, {default: () => [
    'Read the ', link('documentation — press and hold', {href: '/docs', onClick: event => event.preventDefault()}),
    ' or ', link('open the panel (button form)', {onClick: action}), '. ',
    link('Unavailable — no pressed state', {href: '/unavailable', isDisabled: true}),
  ]}), 'Pressed state'),
];

export default fixtures;
