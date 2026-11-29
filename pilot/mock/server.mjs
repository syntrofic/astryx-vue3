#!/usr/bin/env node
/**
 * Small dependency-free mock of the gallery-weixin admin backend contract.
 * It implements the routes consumed by gallery-weixin/admin/src/main.tsx and
 * keeps deterministic mutable state so the React and Vue pilots can perform
 * identical write flows independently.
 */

import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {ADMIN_PASSWORD, BASE_TIME, clonePublic, createFixtureState} from './fixtures.mjs';

const ADMIN_COOKIE = 'gallery_admin';
const PAGE_SIZE = 50;

function pad(number, width = 3) {
  return String(number).padStart(width, '0');
}

function sendJson(response, status, value, headers = {}) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...headers,
  });
  response.end(JSON.stringify(value));
}

function sendError(response, status, detail) {
  sendJson(response, status, {detail});
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.setEncoding('utf8');
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      if (!body) {
        resolve(undefined);
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
    request.on('error', reject);
  });
}

function cookiesFrom(request) {
  const header = request.headers.cookie ?? '';
  return Object.fromEntries(header.split(';').flatMap(part => {
    const index = part.indexOf('=');
    if (index < 0) return [];
    return [[part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())]];
  }));
}

function userRow(row) {
  return {
    id: row.id,
    status: row.status,
    created_at: row.created_at,
    last_seen: row.last_seen,
    used_bytes: row.used_bytes,
    quota_bytes: row.quota_bytes,
  };
}

function collectionRow(row) {
  return {
    id: row.id,
    title: row.title,
    owner_id: row.owner_id,
    status: row.status,
    created_at: row.created_at,
    storage_bytes: row.storage_bytes ?? null,
  };
}

function photoRow(row) {
  return {
    id: row.id,
    album_id: row.album_id,
    uploader_id: row.uploader_id,
    visibility: row.visibility,
    moderation: row.moderation,
    uploaded_at: row.uploaded_at,
    stored_bytes: row.stored_bytes,
    image_url: row.image_url,
  };
}

function page(rows, offset) {
  return rows.slice(offset, offset + PAGE_SIZE).map(clonePublic);
}

function byCreatedDesc(a, b) {
  return b.created_at - a.created_at || String(a.id).localeCompare(String(b.id));
}

const photoImageCache = new Map();

function photoWebp(photo) {
  if (!photoImageCache.has(photo.id)) {
    photoImageCache.set(photo.id, readFileSync(new URL(`./photo-images/${photo.id}.webp`, import.meta.url)));
  }
  return photoImageCache.get(photo.id);
}

function audit(state, action, target, details = {}) {
  state.logicalNow += 60;
  state.auditCounter += 1;
  state.auditLogs.unshift({
    id: `audit_${pad(state.auditCounter)}`,
    action,
    target,
    details,
    created_at: state.logicalNow,
  });
}

function overview(state) {
  const now = state.logicalNow;
  const day = now - ((now + 8 * 3600) % 86_400);
  const count = (rows, predicate = () => true) => rows.filter(predicate).length;
  return {
    users: count(state.users),
    new_users: count(state.users, row => row.created_at >= day),
    active_users: count(state.users, row => row.last_seen >= day),
    albums: count(state.albums, row => row.status !== 'deleted'),
    new_albums: count(state.albums, row => row.created_at >= day && row.status !== 'deleted'),
    groups: count(state.groups, row => row.status !== 'deleted'),
    photos: count(state.photos, row => row.visibility !== 'deleted'),
    new_photos: count(state.photos, row => row.uploaded_at >= day),
    storage_bytes: state.albums.reduce((total, row) => total + (row.storage_bytes ?? 0), 0),
    near_quota: count(state.users, row => row.used_bytes >= row.quota_bytes * 0.9),
    pending_reviews: count(state.tasks, row => row.status === 'open'),
    pending_reports: count(state.reports, row => row.status === 'open'),
    closed_albums: count(state.albums, row => row.status === 'under_review'),
    closed_groups: count(state.groups, row => row.status === 'under_review'),
    review_errors: count(state.photos, row => row.moderation === 'check_failed'),
    queued_jobs: state.queuedJobs,
    uploads_enabled: state.uploadsEnabled,
  };
}

function authed(request, state) {
  const token = cookiesFrom(request)[ADMIN_COOKIE] ?? '';
  return Boolean(token && token.length <= 128 && state.sessions.has(token));
}

