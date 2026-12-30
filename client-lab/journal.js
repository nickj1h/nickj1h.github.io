'use strict';

const storageName = 'client-lab.progress.v1';
const roadmap = [
  ['建立自己的测量基线', '采集一段独立 Cocos 场景的帧间隔，标出慢帧。在第 1 课导入，写下最想排查的一个任务。', '做帧预算表、输入脚本和两组采样，验证分帧后输入仍及时响应。把相同输入按三种显示频率回放。', '可复现的卡顿报告与固定步回放'],
  ['做出可解释的手感', '做一个可拖动的扇形扫描器，增加一个极快的移动球体，分别验证边界和穿透。', '给角色做移动、停止和冲刺的过渡，采集两只脚的接触轨迹。用录屏和折线解释手感变化。', '带有几何调试绘制和输入回放的运动样例'],
  ['从托管对象过渡到 C++', '写一个可重用的资源槽和对象池。可控地交换回调顺序、关闭窗口并重开，测试是否留有监听。', '在独立 C++17 控制台程序中练习值、引用、构造、析构、移动和 vector。用代次句柄重新实现资源槽。', '资源寿命图及两种语言共享的行为测试'],
  ['区分 CPU、GPU 和等待', '把 C++ 角色数组改为三种布局，使用 Release 构建和校验和做对照。记录转换成本与负载差异。', '做一次界面合批排查。另用两个工作线程处理不可变快照，测量拷贝、等待和提交时间，并与串行对照。', '带有正确性证明和性能曲线的优化报告'],
  ['让状态可以重放', '先用本地两份模拟状态和固定数据包序列，实现延迟、丢包和乱序。分别处理本机和远端角色。', '记录带序号的输入和每步逻辑事件。故意改变一次随机消费或目标排序，定位最早分歧后补回归用例。', '可以重现故障并显示差异的回放工具'],
  ['交付一个小而完整的场景', '用自己的素材搭建可连续移动的三段小场景，把已有 C++ 模拟接入 Unreal 原型。为流送和内存设上限。', '在目标设备上跑固定路线，补上失败用例、前后抓帧和回退方案。请别人只看说明复跑，再剪一段 90 秒演示。', '可运行演示、复现脚本、技术复盘和未解决风险清单']
];

function validParams(labItem, raw) {
  if (!raw || typeof raw !== 'object') return null;
  const clean = {};
  for (const c of labItem.controls) {
    const v = raw[c.id];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < c.min || v > c.max) return null;
    const steps = (v - c.min) / c.step;
    if (Math.abs(steps - Math.round(steps)) > almost) return null;
    clean[c.id] = v;
  }
  return clean;
}

function sanitizeRecords(raw, strict = false) {
  const result = {};
  for (const item of experiments) {
    const r = raw && raw[item.id];
    const data = r || {};
    const ex = problems[item.id];
    const p = validParams(item, data.p);
    const passed = validParams(item, data.validLab);
    const validExpr = typeof data.expr === 'string' && data.expr.length <= 400;
    const validNotes = typeof data.notes === 'string' && data.notes.length <= 6000;
    if (strict && (!p || !validExpr || !validNotes || typeof data.reviewed !== 'boolean')) {
      throw new Error('第 ' + item.label + ' 课的数据不完整，未覆盖当前记录。');
    }
    let code = '';
    if (typeof data.validCode === 'string' && data.validCode.length <= 400 && data.validCode.trim()) {
      try {
        if (evaluateAnswers(ex, data.validCode).every(t => t.pass)) code = data.validCode;
      } catch {
        code = '';
      }
    }
    let certified = null;
    if (passed && item.run(passed).checks.every(test => test[1])) certified = passed;
    result[item.id] = {
      p: p || initial(item),
      validLab: certified,
      expr: validExpr ? data.expr : ex.start,
      validCode: code,
      reviewed: data.reviewed === true,
      reasoned: data.reasoned === true,
      notes: validNotes ? data.notes : ''
    };
  }
  return result;
}

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageName) || '{}');
    return sanitizeRecords(saved.records);
  } catch {
    $('saved').textContent = '本机记录不可读，请及时下载备份';
    return sanitizeRecords({});
  }
}

