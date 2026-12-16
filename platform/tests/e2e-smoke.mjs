#!/usr/bin/env node
/**
 * End-to-end smoke test for the research platform.
 *
 * Usage:
 *   npm run build
 *   node tests/e2e-smoke.mjs
 *
 * By default the script starts `vite preview` on 127.0.0.1:4173. Set BASE_URL
 * to test an already-running dev/preview server
 * (e.g. BASE_URL=http://127.0.0.1:5173 node tests/e2e-smoke.mjs).
 *
 * It uses the locally installed Google Chrome through playwright-core, so no
 * browser download is required. Set CHROME_PATH if Chrome is elsewhere.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const consoleErrors = [];
const httpErrors = [];
const consoleWarnings = [];
const screenshotsDir = path.join(ROOT, 'tests', 'screenshots');

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function attachListeners(page) {
  page.on('console', (message) => {
    const text = message.text();
    if (message.type() === 'error') consoleErrors.push(text.slice(0, 500));
    if (message.type() === 'warning') consoleWarnings.push(text.slice(0, 300));
  });
  page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
  page.on('response', (response) => {
    if (response.status() >= 400) httpErrors.push(`${response.status()} ${response.url()}`);
  });
}

async function step(name, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - started });
    console.log(`通过  ${name}`);
  } catch (error) {
    results.push({ name, ok: false, ms: Date.now() - started, error: String(error) });
    console.log(`失败  ${name}\n      ${String(error).split('\n')[0]}`);
  }
}

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4173';
let previewProcess = null;

async function isUp(url) {
  try {
    const response = await fetch(url);
    return response.ok || response.status === 404;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (process.env.BASE_URL) return;
  if (fs.existsSync(path.join(ROOT, 'dist')) && (await isUp(`${BASE_URL}/`))) return;
  if (!fs.existsSync(path.join(ROOT, 'dist'))) {
    throw new Error('未找到 dist/。请先运行 npm run build，再运行冒烟测试。');
  }
  previewProcess = spawn(
    process.execPath,
    [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4173'],
    { cwd: ROOT, stdio: 'ignore' },
  );
  for (let i = 0; i < 40; i += 1) {
    if (await isUp(`${BASE_URL}/`)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('vite preview 未在 20 秒内启动。');
}

async function closeTopDrawer(page) {
  const wrappers = page.locator('.ant-drawer-content-wrapper:visible');
  const count = await wrappers.count();
  if (!count) return;
  const close = wrappers.last().locator('.ant-drawer-close');
  await close.click({ timeout: 4000 }).catch(async () => {
    await page.keyboard.press('Escape').catch(() => {});
  });
  await page.waitForTimeout(700);
}

async function expectBodyText(page, regex) {
  const text = await page.locator('body').innerText();
  assert.match(text, regex);
}

async function downloadCsv(page, buttonName) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 15000 }),
    page.getByRole('button', { name: buttonName }).click(),
  ]);
  const filePath = await download.path();
  const content = filePath ? fs.readFileSync(filePath, 'utf8') : '';
  return { download, content };
}

async function main() {
  await ensureServer();
  fs.mkdirSync(screenshotsDir, { recursive: true });
  const executablePath = chromePath();
  if (!executablePath) {
    throw new Error('未找到本机 Chrome/Chromium。请设置 CHROME_PATH 后重试。');
  }
  const browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const page = await context.newPage();
  attachListeners(page);

  const closeAllDrawers = async () => {
    for (let i = 0; i < 4; i += 1) {
      const wrappers = page.locator('.ant-drawer-content-wrapper:visible');
      const count = await wrappers.count();
      if (count === 0) break;
      await wrappers.last().locator('.ant-drawer-close').click({ timeout: 2000 }).catch(async () => {
        await page.keyboard.press('Escape').catch(() => {});
      });
      await page.waitForTimeout(650);
    }
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(200);
  };

  const goto = async (route) => {
    await closeAllDrawers();
    await page.goto(`${BASE_URL}/#${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
  };

  await step('总览：加载、KPI 与图表', async () => {
    await goto('/');
    assert.match(await page.locator('h1').first().innerText(), /华润江中制药企业研究与生产可视化平台/);
    await expectBodyText(page, /来源总数/);
    await expectBodyText(page, /文件\/页面级已核对/);
    await expectBodyText(page, /人工已复核/);
    await expectBodyText(page, /现场已核实/);
    await expectBodyText(page, /资料缺口/);
    // Dynamic values rendered from data/*.json
    assert.ok((await page.locator('.kpi-label').count()) >= 10);
    assert.ok((await page.locator('canvas').count()) >= 3);
    await page.screenshot({ path: path.join(screenshotsDir, 'overview.png') });
  });

  await step('企业概况：KPI、图表与来源抽屉', async () => {
    await goto('/company');
    assert.match(await page.locator('h1').first().innerText(), /华润江中：企业概况/);
    await expectBodyText(page, /赣20160046/);
    await expectBodyText(page, /42\.2/);
    assert.ok((await page.locator('canvas').count()) >= 2);
    await page.locator('.source-chip').first().click();
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('来源标题').waitFor({ timeout: 5000 });
    await drawer.getByText('被以下数据引用').waitFor({ timeout: 5000 });
    await closeTopDrawer(page);
  });

  await step('药品信息：规格版本与辅料标签（有本地证据时检查说明书图片）', async () => {
    await goto('/product');
    assert.match(await page.locator('h1').first().innerText(), /健胃消食片/);
    await expectBodyText(page, /国药准字Z20013220/);
    await expectBodyText(page, /0\.8g 含糖型/);
    const evidenceImage = page.locator('img[alt*="A-20"]');
    if ((await evidenceImage.count()) > 0) {
      const loaded = await evidenceImage.evaluate((img) => img.complete && img.naturalWidth > 0);
      assert.equal(loaded, true, 'A-20 本地证据图片未加载');
    }
    await page.getByRole('tab', { name: '0.8g 无糖型' }).click();
    await dependOnText(page, '甘露醇');
    await page.screenshot({ path: path.join(screenshotsDir, 'product.png') });
  });

  await step('生产工艺：React Flow 节点、参数抽屉与来源抽屉', async () => {
    await goto('/process');
    assert.match(await page.locator('h1').first().innerText(), /13 道工序/);
    assert.equal(await page.locator('.react-flow__node-process').count(), 13);
    await page.locator('.react-flow__node-process').filter({ hasText: '压片' }).click();
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('工序目的').waitFor({ timeout: 5000 });
    await drawer.getByText('关键工艺参数 CPP（公开线索）').waitFor({ timeout: 5000 });
    await drawer.getByText('关键质量属性 CQA（公开线索）').waitFor({ timeout: 5000 });
    await drawer.getByText('压片压力').first().waitFor({ timeout: 5000 });
    await drawer.locator('.source-chip').first().click();
    await page.getByText('反向追溯：被以下数据引用').last().waitFor({ timeout: 5000 });
    await closeTopDrawer(page);
    await closeTopDrawer(page);
    await page.screenshot({ path: path.join(screenshotsDir, 'process.png') });
  });

  await step('工艺 → 设备联动：从压片节点打开企业设备详情', async () => {
    await goto('/process?node=tableting');
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('工序目的').waitFor({ timeout: 5000 });
    await drawer.getByRole('button', { name: /查看设备：菲特P3200压片机/ }).click();
    await page.waitForFunction(() => location.hash.includes('/equipment?focus=fette-p3200'), null, { timeout: 5000 });
    const equipmentDrawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await equipmentDrawer.getByText('设备用途').waitFor({ timeout: 5000 });
    await expectBodyText(page, /企业公开设备/);
    await closeTopDrawer(page);
  });

  await step('设备 → 工艺联动、行业参考与设备导出 CSV', async () => {
    await goto('/equipment?focus=fette-p3200');
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('可反向查看的工序').waitFor({ timeout: 5000 });
    await drawer.getByRole('button', { name: /工序 10 · 压片/ }).click();
    await page.waitForFunction(() => location.hash.includes('/process?node=tableting'), null, { timeout: 5000 });
    await page.locator('.ant-drawer-content-wrapper:visible').last().getByText('工序目的').waitFor({ timeout: 5000 });
    await closeTopDrawer(page);
    await goto('/equipment');
    await expectBodyText(page, /行业参考设备/);
    await expectBodyText(page, /企业公开设备/);
    const { content } = await downloadCsv(page, /导出设备 CSV/);
    assert.match(content, /^\uFEFF?equipment_id/);
    assert.ok(content.includes('fette-p3200'));
    assert.ok(content.includes('行业参考设备（非企业实际配置）'));
    assert.ok(content.includes('source_ids'));
    await page.screenshot({ path: path.join(screenshotsDir, 'equipment.png') });
  });

  await step('GMP 质量：要素矩阵搜索与详情抽屉', async () => {
    await goto('/quality');
    assert.match(await page.locator('h1').first().innerText(), /GMP/);
    await expectBodyText(page, /GMP 质量管理矩阵/);
    const search = page.getByPlaceholder('搜索要素、要求、证据或缺口');
    await search.fill('偏差');
    await page.waitForTimeout(400);
    await expectBodyText(page, /偏差管理/);
    await page.locator('.ant-table-tbody tr.ant-table-row').first().click();
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('法规要求（应然）').waitFor({ timeout: 5000 });
    await drawer.getByText('建议现场核实问题（未开展）').waitFor({ timeout: 5000 });
    await closeTopDrawer(page);
    await search.fill('');
    await page.waitForTimeout(300);
  });

  await step('生产数据：图表、单位与产能口径提示', async () => {
    await goto('/data');
    assert.match(await page.locator('h1').first().innerText(), /生产数据与经营指标/);
    assert.ok((await page.locator('canvas').count()) >= 5);
    await expectBodyText(page, /万盒/);
    await expectBodyText(page, /行业参考/);
    await expectBodyText(page, /不可相互替代/);
    await page.screenshot({ path: path.join(screenshotsDir, 'data.png') });
  });

  await step('竞争优势：评分、雷达图与证据链抽屉', async () => {
    await goto('/advantages');
    assert.match(await page.locator('h1').first().innerText(), /竞争优势/);
    await expectBodyText(page, /3\.6/);
    assert.ok((await page.locator('canvas').count()) >= 2);
    await page.getByRole('button', { name: '查看证据链' }).first().click();
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('证据构成（按来源类型）').waitFor({ timeout: 5000 });
    await drawer.getByText('限制与反证').waitFor({ timeout: 5000 });
    await closeTopDrawer(page);
    await page.screenshot({ path: path.join(screenshotsDir, 'advantages.png') });
  });

  await step('来源中心：78 条来源、缺口与筛选结果表', async () => {
    await goto('/sources');
    assert.match(await page.locator('h1').first().innerText(), /来源台账与证据中心/);
    await expectBodyText(page, /共 78 条来源/);
    await expectBodyText(page, /数据缺口台账/);
    assert.equal(await page.locator('.ant-table-tbody tr.ant-table-row').count(), 12);
    await page.locator('.ant-table-tbody tr.ant-table-row').first().locator('td').nth(3).click();
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('反向追溯：被以下数据引用').waitFor({ timeout: 5000 });
    await closeTopDrawer(page);
    const { content } = await downloadCsv(page, /导出筛选结果/);
    assert.ok(content.includes('source_id'));
    assert.ok(content.includes('A-01'));
    assert.ok(content.includes('证据等级'));
    await page.screenshot({ path: path.join(screenshotsDir, 'sources.png') });
  });

  await step('全局搜索：来源 ID 精确命中并打开详情', async () => {
    await goto('/');
    const input = page.getByPlaceholder(/搜索企业、药品、工序、工艺参数、设备、来源标题或来源 ID/);
    await input.fill('A-01');
    await page.waitForTimeout(400);
    await page.locator('header button').filter({ hasText: 'A-01 · 华润江中药业股份有限公司2025年年度报告' }).first().click();
    await page.waitForFunction(() => location.hash.includes('/sources?id=A-01'), null, { timeout: 5000 });
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('来源 ID').first().waitFor({ timeout: 5000 });
    await drawer.getByText('反向追溯：被以下数据引用').waitFor({ timeout: 5000 });
    await closeTopDrawer(page);
  });

  await step('全局搜索：工艺参数命中并打开压片节点', async () => {
    await goto('/');
    const input = page.getByPlaceholder(/搜索企业、药品、工序、工艺参数、设备、来源标题或来源 ID/);
    await input.fill('压片');
    await page.waitForTimeout(400);
    await page.locator('header button').filter({ hasText: '10 压片' }).first().click();
    await page.waitForFunction(() => location.hash.includes('/process?node=tableting'), null, { timeout: 5000 });
    await page.locator('.ant-drawer-content-wrapper:visible').last().getByText('工序目的').waitFor({ timeout: 5000 });
    await closeTopDrawer(page);
  });

  await step('全局筛选：G 等级 8 条，清除后恢复 78 条', async () => {
    await goto('/sources');
    await page.locator('header').getByRole('button', { name: /全局筛选/ }).click();
    const drawer = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer.getByText('全局筛选').waitFor({ timeout: 5000 });
    const gradeField = drawer.locator('.field-label', { hasText: '证据等级（多选，任一满足）' }).locator('..');
    await gradeField.locator('.ant-select').click();
    await page.locator('.ant-select-item-option').filter({ hasText: 'G 暂时无法获得' }).first().click();
    const matchText = await drawer.innerText();
    assert.match(matchText, /预计匹配来源：\s*8\s*\/\s*78 条/);
    await drawer.getByRole('button', { name: '应用到来源中心' }).click();
    await page.waitForTimeout(700);
    await expectBodyText(page, /显示\s*8\s*\/\s*78\s*条来源/);
    await page.locator('header').getByRole('button', { name: /全局筛选/ }).click();
    const drawer2 = page.locator('.ant-drawer-content-wrapper:visible').last();
    await drawer2.getByRole('button', { name: '清除筛选' }).click();
    await page.waitForTimeout(700);
    await expectBodyText(page, /显示\s*78\s*\/\s*78\s*条来源/);
  });

  await step('工艺参数导出 CSV：保留 source_id 与数据性质', async () => {
    await goto('/process');
    const { content } = await downloadCsv(page, /导出工艺参数 CSV/);
    assert.ok(content.startsWith('\uFEFF'));
    assert.ok(content.includes('process_id'));
    assert.ok(content.includes('tableting'));
    assert.ok(content.includes('数据性质'));
    assert.ok(content.includes('未公开/待核实'));
    assert.ok(content.includes('source_ids'));
  });

  await step('响应式：390px 移动端九个页面无横向溢出', async () => {
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileContext.newPage();
    attachListeners(mobilePage);
    const routes = ['/', '/company', '/product', '/process', '/equipment', '/quality', '/data', '/advantages', '/sources'];
    const overflow = [];
    for (const route of routes) {
      await mobilePage.goto(`${BASE_URL}/#${route}`, { waitUntil: 'networkidle' });
      await mobilePage.waitForTimeout(700);
      const measure = await mobilePage.evaluate(() => ({
        scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        innerWidth: window.innerWidth,
      }));
      if (measure.scrollWidth > measure.innerWidth + 1) {
        overflow.push(`${route}: ${measure.scrollWidth} > ${measure.innerWidth}`);
      }
    }
    await mobilePage.goto(`${BASE_URL}/#/process`, { waitUntil: 'networkidle' });
    await mobilePage.waitForTimeout(700);
    await mobilePage.screenshot({ path: path.join(screenshotsDir, 'process-mobile.png') });
    await mobileContext.close();
    assert.deepEqual(overflow, []);
  });

  await step('无控制台错误、无 4xx/5xx 资源请求', async () => {
    assert.deepEqual(consoleErrors, []);
    assert.deepEqual(httpErrors, []);
  });

  await browser.close();
  if (previewProcess) previewProcess.kill('SIGTERM');

  const passed = results.filter((result) => result.ok).length;
  const failed = results.length - passed;
  console.log('\n========================================');
  console.log(`冒烟测试：${passed} 通过 / ${failed} 失败 / 共 ${results.length} 项`);
  console.log(`控制台错误：${consoleErrors.length}；HTTP 错误：${httpErrors.length}；控制台警告：${consoleWarnings.length}`);
  if (consoleWarnings.length > 0) {
    console.log('警告示例：', consoleWarnings.slice(0, 5));
  }
  fs.writeFileSync(
    path.join(ROOT, 'tests', 'e2e-summary.json'),
    JSON.stringify(
      {
        baseUrl: BASE_URL,
        finishedAt: new Date().toISOString(),
        passed,
        failed,
        total: results.length,
        results,
        consoleErrors,
        consoleWarnings,
        httpErrors,
      },
      null,
      2,
    ),
  );
  if (failed > 0) process.exitCode = 1;
}

async function dependOnText(page, text) {
  await page.getByText(text).first().waitFor({ timeout: 5000 });
}

main().catch((error) => {
  console.error(error);
  if (previewProcess) previewProcess.kill('SIGTERM');
  process.exitCode = 1;
});
