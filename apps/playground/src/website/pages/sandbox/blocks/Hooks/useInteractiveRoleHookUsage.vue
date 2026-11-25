<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, type PropType} from 'vue';
import {Card, Link, Popover, Text, VStack, useInteractiveRole} from '@syntrofic/core';

// A polymorphic Tile: the hook alone decides what it renders as — href wins,
// then onClick, then a trigger context (Popover), then inert.
const Tile = defineComponent({
    props: {href: String, onClick: Function as PropType<() => void>},
    setup(props, {slots}) {
        const role = useInteractiveRole({
            href: () => props.href,
            onClick: () => props.onClick,
        });
        return () => {
            const body = h(Card, {padding: 3, width: 200}, {
                default: () => h(Text, {type: 'body'}, slots),
            });
            if (role.value === 'link') return h(Link, {href: props.href}, () => body);
            if (role.value === 'button') return h('button', {type: 'button', onClick: props.onClick}, [body]);
            return body;
        };
    },
});
export default defineComponent({
  name: "useInteractiveRoleHookUsage",
  setup() {
    return () => (h(VStack, { gap: 3, hAlign: "center", style: { width: '100%' } }, { default: () => [
            h(Tile, { href: "https://example.com/docs" }, { default: () => ["Renders as a link"] }),
            h(Tile, { onClick: () => { } }, { default: () => ["Renders as a button"] }),
            h(Popover, { label: "Tile details" }, {
                content: () => h(Card, { padding: 3 }, { default: () => [h(Text, { type: "body" }, { default: () => ["Opened through the tile's context role"] })] }),
                default: () => [h(Tile, null, { default: () => ["Trigger via context"] })]
            }),
            h(Tile, null, { default: () => ["Plain content"] })
        ] }));
  },
});
</script>