function saveProgress() {
  try {
    localStorage.setItem(storageName, JSON.stringify({ version: 1, records }));
  } catch {
    $('saved').textContent = '浏览器存储不可用，请在学习档案中下载备份';
  }
}

function downloadText(name, text, type) {
  const blob = new Blob([text], { type: type + ';charset=UTF-8' });
  const link = document.createElement('a');
  link.download = name;
  link.href = URL.createObjectURL(blob);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}

function formattedResult(result) {
  return result.metrics.map(([label, value, unit]) => label + ' ' + value + ' ' + unit).join('，').trim();
}

function exportMarkdown(selected) {
  const out = ['# Client Lab · 客户端工程实验记录', '', '导出日期 ' + new Date().toLocaleDateString('zh-CN'),
    '', '课程实验使用合成数据。真实设备、引擎构建和项目交付情况以个人证据为准。'];
  for (const item of selected) {
    const id = item.id;
    const r = records[id];
    const values = r.validLab || r.p;
    const status = r.validLab ? '最近通过的方案' : '尝试中的方案';
    out.push('', '## ' + pad(experiments.indexOf(item) + 1) + ' · ' + item.label, '',
      '训练完成 ' + counts(r) + ' / ' + tasksPerLesson, '', item.goal, '',
      '- 初始结果  ' + formattedResult(item.run(initial(item))), '- ' + status + '  ' +
      item.controls.map(c => c.label + ' ' + valueName(c, values[c.id])).join('，'), '- 计算结果  ' + formattedResult(item.run(values)));
    if (r.reasoned) {
      const chapter = chapters[id];
      out.push('', '### 概念迁移', '', chapter.question, '', chapter.options[chapter.correct][1], '', chapter.transfer);
    }
    if (r.validCode) {
      out.push('', '### 通过测试的表达式', '', problems[id].prompt, '', '    ' + r.validCode.replaceAll('\n','\n    '));
    }
    if (r.reviewed) out.push('', '### AI 评审要点', '', reviews[id].proof);
    out.push('', '### 实战交付目标', '', guides[id].evidence, '', '### 我的复盘', '');
    if (r.notes.trim()) out.push('    ' + r.notes.replaceAll('\n','\n    '));
    else out.push('待补充猜想、反例、真实测量、结论和剩余风险。');
    out.push('', '[回到实验](https://nickj1h.github.io/client-lab/#' + id + ')');
  }
  let suffix = 'portfolio';
  if (selected.length === 1) suffix = selected[0].id;
  downloadText('client-lab-' + suffix + '.md', out.join('\n') + '\n', 'text/markdown');
}

