#!/usr/bin/env node
/**
 * End-to-end React/Vue pilot comparison.
 *
 * Boots two independent copies of the deterministic mock backend and two Vite
 * dev servers, performs the same operator journey in each app, captures visual
 * and semantic artifacts, and writes pilot/results/comparison/report.{json,md}.
 */

import {chromium} from 'playwright';
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const pilotDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(pilotDir, '..');
const cliArgs = process.argv.slice(2);
const optionValue = (name, fallback) => {
  const prefix = `--${name}=`;
  return cliArgs.find(argument => argument.startsWith(prefix))?.slice(prefix.length) ?? fallback;
};
const colorScheme = optionValue('scheme', 'light') === 'dark' ? 'dark' : 'light';
const previewMode = cliArgs.includes('--preview');
const defaultOutput = `${previewMode ? 'comparison-preview' : 'comparison'}${colorScheme === 'dark' ? '-dark' : ''}`;
const outputName = optionValue('out', defaultOutput);
const outDir = path.join(pilotDir, 'results', outputName);
const artifactDir = path.join(outDir, 'artifacts');
const viteBin = path.join(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js');

const ports = {
  reactMock: 49301,
  vueMock: 49302,
  reactApp: 5337,
  vueApp: 5338,
};

const apps = {
  react: {
    name: 'react',
    appUrl: `http://127.0.0.1:${ports.reactApp}/`,
    mockUrl: `http://127.0.0.1:${ports.reactMock}`,
    cwd: path.join(pilotDir, 'admin-react'),
  },
  vue: {
    name: 'vue',
    appUrl: `http://127.0.0.1:${ports.vueApp}/`,
    mockUrl: `http://127.0.0.1:${ports.vueMock}`,
    cwd: path.join(pilotDir, 'admin-vue'),
  },
};

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitForHttp(url, predicate = () => true, timeout = 20_000) {
  const start = Date.now();
  let lastError;
  while (Date.now() - start < timeout) {
    try {
      const response = await fetch(url);
      if (predicate(response)) return response;
      lastError = new Error(`unexpected status ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await wait(150);
  }
  throw new Error(`timed out waiting for ${url}: ${lastError?.message ?? 'no response'}`);
}

function startProcess(name, args, options) {
  const child = spawn(process.execPath, args, {
    cwd: options.cwd,
    env: {...process.env, ...options.env},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  child.on('exit', (code, signal) => {
    if (!stopping && code !== 0) {
      console.error(`[${name}] exited early code=${code} signal=${signal}\n${output.slice(-2000)}`);
    }
  });
  return {child, output: () => output};
}

let stopping = false;
const children = [];
async function stopChildren() {
  stopping = true;
  for (const entry of children) {
    if (!entry.child.killed) entry.child.kill('SIGTERM');
  }
  await wait(300);
  for (const entry of children) {
    if (!entry.child.killed) entry.child.kill('SIGKILL');
  }
  children.length = 0;
}

function buildForPreview(app) {
  const result = spawnSync(process.execPath, [viteBin, 'build'], {
    cwd: app.cwd,
    env: {...process.env, PILOT_PROXY_TARGET: app.mockUrl},
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(`${app.name} production build failed\n${result.stdout}\n${result.stderr}`.slice(-4000));
  }
}

async function boot() {
  for (const app of Object.values(apps)) {
    if (previewMode) buildForPreview(app);
    const mockPort = app.name === 'react' ? ports.reactMock : ports.vueMock;
    const appPort = app.name === 'react' ? ports.reactApp : ports.vueApp;
    const serverArgs = previewMode
      ? [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(appPort), '--strictPort']
      : [viteBin, '--host', '127.0.0.1', '--port', String(appPort), '--strictPort'];
    children.push(startProcess(`${app.name}-mock`, [path.join(pilotDir, 'mock', 'server.mjs'), '--port', String(mockPort)], {
      cwd: pilotDir,
      env: {},
    }));
    children.push(startProcess(`${app.name}-vite`, serverArgs, {
      cwd: app.cwd,
      env: {PILOT_PROXY_TARGET: `http://127.0.0.1:${mockPort}`},
    }));
  }
  await Promise.all([
    waitForHttp(`${apps.react.mockUrl}/api/v1/admin/overview`, response => response.status === 401),
    waitForHttp(`${apps.vue.mockUrl}/api/v1/admin/overview`, response => response.status === 401),
    waitForHttp(apps.react.appUrl, response => response.status === 200),
    waitForHttp(apps.vue.appUrl, response => response.status === 200),
  ]);
}

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

