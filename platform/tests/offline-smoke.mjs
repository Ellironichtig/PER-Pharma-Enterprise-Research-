#!/usr/bin/env node
/**
 * Offline smoke test: open the single HTML through file:// with no server and
 * verify that the app, embedded data, charts and local evidence work.
 *
 * Usage:
 *   npm run build:offline
 *   npm run smoke:offline
 *
 * Uses local Google Chrome / Edge via playwright-core. Set CHROME_PATH if the
 * browser is not in a standard location. Windows is supported by the same
 * standalone folder: unzip and double-click 华润江中可视化平台.html.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const PLATFORM_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML_PATH = path.join(PLATFORM_ROOT, 'offline', '华润江中可视化平台.html');
const screenshotsDir = path.join(PLATFORM_ROOT, 'tests', 'screenshots');

const consoleErrors = [];
const pageErrors = [];
const httpRequests = [];
const failedRequests = [];
const results = [];

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/microsoft-edge',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

async function step(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`通过  ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error: String(error) });
    console.log(`失败  ${name}\n      ${String(error).split('\n')[0]}`);
  }
}

async function closeTopDrawer(page) {
  const wrappers = page.locator('.ant-drawer-content-wrapper:visible');
  if ((await wrappers.count()) === 0) return;
  await wrappers.last().locator('.ant-drawer-close').click({ timeout: 4000 }).catch(async () => {
    await page.keyboard.press('Escape').catch(() => {});
  });
  await page.waitForTimeout(700);
}

async function main() {
  if (!fs.existsSync(HTML_PATH)) {
    throw new Error(`未找到离线 HTML：${HTML_PATH}。请先运行 npm run build:offline。`);
  }
  const executablePath = chromePath();
  if (!executablePath) {
    throw new Error('未找到本机 Chrome/Edge/Chromium。请设置 CHROME_PATH 后重试。');
  }
  fs.mkdirSync(screenshotsDir, { recursive: true });

  const fileUrl = pathToFileURL(HTML_PATH).href;
  const browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 500));
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('request', (request) => {
    if (/^https?:/i.test(request.url())) httpRequests.push(request.url());
  });
  page.on('requestfailed', (request) => {
    failedRequests.push(`${request.url()} ${request.failure()?.errorText ?? ''}`);
  });

  const open = async (hash = '') => {
    await page.goto(`${fileUrl}${hash}`, { waitUntil: 'load' });
    await page.waitForTimeout(900);
  };

  await step('file:// 直接打开：标题、数据与图表', async () => {
    await open();
    assert.match(await page.locator('h1').first().innerText(), /华润江中制药企业研究与生产可视化平台/);
    const body = await page.locator('body').innerText();
    assert.match(body, /来源总数/);
    assert.match(body, /78/);
    assert.ok((await page.locator('canvas').count()) >= 3);
    await page.screenshot({ path: path.join(screenshotsDir, 'offline-overview.png') });
  });

  await step('离线 9 个页面均可加载', async () => {
    const pages = [
      ['/', /华润江中制药企业研究与生产可视化平台/],
      ['/company', /华润江中：企业概况/],
      ['/product', /健胃消食片/],
      ['/process', /13 道工序/],
      ['/equipment', /生产设备/],
      ['/quality', /GMP/],
      ['/data', /生产数据与经营指标/],
      ['/advantages', /竞争优势/],
      ['/sources', /来源台账与证据中心/],
    ];
    for (const [route, expected] of pages) {
      await page.locator(`a[href="#${route}"]`).first().click();
      await page.waitForTimeout(550);
      assert.match(await page.locator('h1').first().innerText(), expected);
    }
  });

  await step('离线工艺节点与抽屉交互', async () => {
    await open('#/process');
    assert.equal(await page.locator('.react-flow__node-process').count(), 13);
    await page.locator('.react-flow__node-process').filter({ hasText: '压片' }).click();
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('工序目的').waitFor({ timeout: 5000 });
    await drawer.getByText('关键工艺参数 CPP（公开线索）').waitFor({ timeout: 5000 });
    await drawer.locator('.source-chip').first().click();
    await page.getByText('反向追溯：被以下数据引用').last().waitFor({ timeout: 5000 });
    await closeTopDrawer(page);
    await closeTopDrawer(page);
  });

  await step('离线产品页与本地证据可用的相对路径加载', async () => {
    await open('#/product');
    const image = page.locator('img[alt*="A-20"]');
    if ((await image.count()) > 0) {
      const loaded = await image.evaluate((img) => img.complete && img.naturalWidth > 0);
      assert.equal(loaded, true, 'A-20 本地证据图片未加载');
    }
  });

  await step('离线来源详情：反向追溯与本地证据链接', async () => {
    await open('#/sources');
    await page.locator('.ant-table-tbody tr.ant-table-row').first().locator('td').nth(3).click();
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('反向追溯：被以下数据引用').waitFor({ timeout: 5000 });
    const localLink = drawer.locator('a', { hasText: '打开本地证据' }).first();
    if ((await localLink.count()) > 0) {
      const href = await localLink.getAttribute('href');
      assert.ok(href, '本地证据链接缺少 href');
      const resolved = new URL(href, page.url()).href;
      assert.ok(resolved.startsWith('file:'), `本地证据未解析为 file://：${resolved}`);
      assert.ok(decodeURIComponent(resolved).includes('evidence'), '本地证据未指向 evidence 文件夹');
    }
    await closeTopDrawer(page);
  });

  await step('离线模式不发起任何 http/https 请求、无控制台错误', async () => {
    assert.deepEqual(consoleErrors, []);
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(httpRequests, []);
    assert.deepEqual(failedRequests, []);
  });

  await browser.close();
  const passed = results.filter((result) => result.ok).length;
  const failed = results.length - passed;
  console.log('\n========================================');
  console.log(`离线冒烟测试：${passed} 通过 / ${failed} 失败 / 共 ${results.length} 项`);
  console.log(`控制台错误：${consoleErrors.length}；HTTP 请求：${httpRequests.length}；失败请求：${failedRequests.length}`);
  fs.writeFileSync(
    path.join(PLATFORM_ROOT, 'tests', 'offline-summary.json'),
    JSON.stringify(
      {
        fileUrl,
        finishedAt: new Date().toISOString(),
        passed,
        failed,
        total: results.length,
        results,
        consoleErrors,
        pageErrors,
        httpRequests,
        failedRequests,
      },
      null,
      2,
    ),
  );
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
