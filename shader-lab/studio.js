'use strict';

const testSize = 128;
let lastCheck = null;
let measuring = false;

function makeText(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function newLink(label, url) {
  const link = makeText('a', label);
  link.href = url;
  if (url.startsWith('https:')) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  return link;
}

function studioModal(title) {
  const body = el('dialogBody');
  body.replaceChildren(makeText('h2', title));
  el('dialog').showModal();
  el('dialog').scrollTop = 0;
  return body;
}

function showPair() {
  const body = studioModal('对照实验 · ' + lesson.title);
  body.append(makeText('h3', 'A　' + lesson.demo[0].label), makeText('pre', lesson.code));
  const answerBox = document.createElement('details');
  answerBox.append(makeText('summary', '查看 B 的参考实现'), makeText('pre', lesson.reference));
  body.append(answerBox, makeText('p', '两份代码使用相同的默认参数。打开参考实现不会改写你的代码。'));
}

function showPipeline() {
  if (!viewer) return;
  const { vertex, fragment } = viewer.sources();
  const body = studioModal('上次成功运行的管线');
  body.append(makeText('p', '从 main 找到编辑器中的函数。对照传入的坐标、向量和纹理，跟踪每一步如何影响最后一个像素。'));
  body.append(makeText('h3','顶点阶段'),makeText('pre',vertex),makeText('h3','片元阶段'),makeText('pre',fragment));
}

function fieldNotes(notes) {
  const transfer = lesson.field;
  notes.append(makeText('h3','Cocos · 还原现象'), makeText('p',transfer.cocos));
  notes.append(makeText('h3','原生 / Unreal · 验证假设'), makeText('p',transfer.native));
  if (lesson === lightingLabs[0]) {
    const root = 'https://github.com/nickj1h/nickj1h.github.io/blob/main/shader-lab/practice/cocos/';
    const files = document.createElement('div');
    files.className = 'kit';
    files.append(newLink('Cocos 3.8 实战说明 ↗',root+'README.md'),newLink('Lantern.effect ↗',root+'Lantern.effect'),newLink('LanternLight.ts ↗',root+'LanternLight.ts'));
    notes.append(files);
  }
  if (lesson.pipeline === 'tiles') {
    const root = 'https://github.com/nickj1h/nickj1h.github.io/blob/main/shader-lab/practice/';
    const files = document.createElement('div');
    files.className = 'kit';
    files.append(newLink('C++17 实战说明 ↗',root+'README.md'),newLink('故障版源码 ↗',root+'tiled.cpp'),newLink('参考修复 ↗',root+'answer.hpp'));
    notes.append(files);
  }
  if (lesson.source) notes.append(newLink(lesson.source.title + ' ↗',lesson.source.url));
  const go = makeText('button','去做 AI 评审 ↓','outlined');
  go.onclick = () => el('fieldwork').scrollIntoView({block:'start'});
  notes.append(go);
}

function setupStudio() {
  resetChecks();
  el('check').textContent = workshop ? '验证画面' : '检查参数';
  el('notesName').textContent = workshop ? '工程实践' : '知识点';
  el('toNotesText').textContent = workshop ? '工程迁移与 AI 评审' : '在 Cocos 中怎么写';
  el('guideLink').textContent = workshop ? '讲义对照使用默认参数，代码实验保留你自己的改动' : '在画面上移动指针可读取 UV 和像素颜色';
  el('fileName').textContent = lesson.stage === 'vertex' ? 'vertex.glsl' : 'fragment.glsl';
  el('pipeline').hidden = !workshop || !viewer;
  el('math').scrollTop = 0;
  el('notes').scrollTop = 0;
  if (!workshop) return;
  el('question').textContent = '程序可编译，保留了一个待排查的行为。修改后点「运行」，再用 ' + lesson.cases.length + ' 组输入验证。';
  if (lesson.id === 20) el('question').textContent = '找出两个能单独复现的问题。先通过四组回归，再测量不同光照覆盖率下两条路径的耗时。';
  const review = lesson.review;
  el('reviewTitle').textContent = review.question;
  el('reviewCode').textContent = review.snippet;
  makeChoices(review,'reviewOptions','reviewReason','reviewed');
  el('deliverable').textContent = lesson.field.evidence;
  const saved = records[index];
  el('journal').value = saved.journal || '';
  el('fieldNext').textContent = index + 1 === courses.length ? '项目验收' : '下一课';
  el('benchState').textContent = '';
  showMeasurements();
}

function updateStudioPanels() {
  const active = workshop && tab !== 'lecture';
  el('fieldwork').hidden = !active;
  el('report').hidden = !active || !lastCheck;
  el('timing').hidden = !active || lesson.pipeline !== 'tiles';
  el('bench').disabled = !lastCheck?.ok;
  if (active && !lastCheck) el('benchState').textContent = '请先通过当前代码的画面验证。';
  if (workshop) {
    const practical = tab === 'notes';
    el('task').hidden = !active || practical;
    el('settings').hidden = !active || practical;
  }
}

function resetChecks() {
  cancelBenchmark();
  lastCheck = null;
  el('report').replaceChildren();
  el('report').hidden = true;
  el('bench').disabled = true;
  el('benchState').textContent = '请先通过当前代码的画面验证。';
}

/** 统计每通道字节差，保留误差最大的位置与透明度。 */
function difference(actual, expected) {
  let peak = 0;
  let offset = 0;
  let sum = 0;
  let count = 0;
  const heat = new Uint8ClampedArray(actual.length);
  for (let i = 0; i < actual.length; i += 4) {
    let distance = 0;
    for (let c = 0; c < 4; c++) {
      const delta = Math.abs(actual[i+c] - expected[i+c]);
      distance = Math.max(distance, delta);
      sum += delta;
    }
    if (distance > 3) count++;
    if (distance > peak) {
      peak = distance;
      offset = i;
    }
    heat[i] = 12 + 6 * distance;
    heat[i+1] = 14 + 2 * distance;
    heat[i+2] = 24 + distance;
    heat[i+3] = 255;
  }
  const mean = sum / actual.length;
  const ok = count === 0;
  return { ok, peak, sum, mean, offset, count, heat };
}

/** WebGL 以左下为原点。展示时上下翻转，坐标文字仍用原始像素编号。 */
function proofImage(bytes, caption) {
  const picture = document.createElement('figure');
  const canvas = document.createElement('canvas');
  canvas.width = testSize;
  canvas.height = testSize;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(testSize, testSize);
  const stride = testSize * 4;
  for (let row = 0; row < testSize; row++) {
    const from = row * stride;
    pixels.data.set(bytes.subarray(from,from+stride), (testSize-1-row)*stride);
  }
  ctx.putImageData(pixels, 0, 0);
  picture.append(canvas, makeText('figcaption',caption));
  return picture;
}

function drawProof(item, panel) {
  const proof = document.createElement('div');
  proof.className = 'proof';
  const diff = item.diff;
  proof.append(proofImage(item.actual,'你的输出'), proofImage(item.expected,'参考画面'), proofImage(diff.heat,'差异放大'));
  panel.replaceChildren(proof);
  const params = lesson.controls.map(c => c.label + ' ' + item.values[c.uniform]).join(' · ');
  const summary = '超差像素 ' + diff.count + ' / 16384　最大通道差 ' + diff.peak + '　平均绝对差 ' + diff.mean.toFixed(3);
  panel.append(makeText('p',params),makeText('p',summary,'stats'));
  if (diff.peak) {
    const pixel = diff.offset / 4;
    const point = '(' + (pixel % testSize) + ', ' + Math.floor(pixel / testSize) + ')';
    const rgba = data => data.slice(diff.offset, diff.offset+4).join(', ');
    panel.append(makeText('p','从左下角开始数，' + point + ' 的 RGBA 为 [' + rgba(item.actual) + ']，参考为 [' + rgba(item.expected) + ']。'));
  }
  if (item.maskInfo) panel.append(makeText('p',item.maskInfo,'stats'));
  const loadInputs = makeText('button','把本组参数载入预览','outlined');
  loadInputs.onclick = () => {
    for (const field of lesson.controls) setValue(field,item.values[field.uniform]);
    refreshValues();
    el('preview').scrollIntoView({block:'start'});
  };
  panel.append(loadInputs);
}

function drawReport(rows, ok) {
  const report = el('report');
  report.hidden = false;
  const nav = document.createElement('div');
  nav.className = 'caseButtons';
  const panel = document.createElement('div');
  const title = ok ? '全部用例通过' : '找到一个能复现差异的输入';
  const rule = '每组比较 128 × 128 像素，任一 RGBA 通道相差超过 3 / 255 就标为超差。';
  let detail = '用例只覆盖列出的输入。';
  if (lesson.usesImage) detail += '测试用固定的渐变、棋盘和亮点图，预览保留自己的贴图。';
  if (lesson.pipeline === 'tiles') detail += '参考画面始终计算四灯。';
  report.replaceChildren(makeText('div','CHECK · 画面验收','eyebrow'),makeText('h2',title),makeText('p',rule+detail),nav,panel);
  let selected;
  for (const row of rows) {
    const button = makeText('button', (row.ok ? '✓ ' : '× ') + row.label);
    button.className = row.ok ? 'pass' : 'fail';
    button.onclick = () => {
      for (const b of nav.children) b.setAttribute('aria-pressed',String(b === button));
      drawProof(row,panel);
    };
    button.title = Object.entries(row.values).map(pair=>pair.join(' = ')).join('，');
    nav.append(button);
    if (!row.ok && !selected) selected = button;
  }
  if (!selected) selected = nav.firstElementChild;
  selected.click();
}

/** 把真正的离屏灯表与 CPU 的几何判断对照，抓住相切和精确颜色都没暴露的遗漏。 */
function verifyMask(input) {
  const mask = viewer.readMask();
  const stats = tileStats(input,0,0);
  let first = -1;
  let count = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] > 127) count++;
    if (mask[i] !== stats.mask[i] && first < 0) first = i;
  }
  let info = '候选灯共入选 ' + count + ' 次，几何期望 ' + stats.candidates + ' 次。';
  if (first >= 0) {
    const block = Math.floor(first / 4);
    const cell = '(' + block % input.u_grid + ', ' + Math.floor(block / input.u_grid) + ')';
    const expected = stats.mask[first] ? '保留' : '剔除';
    info += ' 块 ' + cell + ' 应' + expected + '灯 ' + first % 4 + '，请检查最近点和相切约定。';
  }
  return {ok:first<0,info};
}

