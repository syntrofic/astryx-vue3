<script setup lang="ts">
import {h, onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {AppShell} from '@syntrofic/core/AppShell';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Heading, Text} from '@syntrofic/core/Text';
import {Lightbox} from '@syntrofic/core/Lightbox';
import {SideNav, SideNavItem} from '@syntrofic/core/SideNav';
import {Spinner} from '@syntrofic/core/Spinner';
import {Table, type TableColumn} from '@syntrofic/core/Table';
import {TextInput} from '@syntrofic/core/TextInput';
import {ApiError, request} from './http';
import BasicTable from './BasicTable.vue';
import StatusBadge from './StatusBadge.vue';
import {
  bytes,
  sections,
  statusLabel,
  statusNames,
  time,
  type Action,
  type Photo,
  type RecordRow,
  type Section,
  type Stats,
} from './shared';

const sectionEntries = Object.entries(sections) as [Section, string][];
const metrics: [string, string][] = [
  ['用户总数', 'users'], ['今日新增用户', 'new_users'], ['今日活跃', 'active_users'],
  ['相册', 'albums'], ['新增相册', 'new_albums'], ['分组', 'groups'], ['照片', 'photos'],
  ['今日新增照片', 'new_photos'], ['存储用量', 'storage_bytes'], ['接近容量上限', 'near_quota'],
  ['待复核图片', 'pending_reviews'], ['待处理举报', 'pending_reports'],
  ['复审中相册', 'closed_albums'], ['复审中分组', 'closed_groups'],
  ['审核异常', 'review_errors'], ['异步任务', 'queued_jobs'],
];

const loggedIn = ref<boolean | null>(null);
const password = ref('');
const busy = ref(false);
const error = ref('');
const section = ref<Section>('/overview');
const selected = ref('');
const offset = ref(0);
const refreshTick = ref(0);
const stats = ref<Stats>();
const rows = ref<RecordRow[]>();
const detail = ref<RecordRow>();
const lightbox = ref<Photo>();
const action = ref<Action>();

onMounted(() => {
  const controller = new AbortController();
  request<Stats>('/overview', 'GET', undefined, controller.signal).then(value => {
    loggedIn.value = true;
    stats.value = value;
  }).catch((err: Error) => {
    if (err.name !== 'AbortError') {
      loggedIn.value = false;
      if (!(err instanceof ApiError && err.status === 401)) error.value = err.message;
    }
  });
  onBeforeUnmount(() => controller.abort());
});

watch(
  () => [loggedIn.value, section.value, selected.value, offset.value, refreshTick.value],
  (_values, _previous, onCleanup) => {
    if (!loggedIn.value) return;
    const controller = new AbortController();
    const currentSection = section.value;
    const currentSelected = selected.value;
    const currentOffset = offset.value;
    const load = currentSection === '/overview'
      ? request<Stats>(currentSection, 'GET', undefined, controller.signal).then(value => { stats.value = value; })
      : currentSelected
        ? request<RecordRow>(currentSection + '/' + currentSelected, 'GET', undefined, controller.signal).then(value => { detail.value = value; })
        : request<RecordRow[]>(currentSection + '?offset=' + currentOffset, 'GET', undefined, controller.signal).then(value => { rows.value = value; });
    load.catch((err: Error) => {
      if (err.name === 'AbortError') return;
      if (err instanceof ApiError && err.status === 401) loggedIn.value = false;
      else error.value = err.message;
    });
    onCleanup(() => controller.abort());
  },
  {immediate: true},
);

function switchTo(next: Section, id = '') {
  section.value = next;
  selected.value = id;
  offset.value = 0;
  detail.value = undefined;
  rows.value = undefined;
  error.value = '';
  lightbox.value = undefined;
}

async function login(event?: SubmitEvent) {
  event?.preventDefault();
  busy.value = true;
  error.value = '';
  try {
    await request('/login', 'POST', {password: password.value});
    password.value = '';
    loggedIn.value = true;
  } catch (err) {
    error.value = err instanceof ApiError && err.status === 401 ? '密码不正确' : (err as Error).message;
  } finally {
    busy.value = false;
  }
}

async function confirm() {
  if (!action.value || busy.value) return;
  busy.value = true;
  error.value = '';
  const pending = action.value;
  try {
    await request(pending.path, pending.method ?? 'POST', pending.data);
    action.value = undefined;
    refreshTick.value += 1;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) loggedIn.value = false;
    else error.value = (err as Error).message;
    action.value = undefined;
  } finally {
    busy.value = false;
  }
}

async function logout() {
  try {
    await request('/logout', 'POST');
    loggedIn.value = false;
    switchTo('/overview');
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) loggedIn.value = false;
    else error.value = (err as Error).message;
  }
}

function collectionAction(row: RecordRow) {
  const closed = row.status === 'under_review';
  action.value = {
    label: closed ? '恢复开放' : '临时关闭',
    description: closed ? '恢复后用户将获得新的媒体链接。' : '立即停发媒体链接并使已签发链接失效。',
    path: section.value + '/' + row.id + (closed ? '/activate' : '/under-review'),
  };
}

