// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {SVGAttributes} from 'vue';
import type {IconWeight, WeightedIconDef} from './buildWeightedIcon';
import type {SVGIconColor, SVGIconSize} from './SVGIcon';

export interface WeightedSVGIconProps extends /* @vue-ignore */ Omit<SVGAttributes, 'color'> {
  icon: WeightedIconDef;
  size?: SVGIconSize;
  color?: SVGIconColor;
  weight?: IconWeight;
  sprite?: boolean;
  className?: string;
}

export interface WeightedIconSpriteProps {
  icons: readonly WeightedIconDef[];
}

/** The id of an icon's sprite symbol. */
export function weightedIconSymbolId(icon: WeightedIconDef): string {
  return `astryx-weighted-icon-${icon.name}`;
}
