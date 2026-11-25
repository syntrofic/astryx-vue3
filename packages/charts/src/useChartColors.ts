// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {useTheme} from '@syntrofic/core/theme';
import {getChartColorsFromResolver, type ChartColorsAPI} from './getChartColors';

export function useChartColors(): ChartColorsAPI {
  const theme = useTheme();
  const palette = computed(() => getChartColorsFromResolver(name => theme.token(name) || ''));
  return {
    categorical: count => palette.value.categorical(count),
    get sequential() { return palette.value.sequential; },
    get diverging() { return palette.value.diverging; },
    get semantic() { return palette.value.semantic; },
    get structural() { return palette.value.structural; },
    alpha: (color, opacity) => palette.value.alpha(color, opacity),
  };
}