function askUserAction() {
  if (!detail.value) return;
  const disabled = detail.value.status === 'disabled';
  action.value = {
    label: disabled ? '启用用户' : '停用用户',
    description: '停用会撤销该用户的现有会话。',
    path: '/users/' + selected.value + (disabled ? '/enable' : '/disable'),
  };
}

function takeDown(photo: Photo) {
  action.value = {
    label: '下架图片',
    description: '暂停展示并加入人工复核队列。',
    path: '/photos/' + photo.id + '/take-down',
  };
}

function reviewAction(row: RecordRow, choice: 'approve' | 'reject') {
  action.value = {
    label: choice === 'approve' ? '通过图片' : '拒绝图片',
    description: choice === 'approve' ? '批准后可在开放相册中展示。' : '标记为违规移除。',
    path: '/moderation/tasks/' + row.id + '/' + choice,
  };
}

function reportAction(row: RecordRow) {
  action.value = {
    label: '标记已处理',
    description: '此条举报将归档到已处理列表。',
    path: '/reports/' + row.id + '/resolve',
  };
}

function openLightbox(photo?: Photo) {
  if (photo) lightbox.value = photo;
}

function actionOpenChange(open: boolean) {
  if (!open && !busy.value) action.value = undefined;
}

function lightboxOpenChange(open: boolean) {
  if (!open) lightbox.value = undefined;
}

function previousPage() {
  rows.value = undefined;
  offset.value = Math.max(0, offset.value - 50);
}

function nextPage() {
  rows.value = undefined;
  offset.value += 50;
}

function refresh() {
  error.value = '';
  refreshTick.value += 1;
}

const reportColumns: TableColumn<RecordRow>[] = [
  {key: 'target_kind', header: '对象', renderCell: row => statusNames[row.target_kind ?? '']},
  {
    key: 'target_id',
    header: '对象编号',
    renderCell: row => ['album', 'group'].includes(row.target_kind ?? '')
      ? h(Button, {
        label: row.target_id ?? '查看',
        size: 'sm',
        variant: 'ghost',
        onClick: () => switchTo(row.target_kind === 'album' ? '/albums' : '/groups', row.target_id),
      })
      : row.target_id,
  },
  {key: 'reason', header: '原因'},
  {key: 'status', header: '状态', renderCell: row => h(StatusBadge, {value: row.status})},
  {
    key: 'id',
    header: '操作',
    renderCell: row => row.status === 'open'
      ? h(Button, {label: '标记已处理', size: 'sm', variant: 'secondary', onClick: () => reportAction(row)})
      : '—',
  },
];

const auditColumns: TableColumn<RecordRow>[] = [
  {key: 'action', header: '操作'},
  {key: 'target', header: '对象'},
  {key: 'created_at', header: '时间', renderCell: row => time(row.created_at)},
];
</script>

