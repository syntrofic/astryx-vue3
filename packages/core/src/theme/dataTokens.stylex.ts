// Copyright (c) Meta Platforms, Inc. and affiliates.

import {dataTokenDefaults, type DataTokenName} from './dataTokenDefaults';

export type {DataTokenName};
export const dataVars = Object.fromEntries(
  Object.keys(dataTokenDefaults).map(name => [name, `var(${name})`]),
) as Readonly<Record<DataTokenName, string>>;
