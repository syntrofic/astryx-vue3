import type { InjectionKey } from 'vue'
import type { AvatarShape, AvatarSize } from '../components/SAvatar.vue'

export const avatarGroupContext: InjectionKey<(() => { size: AvatarSize; shape: AvatarShape }) | null> = Symbol('Syntrofic avatar group')
export const avatarSizeContext: InjectionKey<() => number> = Symbol('Syntrofic avatar size')
export const avatarStatusContext: InjectionKey<((key: symbol, label?: string) => void) | null> = Symbol('Syntrofic avatar status')

const avatarSizes = { xsm: 20, sm: 24, md: 36, lg: 48, xl: 128 } as const
export function resolveAvatarSize(size: AvatarSize) {
  return typeof size === 'number' ? Number.isFinite(size) && size > 0 ? size : avatarSizes.md : avatarSizes[size]
}