<template>
  <div v-if="loggedIn === null" class="center"><Spinner aria-label="正在连接" /></div>

  <main v-else-if="!loggedIn" class="center">
    <Card class="login">
      <Heading :level="1">班级相册</Heading>
      <Text color="secondary">运营后台</Text>
      <Banner v-if="error" status="error" :title="error" />
      <form @submit.prevent="login">
        <TextInput v-model:value="password" type="password" label="运营密码" is-required />
        <Button label="登录" type="submit" :is-loading="busy" />
      </form>
    </Card>
  </main>

  <AppShell v-else>
    <template #sideNav>
      <SideNav>
        <template #header><div class="nav-title">班级相册</div></template>
        <SideNavItem
          v-for="[path, label] in sectionEntries"
          :key="path"
          :label="label"
          :is-selected="path === section"
          @click="switchTo(path)" />
        <template #footer><Button label="退出登录" variant="ghost" @click="logout" /></template>
      </SideNav>
    </template>

    <section class="workspace">
      <header class="toolbar">
        <Heading :level="1">{{ sections[section] }}</Heading>
        <div class="actions">
          <Button v-if="selected" label="返回列表" variant="ghost" @click="switchTo(section)" />
          <Button label="刷新" variant="secondary" @click="refresh" />
        </div>
      </header>
      <Banner v-if="error" status="error" :title="error" />

      <template v-if="section === '/overview'">
        <Spinner v-if="!stats" aria-label="正在加载总览" />
        <template v-else>
          <Card class="toolbar">
            <div>
              <Heading :level="2">图片上传</Heading>
              <Text color="secondary">{{ stats.uploads_enabled ? '当前接受新上传' : '当前已暂停上传' }}</Text>
            </div>
            <Button
              :label="stats.uploads_enabled ? '暂停上传' : '恢复上传'"
              variant="secondary"
              @click="action = {
                label: stats.uploads_enabled ? '暂停上传' : '恢复上传',
                description: '此操作适用于全部相册，已上传图片继续处理。',
                path: '/upload-setting',
                method: 'PUT',
                data: {enabled: !stats.uploads_enabled},
              }" />
          </Card>
          <div class="metrics">
            <Card v-for="[label, key] in metrics" :key="key" class="metric">
              <Text color="secondary">{{ label }}</Text>
              <Heading :level="3">{{ key === 'storage_bytes' ? bytes(Number(stats[key])) : Number(stats[key] ?? 0).toLocaleString('zh-CN') }}</Heading>
            </Card>
          </div>
        </template>
      </template>

      <template v-else-if="selected">
        <Spinner v-if="!detail" aria-label="正在加载详情" />
        <template v-else>
          <Card class="toolbar">
            <div>
              <Heading :level="2">{{ detail.title || detail.id }}</Heading>
              <StatusBadge :value="detail.status" />
            </div>
            <Button
              v-if="section === '/users'"
              :label="detail.status === 'disabled' ? '启用用户' : '停用用户'"
              variant="secondary"
              @click="askUserAction" />
            <Button
              v-else-if="detail.status !== 'deleted'"
              :label="detail.status === 'under_review' ? '恢复开放' : '临时关闭'"
              variant="secondary"
              @click="collectionAction(detail)" />
          </Card>

          <template v-if="section === '/users'">
            <Text>容量 {{ bytes(detail.used_bytes) }} / {{ bytes(detail.quota_bytes) }} · 最后活动 {{ time(detail.last_seen) }}</Text>
            <Heading :level="3">创建的分组</Heading>
            <BasicTable :records="detail.groups ?? []" type="/groups" @open="switchTo" />
          </template>

          <template v-if="section === '/users' || section === '/groups'">
            <Heading :level="3">{{ section === '/groups' ? '包含的相册' : '创建的相册' }}</Heading>
            <BasicTable :records="detail.albums ?? []" type="/albums" @open="switchTo" />
          </template>

          <template v-if="section !== '/groups'">
            <Heading :level="3">照片</Heading>
            <div v-if="detail.photos?.length" class="photos">
              <Card v-for="photo in detail.photos" :key="photo.id" class="photo">
                <button v-if="photo.image_url" class="preview-button" @click="openLightbox(photo)">
                  <img :src="photo.image_url" alt="查看上传照片" loading="lazy" />
                </button>
                <div class="photo-caption">
                  <StatusBadge :value="photo.visibility" />
                  <StatusBadge :value="photo.moderation" />
                </div>
                <Text size="sm" color="secondary">{{ time(photo.uploaded_at) }}</Text>
                <Button
                  v-if="['visible', 'owner_only'].includes(photo.visibility)"
                  label="下架"
                  variant="secondary"
                  size="sm"
                  @click="takeDown(photo)" />
              </Card>
            </div>
            <EmptyState v-else title="暂无照片" is-compact />
          </template>
        </template>
      </template>

      <template v-else>
        <Spinner v-if="!rows" aria-label="正在加载列表" />

        <template v-else-if="section === '/moderation/tasks'">
          <div v-if="rows.length" class="reviews">
            <Card v-for="row in rows" :key="row.id" class="review">
              <button v-if="row.photo?.image_url" class="preview-button" @click="openLightbox(row.photo)">
                <img :src="row.photo.image_url" alt="查看待复核照片" loading="lazy" />
              </button>
              <Heading :level="3">{{ statusLabel(row.reason) }}</Heading>
              <Text color="secondary">{{ time(row.created_at) }}</Text>
              <div class="actions">
                <Button
                  v-for="choice in (['approve', 'reject'] as const)"
                  :key="choice"
                  :label="choice === 'approve' ? '通过' : '拒绝'"
                  variant="secondary"
                  @click="reviewAction(row, choice)" />
              </div>
            </Card>
          </div>
          <EmptyState v-else title="没有待复核图片" />
        </template>

        <template v-else-if="section === '/reports' || section === '/audit-logs'">
          <div v-if="rows.length" class="table-scroll">
            <Table id-key="id" :data="rows" :columns="section === '/reports' ? reportColumns : auditColumns" />
          </div>
          <EmptyState v-else title="暂无记录" />
        </template>

        <BasicTable v-else :records="rows" :type="section" @open="switchTo" />
      </template>

      <div
        v-if="rows && !selected && section !== '/overview' && (offset > 0 || rows.length === 50)"
        class="actions">
        <Button label="上一页" variant="secondary" :is-disabled="!offset" @click="previousPage" />
        <Button label="下一页" variant="secondary" :is-disabled="rows.length < 50" @click="nextPage" />
      </div>
    </section>

    <AlertDialog
      v-if="action"
      is-open
      :title="action.label"
      :description="action.description"
      cancel-label="取消"
      action-label="确认"
      :is-action-loading="busy"
      :on-open-change="actionOpenChange"
      :on-action="confirm" />
    <Lightbox
      v-if="lightbox"
      is-open
      :media="{src: lightbox.image_url, alt: '用户上传的照片'}"
      has-zoom
      @open-change="lightboxOpenChange" />
  </AppShell>
</template>
