<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, type PropType} from 'vue';
import {Button, Card, DropdownMenu, useOverflow, useToast} from '@syntrofic/core';

const actions = [
    'Bold',
    'Italic',
    'Underline',
    'Strikethrough',
    'Link',
    'Quote',
    'Code',
    'Clear formatting',
];
const GAP = 4;
const styles = {
    box: {
        resize: 'horizontal',
        overflow: 'hidden',
        width: "480px",
        minWidth: "120px",
        maxWidth: '100%',
    },
    row: { display: 'flex', gap: `${GAP}px` },
    // Takes no space and paints nothing, so the hook measures every item
    // without a flicker. Do not use display: none, which stops measurement.
    measure: {
        position: 'absolute',
        visibility: 'hidden',
        height: "0px",
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
    },
} as const;
const demo = (label: string) => ({ body: `Demo: ${label} would apply here` });
const MoreMenu = defineComponent({props: {items: {type: Array as PropType<string[]>, required: true}}, setup(props) {
    const showToast = useToast();
    return () => (h(DropdownMenu, { button: { label: 'More', variant: 'ghost', size: 'sm' }, items: props.items.map(label => ({
            label,
            onClick: () => showToast(demo(label)),
        })) }));
}});
export default defineComponent({
  name: "useOverflowHookUsage",
  setup() {
    const showToast = useToast();
    const { containerRef, measureRef, visibleCount, hasOverflow } = useOverflow(actions.length, { gap: GAP });
    return () => (h(Card, { padding: 2, style: styles.box }, { default: () => [
            h("div", {
                ref: measureRef,
                "aria-hidden": "true",
                inert: true,
                style: [styles.row, styles.measure]
            }, [
                actions.map(label => (h(Button, {
                    key: label,
                    label: label,
                    variant: "ghost",
                    size: "sm"
                }))),
                h("div", { "data-overflow-indicator": true }, [h(MoreMenu, { items: actions })])
            ]),
            h("div", {
                ref: containerRef,
                role: "group",
                "aria-label": "Text formatting",
                style: styles.row
            }, [
                actions.slice(0, visibleCount.value).map(label => (h(Button, {
                    key: label,
                    label: label,
                    variant: "ghost",
                    size: "sm",
                    onClick: () => showToast(demo(label))
                }))),
                hasOverflow.value && h(MoreMenu, { items: actions.slice(visibleCount.value) })
            ])
        ] }));
  },
});
</script>
