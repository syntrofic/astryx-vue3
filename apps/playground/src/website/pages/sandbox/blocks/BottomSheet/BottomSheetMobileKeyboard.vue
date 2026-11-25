<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {BottomSheet, Button, Divider, Heading, Text, TextArea, TextInput, VStack} from '@syntrofic/core';

interface ProfileFormValues {
    name: string;
    email: string;
    company: string;
    role: string;
    bio: string;
    notes: string;
}
const initialValues: ProfileFormValues = {
    name: '',
    email: '',
    company: '',
    role: '',
    bio: '',
    notes: '',
};
export default defineComponent({
  name: "BottomSheetMobileKeyboard",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (value: typeof isOpen.value) => { isOpen.value = value; };
    const values = ref(initialValues);
    const setValues = (value: typeof values.value) => { values.value = value; };
    const update = (field: keyof ProfileFormValues) => (value: string): void => setValues(({ ...values.value, [field]: value }));
    return () => (h(Fragment, null, [
        h(Button, { label: "Edit profile", onClick: () => setIsOpen(true) }),
        h(BottomSheet, {
            isOpen: isOpen.value,
            onOpenChange: setIsOpen,
            label: "Edit profile",
            height: "tall"
        }, { default: () => [h("form", { onSubmit: event => {
                        event.preventDefault();
                        setIsOpen(false);
                    } }, [h(VStack, { gap: 4 }, { default: () => [
                            h(Heading, { level: 3 }, { default: () => ["Edit profile"] }),
                            h(Divider, null),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Focus fields throughout the form to see them remain visible above the mobile keyboard."] }),
                            h(TextInput, { label: "Name", value: values.value.name, onChange: update('name') }),
                            h(TextInput, {
                                label: "Email",
                                type: "email",
                                value: values.value.email,
                                onChange: update('email')
                            }),
                            h(TextInput, { label: "Company", value: values.value.company, onChange: update('company') }),
                            h(TextInput, { label: "Role", value: values.value.role, onChange: update('role') }),
                            h(TextArea, {
                                label: "Bio",
                                rows: 5,
                                value: values.value.bio,
                                onChange: update('bio')
                            }),
                            h(TextArea, {
                                label: "Notes",
                                rows: 5,
                                value: values.value.notes,
                                onChange: update('notes')
                            }),
                            h(Button, { label: "Save profile", type: "submit" })
                        ] })])] })
    ]));
  },
});
</script>
