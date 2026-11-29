/**
 * Deterministic in-memory fixtures for the gallery admin pilot.
 * The shapes mirror gallery-weixin/backend/gallery/admin.py row serializers.
 */

export const BASE_TIME = 1764288000; // fixed epoch seconds; keeps zh-CN rendering deterministic
export const ADMIN_PASSWORD = 'admin-password';

function pad(number, width = 3) {
  return String(number).padStart(width, '0');
}

function photo(id, albumId, uploaderId, visibility, moderation, uploadedAt, options = {}) {
  return {
    id,
    album_id: albumId,
    uploader_id: uploaderId,
    visibility,
    moderation,
    uploaded_at: uploadedAt,
    stored_bytes: options.storedBytes ?? (720_000 + Number.parseInt(id.replace(/\D/g, ''), 10) * 13_571),
    image_url: options.hasImage === false ? '' : `/api/v1/admin/photos/${id}/image`,
  };
}

function collection(id, title, ownerId, status, createdAt, storageBytes) {
  return {
    id,
    title,
    owner_id: ownerId,
    status,
    created_at: createdAt,
    storage_bytes: storageBytes,
  };
}

function user(id, status, createdAt, index) {
  const quota = 2 * 1024 ** 3;
  const used = index === 1
    ? 1_823_000_000
    : Math.floor((index % 17) * 91_000_000 + (index % 5) * 3_700_000);
  return {
    id,
    status,
    created_at: createdAt,
    last_seen: index % 4 === 0 ? 0 : BASE_TIME + 42_000 - index * 1_853,
    used_bytes: used,
    quota_bytes: quota,
  };
}

function makeUsers() {
  const rows = [];
  for (let index = 1; index <= 122; index += 1) {
    const id = `user_${pad(index)}`;
    const status = index % 9 === 0 ? 'disabled' : 'active';
    rows.push(user(id, status, BASE_TIME - (index - 1) * 3_600, index));
  }
  return rows;
}

function makeAlbums() {
  const rows = [];
  const titles = [
    '春日研学相册', '运动会精选', '毕业季合影', '亲子阅读周', '课堂瞬间',
    '社会实践', '艺术节后台', '暑假作业展',
  ];
  for (let index = 1; index <= 64; index += 1) {
    const id = `album_${pad(index)}`;
    const title = index <= titles.length ? titles[index - 1] : `班级相册 ${pad(index, 2)}`;
    const status = index === 2 || index % 11 === 0
      ? 'under_review'
      : index % 17 === 0
        ? 'deleted'
        : 'active';
    const owner = index <= 2
      ? 'user_001'
      : index <= 4
        ? 'user_002'
        : `user_${pad((index % 24) + 3)}`;
    rows.push(collection(
      id,
      title,
      owner,
      status,
      BASE_TIME - index * 5_400,
      180_000_000 + index * 7_431_000,
    ));
  }
  return rows;
}

function makeGroups() {
  const rows = [];
  const titles = ['一年级活动', '班级公开相册', '家校共育', '外出实践', '作品展示'];
  for (let index = 1; index <= 57; index += 1) {
    const id = `group_${pad(index)}`;
    const title = index <= titles.length ? titles[index - 1] : `分组 ${pad(index, 2)}`;
    const status = index === 2 || index % 13 === 0
      ? 'under_review'
      : index % 19 === 0
        ? 'deleted'
        : 'active';
    const owner = index === 1 || index === 3
      ? 'user_001'
      : index === 2 || index === 4
        ? 'user_002'
        : `user_${pad((index % 24) + 3)}`;
    rows.push(collection(
      id,
      title,
      owner,
      status,
      BASE_TIME - index * 6_300,
      0,
    ));
  }
  return rows;
}

