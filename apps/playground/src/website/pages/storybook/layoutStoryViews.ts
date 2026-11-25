// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {FunctionalComponent} from 'vue';
import { AppShell } from '@syntrofic/core/AppShell';
import { Button } from '@syntrofic/core/Button';
import { Card } from '@syntrofic/core/Card';
import { Divider } from '@syntrofic/core/Divider';
import { HStack, Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel, VStack, container } from '@syntrofic/core/Layout';
import { Section } from '@syntrofic/core/Section';
import { Theme } from '@syntrofic/core/theme';
import { neutralTheme, nestedStyles, stoneTheme, styleProps, styles, view } from './layoutStoryPresentation';
import type {SpacingStep} from '@syntrofic/core/utils';
interface PlaygroundArgs {
    // Card props
    cardWidth: number;
    cardHeight: number;
    // Layout props
    layoutPadding: SpacingStep;
    // Header props
    showHeader: boolean;
    headerHasDivider: boolean;
    headerPadding: SpacingStep;
    // Content props
    contentPadding: SpacingStep;
    contentIsScrollable: boolean;
    // Footer props
    showFooter: boolean;
    footerHasDivider: boolean;
    footerPadding: SpacingStep;
    // Start panel props
    showStartPanel: boolean;
    startPanelWidth: number;
    startPanelHasDivider: boolean;
    startPanelIsScrollable: boolean;
    // End panel props
    showEndPanel: boolean;
    endPanelWidth: number;
    endPanelHasDivider: boolean;
    endPanelIsScrollable: boolean;
}
type ClosedRegionsArgs = {
    isOpen: boolean;
};
const NavItem: FunctionalComponent<{
    active?: boolean;
}> = ({ active }, { slots }) => view('div', styleProps(styles.navItem, styles.navItemClass, active && styles.navItemActive, active && styles.navItemActiveClass), [slots.default?.()]);
const ScrollbarProbeContent = ({ id, label }: {
    id: string;
    label: string;
}) => (view(LayoutContent, {
    'data-scrollbar-case': id,
    label: `${label} content`,
    role: 'region',
    tabindex: 0,
    xstyle: styles.scrollbarProbeContent,
}, [
    view('p', { ...styleProps(styles.bodyText) }, ['Scroll this content to confirm its scrollbar stays on the outer edge of the content area.']),
    Array.from({ length: 8 }, (_, index) => (view('div', { key: index, ...styleProps(styles.placeholder) }, [
        label,
        ' content block ',
        index + 1,
    ]))),
]));
const OrdersPageLayout = ({ panelWidth }: {
    panelWidth: number;
}) => (view(Layout, {
    header: view(LayoutHeader, { hasDivider: true }, [
        view('h3', { ...styleProps(styles.heading) }, ['Orders']),
    ]),
    end: view(LayoutPanel, { hasDivider: true, width: panelWidth, role: 'complementary', label: 'Order details' }, [
        view(VStack, { gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, ['Order #1042']),
            view('p', { ...styleProps(styles.bodyText) }, ['Shipped · 3 items']),
        ]),
    ]),
    content: view(LayoutContent, null, [
        view('p', { ...styleProps(styles.bodyText) }, ['Select an order to see its shipping and payment details.']),
    ]),
}));
export const playgroundArgs = {
    // Card defaults
    cardWidth: 700,
    cardHeight: 400,
    // Layout defaults
    layoutPadding: 4,
    // Header defaults
    showHeader: true,
    headerHasDivider: true,
    headerPadding: 4,
    // Content defaults
    contentPadding: 4,
    contentIsScrollable: true,
    // Footer defaults
    showFooter: true,
    footerHasDivider: true,
    footerPadding: 4,
    // Start panel defaults
    showStartPanel: true,
    startPanelWidth: 160,
    startPanelHasDivider: true,
    startPanelIsScrollable: true,
    // End panel defaults
    showEndPanel: false,
    endPanelWidth: 200,
    endPanelHasDivider: true,
    endPanelIsScrollable: true,
} satisfies PlaygroundArgs;
export const playground = (args: PlaygroundArgs) => (view('div', { ...styleProps(styles.pageWrapper) }, [
    view(Card, { width: args.cardWidth, height: args.cardHeight }, [
        view(Layout, {
            padding: args.layoutPadding,
            header: args.showHeader ? (view(LayoutHeader, { hasDivider: args.headerHasDivider, padding: args.headerPadding }, [
                view('h3', { ...styleProps(styles.heading) }, ['Layout Header']),
            ])) : undefined,
            start: args.showStartPanel ? (view(LayoutPanel, { width: args.startPanelWidth, hasDivider: args.startPanelHasDivider, isScrollable: args.startPanelIsScrollable, role: 'navigation' }, [
                view(NavItem, { active: true }, ['Dashboard']),
                view(NavItem, null, ['Settings']),
                view(NavItem, null, ['Profile']),
                view(NavItem, null, ['Help']),
            ])) : undefined,
            content: view(LayoutContent, { padding: args.contentPadding, isScrollable: args.contentIsScrollable }, [
                view('h4', { ...styleProps(styles.subheading) }, ['Main Content Area']),
                view('br'),
                view('p', { ...styleProps(styles.bodyText) }, ['This is the main content area. Use the controls panel to toggle headers, footers, side panels, and adjust their properties.']),
                view('br'),
                view('p', { ...styleProps(styles.bodyText) }, ['Try setting padding to 0 to see how content can extend to the edges, or toggle "isScrollable" to change overflow behavior.']),
                view('br'),
                view('div', { ...styleProps(styles.placeholder) }, ['Placeholder content block']),
            ]),
            end: args.showEndPanel ? (view(LayoutPanel, { width: args.endPanelWidth, hasDivider: args.endPanelHasDivider, isScrollable: args.endPanelIsScrollable, role: 'complementary' }, [
                view('p', { ...styleProps(styles.sectionLabel) }, ['Details']),
                view('p', { ...styleProps(styles.bodyText) }, ['Additional information or actions can go in the end panel.']),
            ])) : undefined,
            footer: args.showFooter ? (view(LayoutFooter, { hasDivider: args.footerHasDivider, padding: args.footerPadding }, [
                view(HStack, { gap: 2, hAlign: 'end' }, [
                    view(Button, { label: 'Cancel', variant: 'secondary' }, ['Cancel']),
                    view(Button, { label: 'Save', variant: 'primary' }, ['Save']),
                ]),
            ])) : undefined,
        }),
    ]),
]));
export const basicCard = () => (view('div', { ...styleProps(styles.pageWrapper) }, [
    view(Card, { width: 400, height: 350 }, [
        view(Layout, {
            header: view(LayoutHeader, { hasDivider: true }, [
                view('h3', { ...styleProps(styles.heading) }, ['Card Title']),
            ]),
            content: view(LayoutContent, null, [
                view('p', { ...styleProps(styles.bodyText) }, ['This is a basic card layout with a header, scrollable content area, and footer. The layout automatically handles padding and spacing between sections.']),
                view('br'),
                view('p', { ...styleProps(styles.bodyText) }, ['Try scrolling this content area when it overflows.']),
            ]),
            footer: view(LayoutFooter, { hasDivider: true }, [
                view(HStack, { gap: 2, hAlign: 'end' }, [
                    view(Button, { label: 'Cancel', variant: 'secondary' }, ['Cancel']),
                    view(Button, { label: 'Save', variant: 'primary' }, ['Save']),
                ]),
            ]),
        }),
    ]),
]));
export const withSidebar = () => (view('div', { ...styleProps(styles.pageWrapper) }, [
    view(Card, { width: 700, height: 400 }, [
        view(Layout, {
            header: view(LayoutHeader, { hasDivider: true }, [
                view('h3', { ...styleProps(styles.heading) }, ['Settings']),
            ]),
            start: view(LayoutPanel, { hasDivider: true, role: 'navigation' }, [
                view(NavItem, { active: true }, ['General']),
                view(NavItem, null, ['Account']),
                view(NavItem, null, ['Privacy']),
                view(NavItem, null, ['Notifications']),
                view(NavItem, null, ['Security']),
            ]),
            content: view(LayoutContent, null, [
                view('h4', { ...styleProps(styles.subheading) }, ['General Settings']),
                view('br'),
                view('p', { ...styleProps(styles.bodyText) }, ['Configure your general preferences here. The sidebar navigation allows you to switch between different settings sections.']),
            ]),
            footer: view(LayoutFooter, { hasDivider: true }, [
                view(HStack, { gap: 2, hAlign: 'end' }, [
                    view(Button, { label: 'Reset', variant: 'secondary' }, ['Reset']),
                    view(Button, { label: 'Save Changes', variant: 'primary' }, ['Save Changes']),
                ]),
            ]),
        }),
    ]),
]));
export const dualPanels = () => (view('div', { ...styleProps(styles.pageWrapper, styles.pageWrapperTall) }, [
    view(Card, { width: '100%', maxWidth: 800, height: 400 }, [
        view(Layout, {
            header: view(LayoutHeader, { hasDivider: true }, [
                view('h3', { ...styleProps(styles.heading) }, ['File Browser']),
            ]),
            start: view(LayoutPanel, { hasDivider: true }, [
                view('p', { ...styleProps(styles.sectionLabel) }, ['Folders']),
                view(NavItem, null, ['Documents']),
                view(NavItem, { active: true }, ['Projects']),
                view(NavItem, null, ['Downloads']),
            ]),
            content: view(LayoutContent, null, [
                view('p', { ...styleProps(styles.sectionLabel) }, ['Files']),
                view('div', { ...styleProps(styles.placeholder) }, ['Select a folder to view its contents']),
            ]),
            end: view(LayoutPanel, { hasDivider: true }, [
                view('p', { ...styleProps(styles.sectionLabel) }, ['Details']),
                view('p', { ...styleProps(styles.bodyText) }, ['Select a file to view details']),
            ]),
        }),
    ]),
]));
export const noDividers = () => (view('div', { ...styleProps(styles.pageWrapper) }, [
    view(Card, { width: 400, height: 350 }, [
        view(Layout, {
            header: view(LayoutHeader, null, [
                view('h3', { ...styleProps(styles.heading) }, ['Seamless Layout']),
            ]),
            content: view(LayoutContent, null, [
                view('p', { ...styleProps(styles.bodyText) }, ['When dividers are not used, the layout automatically collapses spacing between sections for a smooth visual flow.']),
            ]),
            footer: view(LayoutFooter, null, [
                view(HStack, { gap: 2, hAlign: 'end' }, [
                    view(Button, { label: 'Continue', variant: 'primary' }, ['Continue']),
                ]),
            ]),
        }),
    ]),
]));
export const fullBleedContent = () => (view('div', { ...styleProps(styles.pageWrapper) }, [
    view(Card, { width: 400, height: 350 }, [
        view(Layout, {
            header: view(LayoutHeader, { hasDivider: true }, [
                view('h3', { ...styleProps(styles.heading) }, ['Full Bleed Example']),
            ]),
            content: view(LayoutContent, { padding: 0 }, [
                view('div', { ...styleProps(styles.placeholderFullBleed) }, ['This content uses padding=0 to remove padding, allowing it to touch the edges. Useful for tables, images, or other edge-to-edge content.']),
            ]),
            footer: view(LayoutFooter, { hasDivider: true }, [
                view(HStack, { gap: 2, hAlign: 'end' }, [
                    view(Button, { label: 'Close', variant: 'secondary' }, ['Close']),
                ]),
            ]),
        }),
    ]),
]));
export const sectionVariants = () => (view(VStack, { gap: 6, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['Section Variants']),
    view(HStack, { gap: 4, wrap: 'wrap' }, [
        view(Section, { variant: 'section', width: 300, height: 250 }, [
            view(Layout, {
                header: view(LayoutHeader, { hasDivider: true }, [
                    view('p', { ...styleProps(styles.subheading) }, ['Section']),
                ]),
                content: view(LayoutContent, null, [
                    view('p', { ...styleProps(styles.bodyText) }, ['Surface background color']),
                ]),
            }),
        ]),
        view(Section, { variant: 'muted', width: 300, height: 250 }, [
            view(Layout, {
                header: view(LayoutHeader, { hasDivider: true }, [
                    view('p', { ...styleProps(styles.subheading) }, ['Wash']),
                ]),
                content: view(LayoutContent, null, [
                    view('p', { ...styleProps(styles.bodyText) }, ['Wash background color']),
                ]),
            }),
        ]),
        view(Section, { variant: 'transparent', width: 300, height: 250 }, [
            view(Layout, {
                header: view(LayoutHeader, { hasDivider: true }, [
                    view('p', { ...styleProps(styles.subheading) }, ['Transparent']),
                ]),
                content: view(LayoutContent, null, [
                    view('p', { ...styleProps(styles.bodyText) }, ['No background, shows parent']),
                ]),
            }),
        ]),
    ]),
]));
export const contentOnly = () => (view('div', { ...styleProps(styles.pageWrapper) }, [
    view(Card, { width: 400, height: 350 }, [
        view(Layout, {
            content: view(LayoutContent, null, [
                view('h3', { ...styleProps(styles.heading) }, ['Simple Content']),
                view('br'),
                view('p', { ...styleProps(styles.bodyText) }, ['A layout can have just content without header or footer. This is useful for simple cards or content blocks.']),
            ]),
        }),
    ]),
]));
export const closedRegions = ({ isOpen }: ClosedRegionsArgs) => (view(VStack, { gap: 6, xstyle: styles.storySection }, [
    view(HStack, { gap: 4 }, [
        view(VStack, { gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, ['Slots omitted, padding=6']),
            view(Card, { width: 300, height: 220, 'data-closed-region': 'omitted' }, [
                view(Layout, {
                    padding: 6,
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Content area.']),
                    ]),
                }),
            ]),
        ]),
        view(VStack, { gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, [isOpen ? 'Regions open' : 'Regions closed', ', padding=6']),
            view(Card, { width: 300, height: 220, 'data-closed-region': 'closed' }, [
                view(Layout, {
                    padding: 6,
                    header: isOpen && (view(LayoutHeader, { hasDivider: true }, [
                        view('h3', { ...styleProps(styles.heading) }, ['Header']),
                    ])),
                    start: isOpen && (view(LayoutPanel, { width: 100, hasDivider: true }, [
                        view(NavItem, { active: true }, ['Nav']),
                    ])),
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Content area.']),
                    ]),
                    footer: isOpen && (view(LayoutFooter, { hasDivider: true }, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
                    ])),
                }),
            ]),
        ]),
    ]),
    view(VStack, { gap: 2 }, [
        view('p', { ...styleProps(styles.subheading) }, ['contentWidth=400 with the end panel closed']),
        view('div', { 'data-closed-region': 'content-width', ...styleProps(styles.cwContainer, styles.cwContainer640, styles.cwContainerMatrix) }, [
            view(Layout, {
                contentWidth: 400,
                header: view(LayoutHeader, { hasDivider: true }, [
                    view(HStack, { hAlign: 'between' }, [
                        view('span', { 'data-header-edge': 'start' }, ['Header start']),
                        view('span', { 'data-header-edge': 'end' }, ['Header end']),
                    ]),
                ]),
                content: view(ScrollbarProbeContent, { id: 'closed-end', label: 'Closed end panel' }),
                end: isOpen && (view(LayoutPanel, { width: 120, hasDivider: true }, [
                    view('p', { ...styleProps(styles.bodyText) }, ['Details']),
                ])),
            }),
        ]),
    ]),
]));
export const themedLayout = () => (view(HStack, { gap: 6, xstyle: styles.storySection }, [
    view(VStack, { gap: 3 }, [
        view('p', { ...styleProps(styles.sectionLabel) }, ['Stone Theme']),
        view(Theme, { theme: stoneTheme }, [
            view(Card, { width: 400 }, [
                view(Layout, {
                    header: view(LayoutHeader, { hasDivider: true }, [
                        view('h3', { ...styleProps(styles.heading) }, ['Stone Theme']),
                    ]),
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['This card uses the stone theme around the layout areas.']),
                    ]),
                    footer: view(LayoutFooter, { hasDivider: true }, [
                        view(HStack, { gap: 2, hAlign: 'end' }, [
                            view(Button, { label: 'Cancel', variant: 'secondary' }, ['Cancel']),
                            view(Button, { label: 'Save', variant: 'primary' }, ['Save']),
                        ]),
                    ]),
                }),
            ]),
        ]),
    ]),
    view(VStack, { gap: 3 }, [
        view('p', { ...styleProps(styles.sectionLabel) }, ['Neutral Theme']),
        view(Theme, { theme: neutralTheme }, [
            view(Card, { width: 400 }, [
                view(Layout, {
                    header: view(LayoutHeader, { hasDivider: true }, [
                        view('h3', { ...styleProps(styles.heading) }, ['Neutral Theme']),
                    ]),
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['This card uses the neutral theme around the layout areas.']),
                    ]),
                    footer: view(LayoutFooter, { hasDivider: true }, [
                        view(HStack, { gap: 2, hAlign: 'end' }, [
                            view(Button, { label: 'Cancel', variant: 'secondary' }, ['Cancel']),
                            view(Button, { label: 'Save', variant: 'primary' }, ['Save']),
                        ]),
                    ]),
                }),
            ]),
        ]),
    ]),
]));
export const outerPaddingDemo = () => (view(VStack, { gap: 6, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['Outer Padding']),
    view('p', { ...styleProps(styles.bodyText) }, ['Outer padding creates space between the container edge and the layout content. Notice how the dividers are inset from the container edges as outer padding increases.']),
    view(HStack, { gap: 4, wrap: 'wrap' }, [
        view(VStack, { gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, ['paddingOuterX/Y = spacing0']),
            view('div', {
                ...styleProps(container({
                    paddingOuterX: 'spacing0',
                    paddingOuterY: 'spacing0',
                }), styles.demoContainer, styles.demoSize),
            }, [
                view(Layout, {
                    header: view(LayoutHeader, { hasDivider: true }, [
                        view('p', { ...styleProps(styles.subheading) }, ['Header']),
                    ]),
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Dividers touch container edges.']),
                    ]),
                    footer: view(LayoutFooter, { hasDivider: true }, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
                    ]),
                }),
            ]),
        ]),
        view(VStack, { gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, ['paddingOuterX/Y = spacing4']),
            view('div', {
                ...styleProps(container({
                    paddingOuterX: 'spacing4',
                    paddingOuterY: 'spacing4',
                }), styles.demoContainer, styles.demoSize),
            }, [
                view(Layout, {
                    header: view(LayoutHeader, { hasDivider: true }, [
                        view('p', { ...styleProps(styles.subheading) }, ['Header']),
                    ]),
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['16px inset from edges.']),
                    ]),
                    footer: view(LayoutFooter, { hasDivider: true }, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
                    ]),
                }),
            ]),
        ]),
        view(VStack, { gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, ['paddingOuterX/Y = spacing7']),
            view('div', {
                ...styleProps(container({
                    paddingOuterX: 'spacing7',
                    paddingOuterY: 'spacing7',
                }), styles.demoContainer, styles.demoSize),
            }, [
                view(Layout, {
                    header: view(LayoutHeader, { hasDivider: true }, [
                        view('p', { ...styleProps(styles.subheading) }, ['Header']),
                    ]),
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['48px inset from edges.']),
                    ]),
                    footer: view(LayoutFooter, { hasDivider: true }, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
                    ]),
                }),
            ]),
        ]),
    ]),
]));
export const contentWidthWithDividers = () => (view(VStack, { gap: 4, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['contentWidth=640 in a 900px container; dividers remain full-bleed while content is constrained']),
    view('div', { ...styleProps(styles.cwContainer, styles.cwContainer900) }, [
        view(Layout, {
            contentWidth: 640,
            defaultHasDividers: true,
            header: view(LayoutHeader, null, [
                view('h3', { ...styleProps(styles.heading) }, ['Header']),
                view('p', { ...styleProps(styles.bodyText) }, ['Header content is constrained to 640px']),
            ]),
            content: view(LayoutContent, null, [
                view('p', { ...styleProps(styles.bodyText) }, ['Main content is constrained to 640px and centered. The dividers above and below span the full width of the container.']),
                view('br'),
                view('div', { ...styleProps(styles.placeholder) }, ['Placeholder content block']),
            ]),
            footer: view(LayoutFooter, null, [
                view(HStack, { gap: 2, hAlign: 'end' }, [
                    view(Button, { label: 'Cancel', variant: 'secondary' }, ['Cancel']),
                    view(Button, { label: 'Save', variant: 'primary' }, ['Save']),
                ]),
            ]),
        }),
    ]),
]));
export const contentWidthWithStartPanel = () => (view(VStack, { gap: 4, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['contentWidth=640 with a 200px start panel: the panel stays aligned while content extends to the open end edge']),
    view('div', { ...styleProps(styles.cwContainer, styles.cwContainer900) }, [
        view(Layout, {
            contentWidth: 640,
            defaultHasDividers: true,
            header: view(LayoutHeader, null, [
                view('h3', { ...styleProps(styles.heading) }, ['Settings']),
            ]),
            start: view(LayoutPanel, { width: 200, hasDivider: true, role: 'navigation' }, [
                view(NavItem, { active: true }, ['General']),
                view(NavItem, null, ['Account']),
                view(NavItem, null, ['Privacy']),
                view(NavItem, null, ['Notifications']),
            ]),
            content: view(LayoutContent, null, [
                view('h4', { ...styleProps(styles.subheading) }, ['General Settings']),
                view('br'),
                view('p', { ...styleProps(styles.bodyText) }, ['The start panel stays inside the centered 640px frame while the content area extends to the container\'s open end edge.']),
            ]),
            footer: view(LayoutFooter, null, [
                view(HStack, { gap: 2, hAlign: 'end' }, [
                    view(Button, { label: 'Save Changes', variant: 'primary' }, ['Save Changes']),
                ]),
            ]),
        }),
    ]),
]));
export const contentWidthWithBothPanels = () => (view(VStack, { gap: 4, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['contentWidth=800 with start=200 and end=200 panels in a 1200px container']),
    view('div', { ...styleProps(styles.cwContainer, styles.cwContainer1200) }, [
        view(Layout, {
            contentWidth: 800,
            defaultHasDividers: true,
            header: view(LayoutHeader, null, [
                view('h3', { ...styleProps(styles.heading) }, ['File Browser']),
            ]),
            start: view(LayoutPanel, { width: 200, hasDivider: true }, [
                view('p', { ...styleProps(styles.sectionLabel) }, ['Folders']),
                view(NavItem, null, ['Documents']),
                view(NavItem, { active: true }, ['Projects']),
                view(NavItem, null, ['Downloads']),
            ]),
            content: view(LayoutContent, null, [
                view('p', { ...styleProps(styles.sectionLabel) }, ['Files']),
                view('div', { ...styleProps(styles.placeholder) }, ['Select a folder to view its contents']),
            ]),
            end: view(LayoutPanel, { width: 200, hasDivider: true }, [
                view('p', { ...styleProps(styles.sectionLabel) }, ['Details']),
                view('p', { ...styleProps(styles.bodyText) }, ['Select a file to view details']),
            ]),
            footer: view(LayoutFooter, null, [
                view('p', { ...styleProps(styles.bodyText) }, ['3 items']),
            ]),
        }),
    ]),
]));
export const contentWidthScrollbarPlacement = () => {
    const cases = [
        {
            id: 'none',
            label: 'No panels',
            start: undefined,
            end: undefined,
        },
        {
            id: 'start',
            label: 'Start panel only',
            start: (view(LayoutPanel, { width: 160, hasDivider: true }, [
                view(NavItem, { active: true }, ['Nav']),
            ])),
            end: undefined,
        },
        {
            id: 'both',
            label: 'Start and end panels',
            start: (view(LayoutPanel, { width: 160, hasDivider: true }, [
                view(NavItem, { active: true }, ['Nav']),
            ])),
            end: (view(LayoutPanel, { width: 160, hasDivider: true }, [
                view('p', { ...styleProps(styles.bodyText) }, ['Details']),
            ])),
        },
        {
            id: 'end',
            label: 'End panel only',
            start: undefined,
            end: (view(LayoutPanel, { width: 160, hasDivider: true }, [
                view('p', { ...styleProps(styles.bodyText) }, ['Details']),
            ])),
        },
    ];
    return (view(VStack, { gap: 6, xstyle: styles.storySection }, [
        view('p', { ...styleProps(styles.sectionLabel) }, ['contentWidth=640 in a 900px container. With no panels, content spans the container and aligns internally. With exactly one panel, content extends through the opposite open area. The two-panel layout remains constrained. Header markers expose both alignment edges.']),
        cases.map(({ id, label, start, end }) => (view(VStack, { key: id, gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, [label]),
            view('div', { 'data-scrollbar-layout': id, ...styleProps(styles.cwContainer, styles.cwContainer900, styles.cwContainerMatrix) }, [
                view(Layout, {
                    contentWidth: 640,
                    header: view(LayoutHeader, { hasDivider: true }, [
                        view(HStack, { hAlign: 'between' }, [
                            view('span', { 'data-header-edge': 'start' }, ['Header start']),
                            view('span', { 'data-header-edge': 'end' }, ['Header end']),
                        ]),
                    ]),
                    start: start,
                    content: view(ScrollbarProbeContent, { id: id, label: label }),
                    end: end,
                }),
            ]),
        ]))),
    ]));
};
export const contentWidthNoDividers = () => (view(VStack, { gap: 4, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['contentWidth=640 without dividers: constraint works the same']),
    view('div', { ...styleProps(styles.cwContainer, styles.cwContainer900) }, [
        view(Layout, {
            contentWidth: 640,
            header: view(LayoutHeader, null, [
                view('h3', { ...styleProps(styles.heading) }, ['Seamless Layout']),
            ]),
            content: view(LayoutContent, null, [
                view('p', { ...styleProps(styles.bodyText) }, ['Even without dividers, the content is constrained to 640px and centered. The visual flow is continuous with no divider lines.']),
                view('br'),
                view('div', { ...styleProps(styles.placeholder) }, ['Placeholder content block']),
            ]),
            footer: view(LayoutFooter, null, [
                view(HStack, { gap: 2, hAlign: 'end' }, [
                    view(Button, { label: 'Continue', variant: 'primary' }, ['Continue']),
                ]),
            ]),
        }),
    ]),
]));
export const contentWidthNarrower = () => (view(VStack, { gap: 4, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['contentWidth=400 in a 900px container: content is visibly centered']),
    view('div', { ...styleProps(styles.cwContainer, styles.cwContainer900) }, [
        view(Layout, {
            contentWidth: 400,
            defaultHasDividers: true,
            header: view(LayoutHeader, null, [
                view('h3', { ...styleProps(styles.heading) }, ['Narrow Content']),
            ]),
            content: view(LayoutContent, null, [
                view('p', { ...styleProps(styles.bodyText) }, ['This content is constrained to 400px inside a 900px container. Notice the visible centering, great for focused forms or settings pages.']),
                view('br'),
                view('div', { ...styleProps(styles.placeholder) }, ['Narrow placeholder block']),
            ]),
            footer: view(LayoutFooter, null, [
                view(HStack, { gap: 2, hAlign: 'end' }, [
                    view(Button, { label: 'Submit', variant: 'primary' }, ['Submit']),
                ]),
            ]),
        }),
    ]),
]));
export const contentWidthWider = () => (view(VStack, { gap: 4, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['contentWidth=2000 in a 350px container, degrades gracefully to 100%']),
    view('div', { ...styleProps(styles.cwContainer, styles.cwContainer350) }, [
        view(Layout, {
            contentWidth: 2000,
            defaultHasDividers: true,
            header: view(LayoutHeader, null, [
                view('h3', { ...styleProps(styles.heading) }, ['Overflow']),
            ]),
            content: view(LayoutContent, null, [
                view('p', { ...styleProps(styles.bodyText) }, ['The contentWidth is 2000px but the container is only 350px. The content fills 100% of the available space, with no overflow or scrollbar.']),
            ]),
            footer: view(LayoutFooter, null, [
                view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
            ]),
        }),
    ]),
]));
export const widerThanViewport = () => (view('div', { ...styleProps(styles.wideFrame), 'data-testid': 'wide-frame' }, [
    view(Layout, {
        defaultHasDividers: true,
        header: view(LayoutHeader, { 'data-testid': 'wide-header' }, [
            view('h3', { ...styleProps(styles.heading) }, ['Header']),
        ]),
        content: view(LayoutContent, { 'data-testid': 'wide-content' }, [
            view('p', { ...styleProps(styles.bodyText) }, ['The frame is 2400px wide, wider than the viewport. With no contentWidth, nothing caps the regions.']),
        ]),
        footer: view(LayoutFooter, { 'data-testid': 'wide-footer' }, [
            view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
        ]),
    }),
]));
export const contentWidthResponsive = () => (view(VStack, { gap: 6, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['contentWidth=640 with a start panel at three container widths — 1000px, 640px, and 400px']),
    view(HStack, { gap: 4, wrap: 'wrap' }, [
        view(VStack, { gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, ['1000px container']),
            view('div', { ...styleProps(styles.cwContainer, styles.cwContainer1000) }, [
                view(Layout, {
                    contentWidth: 640,
                    defaultHasDividers: true,
                    header: view(LayoutHeader, null, [
                        view('h3', { ...styleProps(styles.heading) }, ['Wide']),
                    ]),
                    start: view(LayoutPanel, { width: 160, hasDivider: true, role: 'navigation', label: 'Wide navigation' }, [
                        view(NavItem, { active: true }, ['Dashboard']),
                        view(NavItem, null, ['Settings']),
                    ]),
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Content is centered with room to spare.']),
                    ]),
                    footer: view(LayoutFooter, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
                    ]),
                }),
            ]),
        ]),
        view(VStack, { gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, ['640px container']),
            view('div', { ...styleProps(styles.cwContainer, styles.cwContainer640) }, [
                view(Layout, {
                    contentWidth: 640,
                    defaultHasDividers: true,
                    header: view(LayoutHeader, null, [
                        view('h3', { ...styleProps(styles.heading) }, ['Medium']),
                    ]),
                    start: view(LayoutPanel, { width: 160, hasDivider: true, role: 'navigation', label: 'Medium navigation' }, [
                        view(NavItem, { active: true }, ['Dashboard']),
                        view(NavItem, null, ['Settings']),
                    ]),
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Content fills the available space.']),
                    ]),
                    footer: view(LayoutFooter, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
                    ]),
                }),
            ]),
        ]),
        view(VStack, { gap: 2 }, [
            view('p', { ...styleProps(styles.subheading) }, ['400px container']),
            view('div', { ...styleProps(styles.cwContainer, styles.cwContainer400) }, [
                view(Layout, {
                    contentWidth: 640,
                    defaultHasDividers: true,
                    header: view(LayoutHeader, null, [
                        view('h3', { ...styleProps(styles.heading) }, ['Narrow']),
                    ]),
                    start: view(LayoutPanel, { width: 160, hasDivider: true, role: 'navigation', label: 'Narrow navigation' }, [
                        view(NavItem, { active: true }, ['Dashboard']),
                        view(NavItem, null, ['Settings']),
                    ]),
                    content: view(LayoutContent, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Degrades to 100%.']),
                    ]),
                    footer: view(LayoutFooter, null, [
                        view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
                    ]),
                }),
            ]),
        ]),
    ]),
]));
export const contentWidthInAppShell = () => (view(VStack, { gap: 4, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['Layout with contentWidth=640 nested inside an AppShell']),
    view('div', { ...styleProps(styles.cwContainer, styles.cwContainer900) }, [
        view(AppShell, { height: 'auto' }, [
            view(Layout, {
                contentWidth: 640,
                defaultHasDividers: true,
                header: view(LayoutHeader, null, [
                    view('h3', { ...styleProps(styles.heading) }, ['App Shell + Content Width']),
                ]),
                content: view(LayoutContent, null, [
                    view('p', { ...styleProps(styles.bodyText) }, ['This layout is nested inside an AppShell. The contentWidth constraint applies to the inner layout while the app shell provides the outer structure.']),
                    view('br'),
                    view('div', { ...styleProps(styles.placeholder) }, ['Placeholder content block']),
                ]),
                footer: view(LayoutFooter, null, [
                    view(HStack, { gap: 2, hAlign: 'end' }, [
                        view(Button, { label: 'Cancel', variant: 'secondary' }, ['Cancel']),
                        view(Button, { label: 'Save', variant: 'primary' }, ['Save']),
                    ]),
                ]),
            }),
        ]),
    ]),
]));
export const nestedInAppShell = () => (view(VStack, { gap: 4, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['Page Layout with a details panel inside AppShell (no padding props), 390px frame']),
    view('div', { ...styleProps(styles.cwContainer, nestedStyles.frame390) }, [
        view(AppShell, null, [
            view(OrdersPageLayout, { panelWidth: 150 }),
        ]),
    ]),
    view('p', { ...styleProps(styles.sectionLabel) }, ['Unchanged: Layout inside Card padding=2 takes the Card inset']),
    view('div', { ...styleProps(nestedStyles.frame320) }, [
        view(Card, { padding: 2 }, [
            view(Layout, {
                height: 'auto',
                header: view(LayoutHeader, { hasDivider: true }, [
                    view('h3', { ...styleProps(styles.heading) }, ['Card title']),
                ]),
                content: view(LayoutContent, null, [
                    view('p', { ...styleProps(styles.bodyText) }, ['Header and content align to the Card\'s 8px inset.']),
                ]),
            }),
        ]),
    ]),
]));
export const nestedInAppShellWide = () => (view(VStack, { gap: 4, xstyle: styles.storySection }, [
    view('p', { ...styleProps(styles.sectionLabel) }, ['Page Layout with a details panel inside AppShell (no padding props), 960px frame']),
    view('div', { ...styleProps(styles.cwContainer, nestedStyles.frame960) }, [
        view(AppShell, null, [
            view(OrdersPageLayout, { panelWidth: 320 }),
        ]),
    ]),
]));
export const contentInsets = () => {
    const body = () => view('p', { ...styleProps(styles.bodyText) }, ['Content area.']);
    const panel = () => (view(LayoutPanel, { width: 100, hasDivider: true }, [
        view(NavItem, { active: true }, ['Nav']),
    ]));
    const cases = [
        {
            id: 'start-panel',
            label: 'Start panel, padding=6',
            layout: (view(Layout, { padding: 6, start: panel(), content: view(LayoutContent, { 'data-content-inset': 'start-panel' }, [body()]) })),
        },
        {
            id: 'end-panel',
            label: 'End panel, padding=6',
            layout: (view(Layout, { padding: 6, end: panel(), content: view(LayoutContent, { 'data-content-inset': 'end-panel' }, [body()]) })),
        },
        {
            id: 'header-without-divider',
            label: 'Header without divider, footer with divider, padding=6',
            layout: (view(Layout, {
                padding: 6,
                header: view(LayoutHeader, null, [
                    view('h3', { ...styleProps(styles.heading) }, ['Header']),
                ]),
                content: view(LayoutContent, { 'data-content-inset': 'header-without-divider' }, [body()]),
                footer: view(LayoutFooter, { hasDivider: true }, [
                    view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
                ]),
            })),
        },
        {
            id: 'full-bleed-start-panel',
            label: 'Start panel, padding=0',
            layout: (view(Layout, { padding: 0, start: panel(), content: view(LayoutContent, { 'data-content-inset': 'full-bleed-start-panel' }, [body()]) })),
        },
        {
            id: 'content-width-start-panel',
            label: 'contentWidth=240, start panel, padding=6',
            layout: (view(Layout, {
                padding: 6,
                contentWidth: 240,
                header: view(LayoutHeader, { hasDivider: true }, [
                    view('h3', { ...styleProps(styles.heading) }, ['Header']),
                ]),
                start: panel(),
                content: view(LayoutContent, { 'data-content-inset': 'content-width-start-panel' }, [body()]),
            })),
        },
        {
            id: 'nested',
            label: 'Nested Layout under a header without divider',
            layout: (view(Layout, {
                padding: 6,
                header: view(LayoutHeader, null, [
                    view('h3', { ...styleProps(styles.heading) }, ['Outer header']),
                ]),
                content: view(LayoutContent, { padding: 0 }, [
                    view(Layout, {
                        header: view(LayoutHeader, { hasDivider: true }, [
                            view('p', { ...styleProps(styles.bodyText) }, ['Inner header']),
                        ]),
                        content: view(LayoutContent, { 'data-content-inset': 'nested' }, [body()]),
                    }),
                ]),
            })),
        },
    ];
    return (view(VStack, { gap: 4, xstyle: styles.storySection }, [
        view(HStack, { gap: 4, wrap: 'wrap' }, [
            cases.map(({ id, label, layout }) => (view(VStack, { key: id, gap: 2 }, [
                view('p', { ...styleProps(styles.subheading) }, [label]),
                view('div', { ...styleProps(styles.cwContainer, styles.insetFrame) }, [layout]),
            ]))),
        ]),
    ]));
};
export const footerStates = () => {
    const body = () => view('p', { ...styleProps(styles.bodyText) }, ['Content area.']);
    const tallBody = () => (view(VStack, { gap: 2 }, [
        Array.from({ length: 12 }, (_, index) => (view('p', { key: index, ...styleProps(styles.bodyText) }, ['Row ', index + 1]))),
        view(Button, { label: 'Load more', variant: 'secondary' }, ['Load more']),
    ]));
    const footerText = () => view('p', { ...styleProps(styles.bodyText) }, ['Footer']);
    const cases = [
        {
            id: 'automatic',
            label: 'No divider, padding=6',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), footer: view(LayoutFooter, { 'data-footer-case': 'automatic' }, [footerText()]) })),
        },
        {
            id: 'divider',
            label: 'hasDivider, padding=6',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), footer: view(LayoutFooter, { hasDivider: true, 'data-footer-case': 'divider' }, [footerText()]) })),
        },
        {
            id: 'layout-default',
            label: 'Layout defaultHasDividers',
            layout: (view(Layout, { padding: 6, defaultHasDividers: true, content: view(LayoutContent, null, [body()]), footer: view(LayoutFooter, { 'data-footer-case': 'layout-default' }, [footerText()]) })),
        },
        {
            id: 'explicit-off',
            label: 'Layout defaultHasDividers, hasDivider={false}',
            layout: (view(Layout, { padding: 6, defaultHasDividers: true, content: view(LayoutContent, null, [body()]), footer: view(LayoutFooter, { hasDivider: false, 'data-footer-case': 'explicit-off' }, [footerText()]) })),
        },
        {
            id: 'padding-2',
            label: 'hasDivider, footer padding=2',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), footer: view(LayoutFooter, { hasDivider: true, padding: 2, 'data-footer-case': 'padding-2' }, [footerText()]) })),
        },
        {
            id: 'full-bleed',
            label: 'hasDivider, footer padding=0',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), footer: view(LayoutFooter, { hasDivider: true, padding: 0, 'data-footer-case': 'full-bleed' }, [footerText()]) })),
        },
        {
            id: 'height',
            label: 'hasDivider, height=72 below overflowing content',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [tallBody()]), footer: view(LayoutFooter, { hasDivider: true, height: 72, 'data-footer-case': 'height' }, [footerText()]) })),
        },
        {
            id: 'content-width',
            label: 'hasDivider, Layout contentWidth=240',
            layout: (view(Layout, { padding: 6, contentWidth: 240, content: view(LayoutContent, null, [body()]), footer: view(LayoutFooter, { hasDivider: true, 'data-footer-case': 'content-width' }, [footerText()]) })),
        },
        {
            id: 'nested',
            label: 'Nested Layout above an outer footer without divider',
            layout: (view(Layout, {
                padding: 6,
                content: view(LayoutContent, { padding: 0 }, [
                    view(Layout, { content: view(LayoutContent, null, [body()]), footer: view(LayoutFooter, { hasDivider: true, 'data-footer-case': 'nested' }, [footerText()]) }),
                ]),
                footer: view(LayoutFooter, null, [footerText()]),
            })),
        },
        {
            id: 'caller-attribute',
            label: 'No divider, caller data-divider="false"',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), footer: view(LayoutFooter, { 'data-divider': 'false', 'data-footer-case': 'caller-attribute' }, [footerText()]) })),
        },
    ];
    return (view(VStack, { gap: 4, xstyle: styles.storySection }, [
        view(HStack, { gap: 4, wrap: 'wrap' }, [
            cases.map(({ id, label, layout }) => (view(VStack, { key: id, gap: 2 }, [
                view('p', { ...styleProps(styles.subheading) }, [label]),
                view('div', { ...styleProps(styles.cwContainer, styles.insetFrame) }, [layout]),
            ]))),
        ]),
    ]));
};
export const headerStates = () => {
    const body = () => view('p', { ...styleProps(styles.bodyText) }, ['Content area.']);
    const tallBody = () => (view(VStack, { gap: 2 }, [
        Array.from({ length: 12 }, (_, index) => (view('p', { key: index, ...styleProps(styles.bodyText) }, ['Row ', index + 1]))),
        view(Button, { label: 'Load more', variant: 'secondary' }, ['Load more']),
    ]));
    const headerText = () => view('p', { ...styleProps(styles.bodyText) }, ['Header']);
    const cases = [
        {
            id: 'automatic',
            label: 'No divider, padding=6',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { 'data-header-case': 'automatic' }, [headerText()]) })),
        },
        {
            id: 'divider',
            label: 'hasDivider, padding=6',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { hasDivider: true, 'data-header-case': 'divider' }, [headerText()]) })),
        },
        {
            id: 'layout-default',
            label: 'Layout defaultHasDividers',
            layout: (view(Layout, { padding: 6, defaultHasDividers: true, content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { 'data-header-case': 'layout-default' }, [headerText()]) })),
        },
        {
            id: 'explicit-off',
            label: 'Layout defaultHasDividers, hasDivider={false}',
            layout: (view(Layout, { padding: 6, defaultHasDividers: true, content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { hasDivider: false, 'data-header-case': 'explicit-off' }, [headerText()]) })),
        },
        {
            id: 'padding-2',
            label: 'hasDivider, header padding=2',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { hasDivider: true, padding: 2, 'data-header-case': 'padding-2' }, [headerText()]) })),
        },
        {
            id: 'full-bleed',
            label: 'hasDivider, header padding=0',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { hasDivider: true, padding: 0, 'data-header-case': 'full-bleed' }, [headerText()]) })),
        },
        {
            id: 'height',
            label: 'hasDivider, height=72 above overflowing content',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [tallBody()]), header: view(LayoutHeader, { hasDivider: true, height: 72, 'data-header-case': 'height' }, [headerText()]) })),
        },
        {
            id: 'content-width',
            label: 'hasDivider, Layout contentWidth=240',
            layout: (view(Layout, { padding: 6, contentWidth: 240, content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { hasDivider: true, 'data-header-case': 'content-width' }, [headerText()]) })),
        },
        {
            id: 'padding-block-end',
            label: 'hasDivider, paddingBlockEnd=0',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { hasDivider: true, paddingBlockEnd: 0, 'data-header-case': 'padding-block-end' }, [headerText()]) })),
        },
        {
            id: 'nested',
            label: 'Nested Layout below an outer header without divider',
            layout: (view(Layout, {
                padding: 6,
                content: view(LayoutContent, { padding: 0 }, [
                    view(Layout, { content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { hasDivider: true, 'data-header-case': 'nested' }, [headerText()]) }),
                ]),
                header: view(LayoutHeader, null, [headerText()]),
            })),
        },
        {
            id: 'caller-attribute',
            label: 'No divider, caller data-divider="false"',
            layout: (view(Layout, { padding: 6, content: view(LayoutContent, null, [body()]), header: view(LayoutHeader, { 'data-divider': 'false', 'data-header-case': 'caller-attribute' }, [headerText()]) })),
        },
    ];
    return (view(VStack, { gap: 4, xstyle: styles.storySection }, [
        view(HStack, { gap: 4, wrap: 'wrap' }, [
            cases.map(({ id, label, layout }) => (view(VStack, { key: id, gap: 2 }, [
                view('p', { ...styleProps(styles.subheading) }, [label]),
                view('div', { ...styleProps(styles.cwContainer, styles.insetFrame) }, [layout]),
            ]))),
        ]),
    ]));
};
export const panelStates = () => {
    const body = () => view('p', { ...styleProps(styles.bodyText) }, ['Content area.']);
    const panelText = () => view('p', { ...styleProps(styles.bodyText) }, ['Panel']);
    const rows = Array.from({ length: 12 }, (_, index) => (view('p', { key: index, ...styleProps(styles.bodyText) }, ['Item ', index + 1])));
    const cases = [
        {
            id: 'start-automatic',
            label: 'Start, no divider, padding=6',
            layout: (view(Layout, { padding: 6, start: view(LayoutPanel, { width: 120, 'data-panel-case': 'start-automatic' }, [panelText()]), content: view(LayoutContent, null, [body()]) })),
        },
        {
            id: 'start-divider',
            label: 'Start, hasDivider, padding=6',
            layout: (view(Layout, { padding: 6, start: view(LayoutPanel, { width: 120, hasDivider: true, 'data-panel-case': 'start-divider' }, [panelText()]), content: view(LayoutContent, null, [body()]) })),
        },
        {
            id: 'end-automatic',
            label: 'End, no divider, padding=6',
            layout: (view(Layout, { padding: 6, end: view(LayoutPanel, { width: 120, 'data-panel-case': 'end-automatic' }, [panelText()]), content: view(LayoutContent, null, [body()]) })),
        },
        {
            id: 'end-divider',
            label: 'End, hasDivider, padding=6',
            layout: (view(Layout, { padding: 6, end: view(LayoutPanel, { width: 120, hasDivider: true, 'data-panel-case': 'end-divider' }, [panelText()]), content: view(LayoutContent, null, [body()]) })),
        },
        {
            id: 'header-footer',
            label: 'Start, hasDivider, with header and footer',
            layout: (view(Layout, {
                padding: 6,
                header: view(LayoutHeader, { hasDivider: true }, [
                    view('p', { ...styleProps(styles.bodyText) }, ['Header']),
                ]),
                start: view(LayoutPanel, { width: 120, hasDivider: true, 'data-panel-case': 'header-footer' }, [panelText()]),
                content: view(LayoutContent, null, [body()]),
                footer: view(LayoutFooter, { hasDivider: true }, [
                    view('p', { ...styleProps(styles.bodyText) }, ['Footer']),
                ]),
            })),
        },
        {
            id: 'bleed-child',
            label: 'Start, hasDivider, full-bleed Divider inside',
            layout: (view(Layout, {
                padding: 6,
                start: view(LayoutPanel, { width: 160, hasDivider: true, 'data-panel-case': 'bleed-child' }, [
                    panelText,
                    view(Divider, { isFullBleed: true }),
                    panelText,
                ]),
                content: view(LayoutContent, null, [body()]),
            })),
        },
        {
            id: 'padding-2',
            label: 'Start, hasDivider, panel padding=2',
            layout: (view(Layout, { padding: 6, start: view(LayoutPanel, { width: 120, hasDivider: true, padding: 2, 'data-panel-case': 'padding-2' }, [panelText()]), content: view(LayoutContent, null, [body()]) })),
        },
        {
            id: 'full-bleed',
            label: 'Start, hasDivider, panel padding=0',
            layout: (view(Layout, { padding: 6, start: view(LayoutPanel, { width: 120, hasDivider: true, padding: 0, 'data-panel-case': 'full-bleed' }, [panelText()]), content: view(LayoutContent, null, [body()]) })),
        },
        {
            id: 'width-string',
            label: 'Start, hasDivider, width="10rem"',
            layout: (view(Layout, { padding: 6, start: view(LayoutPanel, { width: '10rem', hasDivider: true, 'data-panel-case': 'width-string' }, [panelText()]), content: view(LayoutContent, null, [body()]) })),
        },
        {
            id: 'landmark',
            label: 'Start, role="navigation", label="Sections"',
            layout: (view(Layout, {
                padding: 6,
                start: view(LayoutPanel, {
                    width: 120,
                    hasDivider: true,
                    role: 'navigation',
                    label: 'Sections',
                    'data-panel-case': 'landmark',
                }, [panelText()]),
                content: view(LayoutContent, null, [body()]),
            })),
        },
        {
            id: 'scrolling',
            label: 'Start, overflowing content',
            layout: (view(Layout, {
                padding: 6,
                start: view(LayoutPanel, { width: 120, hasDivider: true, 'data-panel-case': 'scrolling' }, [
                    view(VStack, { gap: 2 }, [
                        rows,
                        view(Button, { label: 'More', variant: 'secondary' }, ['More']),
                    ]),
                ]),
                content: view(LayoutContent, null, [body()]),
            })),
        },
        {
            id: 'not-scrollable',
            label: 'Start, overflowing content, isScrollable={false}',
            layout: (view(Layout, {
                padding: 6,
                start: view(LayoutPanel, { width: 120, hasDivider: true, isScrollable: false, 'data-panel-case': 'not-scrollable' }, [
                    view(VStack, { gap: 2 }, [rows]),
                ]),
                content: view(LayoutContent, null, [body()]),
            })),
        },
    ];
    return (view(VStack, { gap: 4, xstyle: styles.storySection }, [
        view(HStack, { gap: 4, wrap: 'wrap' }, [
            cases.map(({ id, label, layout }) => (view(VStack, { key: id, gap: 2 }, [
                view('p', { ...styleProps(styles.subheading) }, [label]),
                view('div', { ...styleProps(styles.cwContainer, styles.insetFrame) }, [layout]),
            ]))),
        ]),
    ]));
};