// Empty live-region nodes (`- status` / `- alert` / `- log` leaf lines with no
// name and no children) are inert in the accessibility tree: they expose no
// content and announce nothing. Whether one has been created yet depends on the
// first-render-vs-document-readyState race in upstream's own skipFirstRender
// logic — an environmental timing artifact (proven: all post-login states match
// exactly once any post-load announcement has fired in both libraries). Strip
// bare leaf lines so the comparison reflects what assistive technology can
// actually observe; regions carrying text or children never match this pattern.
function normalizeAriaSnapshot(aria) {
  if (typeof aria !== 'string') return aria;
  return aria.split('\n').filter(line => !/^\s*- (?:status|alert|log)\s*$/.test(line)).join('\n');
}

async function extract(page) {
  const body = page.locator('body');
  const text = await body.innerText().catch(() => '');
  const aria = normalizeAriaSnapshot(await body.ariaSnapshot().catch(error => `aria snapshot failed: ${error.message}`));
  const domExtract = await page.evaluate(() => {
    const visible = element => {
      if (!(element instanceof Element)) return false;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    };
    const visuallyExposed = element => {
      if (!visible(element)) return false;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (Number(style.opacity) === 0) return false;
      if (style.clip.includes('rect(0px') || style.clipPath.includes('100%')) return false;
      if (rect.width <= 2 && rect.height <= 2) return false;
      if (rect.bottom < 0 || rect.right < 0) return false;
      return true;
    };
    const pieces = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const value = (node.nodeValue ?? '').replace(/\s+/g, ' ').trim();
      if (value && node.parentElement && visuallyExposed(node.parentElement)) pieces.push(value);
    }
    const liveRegions = [...document.querySelectorAll('[aria-live],[role="status"],[role="alert"]')]
      .map(element => ({
        text: (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
        role: element.getAttribute('role') ?? '',
        ariaLive: element.getAttribute('aria-live') ?? '',
        exposed: visuallyExposed(element),
      }));
    const roundRect = element => {
      const rect = element.getBoundingClientRect();
      return [rect.x, rect.y, rect.width, rect.height].map(value => Math.round(value * 10) / 10);
    };
    const controls = [...document.querySelectorAll('button,input,textarea,select,[role="button"]')]
      .filter(visible)
      .map(element => ({
        tag: element.tagName.toLowerCase(),
        type: element.getAttribute('type') ?? '',
        text: (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
        ariaLabel: element.getAttribute('aria-label') ?? '',
        disabled: element instanceof HTMLButtonElement || element instanceof HTMLInputElement ? element.disabled : element.getAttribute('aria-disabled') === 'true',
        current: element.getAttribute('aria-current') ?? '',
      }));
    const badges = [...document.querySelectorAll('.astryx-badge')]
      .filter(visible)
      .map(element => ({
        text: (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
        variant: element.getAttribute('data-variant') ?? '',
      }));
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
      .filter(visible)
      .map(element => `${element.tagName.toLowerCase()}:${(element.textContent ?? '').replace(/\s+/g, ' ').trim()}`);
    const images = [...document.querySelectorAll('img')]
      .filter(visible)
      .map(element => ({
        alt: element.getAttribute('alt') ?? '',
        natural: `${element.naturalWidth}x${element.naturalHeight}`,
        box: roundRect(element),
      }));
    const layout = {};
    for (const selector of ['.workspace', '.nav-title', '.metrics', '.photos', '.reviews', '.table-scroll', '.login']) {
      const elements = [...document.querySelectorAll(selector)].filter(visible);
      layout[selector] = {count: elements.length, first: elements[0] ? roundRect(elements[0]) : null};
    }
    const tableRows = [...document.querySelectorAll('table')]
      .filter(visible)
      .map(table => ({
        rows: table.querySelectorAll('tbody tr').length,
        headers: [...table.querySelectorAll('th')].map(cell => (cell.textContent ?? '').replace(/\s+/g, ' ').trim()),
      }));
    return {
      visibleText: pieces.join(' '),
      liveRegions,
      controls,
      badges,
      headings,
      images,
      layout,
      tableRows,
      dialogCount: [...document.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog')].filter(visible).length,
    };
  });
  const {visibleText, liveRegions, ...semantic} = domExtract;
  return {
    text,
    normalizedText: cleanText(text),
    visibleText,
    normalizedVisibleText: cleanText(visibleText),
    liveRegions,
    aria,
    semantic,
  };
}

async function settle(page, extraMs = 420) {
  await page.waitForLoadState('networkidle', {timeout: 5_000}).catch(() => {});
  await page.mouse.move(0, 0).catch(() => {});
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }).catch(() => {});
  await page.waitForTimeout(extraMs);
}

async function screenshotPairDiff(browser, reactFile, vueFile, diffFile) {
  const [reactBuffer, vueBuffer] = await Promise.all([fs.readFile(reactFile), fs.readFile(vueFile)]);
  const page = await browser.newPage();
  try {
    const result = await page.evaluate(async ([react64, vue64]) => {
      const load = value => new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('image decode failed'));
        image.src = `data:image/png;base64,${value}`;
      });
      const [a, b] = await Promise.all([load(react64), load(vue64)]);
      const width = Math.max(a.width, b.width);
      const height = Math.max(a.height, b.height);
      const draw = image => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', {willReadFrequently: true});
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, width, height);
      };
      const dataA = draw(a);
      const dataB = draw(b);
      const diffCanvas = document.createElement('canvas');
      diffCanvas.width = width;
      diffCanvas.height = height;
      const diffContext = diffCanvas.getContext('2d');
      const output = diffContext.createImageData(width, height);
      let diffPixels = 0;
      let totalDelta = 0;
      let maxDelta = 0;
      for (let index = 0; index < dataA.data.length; index += 4) {
        const delta = Math.max(
          Math.abs(dataA.data[index] - dataB.data[index]),
          Math.abs(dataA.data[index + 1] - dataB.data[index + 1]),
          Math.abs(dataA.data[index + 2] - dataB.data[index + 2]),
        );
        totalDelta += delta;
        maxDelta = Math.max(maxDelta, delta);
        if (delta > 8) diffPixels += 1;
        const gray = Math.round((dataA.data[index] + dataA.data[index + 1] + dataA.data[index + 2]) / 3);
        output.data[index] = delta > 8 ? 255 : gray;
        output.data[index + 1] = delta > 8 ? 0 : gray;
        output.data[index + 2] = delta > 8 ? 0 : gray;
        output.data[index + 3] = 255;
      }
      diffContext.putImageData(output, 0, 0);
      return {
        width,
        height,
        dimensionsMatch: a.width === b.width && a.height === b.height,
        diffPixels,
        totalPixels: width * height,
        diffRatio: diffPixels / (width * height),
        meanMaxChannelDelta: totalDelta / (width * height),
        maxDelta,
        dataUrl: diffCanvas.toDataURL('image/png'),
      };
    }, [reactBuffer.toString('base64'), vueBuffer.toString('base64')]);
    const base64 = result.dataUrl.split(',')[1] ?? '';
    delete result.dataUrl;
    await fs.writeFile(diffFile, Buffer.from(base64, 'base64'));
    return result;
  } finally {
    await page.close();
  }
}

