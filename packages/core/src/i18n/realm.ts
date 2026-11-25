// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/sharedRealm.ts（realm 级共享槽）

/**
 * @file realm.ts
 * @input 注册名 + 协议版本
 * @output 每个注册名在 JavaScript realm（globalThis）内唯一的一份值，
 *   同一页面上多份 `@syntrofic/core` 副本共享
 * @position i18n 的跨副本共享基础设施。官方 `utils/sharedRealm.ts` 是 Core
 *   全库共享模块（swizzle/多副本共享 state/map/store/brand），本仓库的
 *   `utils/` 由 Lead 维护、尚未移植该模块；i18n 需要它来实现「同一页面两份
 *   Core 副本共享 context/英文表/懒加载缓存」，因此在此提供 i18n 所需的最小
 *   等价实现（`sharedKey` / `realmValue` / `sharedState` / `sharedMap`）。
 *
 * 语义与官方一致：
 * - key 用 `Symbol.for('.../<name>/v<version>')` 注册到 realm 级 symbol 表，
 *   因此**不同副本的模块实例拿到同一个 symbol**；
 * - 值只在首次使用时创建（惰性），之后所有副本读到同一份；
 * - `accepts` 守卫 key 碰撞：旧协议副本留下的值被拒绝时，本副本保留自己的值
 *   （官方 `realmValue` 的同一行为）。
 *
 * 与官方的差异：官方命名空间是 `@astryxdesign/core/...`（让 swizzle 后的官方
 * 副本互认）；本仓库命名空间是 `@syntrofic/core/...`。若将来 `utils/sharedRealm`
 * 落地，i18n 应改用它（保持同样的 name/version）。
 */

/** 注册值的 realm 级 key；名字与版本共同构成协议身份。 */
export function sharedKey(name: string, version: number): symbol {
  return Symbol.for(`@syntrofic/core/${name}/v${version}`);
}

/**
 * `key` 在本次 realm 中的值，首次使用时创建。所有请求同一 key 的 Core 副本
 * 拿到同一个值。`accepts` 拒绝的值原样留在 realm 上，本副本改用自己新建的值
 * （防止不同协议形状的碰撞）。
 */
export function realmValue<T>(
  key: symbol,
  create: () => T,
  accepts: (value: unknown) => boolean = () => true,
): T {
  const realm = globalThis as typeof globalThis & {[key: symbol]: unknown};
  if (Object.hasOwn(realm, key)) {
    const existing = realm[key];
    return accepts(existing) ? (existing as T) : create();
  }
  const value = create();
  realm[key] = value;
  return value;
}

/** 每个页面一份、按注册名共享的值（计数器/标志/容器对象）。 */
export function sharedState<T>(
  name: string,
  version: number,
  create: () => T,
): T {
  return realmValue(sharedKey(name, version), create);
}

/** 所有 Core 副本共享的 Map。 */
export function sharedMap<K, V>(name: string, version: number): Map<K, V> {
  return sharedState(name, version, () => new Map<K, V>());
}

/**
 * 仅供测试：删掉本模块命名空间下某个注册名的 realm 槽，让下一次
 * `sharedState` 重新创建（模拟「整页重载」或隔离用例）。
 * @internal
 */
export function __deleteRealmSlot(name: string, version: number): void {
  const realm = globalThis as typeof globalThis & {[key: symbol]: unknown};
  delete realm[sharedKey(name, version)];
}
