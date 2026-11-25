// Copyright (c) Meta Platforms, Inc. and affiliates.
export interface ThreeDSurfaceProps {
  /**
   * Color ramp for surface height — low to high.
   * Use useChartColors().sequential.blue(5).
   */
  colorRange: string[];
  opacity?: number;
  wireframe?: boolean;
}
