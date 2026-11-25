// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file languages/graphql/index.ts
 * @output `@syntrofic/core/CodeBlock/languages/graphql` 子路径入口
 * @position 官方该子路径是扁平文件（`languages/graphql.ts`）；本仓库
 *   `packages/core/package.json#exports` 的 `./*` 通配符映射到
 *   `src/components/<Name>/index.ts`（目录形式），因此用本目录 index.ts 转发同一模块，
 *   不复制语言值对象（`Symbol.for` 槽保证与官方/多副本互认）。
 */
export * from '../graphql';
