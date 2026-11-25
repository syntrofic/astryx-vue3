// Copyright (c) Meta Platforms, Inc. and affiliates.

import {useTopNavPanel, type UseTopNavPanelOptions} from '../TopNav/useTopNavPanel';

export function useSideNavHeadingPanel(options: UseTopNavPanelOptions) {
  return useTopNavPanel({
    ...options,
    showDelay: options.showDelay ?? 0,
    hasNestedMenu: true,
    usePress: true,
    animate: false,
  });
}
