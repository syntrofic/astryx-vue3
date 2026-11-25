// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '@syntrofic/core';

export type LogStreamLevel = 'info' | 'warn' | 'error' | 'debug';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogStreamLevel;
  message: string;
  source?: string;
  detail?: VNodeChild;
}

export interface LogStreamProps {
  entries: readonly LogEntry[];
  variant?: 'default' | 'terminal';
  isFollowing?: boolean;
  onFollowChange?: (following: boolean) => void;
  maxHeight?: number | string;
  hasTimestamps?: boolean;
  label?: string;
  renderEntry?: (entry: LogEntry) => VNodeChild;
  className?: string;
  style?: CSSProperties;
  xstyle?: XStyle;
}
