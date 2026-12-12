// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/useInternalConfig.ts（80 行）

/**
 * @file internalConfig.ts
 * @input PowerSearchConfig
 * @output InternalConfig with O(1) lookups
 * @position Hook 的纯函数等价物；PowerSearch.vue / 子组件共用。
 */

import type {
  PowerSearchConfig,
  PowerSearchField,
  PowerSearchOperator,
} from './PowerSearch.types';

export interface InternalConfig {
  readonly config: PowerSearchConfig;
  getField(key: string): PowerSearchField | undefined;
  getOperator(
    fieldKey: string,
    operatorKey: string,
  ): PowerSearchOperator | undefined;
  getDefaultOperator(fieldKey: string): PowerSearchOperator | undefined;
  getVisibleFields(): ReadonlyArray<PowerSearchField>;
  getVisibleOperators(fieldKey: string): ReadonlyArray<PowerSearchOperator>;
}

/** 官方 `useInternalConfig`（Vue 版：由调用方在 computed 里缓存）。 */
export function createInternalConfig(config: PowerSearchConfig): InternalConfig {
  const fieldMap = new Map<string, PowerSearchField>();
  const operatorMap = new Map<string, Map<string, PowerSearchOperator>>();

  for (const field of config.fields) {
    fieldMap.set(field.key, field);
    const opMap = new Map<string, PowerSearchOperator>();
    for (const operator of field.operators) {
      opMap.set(operator.key, operator);
    }
    operatorMap.set(field.key, opMap);
  }

  return {
    config,

    getField(key: string) {
      return fieldMap.get(key);
    },

    getOperator(fieldKey: string, operatorKey: string) {
      return operatorMap.get(fieldKey)?.get(operatorKey);
    },

    getDefaultOperator(fieldKey: string) {
      const field = fieldMap.get(fieldKey);
      if (!field) {
        return undefined;
      }
      if (field.defaultOperator) {
        return operatorMap.get(fieldKey)?.get(field.defaultOperator);
      }
      return field.operators[0];
    },

    getVisibleFields() {
      return config.fields;
    },

    getVisibleOperators(fieldKey: string) {
      const field = fieldMap.get(fieldKey);
      return field?.operators ?? [];
    },
  };
}

/** Mark a save from any nested value editor during the active keydown. */
export const customEditorSaveKey = Symbol('PowerSearchCustomEditorSave');
