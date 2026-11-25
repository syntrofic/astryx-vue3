// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h} from 'vue';

export {Cog6ToothIcon} from './breadcrumbStoryIcons';
export {ArchiveBoxIcon, EllipsisHorizontalIcon} from './dropdownMenuStoryIcons';
export {BellIcon} from './navigationStoryIcons';
export {ChevronRightIcon} from './listStoryIcons';
export {Squares2X2Icon} from './segmentedControlStoryIcons';

function outline(name: string, d: string) {
  return defineComponent({
    name,
    setup() {
      return () => h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5,
        'aria-hidden': 'true', 'data-slot': 'icon',
      }, [h('path', {d, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'})]);
    },
  });
}

export const FunnelIcon = outline('FunnelIcon', 'M12 3c2.755 0 5.455.232 8.083.677.53.09.917.55.917 1.087v1.043a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.926a2.25 2.25 0 0 1-1.243 2.012L9.75 21v-6.579a2.25 2.25 0 0 0-.659-1.591L3.659 7.398A2.25 2.25 0 0 1 3 5.807V4.764c0-.537.387-.997.917-1.087A48.32 48.32 0 0 1 12 3Z');
export const PlusIcon = outline('PlusIcon', 'M12 4.5v15m7.5-7.5h-15');
export const ArrowLeftIcon = outline('ArrowLeftIcon', 'M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18');
export const ChevronLeftIcon = outline('ChevronLeftIcon', 'M15.75 19.5 8.25 12l7.5-7.5');
export const MagnifyingGlassIcon = outline('MagnifyingGlassIcon', 'm21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.197 5.197a7.5 7.5 0 0 0 10.606 10.606Z');
export const ShareIcon = outline('ShareIcon', 'M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 0 2.186m0-2.186a2.25 2.25 0 0 0 0 2.186m0-15a2.25 2.25 0 1 0 3.934-2.186 2.25 2.25 0 0 0-3.934 2.186Z');
export const ArrowDownTrayIcon = outline('ArrowDownTrayIcon', 'M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-4.5 4.5 4.5m0 0 4.5-4.5M12 16.5V3');
export const ArrowPathIcon = outline('ArrowPathIcon', 'M16.023 9.348h4.992V4.356m-.366 11.635a9 9 0 0 1-15.105 2.495l-2.56-2.55m0 0h4.993m-4.992 0v4.992m.366-11.635A9 9 0 0 1 18.456 6.8l2.56 2.548');
export const TrashIcon = outline('TrashIcon', 'm14.74 9-.346 9m-4.788 0L9.26 9m10.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L19.16 19.673A2.25 2.25 0 0 1 16.916 21H7.084a2.25 2.25 0 0 1-2.244-2.077L3.772 5.79m16.456 0a48.108 48.108 0 0 0-3.478-.397m-12.978.397c-.342.052-.682.107-1.022.166m1.022-.165a48.11 48.11 0 0 1 3.478-.397m9.5 0V4.477c0-1.18-.91-2.164-2.09-2.201a51.963 51.963 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-9.5 0');
