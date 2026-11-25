<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuDivider, DropdownMenuGroup, DropdownMenuRadioGroup, DropdownMenuRadioItem} from '@syntrofic/core';

export default defineComponent({
  name: "DropdownMenuGroupWithSelectable",
  setup() {
    const model = ref('balanced');
    const setModel = (next: typeof model.value) => { model.value = next; };
    const notify = ref(true);
    const setNotify = (next: typeof notify.value) => { notify.value = next; };
    const retry = ref(false);
    const setRetry = (next: typeof retry.value) => { retry.value = next; };
    return () => (h(DropdownMenu, { button: { label: 'Run settings' } }, { default: () => [
            h(DropdownMenuGroup, { title: "Model" }, { default: () => [h(DropdownMenuRadioGroup, {
                        label: "Model",
                        value: model.value,
                        onChange: setModel,
                        hasCloseOnSelect: false
                    }, { default: () => [
                            h(DropdownMenuRadioItem, { value: "fast", label: "Fast" }),
                            h(DropdownMenuRadioItem, { value: "balanced", label: "Balanced" }),
                            h(DropdownMenuRadioItem, { value: "thorough", label: "Thorough" })
                        ] })] }),
            h(DropdownMenuDivider, null),
            h(DropdownMenuGroup, { title: "On completion" }, { default: () => [
                    h(DropdownMenuCheckboxItem, { label: "Notify me", value: notify.value, onChange: setNotify }),
                    h(DropdownMenuCheckboxItem, { label: "Retry on failure", value: retry.value, onChange: setRetry })
                ] })
        ] }));
  },
});
</script>
