// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {h} from 'vue';

const iconAttrs = {viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5};

export const DashboardIcon = () => h('svg', iconAttrs, [
    h('rect', {"x": "3", "y": "3", "width": "7", "height": "7", "rx": "1"}),
    h('rect', {"x": "14", "y": "3", "width": "7", "height": "7", "rx": "1"}),
    h('rect', {"x": "3", "y": "14", "width": "7", "height": "7", "rx": "1"}),
    h('rect', {"x": "14", "y": "14", "width": "7", "height": "7", "rx": "1"}),
]);

export const MessagesIcon = () => h('svg', iconAttrs, [
    h('path', {"d": "M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"}),
]);

export const SettingsIcon = () => h('svg', iconAttrs, [
    h('circle', {"cx": "12", "cy": "12", "r": "3"}),
    h('path', {"d": "M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z"}),
]);

export const ProjectsIcon = () => h('svg', iconAttrs, [
    h('path', {"d": "M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"}),
]);

export const DocsIcon = () => h('svg', iconAttrs, [
    h('path', {"d": "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"}),
    h('polyline', {"points": "14 2 14 8 20 8"}),
    h('line', {"x1": "16", "y1": "13", "x2": "8", "y2": "13"}),
    h('line', {"x1": "16", "y1": "17", "x2": "8", "y2": "17"}),
]);

export const LogoIcon = () => h('svg', {viewBox: '0 0 24 24', fill: 'currentColor'}, [h('path', {d: 'M21 16.5c0 .38-.21.71-.53.88l-7.9 4.44c-.36.2-.8.2-1.14 0l-7.9-4.44A.991.991 0 013 16.5v-9c0-.38.21-.71.53-.88l7.9-4.44c.36-.2.8-.2 1.14 0l7.9 4.44c.32.17.53.5.53.88v9z'})]);
export const HelpIcon = () => h('svg', iconAttrs, [
  h('circle', {cx: 12, cy: 12, r: 10}),
  h('path', {d: 'M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3'}),
  h('circle', {cx: 12, cy: 17, r: 0.5, fill: 'currentColor'}),
]);
