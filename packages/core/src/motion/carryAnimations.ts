// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/carryAnimations.ts（412 行，逐函数等价）

/**
 * @file carryAnimations.ts
 * @input 元素及其子树在浏览器重新启动它们之前读到的 CSS 动画与 transition
 * @output `saveAnimations` / `carryAnimations`（把状态延续到克隆上）、
 *   `saveAnimation` / `restoreAnimations`（display 复位后放回）
 * @position motion foundation（DOM，无 Vue）；`transientCopy.ts` 与 Layer 的
 *   重放置读取。
 *
 * 克隆会重新开始每个 CSS 动画且不跑任何 transition（除 `@starting-style` 的），
 * 所以每个重新开始的动画都接上它替换掉的那个的状态，每个消失的 transition 以
 * script 动画按原状态续跑，没有替换对象的新动画则被 finish。
 */

/**
 * 按固定顺序写入的动画成员：timeline 先于在其上测量的 range，rate 先于 time，
 * startTime（或暂停动画的 currentTime）最后，在 play state 设置之后。`effect`
 * 不整体替换（脚本替换 effect 的 CSS 动画会脱离样式表控制），其状态复制到新
 * effect 上。
 */
const ORDERED = new Set([
  'effect',
  'timeline',
  'rangeStart',
  'rangeEnd',
  'playbackRate',
  'startTime',
  'currentTime',
]);

type Writable = Record<string, unknown>;

/** `object` 原型链上所有带 setter 的 accessor。 */
function writableAccessors(object: object): string[] {
  const names = new Set<string>();
  for (
    let proto: object | null = Object.getPrototypeOf(object);
    proto != null && proto !== Object.prototype;
    proto = Object.getPrototypeOf(proto)
  ) {
    for (const [name, descriptor] of Object.entries(
      Object.getOwnPropertyDescriptors(proto),
    )) {
      if (descriptor.set != null) {
        names.add(name);
      }
    }
  }
  return [...names];
}

/** 按内容而非身份比较的值文本：CSS 数值（序列化）、普通对象（成员）。其余按身份。 */
function contentOf(value: unknown): string | null {
  if (
    typeof CSSNumericValue !== 'undefined' &&
    value instanceof CSSNumericValue
  ) {
    return value.toString();
  }
  if (
    value != null &&
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    return Object.entries(value)
      .map(([key, inner]) => `${key}:${contentOf(inner) ?? String(inner)}`)
      .join(';');
  }
  return null;
}

function differs(a: unknown, b: unknown): boolean {
  if (a === b) {
    return false;
  }
  const textA = contentOf(a);
  return textA == null || textA !== contentOf(b);
}

/** 一个动画在被重新启动前的状态。 */
export interface SavedAnimation {
  animation: Animation;
  name: string;
  target: Element | null;
  pseudoElement: string | null;
  values: Writable;
  effectValues: Writable;
  timing: EffectTiming | null;
  keyframes: ComputedKeyframe[] | null;
  playState: AnimationPlayState;
  replaceState: AnimationReplaceState;
}

/** 通用地读取一个动画的状态（可写成员、effect timing、keyframes）。 */
export function saveAnimation(animation: Animation): SavedAnimation {
  const effect = animation.effect as KeyframeEffect | null;
  const values: Writable = {};
  for (const name of writableAccessors(animation)) {
    values[name] = (animation as unknown as Writable)[name];
  }
  const effectValues: Writable = {};
  if (effect != null) {
    for (const name of writableAccessors(effect)) {
      effectValues[name] = (effect as unknown as Writable)[name];
    }
  }
  return {
    animation,
    name:
      (animation as Animation & {animationName?: string}).animationName ?? '',
    target: effect?.target ?? null,
    pseudoElement: effect?.pseudoElement ?? null,
    values,
    effectValues,
    timing: effect?.getTiming() ?? null,
    keyframes: effect?.getKeyframes() ?? null,
    playState: animation.playState,
    replaceState: animation.replaceState,
  };
}

