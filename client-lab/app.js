'use strict';

const $ = id => document.getElementById(id);
const ico = {
  menu: 'M3 6h18M3 12h18M3 18h18', map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',
  journal: 'M6 3h14v18H6zM3 7h5M3 12h5M3 17h5M11 7h6m-6 4h4',
  github: 'M9 21v-3a3 3 0 0 1 1-2c-4-.5-7-2-7-7 0-1 .4-2.4 1.4-3.3a5 5 0 0 1 .1-3.3s1.1-.4 3.6 1a14 14 0 0 1 7.8 0c2.5-1.4 3.6-1 3.6-1a5 5 0 0 1 .1 3.3C20.6 6.6 21 8 21 9c0 5-3 6.5-7 7a3 3 0 0 1 1 2v3m-6-2c-4 1.5-5-1-5-1-.6-1.2-1.3-1.5-2-1.8',
  save: 'M5 3h12l4 4v14H3V3h2Zm3 0v7h8V3m-9 18v-7h10v7',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-13-3a3 3 0 1 1 4.5 2.6C12.4 12.2 12 13 12 14m0 3v.1',
  forward: 'M5 12h14m-6-6 6 6-6 6', back:'M19 12H5m6-6-6 6 6 6',
  arrow:'M8 16l8-8m-8 0h8v8', down:'M6 9l6 6 6-6', x:'M6 6l12 12M6 18 18 6',
  tune:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h4m4 0h10M8 4h4v4H8zm5 6h4v4h-4zm-6 6h4v4H7z',
  book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5Q16 3 12 6v15',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  inspect:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 6 5 5M7 10l2.5 2.5L14 8',
  launch:'M6 14c1-6 7-11 15-11 0 8-5 14-11 15l-4-4ZM11 7H6L3 11l4 1m10 1v5l-4 3-1-4M6 18l-3 3m13-12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  check:'m4 12 5 5L20 6', circ:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12l3 3 6-6',
  cycle:'M3 12a9 9 0 1 0 2-6l-2 3m0-6v6h6',
  compare:'M3 5h7v14H3zM14 5h7v14h-7zM13 3v18',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  pause:'M7 5v14m10-14v14', play:'M6 4v16l13-8z',
  scan:'M2 12h5l4-9 3 18 4-9h4', aim:'M3 12h6m6 0h6M12 3v6m0 6v6M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  box:'m3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5m-9 5v10M7 5l9 5',
  chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  net:'M9 3h6v5H9zM2 16h7v5H2zm13 0h7v5h-7zM12 8v4m-7 4v-4h14v4',
  flag:'M5 22V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  bulb:'M9 17h6m-6 4h6M8 14c-5-5-2-12 4-12s9 7 4 12l-1 3H9z',
  chart:'M3 3v18h18M8 16v-5m5 5V6m5 10V9',
  download:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5', upload:'M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  note:'M4 3h12l4 4v14H4zM8 10h8m-8 4h8m-8 4h5',
  pin:'M12 22V4M5 7l7-4 7 4v9l-7-4-7 4z'
};
const trackIcons = ['scan', 'aim', 'box', 'chip', 'net', 'flag'];
function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ico[name]}"/></svg>`;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function safe(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}

let toastTimer;
function notify(message) {
  $('announce').textContent = message;
  $('announce').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('announce').hidden = true; }, 2800);
}

function popup(title, html) {
  $('dialogTitle').textContent = title;
  $('details').innerHTML = html;
  if (!$('popup').open) $('popup').showModal();
  $('details').scrollTop = 0;
}

function setMenu(open) {
  document.body.classList.toggle('open', open);
  document.querySelector('.curtain').hidden = !open;
  $('menu').setAttribute('aria-expanded', String(open));
}