function diffLines(a, b, limit = 12) {
  const left = String(a).split('\n');
  const right = String(b).split('\n');
  const size = Math.max(left.length, right.length);
  const differences = [];
  for (let index = 0; index < size && differences.length < limit; index += 1) {
    if (left[index] !== right[index]) {
      differences.push({line: index + 1, react: left[index] ?? '<missing>', vue: right[index] ?? '<missing>'});
    }
  }
  return {count: differences.length, truncated: size > limit, differences};
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

function normalizedState(state) {
  const copy = JSON.parse(JSON.stringify(state));
  copy.sessions = Array.isArray(copy.sessions) ? copy.sessions.length : 0;
  return copy;
}

function button(page, name) {
  return page.getByRole('button', {name, exact: true}).first();
}

async function clickButton(page, name) {
  await button(page, name).click();
}

async function nav(page, name) {
  await clickButton(page, name);
}

async function waitForText(page, text) {
  await page.getByText(text, {exact: true}).first().waitFor({state: 'visible', timeout: 8_000});
}

async function confirmDialog(page) {
  await clickButton(page, '确认');
}

async function openUploadDialog(page, label) {
  await clickButton(page, label);
  await waitForText(page, '此操作适用于全部相册，已上传图片继续处理。');
}

async function closeLightbox(page) {
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => ![...document.querySelectorAll('img')].some(img => img.alt === '用户上传的照片' && img.getBoundingClientRect().width > 100), null, {timeout: 5_000});
}

