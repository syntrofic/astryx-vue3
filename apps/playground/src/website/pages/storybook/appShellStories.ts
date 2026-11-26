// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type PropType} from 'vue';
import type {AppShellProps} from '@syntrofic/core/AppShell';
import {BreadcrumbItem, Breadcrumbs} from '@syntrofic/core/Breadcrumbs';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutHeader} from '@syntrofic/core/Layout';
import {MobileNav} from '@syntrofic/core/MobileNav';
import {Section} from '@syntrofic/core/Section';
import {StackItem} from '@syntrofic/core/Stack';
import {TextArea} from '@syntrofic/core/TextArea';
import {TextInput} from '@syntrofic/core/TextInput';
import {useMediaQuery} from '@syntrofic/core/hooks';
import {Bars3Icon, BugAntIcon} from './appShellStoryIcons';
import {appNavSections, appSideNav, appTopNav, maintenanceBanner, mockContent, shell, shellStack, shellStory, text} from './appShellStorySupport';
import {CubeIcon} from './navigationStoryIcons';
import {sideNav} from './sideNavStorySupport';
import type {Fixture} from './storyCatalog';
import {storyButton, waitForStoryElement} from './storyInteractions';
import {navBar, navHeading, navItem, navItems, sizedIcon, utilityButton} from './topNavStorySupport';

const primaryNav = {topNav: () => appTopNav(), sideNav: () => appSideNav()};
const longHeading = 'Northwind Internal Usage Analytics';
const variants = ['wash', 'surface', 'section', 'elevated'] as const;
const heights = ['fill', 'auto'] as const;

const Playground = defineComponent({
  props: {
    variant: {type: String as PropType<AppShellProps['variant']>, default: 'elevated'},
    height: {type: String as PropType<AppShellProps['height']>, default: 'fill'},
  },
  setup: props => () => shell({variant: props.variant, height: props.height}, primaryNav),
});

function productHeaderControls() {
  return [
    h(Button, {label: 'Report a bug', variant: 'ghost', isIconOnly: true, icon: sizedIcon(BugAntIcon)}),
    utilityButton('Notifications'),
    utilityButton('Profile'),
  ];
}

const ControlledCollapse = defineComponent({
  setup() {
    const collapsed = ref(false);
    return () => shell({}, {
      topNav: () => navBar('Main navigation', {
        heading: navHeading('Acme App'),
        endContent: h(Button, {
          label: collapsed.value ? 'Expand sidebar' : 'Collapse sidebar',
          variant: 'ghost', icon: sizedIcon(Bars3Icon), isIconOnly: true,
          onClick: () => { collapsed.value = !collapsed.value; },
        }),
      }),
      sideNav: () => appSideNav(false, {
        isCollapsed: collapsed.value, hasButton: false,
        onCollapsedChange: value => { collapsed.value = value; },
      }),
    });
  },
});

function placeholderPage() {
  return h('div', {style: shellStack}, [
    text('Quarterly planning', 'large'),
    text('Twelve projects are active this quarter and three are archived. Each card shows its owner, its last update and its next milestone, so a long description wraps to the width of the page.'),
    text('Collapse the side navigation and the page gets wider: these sentences rewrap. The old wrapping fades out while the new one fades in, as both slide with the rail on one motion. Expand it again and they slide back.'),
    text('Nothing animates a width: the layout takes its final size at once, the rail covers or reveals its labels with a clip, and it ends in the real collapsed state, icons only.'),
  ]);
}

const RailCollapseMotion = defineComponent({
  setup() {
    const collapsed = ref(false);
    return () => shell({mobileNav: {breakpoint: 'none'}}, {
      sideNav: () => appSideNav(false, {
        isCollapsed: collapsed.value,
        onCollapsedChange: value => { collapsed.value = value; },
      }),
      default: placeholderPage,
    });
  },
});

const WithMobileNav = defineComponent({
  setup() {
    const isMobile = useMediaQuery('(max-width: 768px)');
    const open = ref(false);
    return () => shell({}, {
      topNav: () => navBar('Main navigation', {
        heading: navHeading('Acme App', CubeIcon),
        startContent: isMobile.value ? h(Button, {
          label: 'Menu', variant: 'ghost', icon: h(Icon, {icon: 'menu', color: 'inherit'}), isIconOnly: true,
          onClick: () => { open.value = true; },
        }) : navItems(['Home', 'Products', 'Docs']),
        endContent: [utilityButton('Notifications'), utilityButton('Profile')],
      }),
      sideNav: () => sideNav(appNavSections()),
      mobileNav: () => h(MobileNav, {
        header: 'Acme App', isOpen: open.value, onOpenChange: value => { open.value = value; },
      }, {default: () => appNavSections()}),
    });
  },
});

type LayoutHost = 'root' | 'card' | 'layout' | 'section';
const InsideLayoutHosts = defineComponent({
  props: {host: {type: String as PropType<LayoutHost>, default: 'card'}},
  setup: props => () => {
    const inner = shell({'data-testid': 'shell', xstyle: {height: '420px'}}, {
      ...primaryNav, banner: () => maintenanceBanner(),
    });
    switch (props.host) {
      case 'card': return h(Card, {padding: 3, style: {overflow: 'hidden'}}, {default: () => inner});
      case 'layout': return h(Layout, {padding: 4}, {
        header: () => h(LayoutHeader, null, {default: () => 'Outer layout header'}),
        content: () => inner,
      });
      case 'section': return h(Section, {padding: 6}, {default: () => inner});
      default: return inner;
    }
  },
});

