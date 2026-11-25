// Copyright (c) Meta Platforms, Inc. and affiliates.

import {Fragment, h} from 'vue';
import {NavHeadingMenu, NavHeadingMenuItem} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

import {view} from './themeStoryView';

import { Cog6ToothIcon, UserIcon, ArrowRightStartOnRectangleIcon, DocumentTextIcon, ChartBarIcon, ShieldCheckIcon, } from './themeAndNavStoryIcons';
const DefaultView = view<{
    size?: 'sm' | 'md' | 'lg';
    minWidth?: number;
}>((attrs) => {
    return () => h("div", { style: { padding: "24px", maxWidth: "300px" } }, [h(NavHeadingMenu, { size: attrs.size, minWidth: attrs.minWidth }, { default: () => [(h(Fragment, null, [
                    h(NavHeadingMenuItem, { label: "Dashboard", href: "#" }),
                    h(NavHeadingMenuItem, { label: "Analytics", href: "#" }),
                    h(NavHeadingMenuItem, { label: "Settings", href: "#" })
                ]))] })]);
});
const WithIconsView = view<{
    size?: 'sm' | 'md' | 'lg';
    minWidth?: number;
}>((attrs) => {
    return () => h("div", { style: { padding: "24px", maxWidth: "300px" } }, [h(NavHeadingMenu, { size: attrs.size, minWidth: attrs.minWidth }, { default: () => [(h(Fragment, null, [
                    h(NavHeadingMenuItem, { label: "Profile", icon: UserIcon, href: "#" }),
                    h(NavHeadingMenuItem, { label: "Documents", icon: DocumentTextIcon, href: "#" }),
                    h(NavHeadingMenuItem, { label: "Analytics", icon: ChartBarIcon, href: "#" }),
                    h(NavHeadingMenuItem, { label: "Security", icon: ShieldCheckIcon, href: "#" }),
                    h(NavHeadingMenuItem, { label: "Settings", icon: Cog6ToothIcon, href: "#" })
                ]))] })]);
});
const WithDescriptionsView = view<{
    size?: 'sm' | 'md' | 'lg';
    minWidth?: number;
}>((attrs) => {
    return () => h("div", { style: { padding: "24px", maxWidth: "300px" } }, [h(NavHeadingMenu, { size: attrs.size, minWidth: attrs.minWidth }, { default: () => [(h(Fragment, null, [
                    h(NavHeadingMenuItem, {
                        label: "Profile",
                        description: "Manage your account settings",
                        icon: UserIcon,
                        href: "#"
                    }),
                    h(NavHeadingMenuItem, {
                        label: "Settings",
                        description: "Configure application preferences",
                        icon: Cog6ToothIcon,
                        href: "#"
                    }),
                    h(NavHeadingMenuItem, { label: "Sign out", description: "End your current session", icon: ArrowRightStartOnRectangleIcon })
                ]))] })]);
});
const SmallSizeView = view<{
    size?: 'sm' | 'md' | 'lg';
    minWidth?: number;
}>((attrs) => {
    return () => h("div", { style: { padding: "24px", maxWidth: "300px" } }, [h(NavHeadingMenu, { size: attrs.size, minWidth: attrs.minWidth }, { default: () => [(h(Fragment, null, [
                    h(NavHeadingMenuItem, { label: "Edit", href: "#" }),
                    h(NavHeadingMenuItem, { label: "Duplicate", href: "#" }),
                    h(NavHeadingMenuItem, { label: "Delete" })
                ]))] })]);
});
const DisabledItemsView = view<{
    size?: 'sm' | 'md' | 'lg';
    minWidth?: number;
}>((attrs) => {
    return () => h("div", { style: { padding: "24px", maxWidth: "300px" } }, [h(NavHeadingMenu, { size: attrs.size, minWidth: attrs.minWidth }, { default: () => [(h(Fragment, null, [
                    h(NavHeadingMenuItem, { label: "Dashboard", href: "#" }),
                    h(NavHeadingMenuItem, { label: "Analytics", href: "#", isDisabled: true }),
                    h(NavHeadingMenuItem, { label: "Settings", href: "#" }),
                    h(NavHeadingMenuItem, { label: "Admin", isDisabled: true })
                ]))] })]);
});
const fixtures: readonly Fixture[] = [{ name: 'Default', view: DefaultView, props: { size: 'md' }, argOptions: { size: ['sm', 'md', 'lg'] } },
    { name: 'WithIcons', view: WithIconsView, props: { size: 'md' }, argOptions: { size: ['sm', 'md', 'lg'] } },
    { name: 'WithDescriptions', view: WithDescriptionsView, props: { size: 'lg' }, argOptions: { size: ['sm', 'md', 'lg'] } },
    { name: 'SmallSize', view: SmallSizeView, props: { size: 'sm' }, argOptions: { size: ['sm', 'md', 'lg'] } },
    { name: 'DisabledItems', view: DisabledItemsView, props: { size: 'md' }, argOptions: { size: ['sm', 'md', 'lg'] } }];
export default fixtures;