function write(object: object, name: string, value: unknown): void {
  (object as Writable)[name] = value;
}

/** 把 `saved` 的 effect 状态（每个可写成员）给 `next`。 */
function restoreEffect(next: KeyframeEffect, saved: SavedAnimation): void {
  for (const name of writableAccessors(next)) {
    if (
      name in saved.effectValues &&
      differs(saved.effectValues[name], (next as unknown as Writable)[name])
    ) {
      write(next, name, saved.effectValues[name]);
    }
  }
  if (saved.timing != null) {
    const timing = next.getTiming() as unknown as Writable;
    const changed: Writable = {};
    for (const [field, value] of Object.entries(saved.timing)) {
      if (differs(value, timing[field])) {
        changed[field] = value;
      }
    }
    if (Object.keys(changed).length > 0) {
      next.updateTiming(changed);
    }
  }
  if (
    saved.keyframes != null &&
    JSON.stringify(saved.keyframes) !== JSON.stringify(next.getKeyframes())
  ) {
    next.setKeyframes(saved.keyframes);
  }
}

/** 让 `next` 用 `original` 的起始时间（尚未开始的播放等它开始时再取）。 */
function followStart(next: Animation, original: Animation): void {
  const take = () => {
    if (original.startTime != null && next.playState !== 'idle') {
      next.startTime = original.startTime;
    }
  };
  if (original.startTime != null) {
    take();
    return;
  }
  original.ready.then(take, () => undefined);
}

/** 把 `saved` 的状态逐成员给 `next`。 */
function restore(next: Animation, saved: SavedAnimation): void {
  const effect = next.effect as KeyframeEffect | null;
  if (effect != null) {
    restoreEffect(effect, saved);
  }
  const current = next as unknown as Writable;
  for (const name of ['timeline', 'rangeStart', 'rangeEnd']) {
    if (name in saved.values && differs(saved.values[name], current[name])) {
      write(next, name, saved.values[name]);
    }
  }
  for (const name of writableAccessors(next)) {
    if (
      !ORDERED.has(name) &&
      name in saved.values &&
      differs(saved.values[name], current[name])
    ) {
      write(next, name, saved.values[name]);
    }
  }
  if (saved.replaceState === 'persisted' && next.replaceState !== 'persisted') {
    next.persist();
  }
  const rate = saved.values.playbackRate;
  if (typeof rate === 'number' && rate !== next.playbackRate) {
    next.playbackRate = rate;
  }
  if (saved.playState === 'paused' && next.playState !== 'paused') {
    next.pause();
  } else if (saved.playState !== 'paused' && next.playState === 'paused') {
    next.play();
  }
  const start = saved.values.startTime as CSSNumberish | null | undefined;
  const time = saved.values.currentTime as CSSNumberish | null | undefined;
  if (saved.playState === 'finished') {
    next.finish();
  } else if (start != null) {
    next.startTime = start;
  } else if (time != null) {
    next.currentTime = time;
    if (saved.playState === 'running') {
      followStart(next, saved.animation);
    }
  }
}

/** 用一个 script 动画按原状态续跑被取消的 CSS transition。 */
function resumeTransition(saved: SavedAnimation): void {
  if (saved.target == null || saved.keyframes == null) {
    return;
  }
  const replacement = saved.target.animate(saved.keyframes, {
    pseudoElement: saved.pseudoElement ?? undefined,
  });
  restore(replacement, saved);
}

function isTransition(animation: Animation): boolean {
  return (
    typeof CSSTransition !== 'undefined' && animation instanceof CSSTransition
  );
}

function isCssAnimation(animation: Animation): animation is CSSAnimation {
  return (
    typeof CSSAnimation !== 'undefined' && animation instanceof CSSAnimation
  );
}