function showArchive() {
  const n = experiments.filter(item => counts(records[item.id]) === tasksPerLesson).length;
  const total = experiments.reduce((sum, item) => sum + counts(records[item.id]), 0);
  let list = '';
  for (let i = 0; i < experiments.length; i++) {
    const id = experiments[i].id;
    const r = records[id];
    list += `<div class="archiveRow"><a href="#${id}">${pad(i+1)}　${experiments[i].label}</a>`;
    for (const [key, value] of [['lab', r.validLab], ['theory', r.reasoned], ['code', r.validCode], ['review', r.reviewed], ['field', r.notes.trim()]]) {
      const name = { lab:'实验', theory:'概念', code:'代码', review:'评审', field:'笔记' }[key];
      list += `<a href="${urlFor(experiments[i],key)}" class="${value ? 'hit' : ''}" aria-label="${name}${value ? '已有记录' : '待完成'}">${value ? icon('circ', 16) : '·'}</a>`;
    }
    list += '</div>';
  }
  popup('学习档案', `<p>已完成 <strong>${n} / 18 课</strong>，共 ${total} / ${taskTotal} 项训练。点下面的格子可直接进入对应练习。以前通过的方案会保留，笔记不参与计分。</p>
    <div class="tools"><button class="primary" id="allMarkdown">${icon('download',16)}导出复盘 Markdown</button>
    <button class="border" id="backup">备份 JSON</button><button class="border" id="load">导入备份</button>
    <input id="restoreInput" type="file" accept="application/json,.json" hidden></div>
    <div id="confirmRestore" role="status"></div>
    <p class="small">当前记录只在这个浏览器中。换设备前先备份。备份含草稿和笔记，导入仅在本地解析。</p>
    <div class="archiveRow tableHead"><b>课程</b><span>实验</span><span>概念</span><span>代码</span><span>评审</span><span>笔记</span></div>${list}`);
  $('allMarkdown').onclick = () => exportMarkdown(experiments);
  $('backup').onclick = () => downloadText('client-lab-progress.json', JSON.stringify({ version: 1, records }, null, 2), 'application/json');
  $('load').onclick = () => $('restoreInput').click();
  $('restoreInput').onchange = async event => {
    const file = event.target.files[0];
    const box = $('confirmRestore');
    if (!file) return;
    event.target.value = '';
    if (file.size > 2000000) {
      box.textContent = '文件过大，请选择本站导出的 JSON 文件。';
      return;
    }
    try {
      const data = JSON.parse(await file.text());
      if (!box.isConnected || !$('popup').open) return;
      if (data.version !== 1 || !data.records) throw new Error();
      const clean = sanitizeRecords(data.records, true);
      const count = Object.values(clean).reduce((acc, entry) => acc + counts(entry), 0);
      box.innerHTML = `<div class="notice warn">备份中有 ${count} 项完成记录。确认后将替换本机的进度、代码和笔记，建议先备份当前记录。</div>
        <div class="tools"><button id="confirm" class="primary">确认替换</button><button id="cancel" class="border">取消</button></div>`;
      $('cancel').onclick = () => box.replaceChildren();
      $('confirm').onclick = () => {
        records = clean;
        saveProgress();
        openPage();
        notify('已载入本地备份');
      };
    } catch {
      box.textContent = '文件内容或版本不符合预期，原有记录未改变。';
    }
  };
}

