'use strict';

const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const { pathToFileURL } = require('node:url');
const { buffer } = require('node:stream/consumers');
const path = require('node:path');
const assert = require('node:assert/strict');

const issues = [];
let motions = 0;
let dragged = 0;

function observe(page) {
  page.on('pageerror', error => issues.push(error.stack));
  page.on('console', msg => {
    if (msg.type() === 'error') issues.push(msg.text());
  });
  page.on('request', request => {
    if (/^https?:/.test(request.url())) issues.push('非离线请求 ' + request.url());
  });
  page.setDefaultTimeout(4500);
}

function pageUrl(file) {
  return pathToFileURL(path.join(__dirname, '..', file)).href;
}

async function visit(page, id) {
  await page.locator('#nav-' + id).click();
  await page.waitForFunction(n => document.querySelector('#nav-' + n).getAttribute('aria-current') === 'page', id);
}

/** 用真实表单事件填输入，验证滑杆、读取值和刷新记录同步。 */
async function setNumbers(page, values) {
  for (const [key, value] of Object.entries(values)) {
    const field = page.locator('#slider-' + key + ' + span input');
    await field.fill(String(value));
    await field.press('Enter');
    assert.equal(await page.locator('#slider-' + key).inputValue(), String(value));
  }
}

async function openReport(page) {
  await page.locator('#guide').click();
  await page.locator('#my-report').click();
}

async function exportReport(page) {
  const downloaded = page.waitForEvent('download');
  await page.locator('#export-progress').click();
  const file = await downloaded;
  const content = await buffer(await file.createReadStream());
  const backup = JSON.parse(content.toString());
  assert.equal(backup.format, 'game-math-lab/v1');
  return { content, backup };
}

/** 打开独立的浏览器环境，确认跨设备迁移、拒绝无效文件和合并时的优先级。 */
async function transfer(browser, file, saved) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: true });
  observe(page);
  await page.goto(pageUrl(file));
  await setNumbers(page, { x: -1 });
  await page.locator('#tab-code').click();
  await page.locator('#expression').fill('Math.abs(dx)');
  await openReport(page);
  const input = page.locator('#progress-files input[type=file]');
  const payload = { name: 'backup.json', mimeType: 'application/json', buffer: saved.content };
  const damaged = JSON.parse(saved.content.toString());
  damaged.data.records[1].params.x = '非法值';
  const invalid = { ...payload, buffer: Buffer.from(JSON.stringify(damaged)) };
  await input.setInputFiles(invalid);
  await page.getByText(/当前记录保持不变/).waitFor();
  await input.setInputFiles(payload);
  await page.locator('#cancel-file').click();
  assert.equal(await page.locator('#score b').textContent(), '0');
  await input.setInputFiles(payload);
  await page.locator('#merge-file').click();
  await page.locator('#nav-24[aria-current]').waitFor({ state: 'attached' });
  assert.equal(await page.locator('#score b').textContent(), '24');
  const local = await page.evaluate(() => MathLab.state.data.records[1]);
  assert.equal(local.params.x, -1);
  assert.equal(local.draft, 'Math.abs(dx)');
  assert.equal(local.probe.dy, 12);
  await openReport(page);
  await input.setInputFiles(payload);
  await page.locator('#prefer-file').check();
  await page.locator('#merge-file').click();
  await page.reload();
  const actual = await page.evaluate(() => MathLab.state.data);
  assert.deepEqual(actual, saved.backup.data);
  await page.close();
  console.log('已检查进度导出、文件校验、取消、合并、覆盖偏好和刷新恢复');
}

async function restrictedStorage(browser, file) {
  const page = await browser.newPage({ offline: true });
  observe(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('禁用本机存储'); } });
  });
  await page.goto(pageUrl(file) + '#10/code');
  assert.match(await page.locator('#save-state').innerText(), /仅本次会话/);
  await page.locator('#expression').fill('1 - 0.5 ** (dt / half)');
  await page.locator('#run').click();
  await openReport(page);
  const { backup } = await exportReport(page);
  assert.equal(backup.data.records[10].repair, true);
  assert.equal(backup.data.last, 10);
  await page.close();
  console.log('已检查本机存储受限时的断网学习与备份');
}