/** 先采学生程序，再单独编译参考程序，最后恢复原来的预览。 */
function checkProgram() {
  resetChecks();
  const msg = el('feedback');
  const rows = [];
  try {
    for (const input of lesson.cases) {
      const actual = viewer.capture(input.values, testSize);
      const row = { label:input.label, values:input.values, actual, ok:true };
      if (lesson.id === 19) {
        const check = verifyMask(input.values);
        row.ok = check.ok;
        row.maskInfo = check.info;
      }
      rows.push(row);
    }
    viewer.build(lesson.reference, lesson.controls, lesson);
    for (const row of rows) {
      row.expected = viewer.capture(row.values, testSize, lesson.pipeline === 'tiles');
      row.diff = difference(row.actual,row.expected);
      if (!row.diff.ok) row.ok = false;
    }
  } catch (err) {
    msg.textContent = '未完成验证。' + err.message;
    return;
  } finally {
    loadProgram(lastGood);
  }
  const passed = rows.filter(row => row.ok).length;
  const ok = passed === rows.length;
  lastCheck = {ok, rows};
  updateStudioPanels();
  drawReport(rows,ok);
  msg.className = ok ? '' : 'bad';
  msg.textContent = '通过 ' + passed + ' / ' + rows.length + ' 组。';
  if (ok) {
    const record = records[index];
    record.done = true;
    record.verified = code.value;
    record.tests = rows.map(row => ({
      label:row.label, peak:row.diff.peak, mean:row.diff.mean.toFixed(4), mask:row.maskInfo
    }));
    msg.textContent += ' 试着用自己的话解释修复，再做 AI 评审。';
    el('benchState').textContent = '可以开始测量。';
    save();
    navigation();
  } else {
    msg.textContent += ' 下方已选中第一组未通过的输入。';
  }
  el('report').scrollIntoView({block:'nearest'});
}

