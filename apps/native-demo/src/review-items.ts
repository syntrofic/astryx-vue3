export const reviews = [
  { id: 'N.button', number: '088', label: '按钮' },
  { id: 'N.close-button', number: '089', label: '关闭按钮' },
  { id: 'N.link-button', number: '090', label: '链接按钮' },
  { id: 'N.pressable-feedback', number: '091', label: '按压反馈' },
  { id: 'N.input', number: '092', label: '输入框' },
  { id: 'N.text-field', number: '093', label: '文本字段' },
  { id: 'N.label', number: '094', label: '字段标签' },
  { id: 'N.description', number: '095', label: '说明文字' },
  { id: 'N.field-error', number: '096', label: '字段错误' },
  { id: 'N.text', number: '097', label: '文字排版' },
  { id: 'N.surface', number: '098', label: '内容表面' },
  { id: 'N.separator', number: '099', label: '分隔线' },
  { id: 'N.card', number: '100', label: '卡片' },
  { id: 'N.spinner', number: '101', label: '等待指示' },
  { id: 'N.alert', number: '102', label: '状态提示' },
] as const

export type ReviewID = typeof reviews[number]['id']
