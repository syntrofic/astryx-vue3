<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {InternationalizationProvider, Pagination, SegmentedControl, SegmentedControlItem, VStack} from '@syntrofic/core';

type TextDirection = 'ltr' | 'rtl';
export default defineComponent({
  name: "InternationalizationProvider03RtlDirection",
  setup() {
    const textDirection = ref<TextDirection>('ltr');
    const setTextDirection = (next: TextDirection) => { textDirection.value = next; };
    const page = ref(3);
    const setPage = (next: typeof page.value) => { page.value = next; };
    return () => (h(InternationalizationProvider, { locale: "en", dir: textDirection.value }, { default: () => [h(VStack, {
                gap: 4,
                hAlign: "center",
                dir: textDirection.value,
                style: { width: '100%' }
            }, { default: () => [
                    h(SegmentedControl, {
                        label: "Direction",
                        value: textDirection.value,
                        onChange: (next: string | null) => setTextDirection(next as TextDirection),
                        size: "sm"
                    }, { default: () => [
                            h(SegmentedControlItem, { value: "ltr", label: "LTR" }),
                            h(SegmentedControlItem, { value: "rtl", label: "RTL" })
                        ] }),
                    h(Pagination, {
                        page: page.value,
                        onChange: setPage,
                        totalItems: 200,
                        pageSize: 10,
                        variant: "pages"
                    })
                ] })] }));
  },
});
</script>
