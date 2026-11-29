export const sections = {
  '/overview': '运营总览', '/users': '用户', '/albums': '相册', '/groups': '分组',
  '/moderation/tasks': '图片复核', '/reports': '举报', '/audit-logs': '审计日志',
} as const;
export type Section = keyof typeof sections;

export interface Photo {
  id: string;
  image_url: string;
  moderation: string;
  visibility: string;
  uploaded_at: number;
  uploader_id: string;
  album_id: string;
}

export interface RecordRow {
  [key: string]: unknown;
  id: string;
  title?: string;
  status?: string;
  reason?: string;
  action?: string;
  target?: string;
  owner_id?: string;
  target_id?: string;
  target_kind?: string;
  created_at?: number;
  used_bytes?: number;
  quota_bytes?: number;
  storage_bytes?: number;
  last_seen?: number;
  albums?: RecordRow[];
  groups?: RecordRow[];
  photos?: Photo[];
  photo?: Photo;
}

export type Stats = Record<string, boolean | number>;
export type Action = {label: string; description: string; path: string; method?: string; data?: unknown};

export const statusNames: Record<string, string> = {
  active: '正常', under_review: '复审中', deleted: '已删除', disabled: '已停用',
  open: '待处理', resolved: '已处理', visible: '可展示', taken_down: '已下架',
  owner_only: '仅上传者可见', removed: '已移除', pending: '审核中', pass: '已通过',
  risky: '有风险', review: '需复核', manual_approved: '人工通过', manual_rejected: '人工拒绝',
  check_failed: '审核异常', process_failed: '处理失败', processing: '处理中',
  album: '相册', group: '分组', photo: '图片', attempts_or_window: '超时或达到重试上限',
  operator: '运营下架', openid_expired: '微信访问窗口已过', rejected: '微信拒绝请求',
};

export const time = (stamp = 0) => stamp ? new Date(stamp * 1000).toLocaleString('zh-CN') : '—';
export const bytes = (n = 0) => n >= 1024 ** 3 ? (n / 1024 ** 3).toFixed(2) + ' GB' : (n / 1024 ** 2).toFixed(1) + ' MB';

export function statusVariant(value = ''): 'success' | 'warning' | 'error' | 'gray' {
  return ['visible', 'active', 'pass', 'approved'].includes(value) ? 'success'
    : ['under_review', 'open', 'owner_only', 'review'].includes(value) ? 'warning'
    : ['removed', 'disabled', 'taken_down', 'risky'].includes(value) ? 'error' : 'gray';
}

export function statusLabel(value = ''): string {
  return statusNames[value] ?? value;
}
