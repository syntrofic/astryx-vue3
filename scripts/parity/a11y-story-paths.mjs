export const storyDirectory = 'apps/playground/src/website/pages/storybook';

const canvasSources = new Set([
  'storyCatalog.ts', 'StorybookPage.vue', 'StoryCanvas.vue', 'StorybookBaseTokens.vue', 'probeStoryTheme.ts',
  'officialStories.generated.json', 'officialStoryMetadata.generated.json',
].map(name => `${storyDirectory}/${name}`));

export const isStoryCanvasSource = file => canvasSources.has(file);