const tabs = Array.from(document.querySelectorAll('#tabs a'));
let index = 0;
let lab;
let page = 'lab';
let record;
let records = readProgress();
let animation = 0;
let simulationTime = 0;
let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let previousTime = null;
let currentOutput;
let groupsOpen = tracks.map(() => true);

const tasksPerLesson = 4;
const taskTotal = experiments.length * tasksPerLesson;

function counts(entry) {
  return Number(!!entry.validLab) + Number(!!entry.validCode) + Number(entry.reasoned) + Number(entry.reviewed);
}

function displayProgress() {
  let n = 0;
  let done = 0;
  for (const item of experiments) {
    const value = counts(records[item.id]);
    done += value;
    if (value === tasksPerLesson) n++;
  }
  $('count').textContent = n + ' / ' + experiments.length + ' 课';
  $('meter').innerHTML = experiments.map(item => `<i><b style="width:${counts(records[item.id]) / tasksPerLesson * 100}%"></b></i>`).join('');
  $('meter').title = '共完成 ' + done + ' / ' + taskTotal + ' 项训练';
  $('taskStatus').textContent = '本课任务 ' + counts(record) + ' / ' + tasksPerLesson;
  for (const tab of tabs) {
    const key = tab.dataset.key;
    const marks = { lab: record.validLab, theory: record.reasoned, code: record.validCode, review: record.reviewed };
    tab.classList.toggle('complete', Boolean(marks[key]));
  }
  for (const link of document.querySelectorAll('#topics a')) {
    const nDone = counts(records[link.dataset.id]);
    link.querySelector('em').innerHTML = nDone === tasksPerLesson ? icon('check', 14) : '';
    link.dataset.complete = nDone;
    link.title = '已完成 ' + nDone + ' / ' + tasksPerLesson + ' 项';
  }
}