function makePhotos() {
  const rows = [];
  const add = (...args) => rows.push(photo(...args));

  add('photo_001', 'album_001', 'user_001', 'visible', 'pass', BASE_TIME - 300);
  add('photo_002', 'album_001', 'user_001', 'visible', 'review', BASE_TIME - 1_200);
  add('photo_003', 'album_001', 'user_001', 'owner_only', 'pending', BASE_TIME - 2_100);
  add('photo_004', 'album_001', 'user_001', 'taken_down', 'risky', BASE_TIME - 3_000);
  add('photo_005', 'album_001', 'user_001', 'removed', 'manual_rejected', BASE_TIME - 3_900);
  add('photo_006', 'album_001', 'user_001', 'visible', 'manual_approved', BASE_TIME - 4_800);
  add('photo_007', 'album_001', 'user_001', 'owner_only', 'check_failed', BASE_TIME - 5_700);
  add('photo_008', 'album_001', 'user_001', 'visible', 'processing', BASE_TIME - 6_600);
  add('photo_009', 'album_001', 'user_001', 'processing', 'pending', BASE_TIME - 7_500, {hasImage: false});
  add('photo_010', 'album_003', 'user_001', 'visible', 'pass', BASE_TIME - 8_400);
  add('photo_011', 'album_003', 'user_001', 'owner_only', 'review', BASE_TIME - 9_300);
  add('photo_012', 'album_004', 'user_002', 'visible', 'pass', BASE_TIME - 10_200);

  // Open moderation-task photos. They are intentionally not part of the first album.
  const reasons = [
    ['photo_101', 'taken_down', 'risky'],
    ['photo_102', 'taken_down', 'review'],
    ['photo_103', 'taken_down', 'check_failed'],
    ['photo_104', 'taken_down', 'risky'],
    ['photo_105', 'taken_down', 'review'],
    ['photo_106', 'taken_down', 'check_failed'],
  ];
  reasons.forEach(([id, visibility, moderation], index) => {
    add(id, 'album_003', 'user_001', visibility, moderation, BASE_TIME - 12_000 - index * 600);
  });
  return rows;
}

function makeTasks() {
  const reasons = ['risky', 'review', 'operator', 'attempts_or_window', 'openid_expired', 'rejected'];
  return reasons.map((reason, index) => ({
    id: `task_${pad(index + 1)}`,
    photo_id: `photo_${pad(index + 101)}`,
    reason,
    status: 'open',
    created_at: BASE_TIME - 11_000 - index * 700,
    resolved_at: null,
  }));
}

function makeReports() {
  const rows = [];
  const reasons = [
    '照片中出现无关人员，请核实',
    '家长反馈图片不适合公开展示',
    '相册标题疑似填写错误',
    '重复上传的活动照片',
    '分组内包含非本班内容',
  ];
  for (let index = 1; index <= 54; index += 1) {
    const kind = index % 3 === 1 ? 'album' : index % 3 === 2 ? 'group' : 'photo';
    rows.push({
      id: `report_${pad(index)}`,
      target_kind: kind,
      target_id: kind === 'album'
        ? `album_${pad((index % 8) + 1)}`
        : kind === 'group'
          ? `group_${pad((index % 6) + 1)}`
          : `photo_${pad((index % 8) + 1)}`,
      reason: reasons[index % reasons.length],
      status: index % 4 === 0 ? 'resolved' : 'open',
      created_at: BASE_TIME - index * 4_200,
    });
  }
  return rows;
}

function makeGroupMemberships() {
  return {
    group_001: ['album_001', 'album_002', 'album_003'],
    group_002: [],
    group_003: ['album_004'],
    group_004: ['album_001', 'album_005'],
  };
}

export function createFixtureState(profile = 'full') {
  const empty = profile === 'empty';
  const users = empty ? [] : makeUsers();
  const albums = empty ? [] : makeAlbums();
  const groups = empty ? [] : makeGroups();
  const photos = empty ? [] : makePhotos();
  const tasks = empty ? [] : makeTasks();
  const reports = empty ? [] : makeReports();
  return {
    profile,
    users,
    albums,
    groups,
    photos,
    tasks,
    reports,
    auditLogs: [],
    groupMemberships: makeGroupMemberships(),
    uploadsEnabled: true,
    queuedJobs: 7,
    logicalNow: BASE_TIME + 43_200,
    auditCounter: 0,
    sessions: new Set(),
  };
}

export function clonePublic(value) {
  return JSON.parse(JSON.stringify(value));
}
