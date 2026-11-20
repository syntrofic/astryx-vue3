import type { InjectionKey } from 'vue'

export type PanelSide = 'top' | 'right' | 'bottom' | 'left'
export type PanelSnapPoint = number | `${number}px` | `${number}rem` | `${number}%`

export interface PanelOptions {
  title: string
  description?: string
  side?: PanelSide
  size?: 'sm' | 'md' | 'lg' | 'full'
  modal?: boolean
  draggable?: boolean
  closeOnBackdrop?: boolean
  closeOnEscape?: boolean
  hideCloseButton?: boolean
  dismissLabel?: string
  resizeLabel?: string
  portalTarget?: string | HTMLElement
}

export interface SheetOptions extends PanelOptions {
  detached?: boolean
  snapPoints?: readonly PanelSnapPoint[]
  initialSnapPoint?: PanelSnapPoint | null
  sequential?: boolean
  dismissOnDrag?: boolean
}

export const panelDefaults = {
  modal: true,
  draggable: true,
  closeOnBackdrop: true,
  closeOnEscape: true,
  dismissLabel: 'Close',
  resizeLabel: 'Resize panel',
} as const

export const panelDepth: InjectionKey<number> = Symbol('panel-depth')