async function desktop(browser, file) {
  const page = await browser.newPage({ viewport: {width: 1440, height: 960}, offline: true });
  observe(page);
  await page.goto(pageUrl(file));
  assert.equal(await page.locator('#chapters a').count(), 24);
  assert.match(await page.title(), /向量与归一化/);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.locator('#lab-switch').click();
  assert.equal(await page.locator('#lab-switch').innerText(), '看图示');
  const verdict = await page.locator('#verdict').boundingBox();
  assert.ok(verdict.y + verdict.height <= 768);
  await page.locator('#lab-switch').click();
  await page.locator('.prediction').evaluate(element => element.scrollIntoView({block: 'center'}));
  const stage = await page.locator('#stage').boundingBox();
  assert.ok(stage.y >= 66 && stage.y + stage.height <= 768);
  assert.equal(await page.locator('#lab-switch').innerText(), '看计算');
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.locator('#expand').click();
  await page.locator('#large[open] #controls').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#lab-home #controls').waitFor();
  await page.locator('#guide').click();
  await page.locator('.paths summary').click();
  assert.equal(await page.locator('.steps').count(), 6);
  await page.locator('.steps [data-lesson="15"]').click();
  await page.locator('#nav-15[aria-current]').waitFor();
  await page.keyboard.press('/');
  await page.locator('#query').fill('8');
  assert.equal(await page.locator('#findings button').count(), 1);
  await page.keyboard.press('Enter');
  await page.locator('#nav-8[aria-current]').waitFor();
  await page.keyboard.press('/');
  await page.locator('#query').fill('criticalStep');
  await page.keyboard.press('Enter');
  await page.locator('#nav-12[aria-current]').waitFor();
  assert.equal(await page.locator('#tab-code').getAttribute('aria-selected'), 'true');
  await page.keyboard.press('/');
  await page.locator('#query').fill('Slerp');
  await page.keyboard.press('Enter');
  await page.locator('#nav-7[aria-current]').waitFor();
  await page.locator('#formulas').click();
  await page.locator('#query').fill('投影');
  await page.locator('#findings button[data-lesson="6"]').click();
  await page.locator('#nav-6[aria-current]').waitFor();
  assert.equal(await page.locator('#tab-math').getAttribute('aria-selected'), 'true');
  await page.locator('#prev').click();
  await page.locator('#nav-5[aria-current]').waitFor();
  await page.locator('#next').click();
  await page.locator('#nav-6[aria-current]').waitFor();
  await page.goBack();
  await page.locator('#nav-5[aria-current]').waitFor();
  await page.goForward();
  await page.locator('#nav-6[aria-current]').waitFor();

  for (let id = 1; id <= 24; id++) {
    await visit(page, id);
    const data = await page.evaluate(() => {
      const lesson = MathLab.state.lesson;
      return {
        values: lesson.task.reference,
        correct: lesson.quiz.answer,
        answer: lesson.repair.solution,
        playKey: lesson.play,
        drag: !!lesson.drag,
        defaults: MathLab.defaults(lesson)
      };
    });
    assert.ok(await page.locator('.passage').count() >= 3);
    const trials = page.locator('#trials button');
    assert.equal(await trials.count(), 2);
    const measurements = page.locator('#trials strong');
    assert.deepEqual(await measurements.allTextContents(), ['', '']);
    for (let i = 0; i < 2; i++) {
      await trials.nth(i).click();
      const expected = await page.evaluate(index => {
        const { lesson } = MathLab.state;
        const controls = { ...MathLab.defaults(lesson), ...lesson.trials[index][1] };
        return { controls, reading: lesson.observe(lesson.compute(controls)) };
      }, i);
      assert.deepEqual(await page.evaluate(() => MathLab.state.params), expected.controls);
      assert.equal(await measurements.nth(i).textContent(), expected.reading);
      assert.equal(await page.locator('#trials [aria-pressed="true"]').count(), 1);
      assert.equal(await trials.nth(i).getAttribute('aria-pressed'), 'true');
    }
    assert.ok(await measurements.nth(0).isVisible());
    await page.locator('.prediction summary').click();
    assert.ok(await page.locator('.prediction details p').isVisible());
    const presetCount = await page.locator('#presets button').count();
    for (let i = 0; i < presetCount; i++) await page.locator('#presets button').nth(i).click();
    await page.locator('#reset').click();
    assert.equal(await page.locator('#trials [aria-pressed="true"]').count(), 0);
    if (data.playKey) {
      const before = await page.locator('#slider-' + data.playKey).inputValue();
      await page.locator('#play').click();
      await page.waitForFunction(([key, start]) => document.getElementById('slider-' + key).value !== start, [data.playKey, before]);
      if (await page.locator('#play').getAttribute('aria-pressed') === 'true') await page.locator('#play').click();
      motions++;
      await page.locator('#reset').click();
    }
    if (data.drag) {
      const box = await page.locator('#world').boundingBox();
      await page.mouse.move(box.x + box.width * 0.34, box.y + box.height * 0.41);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.73, box.y + box.height * 0.73, {steps: 4});
      await page.mouse.up();
      const after = await page.evaluate(() => ({...MathLab.state.params}));
      assert.notDeepEqual(after, data.defaults, '拖动无效果 ' + id);
      dragged++;
      await page.locator('#reset').click();
    }
    await page.locator('#tab-math').click();
    assert.ok(await page.locator('.summary').isVisible());
    await page.locator('#tab-code').click();
    await page.locator('#run').click();
    assert.ok(await page.locator('#run-report .bad').count() >= 1, '未捕获错误公式 ' + id);
    await page.locator('details:has(#probe) summary').click();
    await page.locator('#probe button').click();
    assert.match(await page.locator('#probe-output.retry').innerText(), /找到了差异/);
    if (id === 1) {
      await page.locator('#probe-example').selectOption('0');
      await page.locator('#probe input[name="dx"]').fill('-5');
      await page.locator('#probe input[name="dy"]').fill('12');
      await page.locator('#probe button').click();
      assert.match(await page.locator('#probe-output').innerText(), /你的值 17.*参考值 13/);
    }
    if (id === 10) {
      await page.locator('#probe input[name="half"]').fill('0');
      await page.locator('#probe button').click();
      assert.match(await page.locator('#probe-output').innerText(), /半衰期必须为正/);
      await page.locator('#probe-example').selectOption('0');
    }
    await page.locator('#expression').fill('Math.sqrt(');
    await page.locator('#expression').press('Control+Enter');
    assert.ok(await page.locator('#run-report.is-error').isVisible());
    assert.ok(await page.locator('#probe-output.retry').isVisible());
    await page.locator('#restore').click();
    await page.locator('#expression').fill(data.answer);
    await page.locator('#expression').press('Control+Enter');
    assert.ok(await page.locator('[data-completion="repair"] .passed').isVisible(), '修复不通过 ' + id);
    assert.ok(await page.locator('#probe-output.correct').isVisible());
    if (id === 24) assert.match(await page.locator('#run-report').innerText(), /3236/);
    await page.locator('#tab-test').click();
    await page.locator('#check-task').click();
    assert.ok(await page.locator('#task-feedback.retry').isVisible(), '默认过关 ' + id);
    await setNumbers(page, data.values);
    await page.locator('#check-task').click();
    assert.ok(await page.locator('#task-feedback.correct').isVisible(), '任务不通过 ' + id);
    await page.locator('.answer').nth((data.correct + 1) % 3).click();
    assert.ok(await page.locator('#quiz-feedback.retry').isVisible());
    await page.locator('.answer').nth(data.correct).click();
    assert.ok(await page.locator('#quiz-feedback.correct').isVisible());
    assert.equal(await page.locator('#score b').innerText(), String(id));
    if (id > 22) {
      await page.locator('#measure').click();
      await page.waitForFunction(() => document.querySelector('#timing').textContent.includes('μs'));
      console.log('计时', id, await page.locator('#timing').innerText());
    }
    console.log('交互通过', id);
  }
  await page.reload();
  assert.equal(await page.locator('#score b').innerText(), '24');
  assert.equal(await page.locator('#progress-track').getAttribute('aria-valuenow'), '72');
  assert.ok(await page.locator('#quiz-feedback.correct').isVisible());
  assert.equal(await page.locator('#slider-signed').inputValue(), '1');
  await page.locator('#tab-code').click();
  assert.match(await page.locator('#expression').inputValue(), /Math.sqrt/);
  await page.locator('#next').click();
  assert.equal(await page.locator('.findings button').count(), 24);
  await page.keyboard.press('Escape');
  await openReport(page);
  assert.match(await page.locator('.report-top').innerText(), /72/);
  const saved = await exportReport(page);
  assert.equal(Object.keys(saved.backup.data.records).length, 24);
  await page.keyboard.press('Escape');
  await visit(page, 1);
  await page.locator('#tab-code').click();
  assert.equal(await page.locator('#probe input[name="dx"]').inputValue(), '-5');
  assert.equal(await page.locator('#probe input[name="dy"]').inputValue(), '12');
  await page.close();
  return saved;
}

