<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {CommandPalette, CommandPaletteInput, type SearchSource} from '@syntrofic/core';

const allFiles = [
    { id: 'readme', label: 'README.md' },
    { id: 'package', label: 'package.json' },
    { id: 'tsconfig', label: 'tsconfig.json' },
    { id: 'index', label: 'src/index.ts' },
    { id: 'app', label: 'src/App.tsx' },
];
export default defineComponent({
  name: "CommandPaletteAsyncSearch",
  setup() {
    const source: SearchSource = {
        async search(query: string) {
            await new Promise(r => setTimeout(r, 400));
            return allFiles.filter(f => f.label.toLowerCase().includes(query.toLowerCase()));
        },
        bootstrap() {
            return [];
        },
    };
    return () => (h(CommandPalette, {
        isOpen: true,
        isInline: true,
        onOpenChange: () => { },
        searchSource: source,
        input: h(CommandPaletteInput, { label: "Search files", placeholder: "Search files..." }),
        emptyBootstrapText: "Type a filename to search",
        emptySearchText: "No files found"
    }));
  },
});
</script>
