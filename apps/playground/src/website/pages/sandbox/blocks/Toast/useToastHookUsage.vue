<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, Switch, TextInput, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "useToastHookUsage",
  setup() {
    const toast = useToast();
    const name = ref('Ada Lovelace');
    const setName = (value: typeof name.value) => { name.value = value; };
    const savedName = ref('Ada Lovelace');
    const setSavedName = (value: typeof savedName.value) => { savedName.value = value; };
    const undoName = ref('Ada Lovelace');
    const setUndoName = (value: typeof undoName.value) => { undoName.value = value; };
    const isSaveFailing = ref(false);
    const setIsSaveFailing = (value: typeof isSaveFailing.value) => { isSaveFailing.value = value; };
    const save = () => {
        if (isSaveFailing.value) {
            toast({
                type: 'error',
                body: 'Could not save settings',
                uniqueID: 'settings-save',
            });
            return;
        }
        // Saving an unchanged name keeps the earlier undo target.
        const nextUndoName = name.value === savedName.value ? undoName.value : savedName.value;
        setUndoName(nextUndoName);
        setSavedName(name.value);
        const dismiss = toast({
            body: 'Settings saved',
            // A repeated Save replaces this toast instead of stacking another.
            uniqueID: 'settings-save',
            endContent: (h(Button, {
                label: "Undo",
                variant: "ghost",
                size: "sm",
                onClick: () => {
                    setName(nextUndoName);
                    setSavedName(nextUndoName);
                    dismiss();
                }
            })),
        });
    };
    return () => (h(Card, { width: 360, padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                    h(TextInput, { label: "Display name", value: name.value, onChange: setName }),
                    h(Switch, { label: "Simulate a failed save", value: isSaveFailing.value, onChange: setIsSaveFailing }),
                    h(Button, { label: "Save", variant: "primary", onClick: save })
                ] })] }));
  },
});
</script>