async function mobile(browser, file) {
  const page = await browser.newPage({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2, offline: true });
  observe(page);
  await page.goto(pageUrl(file) + '#1');
  await page.locator('#world').tap({position: {x: 95, y: 145}});
  assert.notEqual(await page.locator('#slider-x').inputValue(), '4');
  await page.locator('#mobile-jump').tap();
  await page.locator('#trials button').first().tap();
  await page.locator('#trials button').last().tap();
  assert.deepEqual(await page.locator('#trials strong').allTextContents(), ['用时 2.5 s', '用时 2.5 s']);
  assert.equal(await page.locator('#slider-x').inputValue(), '5');
  await page.locator('#tab-test').tap();
  await page.locator('#go-lab').tap();
  await setNumbers(page, {x: 1.5, y: 2, speed: 2.5});
  await page.locator('#inline-check').tap();
  assert.ok(await page.locator('#inline-feedback.correct').isVisible());
  await page.locator('#menu').tap();
  await page.locator('#nav-24').tap();
  await page.locator('#nav-24[aria-current]').waitFor({state:'attached'});
  await page.locator('#expand').tap();
  await page.locator('#large #expand').tap();
  await page.locator('#lab-home #lab').waitFor();
  await page.locator('#formulas').tap();
  await page.locator('#query').fill('浮点');
  await page.locator('[data-lesson="21"]').tap();
  await page.locator('#tab-math[aria-selected="true"]').waitFor();
  assert.match(await page.title(), /浮点/);
  await page.close();
}

