<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref, watch} from 'vue';
import {Button, Link, VStack, useFocusTrap, useScrollLock} from '@syntrofic/core';

const styles = {
    menu: {
        width: '100%',
        height: '100%',
        maxWidth: 'none',
        maxHeight: 'none',
        margin: "0px",
        borderWidth: "0px",
        overflowY: 'auto',
        padding: "var(--spacing-4)",
        color: "var(--color-text-primary)",
        backgroundColor: "var(--color-background-surface)",
    },
} as const;
const MENU_ITEMS = ['Products', 'Pricing', 'Customers', 'Support'];
export default defineComponent({
  name: "useScrollLockHookUsage",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    useScrollLock(isOpen);
    const { containerRef, focusFirst } = useFocusTrap<HTMLDialogElement>({
        isActive: isOpen,
        onEscape: close,
    });
    // The dialog leaves the top layer before the state change, so the page is
    // no longer inert when the focus trap hands focus back to Menu.
    function close() {
        containerRef.value?.close();
        setIsOpen(false);
    }
    watch(isOpen, () => {
        const dialog = containerRef.value;
        if (isOpen.value && dialog != null && !dialog.open) {
            dialog.showModal();
            focusFirst();
        }
    }, { flush: 'post' });
    return () => (h(Fragment, null, [
        h(Button, { label: "Menu", onClick: () => setIsOpen(true) }),
        h("dialog", {
            ref: containerRef,
            "aria-label": "Menu",
            onCancel: (event: Event) => {
                event.preventDefault();
                close();
            },
            style: styles.menu
        }, [h("nav", { "aria-label": "Site menu" }, [h(VStack, { gap: 4, hAlign: "start" }, { default: () => [
                        h(Button, { label: "Close menu", variant: "secondary", onClick: close }),
                        MENU_ITEMS.map(item => (h(Link, { key: item, href: `#menu-${item.toLowerCase()}`, onClick: close }, { default: () => [item] })))
                    ] })])])
    ]));
  },
});
</script>