function cancelBenchmark() {
  if (!measuring) return;
  benchmarkRun++;
  measuring = false;
  el('bench').textContent = '开始对照测量';
  el('benchState').textContent = '本轮已停止，未写入不完整的数据。';
}

function percentile(samples, p) {
  const sorted = samples.slice().sort((a,b)=>a-b);
  return sorted[Math.ceil(p*sorted.length)-1];
}

function benchSummary(samples) {
  return 'P50 ' + percentile(samples,0.5).toFixed(2) + ' ms　P95 ' + percentile(samples,0.95).toFixed(2) + ' ms';
}

function showMeasurements() {
  const data = el('benchData');
  const runs = records[index].runs || [];
  data.replaceChildren();
  el('benchSave').hidden = !runs.length;
  for (const run of runs.slice().reverse()) {
    const item = document.createElement('article');
    item.append(makeText('h3',run.settings));
    item.append(makeText('p','全灯　' + benchSummary(run.direct)),makeText('p','分块　' + benchSummary(run.tiled)));
    item.append(makeText('small',run.time + ' · ' + run.image));
    data.append(item);
  }
}

/** 两条路径轮流先测。用户切课、改参数或后台运行时丢弃本轮，避免把两种输入混在一起。 */
async function measureLights() {
  if (measuring) {
    cancelBenchmark();
    return;
  }
  if (!lastCheck?.ok || !valid || lastGood !== code.value) return;
  if (!img.complete || !img.naturalWidth) {
    el('benchState').textContent = '贴图尚未就绪。';
    return;
  }
  const direct = [];
  const tiled = [];
  const token = ++benchmarkRun;
  const params = Object.assign({}, values);
  const settings = lesson.controls.map(c=>c.label + ' ' + params[c.uniform]).join(' · ');
  let label = '程序生成';
  if (lesson.usesImage) label = activeURL ? '本地图片' : '示例小屋';
  measuring = true;
  el('bench').textContent = '停止测量';
  const state = el('benchState');
  state.textContent = '正在核对当前参数下的两条路径…';
  try {
    const full = viewer.capture(params,256,true,false);
    const selected = viewer.capture(params,256,false,false);
    if (!difference(full,selected).ok) throw new Error('当前参数下两条路径的画面不同，已取消测量。');
    for (let i = 0; i < 28; i++) {
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if (token !== benchmarkRun) return;
      if (document.hidden) throw new Error('页面已进入后台。');
      let a, b;
      if (i % 2 === 0) {
        a = viewer.timedDraw(params,true,256);
        b = viewer.timedDraw(params,false,256);
      } else {
        b = viewer.timedDraw(params,false,256);
        a = viewer.timedDraw(params,true,256);
      }
      if (i >= 4) {
        direct.push(a);
        tiled.push(b);
      }
      state.textContent = '已预热 ' + Math.min(i+1,4) + ' / 4，已测 ' + direct.length + ' / 24 组。';
      render();
    }
    const record = records[index];
    if (!record.runs) record.runs = [];
    const time = new Date().toISOString();
    record.runs.push({time,settings,image:label,direct,tiled,source:lastGood});
    if (record.runs.length > 6) record.runs.shift();
    save();
    showMeasurements();
    state.textContent = '已保存最近六轮。记录包含同步等待，短时间差请复测。';
  } catch (err) {
    state.textContent = err.message;
  } finally {
    if (token === benchmarkRun) {
      measuring = false;
      el('bench').textContent = '开始对照测量';
      render();
    }
  }
}

function exportRuns() {
  const rows = ['lesson,time_utc,settings,input,size,round,first,all_ms,tiles_ms'];
  for (const run of records[index].runs) {
    for (let i = 0; i < run.direct.length; i++) {
      const first = i % 2 === 0 ? 'all' : 'tiles';
      rows.push([index+1,run.time,run.settings,run.image,256,i+1,first,run.direct[i],run.tiled[i]].join(','));
    }
  }
  downloadText('shader-lab-'+pad(index+1)+'.csv','\uFEFF'+rows.join('\r\n'),'text/csv;charset=utf-8');
}

function connectStudio() {
  el('pipeline').onclick = showPipeline;
  el('bench').onclick = measureLights;
  el('benchSave').onclick = exportRuns;
  el('journal').oninput = () => {
    records[index].journal = el('journal').value;
    save();
  };
  el('saveLesson').onclick = () => exportPortfolio([index]);
  el('fieldNext').onclick = () => {
    if (index+1 === courses.length) location.hash = 'path';
    else location.hash = String(index+2);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelBenchmark();
  });
}