/** 结束一个会结束的动画（无限动画无法 finish，保持运行）。 */
function finishIfItEnds(animation: Animation): void {
  const end = animation.effect?.getComputedTiming().endTime;
  if (
    end != null &&
    Number.isFinite(Number(end)) &&
    animation.playbackRate !== 0
  ) {
    animation.finish();
  }
}

/** 副本动画不继承的成员：它们属于元素自身。 */
const IDENTITY_MEMBERS = new Set(['id', 'onfinish', 'oncancel', 'onremove']);

/** 把 `saved` 改成在副本上继续（指向副本，去掉元素 id 与事件处理器）。 */
function retarget(
  saved: SavedAnimation,
  copyOf: (element: Element) => Element | null,
): SavedAnimation | null {
  const target = saved.target == null ? null : copyOf(saved.target);
  if (target == null) {
    return null;
  }
  const values: Writable = Object.fromEntries(
    Object.entries(saved.values).filter(
      ([name]) => !IDENTITY_MEMBERS.has(name),
    ),
  );
  const effectValues: Writable = {...saved.effectValues};
  if ('target' in effectValues) {
    effectValues.target = target;
  }
  return {...saved, target, values, effectValues};
}

/**
 * 把 `saved` 里的每个状态放到 `root` 及其子树里不在 `survivors` 中的 CSS 动画与
 * transition 上：按元素/pseudo/名字匹配重建的动画；没有替换对象的新动画被
 * finish；script 动画保持原样。
 */
export function restoreAnimations(
  root: Element,
  saved: ReadonlyArray<SavedAnimation>,
  survivors: ReadonlySet<Animation>,
): void {
  const after = root.getAnimations({subtree: true});
  const current = new Set(after);
  const cancelled: SavedAnimation[] = [];
  for (const state of saved) {
    if (current.has(state.animation)) {
      continue;
    }
    if (isTransition(state.animation)) {
      resumeTransition(state);
    } else {
      cancelled.push(state);
    }
  }
  const recreated = after.filter(
    animation =>
      (isCssAnimation(animation) || isTransition(animation)) &&
      !survivors.has(animation),
  );
  const unmatched: Animation[] = [];
  for (const animation of recreated) {
    const effect = animation.effect as KeyframeEffect | null;
    const name =
      (animation as Animation & {animationName?: string}).animationName ?? '';
    const index = cancelled.findIndex(
      state =>
        state.name === name &&
        state.target === (effect?.target ?? null) &&
        state.pseudoElement === (effect?.pseudoElement ?? null),
    );
    if (index === -1) {
      unmatched.push(animation);
    } else {
      restore(animation, cancelled.splice(index, 1)[0] as SavedAnimation);
    }
  }
  for (const animation of unmatched) {
    const name =
      (animation as Animation & {animationName?: string}).animationName ?? '';
    const index = cancelled.findIndex(state => state.name === name);
    if (index === -1) {
      finishIfItEnds(animation);
    } else {
      restore(animation, cancelled.splice(index, 1)[0] as SavedAnimation);
    }
  }
}

/** `saveAnimations` 读到的 CSS 动画与 transition。 */
export type SavedAnimations = ReadonlyArray<SavedAnimation>;

/** 读 `root` 及其子树里每个 CSS 动画/transition 的状态。 */
export function saveAnimations(root: Element): SavedAnimations {
  if (typeof root.getAnimations !== 'function') {
    return [];
  }
  return root
    .getAnimations({subtree: true})
    .filter(animation => isCssAnimation(animation) || isTransition(animation))
    .map(saveAnimation);
}

/** 在 `saved` 的克隆、已布局的副本 `copy` 上延续它元素的 CSS 动画与 transition。 */
export function carryAnimations(
  saved: SavedAnimations,
  copy: Element,
  copyOf: (element: Element) => Element | null,
): void {
  if (typeof copy.getAnimations !== 'function') {
    return;
  }
  restoreAnimations(
    copy,
    saved.flatMap(state => retarget(state, copyOf) ?? []),
    new Set(),
  );
}
