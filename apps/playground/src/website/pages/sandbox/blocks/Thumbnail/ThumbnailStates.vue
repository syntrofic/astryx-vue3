<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Stack, Text, Thumbnail} from '@syntrofic/core';

// Inline same-origin data URI so the example is self-contained — see
// ThumbnailRemovable for why image-backed Thumbnails avoid cross-origin URLs.
const MISTY_VALLEY = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAwFBMVEWPnaqJmKSIlaKHlaGGlaKGk6CEkp6Ckp+Cj5uAj51/jZp6i5h8ipd7iZZ4hpR1g5FzhpdzhJN0g5FuhZdsgpVqgZRpgJNpf5JmfpFufYxufYtlfJBpe4tke49neo1ieo5kd4tndoZidopheY1geIxfd4tmdYVddYpcdIlbc4hgcoNebn5ZcodYcYZXb4VVboRUbYNTbIJaantWaXxRa4FQaYBPaH9NZ35UZXZQY3dMZn1LZXxKZHxMYHRKXnIoOEh3WzsBAAABeElEQVR42u3T11oCQQyG4R9FEREFqVJEgh17xbZ7/3cl29gpmQGeeOh7OF+Ss8G3EL6E8CmEdyG8CeFVCC9CeBTCgxDuhXAnhFsh3AjhSgiXQrgQwtlayHrB6TqIyHzCREMTH4rpbxip5nnkRintEUNF0oc8yqnP6Oey3ueQSnlHN6P0ro0Mi4BOSu8dA1mygnbC7G0NMdKEVszuLQXx4oZmhO3NDLlEEY05R280PDGbgD0RaBeI/Bdg7weBMkDLwF4PtBOcwH0gCJZf0DPYdd8Jo8K177hgZbjW+RN2hWffusBVnMR+XE5yfMRx5MPtOOOI0Xd+9ot/rTOiVrtepuabwcDwNFgP6przSH0dqKiOUhUfvaKcO8yVncyM0sK+psSyK4qpPUvRwlUUYrusgoaviG27YMFXNz38I0nc8PNPAFtC2BFClRFWV4cDU5g4WEE0hJ4q1PU8sgmMF0LOmKN2TBOh21RjRsxms3C5WYwrCIX+D/zBgV8HCFv4gVKf1AAAAABJRU5ErkJggg==';
export default defineComponent({
  name: "ThumbnailStates",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Lifecycle: empty \u2192 uploading \u2192 processing \u2192 loaded"] }),
                    h(Stack, { direction: "horizontal", gap: 3, vAlign: "end" }, { default: () => [
                            h(Stack, { direction: "vertical", gap: 1, hAlign: "center" }, { default: () => [
                                    h(Thumbnail, { label: "report.pdf" }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Placeholder"] })
                                ] }),
                            h(Stack, { direction: "vertical", gap: 1, hAlign: "center" }, { default: () => [
                                    h(Thumbnail, { isLoading: true, label: "uploading.jpg" }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Skeleton"] })
                                ] }),
                            h(Stack, { direction: "vertical", gap: 1, hAlign: "center" }, { default: () => [
                                    h(Thumbnail, {
                                        src: MISTY_VALLEY,
                                        alt: "Misty mountain valley",
                                        isLoading: true,
                                        label: "misty-valley.jpg"
                                    }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Uploading"] })
                                ] }),
                            h(Stack, { direction: "vertical", gap: 1, hAlign: "center" }, { default: () => [
                                    h(Thumbnail, { src: MISTY_VALLEY, alt: "Misty mountain valley", label: "misty-valley.jpg" }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Loaded"] })
                                ] })
                        ] })
                ] })] }));
  },
});
</script>