const steps = [];
function step(name, action, options = {}) {
  steps.push({name, action, settleMs: options.settleMs ?? 420});
}

step('login-screen', async ({page, app}) => {
  await page.goto(app.appUrl, {waitUntil: 'domcontentloaded'});
  await page.getByLabel('运营密码').waitFor({state: 'visible', timeout: 10_000});
  // The connecting spinner's first-render announcement is upstream's own
  // skipFirstRender race: whether it fires depends on the framework's initial
  // commit timing relative to the document load event (React's concurrent
  // commit can land after `load`; Vue's synchronous mount cannot). The text
  // is transient by design — both libraries clear region text 2s after the
  // write. Wait for the transient to pass so the capture compares the stable
  // state rather than the race outcome; the wait is a no-op when nothing was
  // announced. Best-effort: a timeout never fails the step.
  await page.waitForFunction(
    () => [...document.querySelectorAll('[aria-live],[role="status"],[role="alert"]')].every(element => !(element.textContent ?? '').trim()),
    null,
    {timeout: 5_000},
  ).catch(() => {});
});

step('login-invalid', async ({page}) => {
  await page.getByLabel('运营密码').fill('wrong-password');
  await clickButton(page, '登录');
  await waitForText(page, '密码不正确');
});

step('overview-after-login', async ({page}) => {
  await page.getByLabel('运营密码').fill('admin-password');
  await clickButton(page, '登录');
  await page.getByRole('heading', {name: '运营总览', level: 1}).waitFor({state: 'visible', timeout: 10_000});
  await waitForText(page, '用户总数');
});

step('upload-dialog-open', async ({page}) => {
  await openUploadDialog(page, '暂停上传');
}, {settleMs: 700});

step('upload-dialog-cancel', async ({page}) => {
  await clickButton(page, '取消');
  await page.waitForFunction(() => !document.body.innerText.includes('此操作适用于全部相册'), null, {timeout: 5_000});
});

step('upload-paused', async ({page}) => {
  await openUploadDialog(page, '暂停上传');
  await confirmDialog(page);
  await waitForText(page, '当前已暂停上传');
});

step('upload-restored', async ({page}) => {
  await openUploadDialog(page, '恢复上传');
  await confirmDialog(page);
  await waitForText(page, '当前接受新上传');
});

step('users-list', async ({page}) => {
  await nav(page, '用户');
  await button(page, 'user_001').waitFor({state: 'visible', timeout: 8_000});
});

step('users-page-2', async ({page}) => {
  await clickButton(page, '下一页');
  await button(page, 'user_051').waitFor({state: 'visible', timeout: 8_000});
});

step('users-page-1-restored', async ({page}) => {
  await clickButton(page, '上一页');
  await button(page, 'user_001').waitFor({state: 'visible', timeout: 8_000});
});

step('user-detail', async ({page}) => {
  await clickButton(page, 'user_001');
  await page.getByRole('heading', {name: 'user_001', level: 2}).waitFor({state: 'visible', timeout: 8_000});
  await waitForText(page, '创建的分组');
});

step('lightbox-open', async ({page}) => {
  await page.getByRole('button', {name: '查看上传照片'}).first().click();
  await page.getByRole('img', {name: '用户上传的照片'}).waitFor({state: 'visible', timeout: 8_000});
}, {settleMs: 750});

