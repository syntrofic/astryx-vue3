// Copyright (c) Meta Platforms, Inc. and affiliates.
import { Fragment, h, ref, type Component, type FunctionalComponent, type VNodeChild } from 'vue';
import { Button } from '@syntrofic/core/Button';
import { Card } from '@syntrofic/core/Card';
import { Layout, LayoutContent, LayoutHeader, VStack } from '@syntrofic/core/Layout';
import { Section } from '@syntrofic/core/Section';
import { Tab, TabList } from '@syntrofic/core/TabList';
import { Heading, Text } from '@syntrofic/core/Text';
import { Toolbar } from '@syntrofic/core/Toolbar';
import {ArrowLeftIcon, BellIcon, ChevronLeftIcon, ChevronRightIcon, Cog6ToothIcon, EllipsisHorizontalIcon,
  FunnelIcon, MagnifyingGlassIcon, PlusIcon, ShareIcon, Squares2X2Icon} from './toolbarStoryIcons';
import type { Fixture } from './storyCatalog';
import { story } from './tableSatelliteStoryHelpers';
function view(tag: string | Component, props: Record<string, unknown> | null = null, children?: VNodeChild[]) {
    if (tag === Fragment)
        return h(Fragment, props, children);
    if (typeof tag === 'string')
        return h(tag, props, children);
    return h(tag, props, children ? { default: () => children } : undefined);
}
const AlignmentGuide: FunctionalComponent<{
    label: string;
}> = ({ label }, { slots }) => h('div', [
    h('div', { style: { marginBottom: '8px', fontSize: '12px', color: 'var(--color-text-secondary)' } }, label),
    slots.default?.(),
]);
const BodyContent: FunctionalComponent<{
    lines?: number;
}> = ({ lines = 3 }) => h(VStack, { gap: 2 }, { default: () => Array.from({ length: lines }, (_, index) => h(Text, { key: index, type: 'body' }, { default: () => index === 0
            ? 'Body content should align with the toolbar text or button labels above.'
            : 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.' })) });
const ghostButtonsBothEdges = () => (view(VStack, { gap: 4 }, [
    (['sm', 'md', 'lg'] as const).map(size => (view(AlignmentGuide, { key: size, label: `size="${size}"` }, [
        view(Card, { width: 600 }, [
            view(Toolbar, {
                label: `Ghost buttons ${size}`,
                size: size,
                dividers: ['bottom'],
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                    view(Button, { label: 'Edit', variant: 'ghost' }),
                    view(Button, { label: 'Share', variant: 'ghost' }),
                ]),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Filter', variant: 'ghost', icon: view(FunnelIcon), isIconOnly: true }),
                    view(Button, { label: 'Settings', variant: 'ghost', icon: view(Cog6ToothIcon), isIconOnly: true }),
                ]),
            }),
            view(Section, null, [
                view(BodyContent),
            ]),
        ]),
    ]))),
]));
const solidButtonsBothEdges = () => (view(VStack, { gap: 4 }, [
    (['sm', 'md', 'lg'] as const).map(size => (view(AlignmentGuide, { key: size, label: `size="${size}"` }, [
        view(Card, { width: 600 }, [
            view(Toolbar, {
                label: `Solid buttons ${size}`,
                size: size,
                dividers: ['bottom'],
                startContent: view(Button, { label: 'New item', icon: view(PlusIcon) }),
                endContent: view(Button, { label: 'Save' }),
            }),
            view(Section, null, [
                view(BodyContent),
            ]),
        ]),
    ]))),
]));
const ghostStartSolidEnd = () => (view(VStack, { gap: 4 }, [
    (['sm', 'md', 'lg'] as const).map(size => (view(AlignmentGuide, { key: size, label: `size="${size}"` }, [
        view(Card, { width: 600 }, [
            view(Toolbar, {
                label: `Mixed ${size}`,
                size: size,
                dividers: ['bottom'],
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                    view(Button, { label: 'Edit', variant: 'ghost' }),
                ]),
                endContent: view(Button, { label: 'Save' }),
            }),
            view(Section, null, [
                view(BodyContent),
            ]),
        ]),
    ]))),
]));
const solidStartGhostEnd = () => (view(VStack, { gap: 4 }, [
    (['sm', 'md', 'lg'] as const).map(size => (view(AlignmentGuide, { key: size, label: `size="${size}"` }, [
        view(Card, { width: 600 }, [
            view(Toolbar, {
                label: `Mixed ${size}`,
                size: size,
                dividers: ['bottom'],
                startContent: view(Button, { label: 'New item', icon: view(PlusIcon) }),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Filter', variant: 'ghost', icon: view(FunnelIcon), isIconOnly: true }),
                    view(Button, { label: 'More', variant: 'ghost', icon: view(EllipsisHorizontalIcon), isIconOnly: true }),
                ]),
            }),
            view(Section, null, [
                view(BodyContent),
            ]),
        ]),
    ]))),
]));
const headingStartGhostEnd = () => (view(VStack, { gap: 4 }, [
    (['sm', 'md', 'lg'] as const).map(size => (view(AlignmentGuide, { key: size, label: `size="${size}"` }, [
        view(Card, { width: 600 }, [
            view(Toolbar, {
                label: `Heading ${size}`,
                size: size,
                dividers: ['bottom'],
                startContent: view(Heading, { level: 4 }, ['Section Title']),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Filter', variant: 'ghost', icon: view(FunnelIcon), isIconOnly: true }),
                    view(Button, { label: 'Add', variant: 'ghost', icon: view(PlusIcon), isIconOnly: true }),
                ]),
            }),
            view(Section, null, [
                view(BodyContent),
            ]),
        ]),
    ]))),
]));
const textStartGhostEnd = () => (view(Card, { width: 600 }, [
    view(Toolbar, {
        label: 'Text start',
        dividers: ['bottom'],
        startContent: view(Text, { type: 'body', weight: 'bold' }, ['3 items selected']),
        endContent: view(Fragment, null, [
            view(Button, { label: 'Delete', variant: 'ghost' }),
            view(Button, { label: 'Archive', variant: 'ghost' }),
        ]),
    }),
    view(Section, null, [
        view(BodyContent),
    ]),
]));
const headingStartSolidEnd = () => (view(Card, { width: 600 }, [
    view(Toolbar, { label: 'Heading solid', dividers: ['bottom'], startContent: view(Heading, { level: 4 }, ['Project Settings']), endContent: view(Button, { label: 'Save changes' }) }),
    view(Section, null, [
        view(BodyContent),
    ]),
]));
const layoutNoContentWidth = () => (view('div', { style: { height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' } }, [
    view(Layout, {
        header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
            view(Toolbar, {
                label: 'App header',
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Menu', variant: 'ghost', icon: view(Squares2X2Icon), isIconOnly: true }),
                    view(Heading, { level: 4 }, ['Dashboard']),
                ]),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Search', variant: 'ghost', icon: view(MagnifyingGlassIcon), isIconOnly: true }),
                    view(Button, { label: 'Notifications', variant: 'ghost', icon: view(BellIcon), isIconOnly: true }),
                    view(Button, { label: 'Settings', variant: 'ghost', icon: view(Cog6ToothIcon), isIconOnly: true }),
                ]),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 6 }),
        ]),
    }),
]));
const layoutNoContentWidthSolid = () => (view('div', { style: { height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' } }, [
    view(Layout, {
        header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
            view(Toolbar, {
                label: 'App header',
                startContent: view(Heading, { level: 4 }, ['Dashboard']),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Cancel', variant: 'secondary' }),
                    view(Button, { label: 'Save' }),
                ]),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 6 }),
        ]),
    }),
]));
const layoutWithContentWidth = () => (view('div', { style: { height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' } }, [
    view(Layout, {
        contentWidth: 640,
        header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
            view(Toolbar, {
                label: 'Page header',
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                    view(Heading, { level: 4 }, ['Settings']),
                ]),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Search', variant: 'ghost', icon: view(MagnifyingGlassIcon), isIconOnly: true }),
                    view(Button, { label: 'More', variant: 'ghost', icon: view(EllipsisHorizontalIcon), isIconOnly: true }),
                ]),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 6 }),
        ]),
    }),
]));
const layoutWithContentWidthSolid = () => (view('div', { style: { height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' } }, [
    view(Layout, {
        contentWidth: 640,
        header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
            view(Toolbar, {
                label: 'Page header',
                startContent: view(Heading, { level: 4 }, ['Settings']),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Cancel', variant: 'secondary' }),
                    view(Button, { label: 'Save' }),
                ]),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 6 }),
        ]),
    }),
]));
const layoutWithContentWidthMixed = () => (view('div', { style: { height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' } }, [
    view(Layout, {
        contentWidth: 640,
        header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
            view(Toolbar, {
                label: 'Page header',
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                    view(Heading, { level: 4 }, ['Edit Project']),
                ]),
                endContent: view(Button, { label: 'Save changes' }),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 6 }),
        ]),
    }),
]));
const layoutContentWidth960 = () => (view('div', { style: { height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' } }, [
    view(Layout, {
        contentWidth: 960,
        header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
            view(Toolbar, {
                label: 'Dashboard header',
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ChevronLeftIcon), isIconOnly: true }),
                    view(Heading, { level: 4 }, ['Analytics Dashboard']),
                ]),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Share', variant: 'ghost', icon: view(ShareIcon), isIconOnly: true }),
                    view(Button, { label: 'Settings', variant: 'ghost', icon: view(Cog6ToothIcon), isIconOnly: true }),
                ]),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 6 }),
        ]),
    }),
]));
const layoutWithPadding = () => (view('div', { style: { height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' } }, [
    view(Layout, {
        padding: 4,
        header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
            view(Toolbar, {
                label: 'Padded layout header',
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                    view(Heading, { level: 4 }, ['Padded Layout']),
                ]),
                endContent: view(Button, { label: 'Settings', variant: 'ghost', icon: view(Cog6ToothIcon), isIconOnly: true }),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 6 }),
        ]),
    }),
]));
const layoutWithPaddingAndContentWidth = () => (view('div', { style: { height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' } }, [
    view(Layout, {
        padding: 4,
        contentWidth: 640,
        header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
            view(Toolbar, {
                label: 'Padded constrained header',
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                    view(Heading, { level: 4 }, ['Constrained + Padded']),
                ]),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Share', variant: 'ghost', icon: view(ShareIcon), isIconOnly: true }),
                    view(Button, { label: 'Settings', variant: 'ghost', icon: view(Cog6ToothIcon), isIconOnly: true }),
                ]),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 6 }),
        ]),
    }),
]));
const layoutHeaderDefaultPadding = () => (view('div', { style: { height: '400px', border: '1px solid #e0e0e0', borderRadius: '8px' } }, [
    view(Layout, {
        header: view(LayoutHeader, { hasDivider: true }, [
            view(Toolbar, {
                label: 'Double padded?',
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                    view(Heading, { level: 4 }, ['Double Padding Check']),
                ]),
                endContent: view(Button, { label: 'Settings', variant: 'ghost', icon: view(Cog6ToothIcon), isIconOnly: true }),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 4 }),
        ]),
    }),
]));
const sideBySideComparison = () => (view('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' } }, [
    view(AlignmentGuide, { label: 'Ghost buttons (should align flush)' }, [
        view(Card, null, [
            view(Toolbar, {
                label: 'Ghost',
                dividers: ['bottom'],
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                    view(Button, { label: 'Edit', variant: 'ghost' }),
                ]),
                endContent: view(Button, { label: 'More', variant: 'ghost', icon: view(EllipsisHorizontalIcon), isIconOnly: true }),
            }),
            view(Section, null, [
                view(BodyContent),
            ]),
        ]),
    ]),
    view(AlignmentGuide, { label: 'Solid buttons (natural padding)' }, [
        view(Card, null, [
            view(Toolbar, { label: 'Solid', dividers: ['bottom'], startContent: view(Button, { label: 'New', icon: view(PlusIcon) }), endContent: view(Button, { label: 'Save' }) }),
            view(Section, null, [
                view(BodyContent),
            ]),
        ]),
    ]),
]));
const threeSlotGhostEdges = () => (view(VStack, { gap: 4 }, [
    (['sm', 'md', 'lg'] as const).map(size => (view(AlignmentGuide, { key: size, label: `size="${size}"` }, [
        view(Card, { width: 700 }, [
            view(Toolbar, {
                label: `Three slot ${size}`,
                size: size,
                dividers: ['bottom'],
                startContent: view(Button, { label: 'Back', variant: 'ghost', icon: view(ChevronLeftIcon), isIconOnly: true }),
                centerContent: view(Heading, { level: 4 }, ['Document Title']),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Share', variant: 'ghost', icon: view(ShareIcon), isIconOnly: true }),
                    view(Button, { label: 'More', variant: 'ghost', icon: view(EllipsisHorizontalIcon), isIconOnly: true }),
                ]),
            }),
            view(Section, null, [
                view(BodyContent),
            ]),
        ]),
    ]))),
]));
const threeSlotMixed = () => (view(Card, { width: 700 }, [
    view(Toolbar, {
        label: 'Mixed three slot',
        dividers: ['bottom'],
        startContent: view(Button, { label: 'Back', variant: 'ghost', icon: view(ChevronLeftIcon), isIconOnly: true }),
        centerContent: view(Heading, { level: 4 }, ['Page Title']),
        endContent: view(Fragment, null, [
            view(Button, { label: 'Cancel', variant: 'secondary' }),
            view(Button, { label: 'Publish' }),
        ]),
    }),
    view(Section, null, [
        view(BodyContent),
    ]),
]));
const stackedVariants = () => (view(Card, { width: 700 }, [
    view(Toolbar, {
        label: 'Ghost both',
        size: 'sm',
        dividers: ['bottom'],
        startContent: view(Fragment, null, [
            view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
            view(Heading, { level: 4 }, ['Ghost + Heading']),
        ]),
        endContent: view(Button, { label: 'Settings', variant: 'ghost', icon: view(Cog6ToothIcon), isIconOnly: true }),
    }),
    view(Toolbar, {
        label: 'Solid both',
        size: 'sm',
        dividers: ['bottom'],
        startContent: view(Button, { label: 'Add', size: 'sm', icon: view(PlusIcon) }),
        endContent: view(Button, { label: 'Save', size: 'sm' }),
    }),
    view(Toolbar, {
        label: 'Ghost start solid end',
        size: 'sm',
        dividers: ['bottom'],
        startContent: view(Button, { label: 'Back', variant: 'ghost', icon: view(ChevronLeftIcon), isIconOnly: true }),
        endContent: view(Button, { label: 'Next', size: 'sm', icon: view(ChevronRightIcon) }),
    }),
    view(Toolbar, {
        label: 'Text start ghost end',
        size: 'sm',
        dividers: ['bottom'],
        startContent: view(Text, { type: 'body', weight: 'bold' }, ['Selection mode']),
        endContent: view(Button, { label: 'Done', variant: 'ghost' }),
    }),
    view(Section, null, [
        view(BodyContent, { lines: 2 }),
    ]),
]));
const cardLayoutContentWidthToolbar = () => (view(VStack, { gap: 4 }, [
    view(AlignmentGuide, { label: 'contentWidth=640, ghost buttons' }, [
        view(Card, { width: 900 }, [
            view(Layout, {
                contentWidth: 640,
                header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
                    view(Toolbar, {
                        label: 'Card layout header',
                        startContent: view(Fragment, null, [
                            view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                            view(Heading, { level: 4 }, ['Project Settings']),
                        ]),
                        endContent: view(Fragment, null, [
                            view(Button, { label: 'Search', variant: 'ghost', icon: view(MagnifyingGlassIcon), isIconOnly: true }),
                            view(Button, { label: 'Settings', variant: 'ghost', icon: view(Cog6ToothIcon), isIconOnly: true }),
                        ]),
                    }),
                ]),
                content: view(LayoutContent, null, [
                    view(BodyContent, { lines: 4 }),
                ]),
            }),
        ]),
    ]),
    view(AlignmentGuide, { label: 'contentWidth=640, mixed (ghost start, solid end)' }, [
        view(Card, { width: 900 }, [
            view(Layout, {
                contentWidth: 640,
                header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
                    view(Toolbar, {
                        label: 'Card layout header',
                        startContent: view(Fragment, null, [
                            view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                            view(Heading, { level: 4 }, ['Edit Document']),
                        ]),
                        endContent: view(Button, { label: 'Save changes' }),
                    }),
                ]),
                content: view(LayoutContent, null, [
                    view(BodyContent, { lines: 4 }),
                ]),
            }),
        ]),
    ]),
    view(AlignmentGuide, { label: 'contentWidth=640, heading start, no end' }, [
        view(Card, { width: 900 }, [
            view(Layout, {
                contentWidth: 640,
                header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
                    view(Toolbar, { label: 'Card layout header', startContent: view(Heading, { level: 4 }, ['Notifications']) }),
                ]),
                content: view(LayoutContent, null, [
                    view(BodyContent, { lines: 4 }),
                ]),
            }),
        ]),
    ]),
]));
const cardSmallPaddingLayoutToolbar = () => (view(Card, { width: 700, padding: 3 }, [
    view(Layout, {
        header: view(LayoutHeader, { hasDivider: true, padding: 0 }, [
            view(Toolbar, {
                label: 'Card header',
                startContent: view(Fragment, null, [
                    view(Button, { label: 'Back', variant: 'ghost', icon: view(ArrowLeftIcon), isIconOnly: true }),
                    view(Heading, { level: 4 }, ['Project Settings']),
                ]),
                endContent: view(Fragment, null, [
                    view(Button, { label: 'Search', variant: 'ghost', icon: view(MagnifyingGlassIcon), isIconOnly: true }),
                    view(Button, { label: 'Settings', variant: 'ghost', icon: view(Cog6ToothIcon), isIconOnly: true }),
                ]),
            }),
        ]),
        content: view(LayoutContent, null, [
            view(BodyContent, { lines: 4 }),
        ]),
    }),
]));
const withTabs = () => {
    const tab = ref('overview');
    const setTab = (value: string) => { tab.value = value; };
    return () => (view(VStack, { gap: 4 }, [
        (['sm', 'md', 'lg'] as const).map(size => (view(AlignmentGuide, { key: size, label: `size="${size}"` }, [
            view(Card, { width: 700 }, [
                view(Toolbar, {
                    label: `Tab toolbar ${size}`,
                    size: size,
                    dividers: ['bottom'],
                    startContent: view(TabList, { value: tab.value, onChange: setTab, 'aria-label': `Tab toolbar tabs (${size})` }, [
                        view(Tab, { value: 'overview', label: 'Overview' }),
                        view(Tab, { value: 'analytics', label: 'Analytics' }),
                        view(Tab, { value: 'settings', label: 'Settings' }),
                    ]),
                    endContent: view(Fragment, null, [
                        view(Button, { label: 'Filter', variant: 'ghost', icon: view(FunnelIcon), isIconOnly: true }),
                        view(Button, { label: 'Add', variant: 'ghost', icon: view(PlusIcon), isIconOnly: true }),
                    ]),
                }),
                view(Section, null, [
                    view(BodyContent),
                ]),
            ]),
        ]))),
    ]));
};
export default [
    story('GhostButtonsBothEdges', () => ghostButtonsBothEdges, { title: 'Ghost buttons: start + end' }),
    story('SolidButtonsBothEdges', () => solidButtonsBothEdges, { title: 'Solid buttons: start + end' }),
    story('GhostStartSolidEnd', () => ghostStartSolidEnd, { title: 'Mixed: ghost start, solid end' }),
    story('SolidStartGhostEnd', () => solidStartGhostEnd, { title: 'Mixed: solid start, ghost end' }),
    story('HeadingStartGhostEnd', () => headingStartGhostEnd, { title: 'Heading start + ghost end' }),
    story('TextStartGhostEnd', () => textStartGhostEnd, { title: 'Text start + ghost end' }),
    story('HeadingStartSolidEnd', () => headingStartSolidEnd, { title: 'Heading start + solid end' }),
    story('LayoutNoContentWidth', () => layoutNoContentWidth, { title: 'Layout: no contentWidth, ghost buttons' }),
    story('LayoutNoContentWidthSolid', () => layoutNoContentWidthSolid, { title: 'Layout: no contentWidth, solid buttons' }),
    story('LayoutWithContentWidth', () => layoutWithContentWidth, { title: 'Layout: contentWidth=640, ghost buttons' }),
    story('LayoutWithContentWidthSolid', () => layoutWithContentWidthSolid, { title: 'Layout: contentWidth=640, solid buttons' }),
    story('LayoutWithContentWidthMixed', () => layoutWithContentWidthMixed, { title: 'Layout: contentWidth=640, mixed' }),
    story('LayoutContentWidth960', () => layoutContentWidth960, { title: 'Layout: contentWidth=960, ghost buttons' }),
    story('LayoutWithPadding', () => layoutWithPadding, { title: 'Layout: padding=4, ghost buttons' }),
    story('LayoutWithPaddingAndContentWidth', () => layoutWithPaddingAndContentWidth, { title: 'Layout: padding=4 + contentWidth=640' }),
    story('LayoutHeaderDefaultPadding', () => layoutHeaderDefaultPadding, { title: 'Layout: header default padding + toolbar' }),
    story('SideBySideComparison', () => sideBySideComparison, { title: 'Comparison: ghost vs solid alignment' }),
    story('ThreeSlotGhostEdges', () => threeSlotGhostEdges, { title: 'Three-slot: ghost edges + center heading' }),
    story('ThreeSlotMixed', () => threeSlotMixed, { title: 'Three-slot: ghost start, solid end' }),
    story('StackedVariants', () => stackedVariants, { title: 'Stress: stacked toolbar variants' }),
    story('CardLayoutContentWidthToolbar', () => cardLayoutContentWidthToolbar, { title: 'Card > Layout(contentWidth) > Toolbar header' }),
    story('CardSmallPaddingLayoutToolbar', () => cardSmallPaddingLayoutToolbar, { title: 'Card(12px) > Layout > Toolbar + body' }),
    story('WithTabs', withTabs, { title: 'Tabs in toolbar (all sizes)' }),
] satisfies readonly Fixture[];
