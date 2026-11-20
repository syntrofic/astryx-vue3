import type { TableKey } from '../types'
import type { TimelineStatus } from '../components/STimelineItem.vue'

export type ChatLoaderVariant = 'dots' | 'pulse' | 'spinner' | 'skeleton'
export type ChatAttachmentKind = 'audio' | 'image' | 'video' | 'document' | 'spreadsheet' | 'archive' | 'code' | 'other'
export type ChatAttachmentStatus = 'ready' | 'uploading' | 'error'

export interface ChatAttachmentInfo {
  id: TableKey
  name: string
  mimeType?: string
  kind?: ChatAttachmentKind
  size?: number
  src?: string
  file?: File
  status?: ChatAttachmentStatus
  progress?: number
  error?: string
  alt?: string
  disabled?: boolean
}

export interface ChatActivityStep {
  id: TableKey
  title: string
  description?: string
  time?: string
  datetime?: string
  status?: TimelineStatus
  statusLabel?: string
}

export interface ChatThread {
  id: TableKey
  title: string
  preview?: string
  group?: string
  href?: string
  disabled?: boolean
  datetime?: string
  time?: string
  unread?: number
}

export type ChatMessageRole = 'assistant' | 'user' | 'system'
export type ChatMessageStatus = 'ready' | 'pending' | 'streaming' | 'error'