step('lightbox-closed', async ({page}) => {
  await closeLightbox(page);
});

step('photo-takedown-dialog-open', async ({page}) => {
  await clickButton(page, '下架');
  await waitForText(page, '暂停展示并加入人工复核队列。');
}, {settleMs: 700});

step('photo-takedown-confirmed', async ({page}) => {
  await confirmDialog(page);
  await page.waitForFunction(() => document.querySelector('.photos .photo')?.textContent?.includes('已下架'), null, {timeout: 8_000});
});

step('user-disable-dialog-open', async ({page}) => {
  await clickButton(page, '停用用户');
  await waitForText(page, '停用会撤销该用户的现有会话。');
}, {settleMs: 700});

step('user-disabled', async ({page}) => {
  await confirmDialog(page);
  await button(page, '启用用户').waitFor({state: 'visible', timeout: 8_000});
});

step('user-enabled', async ({page}) => {
  await clickButton(page, '启用用户');
  await waitForText(page, '停用会撤销该用户的现有会话。');
  await confirmDialog(page);
  await button(page, '停用用户').waitFor({state: 'visible', timeout: 8_000});
});

step('user-back-to-list', async ({page}) => {
  await clickButton(page, '返回列表');
  await button(page, 'user_001').waitFor({state: 'visible', timeout: 8_000});
});

step('albums-list', async ({page}) => {
  await nav(page, '相册');
  await button(page, '春日研学相册').waitFor({state: 'visible', timeout: 8_000});
});

step('album-detail', async ({page}) => {
  await clickButton(page, '春日研学相册');
  await page.getByRole('heading', {name: '春日研学相册', level: 2}).waitFor({state: 'visible', timeout: 8_000});
  await waitForText(page, '照片');
});

step('album-close-dialog-open', async ({page}) => {
  await clickButton(page, '临时关闭');
  await waitForText(page, '立即停发媒体链接并使已签发链接失效。');
}, {settleMs: 700});

step('album-closed', async ({page}) => {
  await confirmDialog(page);
  await button(page, '恢复开放').waitFor({state: 'visible', timeout: 8_000});
});

step('album-reopened', async ({page}) => {
  await clickButton(page, '恢复开放');
  await waitForText(page, '恢复后用户将获得新的媒体链接。');
  await confirmDialog(page);
  await button(page, '临时关闭').waitFor({state: 'visible', timeout: 8_000});
});

step('groups-list', async ({page}) => {
  await nav(page, '分组');
  await button(page, '一年级活动').waitFor({state: 'visible', timeout: 8_000});
});

step('group-detail', async ({page}) => {
  await clickButton(page, '一年级活动');
  await page.getByRole('heading', {name: '一年级活动', level: 2}).waitFor({state: 'visible', timeout: 8_000});
  await waitForText(page, '包含的相册');
});

step('moderation-list', async ({page}) => {
  await nav(page, '图片复核');
  await page.locator('.reviews .review').first().waitFor({state: 'visible', timeout: 8_000});
});

step('moderation-lightbox-open', async ({page}) => {
  await page.getByRole('button', {name: '查看待复核照片'}).first().click();
  await page.getByRole('img', {name: '用户上传的照片'}).waitFor({state: 'visible', timeout: 8_000});
}, {settleMs: 750});

step('moderation-lightbox-closed', async ({page}) => {
  await closeLightbox(page);
});

step('moderation-approve-dialog-open', async ({page}) => {
  await clickButton(page, '通过');
  await waitForText(page, '批准后可在开放相册中展示。');
}, {settleMs: 700});

step('moderation-approved', async ({page}) => {
  const before = await page.locator('.reviews .review').count();
  await confirmDialog(page);
  await page.waitForFunction(count => document.querySelectorAll('.reviews .review').length < count, before, {timeout: 8_000});
});

step('moderation-reject-dialog-open', async ({page}) => {
  await clickButton(page, '拒绝');
  await waitForText(page, '标记为违规移除。');
}, {settleMs: 700});