async function responsive(browser, file) {
  const page = await browser.newPage({viewport:{width:1280,height:800},offline:true});
  observe(page);
  await page.goto(pageUrl(file));
  for (const width of [320, 390, 635, 768, 851, 1081, 1280, 1440, 1920]) {
    await page.setViewportSize({width, height:844});
    const broken = await page.evaluate(() => {
      const bad = [];
      for (let id = 1; id <= 24; id++) {
        history.replaceState(null, '', '#' + id);
        MathLab.nav.go(id);
        for (const view of ['read','math','code','test']) {
          MathLab.reading.open(view);
          if (view === 'read') {
            const trials = document.querySelectorAll('#trials button');
            for (const button of trials) button.click();
          }
          if (view === 'code') {
            document.querySelector('details:has(#probe)').open = true;
            document.querySelector('#probe button').click();
          }
          if (document.documentElement.scrollWidth > innerWidth + 1) bad.push([id, view, 'page', document.documentElement.scrollWidth]);
          const nodes = document.querySelectorAll('.topbar, .brand, .tabs, .stats, .lab-bar, .course-top, .lab, .control, .number-wrap, .reader, .equation, .math-box, .progress-title, .actions, .links a, #trials, #trials button');
          for (const el of nodes) {
            if (el.scrollWidth > el.clientWidth + 2) bad.push([id, view, el.className, el.scrollWidth - el.clientWidth]);
          }
          const title = document.querySelector('h1').getBoundingClientRect();
          const buttons = document.querySelector('.pager').getBoundingClientRect();
          if (title.top < buttons.bottom && title.right > buttons.left + 1) bad.push([id, 'title-pager']);
          const overline = document.querySelector('.overline').getBoundingClientRect();
          if (overline.right > buttons.left) bad.push([id, 'overline-pager', Math.ceil(overline.right - buttons.left)]);
        }
      }
      return bad;
    });
    if (broken.length) issues.push(['布局错位', width, broken.length, broken.slice(0, 6)]);
    console.log('布局', width, '问题数', broken.length);
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true});
  try {
    const saved = await desktop(browser, process.argv[2] ?? 'index.html');
    await transfer(browser, 'Game-Math-Lab.html', saved);
    await restrictedStorage(browser, 'Game-Math-Lab.html');
    await mobile(browser, 'Game-Math-Lab.html');
    await responsive(browser, 'Game-Math-Lab.html');
    assert.deepEqual(issues, []);
    console.log('通过。播放课数', motions, '拖动课数', dragged);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  console.error(issues);
  process.exitCode = 1;
});
