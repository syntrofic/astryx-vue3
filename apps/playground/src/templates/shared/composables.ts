/**
 * 模板层共享的 core 入口补充。
 *
 * 为什么需要这个文件：`@syntrofic/core` 的 `package.json#exports` 只公开了
 * 组件子路径（`./*` → `components/*`）、`./theme`、`./i18n` 与 CSS 入口；
 * composables 没有导出子路径，根 index 又只导出类型（`export type`）。
 * 因此模板需要直接复用 composables 时走相对路径（不新增依赖、不改共享文件）。
 */

// composables（模板里的响应式行为，与组件实现共用同一份移植代码）
export {useMediaQuery} from '../../../../../packages/core/src/composables/useMediaQuery';