const replayMobileHeading: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view || view.innerWidth !== 320) return;
  const {navigation, toggle} = await waitForStoryElement(canvas, signal, () => {
    const navigation = canvas.querySelector<HTMLElement>('nav[aria-label="Main navigation"]');
    const toggle = navigation && storyButton(navigation, 'Open navigation');
    return navigation && toggle ? {navigation, toggle} : undefined;
  });
  const fitsInline = (inner: DOMRect, outer: DOMRect) => inner.width > 0 && inner.left >= outer.left && inner.right <= outer.right;
  if (!fitsInline(toggle.getBoundingClientRect(), navigation.getBoundingClientRect())) {
    throw new Error('The long heading pushed the navigation toggle out of the bar');
  }
  toggle.click();
  const drawer = await waitForStoryElement(canvas, signal, () =>
    doc.querySelector<HTMLElement>('dialog[open][aria-label="Navigation"], [role="dialog"][aria-label="Navigation"]'),
  );
  await waitForStoryElement(canvas, signal, () => {
    const close = storyButton(drawer, 'Close navigation');
    if (!close || !close.getClientRects().length) return undefined;
    const bounds = close.getBoundingClientRect();
    return bounds.left >= 0 && bounds.top >= 0 && bounds.right <= view.innerWidth &&
      bounds.bottom <= view.innerHeight && fitsInline(bounds, drawer.getBoundingClientRect()) ? close : undefined;
  });
};

const stories: readonly Fixture[] = [
  shellStory('Playground', Playground, {
    props: {variant: 'elevated', height: 'fill'},
    argOptions: {variant: variants, height: heights},
  }),
  shellStory('TopNavWithSideNav', () => shell({}, primaryNav)),
  shellStory('LongHeadingOnMobile', () => shell({}, {
    ...primaryNav,
    topNav: () => appTopNav({heading: longHeading, headingHref: '#/', endContent: productHeaderControls()}),
  }), {
    play: replayMobileHeading,
    viewportOptions: [{id: 'headingPhone', label: 'Phone (320 × 568)', width: 320, height: 568}],
  }),
  shellStory('LongTextHeadingOnMobile', () => shell({}, {
    ...primaryNav,
    topNav: () => navBar('Main navigation', {heading: longHeading, endContent: productHeaderControls()}),
  })),
  shellStory('SearchInEndContentOnMobile', () => shell({}, {
    ...primaryNav,
    topNav: () => navBar('Main navigation', {
      heading: 'Northwind',
      endContent: [
        h(StackItem, {size: 'fill', xstyle: {width: '240px'}}, {
          default: () => h(TextInput, {
            label: 'Search', isLabelHidden: true, size: 'sm', width: '100%',
            placeholder: 'Search files and commands', value: '', onChange: () => {},
          }),
        }),
        ...productHeaderControls(),
      ],
    }),
  })),
  shellStory('BreadcrumbsInMobileDrawer', () => shell({}, {
    ...primaryNav,
    topNav: () => navBar('Main navigation', {
      heading: navHeading('Acme App', undefined, {headingHref: '#/'}),
      startContent: [
        h(Breadcrumbs, null, {default: () => [
          h(BreadcrumbItem, {href: '#/projects'}, {default: () => 'Projects'}),
          h(BreadcrumbItem, {isCurrent: true}, {default: () => 'Detail'}),
        ]}),
        navItem('Docs', {href: '#/docs'}),
      ],
    }),
  })),
  shellStory('SideNavOnly', () => shell({}, {sideNav: () => appSideNav(true)})),
  shellStory('TopNavOnly', () => shell({}, {topNav: () => appTopNav(), default: () => mockContent(5)})),
  shellStory('FullFeatured', () => shell({}, {
    topNav: () => appTopNav(), sideNav: () => appSideNav(false, undefined, true), banner: () => maintenanceBanner(),
  })),
  shellStory('AutoHeight', () => shell({height: 'auto'}, {...primaryNav, default: () => mockContent(20)})),
  shellStory('LongContent', () => shell({}, {...primaryNav, default: () => mockContent(20)})),
  shellStory('AutoHeightWithFields', () => shell({height: 'auto'}, {
    topNav: () => appTopNav(),
    default: () => h('div', {style: {...shellStack, gap: '32px'}}, [
      h(TextArea, {label: 'Question', value: '', onChange: () => {}}),
      h(TextArea, {label: 'Detached question', statusVariant: 'detached', value: '', onChange: () => {}}),
      h(TextInput, {label: 'Detached name', statusVariant: 'detached', value: '', onChange: () => {}}),
      ...mockContent(20),
    ]),
  })),
  shellStory('ControlledCollapse', ControlledCollapse),
  shellStory('RailCollapseMotion', RailCollapseMotion, {title: 'Rail collapse motion'}),
  shellStory('RailCollapseMotionPhone', RailCollapseMotion, {title: 'Rail collapse motion (phone)'}),
  shellStory('ContentOnly', () => shell({}, {default: () => mockContent(5)})),
  shellStory('WithBanner', () => shell({}, {...primaryNav, banner: () => maintenanceBanner()})),
  shellStory('AutoHeightSideNavBanner', () => shell({height: 'auto'}, {
    sideNav: () => appSideNav(true), banner: () => maintenanceBanner(false), default: () => mockContent(20),
  })),
  shellStory('InsideLayoutHosts', InsideLayoutHosts, {props: {host: 'card'}, argOptions: {host: ['root', 'card', 'layout', 'section']}}),
  shellStory('WithMobileNav', WithMobileNav, {title: 'With Mobile Nav'}),
];

export default stories;
