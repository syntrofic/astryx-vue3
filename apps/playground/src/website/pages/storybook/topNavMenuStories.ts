// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type Component} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {
  TopNavMegaMenu, TopNavMegaMenuFeaturedCard, TopNavMegaMenuItem, TopNavMenu, type TopNavMenuItemData,
} from '@syntrofic/core/TopNav';
import {BoltIcon, ChartBarIcon, CodeBracketIcon, CubeIcon, GlobeAltIcon, ShieldCheckIcon, UserCircleIcon} from './navigationStoryIcons';
import type {Fixture} from './storyCatalog';
import {fullNavStory, navBar, navHeading, navItem, sizedIcon, utilityButton} from './topNavStorySupport';

function menuItem(title: string, description: string, icon: Component, href: string): TopNavMenuItemData {
  return {title, description, icon: sizedIcon(icon, 20), href};
}

const homeLink = {headingHref: '#'};
const products = () => [
  menuItem('Analytics', 'Track and analyze user behavior', ChartBarIcon, '#analytics'),
  menuItem('Security', 'Enterprise-grade protection', ShieldCheckIcon, '#security'),
  menuItem('Automation', 'Streamline your workflows', BoltIcon, '#automation'),
  menuItem('Developer Tools', 'APIs, SDKs, and CLI tools', CodeBracketIcon, '#dev-tools'),
];
const expandedProducts = () => [
  menuItem('Analytics', 'Track and analyze user behavior across your apps', ChartBarIcon, '#analytics'),
  menuItem('Security', 'Enterprise-grade protection for your data', ShieldCheckIcon, '#security'),
  menuItem('Automation', 'Streamline workflows with intelligent tools', BoltIcon, '#automation'),
  menuItem('Developer Tools', 'APIs, SDKs, and CLI for integration', CodeBracketIcon, '#dev-tools'),
  menuItem('Global Network', 'Low-latency edge infra in 40+ regions', GlobeAltIcon, '#network'),
];
const features = () => [
  menuItem('Dashboard', 'Overview of your key metrics', ChartBarIcon, '#'),
  menuItem('Integrations', 'Connect with your favorite tools', CodeBracketIcon, '#'),
  menuItem('API Access', 'Programmatic access to all features', GlobeAltIcon, '#'),
];

function megaItems(items: TopNavMenuItemData[]) {
  return items.map(item => h(TopNavMegaMenuItem, {...item, key: item.title}));
}

const stories: readonly Fixture[] = [
  fullNavStory('Default', label => navBar(label, {
    heading: navHeading('My App', CubeIcon, homeLink),
    startContent: [navItem('Home', {isSelected: true}), h(TopNavMenu, {label: 'Products', items: products()}), navItem('Pricing')],
    endContent: utilityButton('Profile'),
  })),
  fullNavStory('ActionItems', (label, log) => navBar(label, {
    heading: navHeading('My App', undefined, homeLink),
    startContent: h(TopNavMenu, {label: 'Actions', items: [
      {title: 'Invite teammates', description: 'Send an invite by email', icon: sizedIcon(UserCircleIcon, 20),
        onClick: () => log('Invite teammates', undefined)},
      {title: 'Run automation', description: 'Start the default workflow', icon: sizedIcon(BoltIcon, 20),
        onClick: () => log('Run automation', undefined)},
    ]}),
  })),
  fullNavStory('MultipleMenus', label => navBar(label, {
    heading: navHeading('Platform', undefined, homeLink),
    startContent: [
      h(TopNavMenu, {label: 'Products', items: [
        menuItem('Analytics', 'Track behavior', ChartBarIcon, '#'),
        menuItem('Security', 'Enterprise protection', ShieldCheckIcon, '#'),
      ]}),
      h(TopNavMenu, {label: 'Resources', items: ['Documentation', 'API Reference', 'Community Forum'].map(title => ({title, href: '#'}))}),
      navItem('Pricing'),
    ],
  }), {title: 'Multiple Menus'}),
  fullNavStory('MegaMenu', (label, log) => h('div', {style: {position: 'relative'}}, [
    navBar(label, {
      heading: navHeading('Acme', CubeIcon, homeLink),
      startContent: [
        h(TopNavMegaMenu, {
          label: 'Products', onOpenChange: (open: boolean) => log('Open changed', open),
          items: megaItems(expandedProducts()),
          featured: h(TopNavMegaMenuFeaturedCard, {
            title: "What's new in v4.0", description: 'AI-powered analytics and real-time collaboration.',
            image: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=560&h=280&fit=crop',
            imageAlt: 'Team collaboration', linkLabel: 'Read the announcement', linkHref: '#announcement',
          }),
        }),
        navItem('Pricing'), navItem('Docs'),
      ],
      endContent: [h(Button, {label: 'Sign in', variant: 'ghost'}), h(Button, {label: 'Get started', variant: 'primary'})],
    }),
  ]), {title: 'Mega Menu', label: 'Marketing navigation'}),
  fullNavStory('MegaMenuSimple', label => h('div', {style: {position: 'relative'}}, [
    navBar(label, {
      heading: navHeading('App', undefined, homeLink),
      startContent: [navItem('Home', {isSelected: true}), h(TopNavMegaMenu, {label: 'Features', items: megaItems(features())})],
      endContent: h(Button, {label: 'Sign in', variant: 'primary'}),
    }),
  ]), {title: 'Mega Menu (Simple)', label: 'Simple navigation'}),
  fullNavStory('FeaturedCardLinkArrow', () => h('div', {style: {width: 'max-content'}}, [
    h(TopNavMegaMenuFeaturedCard, {title: 'New', linkLabel: 'Read the announcement', linkHref: '#announcement'}),
  ]), {title: 'Featured card / Link arrow'}),
];

export default stories;