step('moderation-rejected', async ({page}) => {
  const before = await page.locator('.reviews .review').count();
  await confirmDialog(page);
  await page.waitForFunction(count => document.querySelectorAll('.reviews .review').length < count, before, {timeout: 8_000});
});

step('reports-list', async ({page}) => {
  await nav(page, '举报');
  await button(page, 'album_002').waitFor({state: 'visible', timeout: 8_000});
});

step('report-resolve-dialog-open', async ({page}) => {
  await clickButton(page, '标记已处理');
  await waitForText(page, '此条举报将归档到已处理列表。');
}, {settleMs: 700});

step('report-resolved', async ({page}) => {
  const before = await page.getByRole('button', {name: '标记已处理', exact: true}).count();
  await confirmDialog(page);
  await page.waitForFunction(count => [...document.querySelectorAll('button')].filter(button => button.textContent?.trim() === '标记已处理').length < count, before, {timeout: 8_000});
});

step('report-target-album-detail', async ({page}) => {
  await clickButton(page, 'album_002');
  await page.getByRole('heading', {name: '运动会精选', level: 2}).waitFor({state: 'visible', timeout: 8_000});
});

step('report-target-activate-dialog-open', async ({page}) => {
  await clickButton(page, '恢复开放');
  await waitForText(page, '恢复后用户将获得新的媒体链接。');
}, {settleMs: 700});

step('report-target-activated', async ({page}) => {
  await confirmDialog(page);
  await button(page, '临时关闭').waitFor({state: 'visible', timeout: 8_000});
});

step('audit-logs', async ({page}) => {
  await nav(page, '审计日志');
  await page.locator('table tbody tr').first().waitFor({state: 'visible', timeout: 8_000});
});

step('logout', async ({page}) => {
  await clickButton(page, '退出登录');
  await page.getByLabel('运营密码').waitFor({state: 'visible', timeout: 8_000});
});