function showRoadmap() {
  const path = roadmap.map((row,i) => `<section class="phase">
    <h3>${icon(trackIcons[i], 19)}${row[0]}</h3>
    <p><b>第 ${i*2+1} 周</b>　${row[1]}</p>
    <p><b>第 ${i*2+2} 周</b>　${row[2]}</p>
    <p class="deliver"><b>交付</b>　${row[3]}</p>
    <div class="links">${experiments.slice(i*3,i*3+3).map(item => `<a href="#${item.id}">${item.label} ${icon('arrow',14)}</a>`).join('')}</div>
  </section>`).join('');
  popup('12 周实战路线', `<p>从 Cocos 小场景出发，把同一套模拟规则逐步迁到 C++ 与 Unreal 原型。以一份可被他人复现的作品为目标。每周安排两次短实验和一次动手实现，时间可以按基础调整。</p>
    <div class="principle"><b>AI 时代，最值得优先练习的能力</b><p>把玩家的感受转成可测的问题，再用证据决定要改什么。比如“输入迟钝”可能来自按键采集、状态机、网络等待或渲染排队。先记录同一次按下经过这些阶段的时刻，再决定优化哪一段。</p>
    <p>先自己写一条应当成立的规则和一组小样本。请 AI 提出两种解释，逐条标出各自前提。由你设计一个能区分两者的实验，再核对改动的正确性、时间和内存成本。每个阶段至少保留一个被推翻的猜想。</p>${refs(['dora','ai'])}</div>
    <div class="tools"><button class="border" id="practice">${icon('code',16)}下载 TS 和 C++ 回放练习</button><a class="textButton" href="#frame">从第一课开始 ${icon('forward',15)}</a></div>
    <section class="phase">
      <h3>${icon('code',19)}第 5 到 6 周可穿插的 C++ 调试课</h3>
      <p>从你熟悉的 TypeScript 写法出发，先预测变量，再逐步观察真实 C++ 程序。用两份实现检验同一条规则，把发现的反例写进自己的测试。9 节课的进度独立保存。</p>
      <div class="links"><a href="cpp/index.html">01 数值与整除</a><a href="cpp/index.html#ref/debug">02 追踪扣血</a><a href="cpp/index.html#scope">05 资源归还</a><a href="cpp/index.html#wave">09 战斗结算</a></div>
    </section>
    ${path}<h3>怎么判断自己还差哪一步？</h3>
    <p>第一层，给定输入能算出下一个状态。第二层，能在工程里稳定复现和修复。第三层，能在目标设备上说明成本与边界。第四层，能让另一位开发者复跑并独立审查结论。</p>
    <p>第 1 至 6 周可以使用独立小工程。尚未学过 C++ 时，先完成值语义、指针、容器与 RAII 练习，再接多线程。课程进度不代表已完成大型商业项目训练。</p>
    <h3>12 周之后，如何继续提高？</h3>
    <p>让这段场景再经历三轮迭代。第一轮把输入、移动和角色状态迁入 C++，用同一份回放守住规则。第二轮加入动画过渡、网络波动与资源流送，观察三个系统如何互相影响。第三轮换一台性能更低的目标设备，重新做预算和回归。</p>
    <p>每轮保留一份他人能独立复跑的说明。试着回答三个问题。玩家改善了什么？哪条记录能证明？新方案在什么条件下会失败？</p>`);
  $('practice').onclick = replayTool;
}

function showGuide() {
  popup('从一次故障开始', `<p>推荐先用 15 分钟读第一课并完成实验。没有引擎环境也可以直接做网页实验。可以先点「概念精讲」，从问题和手算例子开始。</p>
    <ol><li><b>交互实验</b>　先预测结果，一次改动一个变量。对比初始值，满足全部条件后点「验证方案」。</li>
    <li><b>概念精讲</b>　理解为什么需要这个方法，跟着推演，再通过对照实验与新问题检验理解。</li>
    <li><b>代码练习</b>　修正返回值表达式。用 Ctrl / ⌘ + Enter 运行固定测试。期望值独立于输入代码。</li>
    <li><b>AI 评审</b>　阅读模拟建议，选择能推翻它的反例，记录还需补充的证据。</li>
    <li><b>工程迁移</b>　将同一规则移入个人练习工程，把实测结果写进笔记。不要上传公司素材或私有代码。</li></ol>
    <p>实验、概念、代码、评审分别计一项。可以跳课。重置实验仅恢复参数，不删除已通过的记录。网页使用合成负载，第一课可导入自己的数值做本机分析。</p>
    <div class="tools"><button id="openMap" class="primary">查看 12 周计划</button><button id="openLog" class="border">备份与导出</button></div>`);
  $('openMap').onclick = showRoadmap;
  $('openLog').onclick = showArchive;
}

function parseTrace(text) {
  if (text.length > 500000) throw new Error('输入过长，请只取待分析的片段。');
  const values = text.trim().split(/[\s,，;；]+/).filter(Boolean);
  if (values.length < 4 || values.length > 50000) throw new Error('请提供 4 到 50000 个帧间隔数值。');
  return values.map((s, i) => {
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) || Number(s) <= 0 || Number(s) > 60000) {
      throw new Error('第 ' + (i + 1) + ' 个值无效。只接受大于 0 且不超过 60000 的毫秒数，不含单位或表头。');
    }
    return Number(s);
  });
}

