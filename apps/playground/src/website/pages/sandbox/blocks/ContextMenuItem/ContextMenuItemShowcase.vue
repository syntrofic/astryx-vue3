<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {ContextMenu, ContextMenuItem} from '@syntrofic/core';

const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (h("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.5,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    ...props
}, [
    h("path", { d: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" }),
    h("path", { d: "M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" })
]));
const CopyIcon = (props: React.SVGProps<SVGSVGElement>) => (h("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.5,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    ...props
}, [
    h("rect", {
        x: "9",
        y: "9",
        width: "13",
        height: "13",
        rx: "2"
    }),
    h("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" })
]));
const ShareIcon = (props: React.SVGProps<SVGSVGElement>) => (h("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.5,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    ...props
}, [
    h("circle", { cx: "18", cy: "5", r: "3" }),
    h("circle", { cx: "6", cy: "12", r: "3" }),
    h("circle", { cx: "18", cy: "19", r: "3" }),
    h("line", {
        x1: "8.59",
        y1: "13.51",
        x2: "15.42",
        y2: "17.49"
    }),
    h("line", {
        x1: "15.41",
        y1: "6.51",
        x2: "8.59",
        y2: "10.49"
    })
]));
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (h("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.5,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    ...props
}, [
    h("polyline", { points: "3 6 5 6 21 6" }),
    h("path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" })
]));
export default defineComponent({
  name: "ContextMenuItemShowcase",
  setup() {
    return () => (h(ContextMenu, { menuContent: h(Fragment, null, [
            h(ContextMenuItem, {
                icon: PencilIcon,
                label: "Edit",
                description: "Modify this item",
                onClick: () => { }
            }),
            h(ContextMenuItem, {
                icon: CopyIcon,
                label: "Duplicate",
                description: "Create a copy",
                onClick: () => { }
            }),
            h(ContextMenuItem, { icon: ShareIcon, label: "Share", onClick: () => { } }),
            h(ContextMenuItem, {
                icon: TrashIcon,
                label: "Delete",
                description: "This action cannot be undone",
                onClick: () => { }
            })
        ]) }, { default: () => [h("div", { style: {
                    padding: '48px',
                    borderWidth: '2px',
                    borderStyle: 'dashed',
                    borderColor: 'var(--color-border)',
                    borderRadius: '8px',
                    textAlign: 'center',
                    color: 'var(--color-text-secondary)',
                    userSelect: 'none',
                } }, ["Right-click this area"])] }));
  },
});
</script>
