<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {BottomSheet, Button, CheckboxList, CheckboxListItem, Divider, Heading, Section, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "BottomSheetShowcase",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (value: typeof isOpen.value) => { isOpen.value = value; };
    const inStock = ref(false);
    const setInStock = (value: typeof inStock.value) => { inStock.value = value; };
    const onSale = ref(false);
    const setOnSale = (value: typeof onSale.value) => { onSale.value = value; };
    const freeShipping = ref(false);
    const setFreeShipping = (value: typeof freeShipping.value) => { freeShipping.value = value; };
    return () => (h(Fragment, null, [
        h(Button, { label: "Open sheet", onClick: () => setIsOpen(true) }),
        h(BottomSheet, { isOpen: isOpen.value, onOpenChange: setIsOpen, label: "Filters" }, { default: () => [h(Section, { padding: 4 }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                                h(Heading, { level: 3 }, { default: () => ["Filters"] }),
                                h(Divider, null),
                                h(CheckboxList, { label: "Filters", isLabelHidden: true }, { default: () => [
                                        h(CheckboxListItem, { label: "In stock", isChecked: inStock.value, onCheck: setInStock }),
                                        h(CheckboxListItem, { label: "On sale", isChecked: onSale.value, onCheck: setOnSale }),
                                        h(CheckboxListItem, { label: "Free shipping", isChecked: freeShipping.value, onCheck: setFreeShipping })
                                    ] }),
                                h(Button, { label: "Apply", onClick: () => setIsOpen(false) })
                            ] })] })] })
    ]));
  },
});
</script>