function describeTrace(frames, limit) {
  const stats = summarize(frames, limit);
  const batches = Math.ceil(frames.length / 140);
  const bars = [];
  let consecutive = 0;
  let maxRun = 0;
  for (let i = 0; i < frames.length; i += batches) {
    const group = frames.slice(i, i + batches);
    bars.push(Math.max.apply(null, group));
  }
  for (const ms of frames) {
    if (ms > limit + almost) consecutive++;
    else consecutive = 0;
    maxRun = Math.max(maxRun, consecutive);
  }
  const ratio = 100 * stats.missed / frames.length;
  return { count: frames.length, stats, maxRun, batches, bars, ratio, peakAt: frames.indexOf(stats.worst) + 1 };
}

function traceView(label, sample, limit, span) {
  const s = sample.stats;
  let html = `<h3>${label} · ${sample.count} 帧</h3>
    <div class="traceBox">${barTrace(sample.bars, limit, span, false)}</div>
    <p>平均 <b>${fixed(s.fps, 1)} FPS</b>。P95 为 ${fixed(s.p95)} ms，P99 为 ${fixed(s.p99)} ms。首次最慢帧在第 ${sample.peakAt} 帧，耗时 ${fixed(s.worst)} ms。</p>
    <p>超过 ${fixed(limit, 4)} ms 预算的有 ${s.missed} 帧（${fixed(sample.ratio, 2)}%）。最长连续超时 ${sample.maxRun} 帧。</p>
    <p class="small">横轴为分组编号，每柱取连续 ${sample.batches} 帧内的最大值，最后一组可能不足。统计使用全部原始数据。</p>`;
  if (sample.count < 100) html += '<p class="notice warn">少于 100 帧时，最近秩 P99 就是最大值。建议再录制更长的一段。</p>';
  return html;
}

function traceTable(a, b) {
  const rows = [
    ['平均 FPS', a.stats.fps, b.stats.fps],
    ['P95 / ms', a.stats.p95, b.stats.p95],
    ['P99 / ms', a.stats.p99, b.stats.p99],
    ['最慢帧 / ms', a.stats.worst, b.stats.worst],
    ['超时占比 / %', a.ratio, b.ratio],
    ['连续超时 / 帧', a.maxRun, b.maxRun]
  ];
  let html = '<h3>两组对照</h3><table><thead><tr><th>指标</th><th>A</th><th>B</th><th>B − A</th></tr></thead><tbody>';
  for (const [label, x, y] of rows) {
    const delta = Number(fixed(y - x, 2));
    const sign = delta > 0 ? '+' : '';
    html += `<tr><th>${label}</th><td>${fixed(x,2)}</td><td>${fixed(y,2)}</td><td>${sign}${delta}</td></tr>`;
  }
  html += '</tbody></table><p>超时占比的差值单位是百分点。先看平均帧率，再对照尾部时长和连续超时。两次测量本身不能证明因果关系。</p>';
  return html;
}

function exportStats(groups, target) {
  const rows = ['# 帧间隔实验记录', '', '目标刷新率 ' + target + ' Hz，分位数采用最近秩。结果仅描述输入样本。', '',
    '| 组别 | 帧数 | 平均 FPS | P95 ms | P99 ms | 最慢 ms | 首个峰值帧 | 超时占比 | 最长连续超时帧数 |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|'];
  groups.forEach((group,i) => {
    const s = group.stats;
    rows.push('| ' + [i ? 'B' : 'A', group.count, fixed(s.fps), fixed(s.p95), fixed(s.p99), fixed(s.worst),
      group.peakAt, fixed(group.ratio) + '%', group.maxRun].join(' | ') + ' |');
  });
  rows.push('', '## 补上实验条件', '', '- 样本来源与场景路线', '- 设备、构建、预热、温度与采样点',
    '- 只改变的变量和预期影响', '- 其他可能原因', '- 重复测量与结论', '- 仍需验证的风险');
  downloadText('client-lab-frames.md', rows.join('\n') + '\n', 'text/markdown');
}