export function createMockServer({seed = 'full'} = {}) {
  let state = createFixtureState(seed);

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://pilot.local');
      const path = url.pathname;
      const method = request.method ?? 'GET';

      if (path === '/__reset' && method === 'POST') {
        const body = await readBody(request).catch(() => undefined);
        state = createFixtureState(typeof body?.profile === 'string' ? body.profile : 'full');
        sendJson(response, 200, {ok: true, profile: state.profile});
        return;
      }
      if (path === '/__state' && method === 'GET') {
        sendJson(response, 200, clonePublic({...state, sessions: [...state.sessions]}));
        return;
      }

      if (!path.startsWith('/api/v1/admin')) {
        sendError(response, 404, 'not_found');
        return;
      }

      const adminPath = path.slice('/api/v1/admin'.length) || '/';
      const segments = adminPath.split('/').filter(Boolean).map(decodeURIComponent);

      if (adminPath === '/login' && method === 'POST') {
        const body = await readBody(request).catch(() => undefined);
        if (body?.password !== ADMIN_PASSWORD) {
          sendError(response, 401, 'invalid_password');
          return;
        }
        const token = randomBytes(24).toString('base64url');
        state.sessions.add(token);
        sendJson(response, 200, {ok: true}, {
          'set-cookie': `${ADMIN_COOKIE}=${encodeURIComponent(token)}; Max-Age=86400; HttpOnly; SameSite=Lax; Path=/api/v1/admin`,
        });
        return;
      }

      if (!authed(request, state)) {
        sendError(response, 401, 'admin_login_required');
        return;
      }

      if (adminPath === '/logout' && method === 'POST') {
        state.sessions.delete(cookiesFrom(request)[ADMIN_COOKIE]);
        sendJson(response, 200, {ok: true}, {
          'set-cookie': `${ADMIN_COOKIE}=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/api/v1/admin`,
        });
        return;
      }

      if (adminPath === '/overview' && method === 'GET') {
        sendJson(response, 200, overview(state));
        return;
      }

      if (adminPath === '/upload-setting' && method === 'PUT') {
        const body = await readBody(request).catch(() => undefined);
        state.uploadsEnabled = body?.enabled !== false;
        audit(state, 'uploads_setting', 'uploads', {enabled: state.uploadsEnabled});
        sendJson(response, 200, {enabled: state.uploadsEnabled});
        return;
      }

      if (segments[0] === 'users') {
        if (segments.length === 1 && method === 'GET') {
          const offset = Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0);
          sendJson(response, 200, page([...state.users].sort(byCreatedDesc), offset));
          return;
        }
        const user = state.users.find(row => row.id === segments[1]);
        if (!user) {
          sendError(response, 404, 'user_not_found');
          return;
        }
        if (segments.length === 2 && method === 'GET') {
          const data = userRow(user);
          data.albums = state.albums.filter(row => row.owner_id === user.id).slice(0, 100).map(collectionRow);
          data.groups = state.groups.filter(row => row.owner_id === user.id).slice(0, 100).map(collectionRow);
          data.photos = state.photos
            .filter(row => row.uploader_id === user.id)
            .sort((a, b) => b.uploaded_at - a.uploaded_at)
            .slice(0, 100)
            .map(photoRow);
          sendJson(response, 200, clonePublic(data));
          return;
        }
        if (segments.length === 3 && method === 'POST' && ['disable', 'enable'].includes(segments[2])) {
          user.status = segments[2] === 'disable' ? 'disabled' : 'active';
          audit(state, `${segments[2]}_user`, user.id);
          sendJson(response, 200, userRow(user));
          return;
        }
      }

      if (segments[0] === 'albums' || segments[0] === 'groups') {
        const kind = segments[0];
        const rows = kind === 'albums' ? state.albums : state.groups;
        if (segments.length === 1 && method === 'GET') {
          const offset = Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0);
          sendJson(response, 200, page([...rows].sort(byCreatedDesc), offset));
          return;
        }
        const item = rows.find(row => row.id === segments[1]);
        if (!item) {
          sendError(response, 404, 'item_not_found');
          return;
        }
        if (segments.length === 2 && method === 'GET') {
          const data = collectionRow(item);
          if (kind === 'albums') {
            data.photos = state.photos
              .filter(row => row.album_id === item.id)
              .sort((a, b) => b.uploaded_at - a.uploaded_at || a.id.localeCompare(b.id))
              .slice(0, 100)
              .map(photoRow);
          } else {
            const ids = state.groupMemberships[item.id] ?? [];
            data.albums = ids
              .map(id => state.albums.find(row => row.id === id))
              .filter(Boolean)
              .map(collectionRow);
          }
          sendJson(response, 200, clonePublic(data));
          return;
        }
        if (segments.length === 3 && method === 'POST' && ['under-review', 'activate'].includes(segments[2])) {
          if (item.status === 'deleted') {
            sendError(response, 404, 'item_not_found');
            return;
          }
          item.status = segments[2] === 'under-review' ? 'under_review' : 'active';
          if (segments[2] === 'under-review') state.queuedJobs += 1;
          audit(state, `collection_${segments[2]}`, item.id, {status: item.status, kind});
          sendJson(response, 200, collectionRow(item));
          return;
        }
      }

      if (segments[0] === 'moderation' && segments[1] === 'tasks') {
        if (segments.length === 2 && method === 'GET') {
          const offset = Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0);
          const rows = state.tasks
            .filter(task => task.status === 'open')
            .sort((a, b) => a.created_at - b.created_at || a.id.localeCompare(b.id))
            .slice(offset, offset + PAGE_SIZE)
            .map(task => ({
              id: task.id,
              reason: task.reason,
              status: task.status,
              created_at: task.created_at,
              photo: photoRow(state.photos.find(photo => photo.id === task.photo_id)),
            }));
          sendJson(response, 200, clonePublic(rows));
          return;
        }
        if (segments.length === 4 && method === 'POST' && ['approve', 'reject'].includes(segments[3])) {
          const task = state.tasks.find(row => row.id === segments[2]);
          const photo = task && state.photos.find(row => row.id === task.photo_id);
          if (!task || !photo) {
            sendError(response, 404, 'task_not_found');
            return;
          }
          if (task.status !== 'open' || photo.visibility !== 'taken_down') {
            sendError(response, 409, 'task_not_open');
            return;
          }
          const approve = segments[3] === 'approve';
          task.status = approve ? 'approved' : 'rejected';
          task.resolved_at = state.logicalNow;
          photo.visibility = approve ? 'visible' : 'removed';
          photo.moderation = approve ? 'manual_approved' : 'manual_rejected';
          audit(state, `review_${segments[3]}`, photo.id, {album: photo.album_id});
          sendJson(response, 200, photoRow(photo));
          return;
        }
      }

      if (segments[0] === 'photos') {
        const photo = state.photos.find(row => row.id === segments[1]);
        if (!photo) {
          sendError(response, 404, 'photo_not_found');
          return;
        }
        if (segments.length === 3 && segments[2] === 'take-down' && method === 'POST') {
          if (!['visible', 'owner_only', 'taken_down'].includes(photo.visibility)) {
            sendError(response, 404, 'photo_not_found');
            return;
          }
          if (photo.visibility !== 'taken_down') {
            photo.visibility = 'taken_down';
            let task = state.tasks.find(row => row.photo_id === photo.id);
            if (task) {
              task.reason = 'operator';
              task.status = 'open';
              task.resolved_at = null;
            } else {
              task = {
                id: `task_${pad(state.tasks.length + 1)}`,
                photo_id: photo.id,
                reason: 'operator',
                status: 'open',
                created_at: state.logicalNow,
                resolved_at: null,
              };
              state.tasks.push(task);
            }
            state.queuedJobs += 1;
            audit(state, 'take_down', photo.id);
          }
          sendJson(response, 200, photoRow(photo));
          return;
        }
        if (segments.length === 3 && segments[2] === 'image' && (method === 'GET' || method === 'HEAD')) {
          if (!photo.image_url) {
            sendError(response, 404, 'photo_not_found');
            return;
          }
          const body = photoWebp(photo);
          response.writeHead(200, {
            'content-type': 'image/webp',
            'cache-control': 'no-store',
            'content-length': Buffer.byteLength(body),
          });
          response.end(method === 'HEAD' ? undefined : body);
          return;
        }
      }

      if (segments[0] === 'reports') {
        if (segments.length === 1 && method === 'GET') {
          const offset = Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0);
          sendJson(response, 200, page([...state.reports].sort(byCreatedDesc), offset));
          return;
        }
        if (segments.length === 3 && segments[2] === 'resolve' && method === 'POST') {
          const report = state.reports.find(row => row.id === segments[1]);
          if (!report) {
            sendError(response, 404, 'report_not_found');
            return;
          }
          if (report.status !== 'resolved') {
            report.status = 'resolved';
            audit(state, 'resolve_report', report.id, {target_id: report.target_id});
          }
          sendJson(response, 200, {ok: true});
          return;
        }
      }

      if (segments[0] === 'audit-logs' && segments.length === 1 && method === 'GET') {
        const offset = Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0);
        sendJson(response, 200, page([...state.auditLogs].sort(byCreatedDesc), offset));
        return;
      }

      sendError(response, 404, 'not_found');
    } catch (error) {
      sendError(response, 500, error instanceof Error ? error.message : 'mock_error');
    }
  });

  return server;
}

export function listenMock(options = {}) {
  const server = createMockServer(options);
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(options.port ?? 0, options.host ?? '127.0.0.1', () => {
      const address = server.address();
      resolve({server, port: typeof address === 'object' && address ? address.port : 0});
    });
  });
}

async function main() {
  const args = process.argv.slice(2);
  const portFlag = args.indexOf('--port');
  const seedFlag = args.indexOf('--seed');
  const port = portFlag >= 0 ? Number.parseInt(args[portFlag + 1], 10) : 0;
  const seed = seedFlag >= 0 ? args[seedFlag + 1] : 'full';
  const {port: actualPort} = await listenMock({port, seed});
  console.log(`mock-ready http://127.0.0.1:${actualPort} seed=${seed}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
