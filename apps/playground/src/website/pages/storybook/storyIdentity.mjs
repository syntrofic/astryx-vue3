const explicitGroupIds = {
  BottomSheetSwitcher: 'core-bottomsheetswitcher',
  IconSizeTheming: 'core-icon-size-theming',
};

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function storyGroupId(path, title) {
  const file = path.slice('apps/storybook/stories/'.length, -'.stories.tsx'.length);
  return Object.hasOwn(explicitGroupIds, file) ? explicitGroupIds[file] : slug(title ?? file);
}

export function storyExportLabel(exportName) {
  return exportName.replace(/(?<=[a-z])(?=[A-Z0-9])|(?<=[A-Z])(?=[A-Z][a-z]|[0-9])|(?<=\d)(?=[a-zA-Z])/g, ' ');
}

export function storyId(path, title, exportName) {
  return `${storyGroupId(path, title)}--${slug(storyExportLabel(exportName))}`;
}