function traceTool() {
  popup('分析自己的帧数据', `<p>粘贴连续帧间隔，单位为毫秒，用空格、逗号或换行分隔。可以只测 A，也可以用 B 对照。数据只在本窗口计算，不上传，不计入进度。</p>
    <details class="panel tip workflow"><summary>${icon('box',16)}用 Cocos Creator 采集</summary>
      <p>下载并放入个人测试工程的 assets 目录，挂到场景中一个始终激活的节点。预览时保持前台，按固定路线移动。组件会预热 60 帧，再收集 240 帧，最后一次性打印数据并停用。</p>
      <div class="tools"><a class="border" download href="practice/LabFrameCapture.ts">${icon('download',16)}下载 LabFrameCapture.ts</a></div>
      <p>从控制台复制整行数字，去掉日志前缀，确认统计为 240 帧。换一个设置后重跑同一路线，比较两组结果。遇到日志截断、切后台或暂停，丢弃本轮并重测。</p>
      <p>update(dt) 提供以秒计的引擎帧间隔。组件乘以 1000 转为毫秒。它不能直接告诉你哪段代码耗时，也不能代表屏幕实际呈现间隔。</p>${refs(['component','pacing'])}
    </details>
    <label for="frameInput">A 组 · 帧间隔 / ms</label>
    <textarea id="frameInput" spellcheck="false" rows="3" placeholder="16.3, 16.4, 17.1, 42.7" maxlength="500000"></textarea>
    <details id="compareFrames" class="panel tip workflow"><summary>${icon('compare',16)}加入 B 组对照</summary>
      <label for="frameB">B 组 · 帧间隔 / ms</label>
      <textarea id="frameB" rows="3" spellcheck="false" maxlength="500000" placeholder="保持场景和设备一致，每次只改一个设置"></textarea>
      <button class="textButton" id="evenFrames">使用稳定 60 FPS 样本</button>
    </details>
    <div class="tools"><select id="target" aria-label="刷新目标"><option value="30">30 Hz</option><option value="60" selected>60 Hz</option><option value="90">90 Hz</option><option value="120">120 Hz</option><option value="144">144 Hz</option></select>
    <button id="analyze" class="primary">分析数据</button><button id="sample" class="border">载入初始样本</button></div>
    <div id="report" role="status"></div>`);
  const run = () => {
    const out = $('report');
    const hz = Number($('target').value);
    const limit = 1000 / hz;
    let label = 'A';
    try {
      const a = describeTrace(parseTrace($('frameInput').value), limit);
      const groups = [a];
      let span = Math.max(a.stats.worst * 1.05, 1.5 * limit);
      let html = '';
      if ($('compareFrames').open && $('frameB').value.trim()) {
        label = 'B';
        const b = describeTrace(parseTrace($('frameB').value), limit);
        groups.push(b);
        span = Math.max(span, b.stats.worst * 1.05);
        html += traceTable(a, b);
      }
      html += '<button class="textButton" id="saveStats">' + icon('download',16) + '导出统计与复盘模板</button>';
      html += traceView('A 组', a, limit, span);
      if (groups.length > 1) html += traceView('B 组', groups[1], limit, span);
      html += '<p class="small">分位数采用最近秩。预算按未舍入的值计算，保留极小浮点容差。原始间隔的舍入可能影响临界值。</p>';
      out.innerHTML = html;
      $('saveStats').onclick = () => exportStats(groups, hz);
    } catch (err) {
      out.textContent = label + ' 组 · ' + err.message;
    }
  };
  $('sample').onclick = () => {
    $('frameInput').value = experiments[0].run(initial(experiments[0])).data.frames.join(', ');
    run();
  };
  $('evenFrames').onclick = () => {
    $('frameB').value = Array(120).fill(budget).join(', ');
    if ($('frameInput').value.trim()) run();
  };
  $('analyze').onclick = run;
  const clear = () => $('report').replaceChildren();
  $('frameInput').oninput = clear;
  $('frameB').oninput = clear;
  $('compareFrames').ontoggle = () => {
    if ($('frameInput').value.trim()) run();
    else clear();
  };
  $('target').onchange = run;
}