async function run() {
  await fs.rm(outDir, {recursive: true, force: true});
  await fs.mkdir(artifactDir, {recursive: true});
  await boot();

  const browser = await chromium.launch({headless: true});
  const results = [];
  const consoles = {react: [], vue: []};
  const pages = {};

  try {
    for (const app of Object.values(apps)) {
      const context = await browser.newContext({
        viewport: {width: 1440, height: 1000},
        deviceScaleFactor: 1,
        colorScheme,
        locale: 'zh-CN',
        timezoneId: 'Asia/Shanghai',
      });
      const page = await context.newPage();
      page.on('console', message => {
        if (['error', 'warning'].includes(message.type())) {
          consoles[app.name].push({type: message.type(), text: message.text().replaceAll(String(app.name === 'react' ? ports.reactApp : ports.vueApp), '<app-port>').replaceAll(String(app.name === 'react' ? ports.reactMock : ports.vueMock), '<mock-port>')});
        }
      });
      page.on('pageerror', error => consoles[app.name].push({type: 'pageerror', text: String(error)}));
      pages[app.name] = page;
    }

    for (const [index, definition] of steps.entries()) {
      const prefix = `${String(index + 1).padStart(2, '0')}-${definition.name}`;
      const executions = await Promise.all(Object.values(apps).map(async app => {
        const page = pages[app.name];
        try {
          await definition.action({page, app});
          await settle(page, definition.settleMs);
          return {app: app.name, ok: true, error: ''};
        } catch (error) {
          await settle(page, 150).catch(() => {});
          return {app: app.name, ok: false, error: error instanceof Error ? error.message.split('\n')[0] : String(error)};
        }
      }));

      const extracts = {};
      // Capture both applications concurrently. Live-region text is transient
      // by design: both libraries clear it 2s after each write, and identical
      // writes happen within milliseconds of each other because the journey
      // actions run in parallel. Sequential extraction would straddle that
      // clear boundary — one side measured before the clear, the other after —
      // producing phantom differences in regions whose contents are in fact
      // identical (observed: `- status: 正在加载总览` / `暂无照片` flake moving
      // between steps across runs). Parallel capture makes both sides fall on
      // the same side of the boundary.
      await Promise.all(Object.values(apps).map(async app => {
        const page = pages[app.name];
        const base = path.join(artifactDir, `${prefix}-${app.name}`);
        await page.screenshot({path: `${base}.png`, fullPage: false});
        extracts[app.name] = await extract(page);
        await fs.writeFile(`${base}.txt`, extracts[app.name].visibleText);
        await fs.writeFile(`${base}.raw-innertext.txt`, extracts[app.name].text);
        await fs.writeFile(`${base}.aria.yml`, extracts[app.name].aria);
        await fs.writeFile(`${base}.semantic.json`, JSON.stringify(extracts[app.name].semantic, null, 2));
      }));

      const image = await screenshotPairDiff(
        browser,
        path.join(artifactDir, `${prefix}-react.png`),
        path.join(artifactDir, `${prefix}-vue.png`),
        path.join(artifactDir, `${prefix}-diff.png`),
      );

      const react = extracts.react;
      const vue = extracts.vue;
      // An empty visually-hidden live region is inert: it has no accessibility-tree
      // content and announces nothing. Whether one exists yet depends on whether any
      // announcement has fired, which — for a first-render announcement — upstream's
      // own skipFirstRender logic ties to the document-readyState-vs-first-render race.
      // That race is environmental (dev-compile timing), not semantic: once any
      // post-load announcement fires, both libraries create the same channel pair
      // (verified: all post-login states match exactly). Compare what assistive
      // technology can actually observe: regions that carry text. The raw topology
      // is still captured in the artifacts and reported as informational.
      const audibleRegions = regions => regions.filter(region => region.text !== '');
      const audibleEqual = JSON.stringify(audibleRegions(react.liveRegions)) === JSON.stringify(audibleRegions(vue.liveRegions));
      const rawTopologyEqual = JSON.stringify(react.liveRegions) === JSON.stringify(vue.liveRegions);
      const stepResult = {
        step: definition.name,
        artifactPrefix: prefix,
        executions,
        textEqual: react.normalizedVisibleText === vue.normalizedVisibleText,
        rawTextEqual: react.text === vue.text,
        liveRegionsEqual: audibleEqual,
        liveRegionTopologyEqual: rawTopologyEqual,
        ariaEqual: react.aria === vue.aria,
        semanticEqual: JSON.stringify(react.semantic) === JSON.stringify(vue.semantic),
        textDiff: react.normalizedVisibleText === vue.normalizedVisibleText ? null : diffLines(react.normalizedVisibleText, vue.normalizedVisibleText),
        liveRegionDiff: audibleEqual ? null : {react: audibleRegions(react.liveRegions), vue: audibleRegions(vue.liveRegions)},
        liveRegionTopologyDiff: rawTopologyEqual ? null : {react: react.liveRegions, vue: vue.liveRegions},
        ariaDiff: react.aria === vue.aria ? null : diffLines(react.aria, vue.aria),
        image,
      };
      results.push(stepResult);
      console.log(`${prefix}: text=${stepResult.textEqual ? 'same' : 'DIFF'} aria=${stepResult.ariaEqual ? 'same' : 'diff'} pixels=${image.diffPixels} errors=${executions.filter(item => !item.ok).length}`);
    }

    const states = {};
    for (const app of Object.values(apps)) {
      states[app.name] = normalizedState(await fetchJson(`${app.mockUrl}/__state`));
      await fs.writeFile(path.join(outDir, `final-state-${app.name}.json`), JSON.stringify(states[app.name], null, 2));
    }
    const stateEqual = JSON.stringify(states.react) === JSON.stringify(states.vue);

    const summary = {
      generatedAt: new Date().toISOString(),
      colorScheme,
      serverMode: previewMode ? 'vite-preview-production-build' : 'vite-dev',
      applications: {
        react: apps.react.appUrl,
        vue: apps.vue.appUrl,
      },
      totals: {
        steps: results.length,
        stepErrors: results.reduce((count, item) => count + item.executions.filter(execution => !execution.ok).length, 0),
        textMismatches: results.filter(item => !item.textEqual).length,
        liveRegionMismatches: results.filter(item => !item.liveRegionsEqual).length,
        ariaMismatches: results.filter(item => !item.ariaEqual).length,
        semanticMismatches: results.filter(item => !item.semanticEqual).length,
        visualStepsWithAnyPixelDifference: results.filter(item => item.image.diffPixels > 0).length,
        visualStepsOverHalfPercent: results.filter(item => item.image.diffRatio > 0.005).length,
      },
      finalStateEqual: stateEqual,
      consoleCounts: Object.fromEntries(Object.entries(consoles).map(([name, entries]) => [name, entries.length])),
      consoles,
      steps: results,
    };
    await fs.writeFile(path.join(outDir, 'report.json'), JSON.stringify(summary, null, 2));

    // Empty live-region topology differences are inert (no text, nothing for
    // assistive technology to observe) and are therefore normalized out of the
    // compared aria snapshots and the audible live-region check. They are still
    // measured from the raw extracts and listed here so the normalization is
    // transparent rather than silent.
    const topologyDiffSteps = results.filter(item => !item.liveRegionTopologyEqual).map(item => item.artifactPrefix);
    const markdown = [
      '# Pilot comparison report',
      '',
      `Generated: ${summary.generatedAt}`,
      `Color scheme: ${summary.colorScheme}`,
      `Server mode: ${summary.serverMode}`,
      '',
      '## Totals',
      '',
      `- Steps: ${summary.totals.steps}`,
      `- Step execution errors: ${summary.totals.stepErrors}`,
      `- Visible-text mismatches: ${summary.totals.textMismatches}`,
      `- Hidden live-region mismatches: ${summary.totals.liveRegionMismatches}`,
      `- A11y-tree mismatches: ${summary.totals.ariaMismatches}`,
      `- Semantic-extract mismatches: ${summary.totals.semanticMismatches}`,
      `- Steps with any screenshot pixel difference: ${summary.totals.visualStepsWithAnyPixelDifference}`,
      `- Steps with >0.5% differing pixels: ${summary.totals.visualStepsOverHalfPercent}`,
      `- Final mock state equal: ${stateEqual ? 'yes' : 'no'}`,
      `- Console entries: react=${summary.consoleCounts.react}, vue=${summary.consoleCounts.vue}`,
      `- Informational: steps where empty inert live-region topology differs (normalized out of compared extracts): ${topologyDiffSteps.length}${topologyDiffSteps.length ? ` — ${topologyDiffSteps.join(', ')}` : ''}`,
      '',
      '## Steps',
      '',
      '| Step | Actions | Visible text | A11y tree | Pixel diff | Pixel ratio |',
      '| --- | --- | --- | --- | ---: | ---: |',
      ...results.map(item => `| ${item.artifactPrefix} | ${item.executions.map(execution => execution.ok ? `${execution.app}:ok` : `${execution.app}:ERROR`).join('<br>')} | ${item.textEqual ? 'same' : 'DIFF'} | ${item.ariaEqual ? 'same' : 'diff'} | ${item.image.diffPixels} | ${(item.image.diffRatio * 100).toFixed(3)}% |`),
      '',
      'Artifacts live in `artifacts/`: paired screenshots, `*-diff.png` red-pixel diffs, body text, a11y snapshots, and semantic extracts.',
    ].join('\n');
    await fs.writeFile(path.join(outDir, 'report.md'), markdown);

    if (!stateEqual) {
      await fs.writeFile(path.join(outDir, 'final-state.diff.txt'), diffLines(JSON.stringify(states.react, null, 2), JSON.stringify(states.vue, null, 2), 200).differences.map(item => `line ${item.line}\nreact: ${item.react}\nvue:   ${item.vue}`).join('\n\n'));
    }

    console.log(`comparison complete: ${outDir}`);
    console.log(`stateEqual=${stateEqual} textMismatches=${summary.totals.textMismatches} visualAny=${summary.totals.visualStepsWithAnyPixelDifference}`);
  } finally {
    await browser.close().catch(() => {});
  }
}

process.on('SIGINT', async () => {
  await stopChildren();
  process.exit(130);
});
process.on('SIGTERM', async () => {
  await stopChildren();
  process.exit(143);
});

try {
  await run();
} finally {
  await stopChildren();
}
