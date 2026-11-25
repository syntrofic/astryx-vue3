// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {NavHeadingMenu, NavHeadingMenuItem} from '@syntrofic/core/NavMenu';
import {ChartBarIcon, Cog6ToothIcon, CubeIcon, DocumentTextIcon, HomeIcon} from './navigationStoryIcons';
import type {Fixture} from './storyCatalog';
import {fullNavStory, navBar, navHeading, navItem, navItems, sizedIcon, utilityButton} from './topNavStorySupport';

const homeItems = ['Home', 'Products', 'About'];
const overviewItems = ['Overview', 'Analytics', 'Reports'];
const args = {collectArgs: true};
const withHomeLink = {headingHref: '#'};

const stories: readonly Fixture[] = [
  fullNavStory('Default', label => navBar(label, {
    heading: navHeading('My App'),
    startContent: navItems(homeItems),
    endContent: [utilityButton('Search'), utilityButton('Notifications'), utilityButton('Profile')],
  }), args),
  fullNavStory('ChildrenNavigationItems', label => navBar(label, {
    heading: navHeading('Children Alias'), children: navItems(homeItems),
  })),
  fullNavStory('WithLogo', label => navBar(label, {
    heading: navHeading('Dashboard', CubeIcon, withHomeLink),
    startContent: navItems(overviewItems), endContent: utilityButton('Profile'),
  }), args),
  fullNavStory('WithHeadingMenu', (label, log) => navBar(label, {
    heading: navHeading('Acme Suite', CubeIcon, {
      menu: h(NavHeadingMenu, null, {default: () => ['Analytics', 'Billing', 'Settings'].map(item =>
        h(NavHeadingMenuItem, {key: item, label: item, onClick: () => log(item, undefined)}),
      )}),
    }),
  }), args),
  fullNavStory('IndependentHeadingLinks', label => navBar(label, {
    heading: navHeading('Operations overview', CubeIcon, {
      ...withHomeLink, superheading: 'Northwind workspace', superheadingHref: '#',
    }),
    startContent: navItems(['Dashboard', 'Reports', 'Analytics', 'Settings']),
    endContent: utilityButton('Profile'),
  }), args),
  fullNavStory('TitleOnly', label => navBar(label, {
    heading: navHeading('Simple App', HomeIcon), endContent: h(Button, {label: 'Sign in', variant: 'primary'}),
  }), args),
  fullNavStory('NavItemStates', label => navBar(label, {
    heading: navHeading('States'),
    startContent: [
      navItem('Selected', {isSelected: true}), navItem('Default'), navItem('Disabled', {isDisabled: true}),
      navItem('With Icon', {icon: sizedIcon(Cog6ToothIcon)}),
    ],
  }), {label: 'Navigation states demo'}),
  fullNavStory('CenteredNavigation', label => navBar(label, {
    heading: navHeading('My App', CubeIcon, withHomeLink),
    centerContent: navItems(homeItems),
    endContent: [utilityButton('Search'), utilityButton('Profile')],
  })),
  fullNavStory('CenteredWithStartContent', label => navBar(label, {
    heading: navHeading('Dashboard', ChartBarIcon, withHomeLink),
    startContent: navItem('Back', {icon: sizedIcon(HomeIcon)}),
    centerContent: navItems(overviewItems), endContent: utilityButton('Profile'),
  })),
  fullNavStory('CenterContentWithoutEnd', label => navBar(label, {
    heading: navHeading('My App', CubeIcon, withHomeLink), centerContent: navItems(['Home', 'Products']),
  }), args),
  fullNavStory('FullExample', label => navBar(label, {
    heading: navHeading('Enterprise Dashboard', ChartBarIcon, withHomeLink),
    startContent: [
      navItem('Dashboard', {icon: sizedIcon(HomeIcon), isSelected: true}),
      navItem('Reports', {icon: sizedIcon(DocumentTextIcon)}),
      navItem('Analytics', {icon: sizedIcon(ChartBarIcon)}),
      navItem('Settings', {icon: sizedIcon(Cog6ToothIcon)}),
    ],
    endContent: [utilityButton('Search'), utilityButton('Notifications'), h(Button, {label: 'Upgrade', variant: 'primary'})],
  })),
];

export default stories;
