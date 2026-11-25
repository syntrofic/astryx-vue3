<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, HStack, Heading, Link, Text, VStack, useClickableContainer} from '@syntrofic/core';

import {assignElement} from './hookRefs';
const PROJECT_HREF = '#project-design-tokens';
export default defineComponent({
  name: "useClickableContainerHookUsage",
  setup() {
    const containerRef = ref<HTMLDivElement | null>(null);
    const projectLinkRef = ref<HTMLAnchorElement | HTMLButtonElement | null>(null);
    const openCount = ref(0);
    const setOpenCount = (next: typeof openCount.value) => { openCount.value = next; };
    const isStarred = ref(false);
    const setIsStarred = (next: typeof isStarred.value) => { isStarred.value = next; };
    const { onClick, onMouseUp } = useClickableContainer({
        containerRef,
        interactiveRef: projectLinkRef,
        href: PROJECT_HREF,
    });
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(Card, {
                ref: assignElement(containerRef),
                onClick: onClick,
                onMouseup: onMouseUp,
                width: 360,
                padding: 4
            }, { default: () => [h(VStack, { gap: 2 }, { default: () => [
                            h(HStack, { gap: 2, justify: "between", vAlign: "center" }, { default: () => [
                                    h(Heading, { level: 4 }, { default: () => [h(Link, {
                                                ref: assignElement(projectLinkRef),
                                                href: PROJECT_HREF,
                                                type: "inherit",
                                                onClick: () => setOpenCount(openCount.value + 1)
                                            }, { default: () => ["Design tokens"] })] }),
                                    h(Button, { label: isStarred.value ? 'Starred' : 'Star', variant: "secondary", onClick: () => setIsStarred(!isStarred.value) })
                                ] }),
                            h(Text, { type: "body", color: "secondary" }, { default: () => ["Color, spacing and type tokens shared by every product surface."] }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => [
                                    "Owned by",
                                    ' ',
                                    h(Link, { href: "#team-design-systems", type: "inherit" }, { default: () => ["Design Systems"] })
                                ] })
                        ] })] }),
            h(Text, { type: "supporting" }, { default: () => [
                    "Project opened ",
                    openCount.value,
                    openCount.value === 1 ? 'time' : 'times'
                ] })
        ] }));
  },
});
</script>