function navigation() {
  const group = Math.floor(index / 3);
  groupsOpen[group] = true;
  $('topics').innerHTML = tracks.map((name, i) => {
    const links = experiments.slice(i * 3, i * 3 + 3).map((x, j) => {
      const active = x.id === lab.id ? ' aria-current="page"' : '';
      return `<a data-id="${x.id}" href="#${x.id}"${active}><span>${pad(i * 3 + j + 1)}</span>${x.label}<em></em></a>`;
    }).join('');
    return `<div class="group"><button aria-expanded="${groupsOpen[i]}" aria-controls="group${i}">${icon(trackIcons[i], 17)} ${name}<span class="grow"></span>${icon('down', 15)}</button>
      <div id="group${i}" ${groupsOpen[i] ? '' : 'hidden'}>${links}</div></div>`;
  }).join('');
  document.querySelectorAll('#topics button').forEach((groupButton, i) => {
    groupButton.onclick = () => {
      groupsOpen[i] = !groupsOpen[i];
      groupButton.setAttribute('aria-expanded', String(groupsOpen[i]));
      $('group' + i).hidden = !groupsOpen[i];
    };
  });
  const active = $('topics').querySelector('a[aria-current]');
  const frame = $('topics').getBoundingClientRect();
  const rect = active.getBoundingClientRect();
  if (rect.top < frame.top || rect.bottom > frame.bottom) {
    $('topics').scrollTop += rect.top - frame.top - frame.height / 3;
  }
  $('trail').innerHTML = `<b>实验 ${pad(index + 1)}</b><i></i>${tracks[group]}`;
  $('title').textContent = lab.title;
  $('intro').textContent = lab.brief;
  if (page === 'theory') $('intro').textContent = chapters[lab.id].lead;
  if (page === 'lab') {
    $('intro').insertAdjacentHTML('beforeend', '<a class="preRead" href="' + urlFor(lab,'theory') + '">' + icon('book',15) + '先读概念</a>');
  }
  $('prev').disabled = index === 0;
  $('next').querySelector('span').textContent = index === experiments.length - 1 ? '查看档案' : '下一课';
  document.title = lab.title + ' · Client Lab';
  for (const a of tabs) {
    const type = a.dataset.key;
    a.href = urlFor(lab, type);
    if (type === page) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  displayProgress();
}

function urlFor(item, section) {
  let url = '#' + item.id;
  if (section !== 'lab') url += '/' + section;
  return url;
}

function openPage() {
  cancelAnimationFrame(animation);
  if ($('popup').open) $('popup').close();
  setMenu(false);
  const [id, requested] = location.hash.slice(1).split('/');
  const found = experiments.findIndex(x => x.id === id);
  index = Math.max(0, found);
  lab = experiments[index];
  record = records[lab.id];
  page = tabs.some(t => t.dataset.key === requested) ? requested : 'lab';
  navigation();
  const views = { lab: showExperiment, code: showCode, theory: showTheory, review: showReview, field: showField };
  views[page]();
  window.scrollTo(0, 0);
  const selected = document.querySelector('#tabs [aria-current]');
  $('tabs').scrollLeft = selected.offsetLeft - $('tabs').offsetLeft - 24;
}

function setRecord(key, value) {
  record[key] = value;
  saveProgress();
}

function certify(key, value) {
  const earlier = counts(record);
  setRecord(key, value);
  displayProgress();
  if (earlier < tasksPerLesson && counts(record) === tasksPerLesson) notify('第 ' + pad(index + 1) + ' 课的四项训练已完成');
}

function controlView(c) {
  const id = 'in-' + c.id;
  const head = `<span class="label" id="lab-${c.id}">${c.label}</span>`;
  if (c.choices) {
    return `<div class="setting segmented">${head}<div role="group" aria-labelledby="lab-${c.id}">${c.choices.map((name,i) =>
      `<button data-control="${c.id}" data-value="${i}">${name}</button>`).join('')}</div></div>`;
  }
  return `<div class="setting range"><div>${head}<output id="val-${c.id}" for="${id}"></output></div><input type="range" id="${id}" aria-labelledby="lab-${c.id}" min="${c.min}" max="${c.max}" step="${c.step}" value="${record.p[c.id]}"></div>`;
}

function valueName(control, value) {
  if (control.choices) return control.choices[value];
  if (control.step < 0.1) return fixed(value, 2) + ' ' + control.unit;
  return value + ' ' + control.unit;
}

function showExperiment() {
  let extras = '';
  if (lab.id === 'frame') extras = `<button class="textButton" id="trace">${icon('chart', 16)}分析自己的帧数据</button>`;
  if (lab.id === 'replay') extras = `<button class="textButton" id="both">${icon('code', 16)}双端回放练习</button>`;
  const pause = lab.id === 'frame' ? '<button class="pause" id="pause"></button>' : '';
  $('screen').innerHTML = `<div class="work">
    <section class="viewer">
      <div class="viewHeader"><h2><i></i>${lab.graph}</h2><span class="grow"></span><span>${lab.scale}</span>${pause}<button id="expand" aria-label="放大图表" title="放大图表">${icon('expand',16)}</button></div>
      <div id="diagram"></div>
      <div class="numbers" id="metrics"></div>
    </section>
    <section class="panel controls">
      <div class="panelHeader"><h2>实验参数</h2><button class="light" id="reset">${icon('cycle', 15)}重置</button></div>
      <p class="goal">${lab.goal}</p>
      <div class="inputs ${lab.id === 'tests' ? 'testInputs' : ''}">${lab.controls.map(controlView).join('')}</div>
      <div class="criteria">
        <div class="panelHeader"><h3>验收条件</h3><span class="small" id="checkCount"></span></div>
        <ul id="criteria"></ul>
      </div>
      <div class="actionBar"><button class="border" id="hint" aria-expanded="false">${icon('bulb', 16)}提示</button><button class="primary grow" id="testLab">验证方案 ${icon('forward', 17)}</button></div>
      <p id="hintText" hidden>${lab.hint}</p>
      <div id="labResult" role="status"></div>
    </section>
  </div>
  <div class="under"><div class="caption">${icon('scan', 17)}<span id="caption"></span></div>
    <div class="underButtons">${extras}<button class="textButton" id="diff">${icon('compare', 16)}对比初始</button></div>
  </div>
  ${readerIntro()}`;
  for (const c of lab.controls) {
    if (c.choices) continue;
    $('in-' + c.id).oninput = event => {
      record.p[c.id] = event.target.valueAsNumber;
      changed();
    };
  }
  for (const button of document.querySelectorAll('[data-control]')) {
    button.onclick = () => {
      record.p[button.dataset.control] = Number(button.dataset.value);
      changed();
    };
  }
  $('reset').onclick = () => {
    record.p = initial(lab);
    changed();
  };
  $('hint').onclick = () => {
    $('hintText').hidden = !$('hintText').hidden;
    $('hint').setAttribute('aria-expanded', String(!$('hintText').hidden));
  };
  $('diff').onclick = compareResults;
  $('expand').onclick = enlargeDiagram;
  if ($('both')) $('both').onclick = replayTool;
  $('testLab').onclick = checkLab;
  if ($('trace')) $('trace').onclick = traceTool;
  if ($('pause')) {
    $('pause').onclick = () => {
      paused = !paused;
      togglePlayback();
    };
  }
  if (lab.id === 'aim') {
    $('diagram').onclick = event => {
      const svg = $('diagram').querySelector('svg');
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
      const dx = point.x - 203;
      const dy = 169 - point.y;
      if (Math.hypot(dx, dy) > 150) return;
      record.p.heading = Math.round(360 + Math.atan2(dy, dx) * 180 / Math.PI) % 360;
      changed();
    };
  }
  renderLab();
}

function changed() {
  saveProgress();
  $('labResult').replaceChildren();
  renderLab();
}

function renderLab() {
  const p = record.p;
  currentOutput = lab.run(p);
  const { data, metrics, checks, caption } = currentOutput;
  for (const c of lab.controls) {
    const v = p[c.id];
    if (c.choices) continue;
    const control = $('in-' + c.id);
    control.value = v;
    control.style.setProperty('--fill', ((v - c.min) * 100 / (c.max - c.min)) + '%');
    $('val-' + c.id).textContent = valueName(c, v);
  }
  for (const b of document.querySelectorAll('[data-control]')) {
    b.setAttribute('aria-pressed', String(p[b.dataset.control] === Number(b.dataset.value)));
  }
  $('diagram').innerHTML = figures[lab.id](p, data);
  $('metrics').innerHTML = metrics.map(([name, value, unit]) => {
    const compact = String(value).length > 6 ? 'compact' : '';
    return `<div><span>${name}</span><strong class="${compact}">${value}</strong> <small>${unit}</small></div>`;
  }).join('');
  $('criteria').innerHTML = checks.map(([name, pass, detail]) =>
    `<li class="${pass ? 'ok' : 'pending'}">${icon(pass ? 'circ' : 'x', 16)}<span>${name}</span><b>${detail}</b></li>`).join('');
  $('checkCount').textContent = checks.filter(c => c[1]).length + ' / ' + checks.length;
  $('caption').textContent = caption;
  if (lab.id === 'frame') {
    simulationTime = 0;
    togglePlayback();
  }
}

function togglePlayback() {
  cancelAnimationFrame(animation);
  previousTime = null;
  const label = paused ? '播放' : '暂停';
  $('pause').innerHTML = icon(paused ? 'play' : 'pause', 14);
  $('pause').setAttribute('aria-label', label + '回放');
  $('pause').title = label + '回放';
  animateFlight(performance.now());
}

function animateFlight(now) {
  const frames = currentOutput.data.frames;
  if (previousTime !== null) simulationTime += Math.min(100, now - previousTime) / 2;
  previousTime = now;
  const duration = 120000 / currentOutput.data.stats.fps;
  simulationTime %= duration;
  let i = 0;
  let time = 0;
  while (i < frames.length - 1 && time + frames[i] <= simulationTime) {
    time += frames[i++];
  }
  const t = time / duration;
  $('ship').style.left = (12 + 42 * t) + '%';
  $('ship').style.top = (27 - 9 * Math.sin(t * 2 * Math.PI)) + '%';
  $('cursor').setAttribute('transform', 'translate(' + (51 + (i + 0.35) * 582 / 120) + ' 0)');
  $('telemetry').textContent = 'F' + String(i + 1).padStart(3,'0') + '   ' + fixed(frames[i], 2) + ' ms   ·   ½×';
  if (!paused) animation = requestAnimationFrame(animateFlight);
}

function compareResults() {
  const preset = initial(lab);
  const before = lab.run(preset);
  const after = currentOutput;
  let html = '<table><thead><tr><th>项目</th><th>初始</th><th>当前</th></tr></thead><tbody>';
  for (const c of lab.controls) {
    html += `<tr><th>${c.label}</th><td>${valueName(c,preset[c.id])}</td><td>${valueName(c,record.p[c.id])}</td></tr>`;
  }
  after.metrics.forEach(([label, v, u], i) => {
    html += `<tr><th>${label}</th><td>${before.metrics[i][1]} ${before.metrics[i][2]}</td><td>${v} ${u}</td></tr>`;
  });
  popup('初始与当前方案', html + '</tbody></table><p>只改变一项设置再做对比，更容易判断是哪一步带来了变化。所有数值来自本课模型。</p>');
}

function checkLab() {
  const failing = currentOutput.checks.filter(c => !c[1]);
  if (failing.length) {
    $('labResult').innerHTML = `<div class="notice warn">还有 ${failing.length} 项未满足。先检查「${failing[0][0]}」，现在是 ${failing[0][2]}。</div>`;
    return;
  }
  certify('validLab', Object.assign({}, record.p));
  if (record.reasoned) $('labResult').innerHTML = success('方案已保存', 'code', '去写代码');
  else $('labResult').innerHTML = success('方案已保存', 'theory', '检验理解');
}

function success(title, tab, label) {
  return `<div class="notice success">${icon('circ', 18)}${title}<span class="grow"></span><a href="${urlFor(lab, tab)}">${label} ${icon('forward', 14)}</a></div>`;
}

function refs(which) {
  return '<div class="refs">' + which.map(k => {
    const [label, href] = reading[k];
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${label} ${icon('arrow', 16)}</a>`;
  }).join('') + '</div>';
}

function noteCard(title, body, svg = 'book') {
  return `<section class="panel prose"><h2>${icon(svg)}${title}</h2>${body}</section>`;
}

function codeTable(problem, results) {
  const names = Object.keys(problem.vars);
  const rows = problem.cases.map((row, i) => {
    const result = results && results[i];
    const expected = row[names.length];
    let actual = '待运行';
    let cls = '';
    if (result) {
      actual = result.actual;
      if (typeof actual === 'number') actual = Number(actual.toFixed(7));
      cls = result.pass ? 'pass' : 'fail';
    }
    const args = row.slice(0, names.length).join(', ');
    return `<tr><td>(${args})</td><td>${Number.isFinite(expected) ? Number(expected.toFixed(7)) : expected}</td>
      <td class="${cls}">${safe(actual)} ${result ? icon(result.pass ? 'check' : 'x', 14) : ''}</td></tr>`;
  }).join('');
  return `<div class="scrollTable"><table class="samples"><thead><tr><th>输入（按参数顺序）</th><th>期望</th><th>实际</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function showCode() {
  const problem = problems[lab.id];
  const names = Object.keys(problem.vars);
  const vars = names.map(name => `<li><code>${name}</code><span>${problem.vars[name]}</span></li>`).join('');
  $('screen').innerHTML = `<div class="work">
    <div class="column">
      <section class="panel prose">
        <h2>${icon('code')}改对这一行</h2>
        <p>${problem.prompt}</p>
        <div class="codePanel">
          <div class="codeHead"><b>表达式练习</b><span class="grow"></span><button id="starter">${icon('cycle',15)}恢复起始式</button></div>
          <pre>${problem.name}(${names.join(', ')})</pre>
          <label for="expr">return</label>
          <textarea id="expr" spellcheck="false" autocorrect="off" autocapitalize="off" maxlength="400" rows="3" aria-label="返回值表达式"></textarea>
          <div class="runBar"><span>Ctrl / ⌘ + Enter</span><button id="runCode" class="primary">${icon('play',16)}运行测试</button></div>
        </div>
        <div id="codeResult" role="status"></div>
      </section>
      <section class="panel prose"><h2>${icon('inspect')}边界测试</h2><div id="results">${codeTable(problem)}</div></section>
    </div>
    <div class="column">
      ${noteCard('输入参数','<ul class="vars">' + vars + '</ul>','tune')}
      ${noteCard('可用语法',`<p>使用半角字符填写一个表达式。可以用括号和以下运算，除法保留小数。</p>
        <code class="operators">+ - * / % &lt; &lt;= &gt; &gt;= == != &amp;&amp; || !</code>
        <p><code>min(a,b)</code>、<code>max(a,b)</code>、<code>clamp(x,lo,hi)</code>、<code>ceil(x)</code>、<code>floor(x)</code>、<code>sqrt(x)</code> 和 <code>abs(x)</code>。</p>
        <p>这里用受限的表达式解释器，不能直接运行 TS 或 C++。数值误差允许 10⁻⁶，布尔值要完全一致。</p>`,'code')}
      <details class="panel tip"><summary>${icon('bulb', 17)}解题提示</summary><p>${problem.tip}</p></details>
      <details class="panel tip"><summary>${icon('book', 17)}查看参考思路</summary><p>先手算一组边界数据，再比较这条参考表达式。</p><pre>${safe(problem.solution)}</pre></details>
    </div>
  </div>`;
  $('expr').value = record.expr;
  $('expr').oninput = () => {
    setRecord('expr', $('expr').value);
    $('results').innerHTML = codeTable(problem);
    $('codeResult').replaceChildren();
  };
  $('expr').onkeydown = e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      runCode();
    }
  };
  $('starter').onclick = () => {
    $('expr').value = problem.start;
    $('expr').oninput();
    $('expr').focus();
  };
  $('runCode').onclick = runCode;
  if (record.validCode && record.validCode === record.expr) runCode();
}

function runCode() {
  const problem = problems[lab.id];
  const result = $('codeResult');
  let rows;
  try {
    rows = evaluateAnswers(problem, $('expr').value);
  } catch (err) {
    result.innerHTML = '<div class="notice warn">' + safe(err.message) + '</div>';
    $('results').innerHTML = codeTable(problem);
    return;
  }
  $('results').innerHTML = codeTable(problem, rows);
  const passed = rows.filter(r => r.pass).length;
  const count = passed + ' / ' + rows.length;
  if (passed === rows.length) {
    certify('validCode', $('expr').value);
    result.innerHTML = success(count + ' 通过', 'review', '评审 AI');
  } else {
    const failed = rows.findIndex(r => !r.pass) + 1;
    result.innerHTML = `<div class="notice warn">通过 ${count}。先用第 ${failed} 组输入手算一次，再对照下方的实际返回值。</div>`;
  }
}

function showReview() {
  const review = reviews[lab.id];
  const order = [0, 1, 2];
  if (index % 4 === 1 || index % 5 === 2) order.reverse();
  if (index % 7 > 3) order.push(order.shift());
  const choices = order.map((id, n) => `<button class="option" data-answer="${id}" aria-pressed="false"><b>${String.fromCharCode(65 + n)}</b><span>${review.options[id][0]}</span></button>`).join('');
  $('screen').innerHTML = `<div class="work">
    <section class="panel prose review">
      <div class="panelHeader"><h2>${icon('inspect')}哪一项最能推翻这条建议？</h2></div>
      <div class="claim"><b>待审建议 · 模拟案例</b><p>${review.claim}</p></div>
      <pre class="math">${safe(review.code)}</pre>
      <div class="options">${choices}</div><div id="verdict" role="status"></div>
    </section>
    <div class="column">
      ${noteCard('评审顺序', '<ol><li>找出建议依赖的前提。</li><li>构造真实可达的最小反例。</li><li>先写期望，再运行测试。</li><li>明确还有哪些风险没有消除。</li></ol>', 'inspect')}
      ${noteCard('对话练习', '<p>在不含项目隐私的练习中，把下面的要求交给 AI，然后由你独立判断。</p><blockquote>先不要改代码。列出这段建议成立的条件，给出一个失败输入和逐步推演，再提出一个能区分新旧行为的测试。</blockquote><p class="small">本站使用预写案例，不调用模型，也不需要密钥。</p>' + refs(['ai']), 'journal')}
    </div>
  </div>`;
  for (const option of document.querySelectorAll('.option')) {
    option.onclick = () => selectReview(Number(option.dataset.answer));
  }
  if (record.reviewed) selectReview(review.correct);
}

function selectReview(id) {
  const review = reviews[lab.id];
  const good = id === review.correct;
  for (const option of document.querySelectorAll('.option')) {
    const selected = Number(option.dataset.answer) === id;
    option.setAttribute('aria-pressed', selected);
    option.classList.toggle('right', selected && good);
  }
  let verdict = `<div class="notice ${good ? 'positive' : 'warn'}"><b>${good ? '反例成立' : '再试一个反例'}</b><p>${review.options[id][1]}</p></div>`;
  if (good) {
    if (!record.reviewed) certify('reviewed', true);
    verdict += `<h3>合并前还要什么证据？</h3><p>${review.proof}</p>` + success('评审通过', 'field', '去做实战');
  }
  $('verdict').innerHTML = verdict;
}

function showField() {
  const content = guides[lab.id];
  const stats = lab.run(record.validLab || record.p);
  let workshop = '';
  const debugging = {
    async: ['capture','回调到达前格子已经换绑，哪些变量应当保留旧值？'],
    pool: ['scope','取消和提前返回时，谁负责归还占用的名额？'],
    handle: ['ref','两个名字都显示 80 点生命，它们是同一个角色吗？'],
    cache: ['vector','已经预留了一段容量，为什么数组里还没有敌人？'],
    command: ['virtual','抵挡伤害的规则传给函数后，为什么忽略了护甲？'],
    aim: ['ptr','目标为空、目标倒地，治疗技能应当怎样处理？'],
    stream: ['move','资源交接完成后，怎样检查原对象确实转移了？'],
    tests: ['ratio','满血和空血都正确，什么输入能暴露舍入误差？'],
    jobs: ['wave','同一帧内新增的成员，是否可以参加当前结算？']
  };
  const lesson = debugging[lab.id];
  if (lesson) {
    const link = '<a class="textButton" href="cpp/index.html#' + lesson[0] + '">进入配套 C++ 实验 ' + icon('forward',15) + '</a>';
    workshop = noteCard('配套实操 · C++17 单步调试', '<p>' + lesson[1] + '</p>' + link, 'code');
  }
  if (lab.id === 'frame') workshop = noteCard('实操 · 采集自己的 A/B 帧数据', '<p>下载组件，在个人 Cocos 工程中跑相同路线。对比两组间隔，找出最值得追查的慢帧。也可以先用内置样本验证两组平均 60 FPS 的差异。</p><button class="primary" id="trace">采集与对比数据</button>', 'chart');
  if (lab.id === 'replay') workshop = noteCard('实操 · 修复两端的第一处分歧', '<p>下载 TypeScript 参考端与故意留有两处错误的 C++17 程序。逐次修复后，把两端输出粘贴进比较器。</p><button class="primary" id="both">开始双端回放练习</button>', 'code');
  if (lab.id === 'replay') {
    workshop += noteCard('综合实战 · 战斗回放对照', '<p>同一局里，人数和总血量都对，战位上的单位却换了身份。切换三种验收标准，追到第一次改变结算结果的事件。</p><a class="primary" href="arena/index.html">逐步看双端战斗</a>', 'launch');
  }
  let next = '<button class="primary" id="toArchive">整理学习档案</button>';
  if (index < experiments.length - 1) next = `<a href="#${experiments[index + 1].id}" class="primary">下一课 ${icon('forward', 17)}</a>`;
  $('screen').innerHTML = `<div class="work">
    <div class="column">
      ${workshop}
      ${noteCard('从 Cocos 和 TypeScript 开始', '<p>' + content.cocos + '</p>', 'box')}
      ${noteCard('迁移到 C++ 与 Unreal', '<p>' + content.cpp + '</p>' + refs(content.refs), 'launch')}
      ${noteCard('交付要求', '<p>' + content.evidence + '</p><button class="textButton" id="week">打开 12 周作品计划 ' + icon('forward', 15) + '</button>', 'flag')}
    </div>
    <div class="column">
      <section class="panel prose">
        <h2>${icon('note')}实验记录</h2>
        <p>${record.validLab ? '最近通过的方案' : '当前实验'} · ${stats.metrics.map(m => m.join(' ')).join('，')}。</p>
        <label class="notesLabel" for="notes">我的判断和证据</label>
        <textarea id="notes" rows="11" maxlength="6000" placeholder="我原来猜测…&#10;我改变了…&#10;预期与实际相差…&#10;真机结果和剩余风险…&#10;演示或提交链接…"></textarea>
        <p class="small">记录只存本机。请勿填入密钥、公司代码或玩家信息。浏览器内训练完成与真实项目验收分别记录。</p>
        <div class="actionBar"><button class="border" id="noteExport">${icon('download', 15)}导出本课</button>${next}</div>
      </section>
    </div>
  </div>`;
  $('notes').value = record.notes;
  $('notes').oninput = () => setRecord('notes', $('notes').value);
  $('week').onclick = showRoadmap;
  if ($('trace')) $('trace').onclick = traceTool;
  if ($('both')) $('both').onclick = replayTool;
  $('noteExport').onclick = () => exportMarkdown([lab]);
  if ($('toArchive')) $('toArchive').onclick = showArchive;
}

function init() {
  for (const elem of document.querySelectorAll('[data-icon]')) elem.insertAdjacentHTML('afterbegin', icon(elem.dataset.icon));
  $('menu').onclick = () => setMenu(!document.body.classList.contains('open'));
  $('skip').onclick = event => {
    event.preventDefault();
    $('content').focus();
  };
  $('topics').addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.querySelector('.curtain').onclick = () => setMenu(false);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') setMenu(false);
  });
  $('prev').onclick = () => {
    if (index > 0) location.hash = experiments[index - 1].id;
  };
  $('next').onclick = () => {
    if (index < experiments.length - 1) location.hash = experiments[index + 1].id;
    else showArchive();
  };
  $('roadmap').onclick = showRoadmap;
  $('archive').onclick = showArchive;
  $('guide').onclick = showGuide;
  $('popup').onclick = e => {
    if (e.target === $('popup') || e.target.closest('a[href^="#"]')) $('popup').close();
  };
  $('close').onclick = () => $('popup').close();
  window.addEventListener('hashchange', openPage);
  openPage();
}

init();
