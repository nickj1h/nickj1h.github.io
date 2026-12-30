'use strict';

const $ = name => document.getElementById(name);
const paths = {
  "menu": "M3 6h18M3 12h18M3 18h18",
  "journal": "M6 3h14v18H6zM3 7h5M3 12h5M3 17h5M11 7h6m-6 4h4",
  "save": "M5 3h12l4 4v14H3V3h2Zm3 0v7h8V3m-9 18v-7h10v7",
  "help": "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-13-3a3 3 0 1 1 4.5 2.6C12.4 12.2 12 13 12 14m0 3v.1",
  "forward": "M5 12h14m-6-6 6 6-6 6",
  "back": "M19 12H5m6-6-6 6 6 6",
  "arrow": "M8 16l8-8m-8 0h8v8",
  "down": "M6 9l6 6 6-6",
  "x": "M6 6l12 12M6 18 18 6",
  "book": "M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5Q16 3 12 6v15",
  "code": "M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  "inspect": "M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 6 5 5M7 10l2.5 2.5L14 8",
  "launch": "M6 14c1-6 7-11 15-11 0 8-5 14-11 15l-4-4ZM11 7H6L3 11l4 1m10 1v5l-4 3-1-4M6 18l-3 3m13-12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z",
  "check": "m4 12 5 5L20 6",
  "circ": "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12l3 3 6-6",
  "cycle": "M3 12a9 9 0 1 0 2-6l-2 3m0-6v6h6",
  "compare": "M3 5h7v14H3zM14 5h7v14h-7zM13 3v18",
  "pause": "M7 5v14m10-14v14",
  "play": "M6 4v16l13-8z",
  "box": "m3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5m-9 5v10M7 5l9 5",
  "chip": "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
  "net": "M9 3h6v5H9zM2 16h7v5H2zm13 0h7v5h-7zM12 8v4m-7 4v-4h14v4",
  "flag": "M5 22V4c5-4 9 4 15 0v10c-6 4-10-4-15 0",
  "bulb": "M9 17h6m-6 4h6M8 14c-5-5-2-12 4-12s9 7 4 12l-1 3H9z",
  "download": "M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5",
  "note": "M4 3h12l4 4v14H4zM8 10h8m-8 4h8m-8 4h5",
  "pin": "M12 22V4M5 7l7-4 7 4v9l-7-4-7 4z",
  "tune": "M3 6h5m4 0h9M3 12h10m4 0h4M3 18h4m4 0h10M8 4h4v4H8zm5 6h4v4h-4zm-6 6h4v4H7z",
  "map": "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16",
  "terminal": "M3 4h18v16H3zM7 8l4 4-4 4m6 0h4",
  "runTo": "M4 5v14l11-7zM19 5v14",
  "stop": "M6 5h12v14H6z"
};
const groups = ['类型与对象身份','容器和资源寿命','调用边界与帧规则'];
const groupIcons = ['chip','box','net'];
const folded = [false,false,false];
const tabs = Array.from(document.querySelectorAll('#tabs a'));
const taskNames = ['预测','验证','评审'];

let execute;
let currentIndex = 0;
let unit;
let textData;
let page;
let entry;
let progress;
let timer = 0;
let noticeTimer;

function icon(name, size=18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

function number(n) {
  return String(n).padStart(2,'0');
}

function escapeText(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}

function paint(line) {
  const tokens = line.match(/\/\/.*|"(?:[^"\\]|\\.)*"|[a-zA-Z_][a-zA-Z_0-9]*|\d+\.?\d*|./gu) || [];
  let html = '';
  for (const token of tokens) {
    let type = '';
    if (token.startsWith('//')) type = 'cm';
    else if (/^(?:auto|bool|const|struct|class|void|int|double|float|public|private|override|virtual|final|return|if|for|else|explicit|delete|default|static_cast|function|let|number|new)$/.test(token)) type = 'kw';
    else if (/^(?:[0-9]|"|true$|false$|nullptr$|null$)/.test(token)) type = 'lit';
    else if (/^(?:[A-Z]|std$|vector$|unique_ptr$|size_t$)/.test(token)) type = 'ty';
    if (type) html += '<span class="' + type + '">' + escapeText(token) + '</span>';
    else html += escapeText(token);
  }
  return html;
}

function programBox(name, code, lang='cpp') {
  return `<section class="program ${lang}"><div><i></i>${name}</div><pre>${code.split('\n').map(paint).join('\n')}</pre></section>`;
}

function destination(section,id=unit.id) {
  if (section === 'learn') return '#' + id;
  return '#' + id + '/' + section;
}

function to(section,label,style='primary') {
  return `<a href="${destination(section)}" class="${style}">${label} ${icon('forward',16)}</a>`;
}

function setMenu(open) {
  document.body.classList.toggle('open',open);
  document.querySelector('.curtain').hidden = !open;
  $('menu').setAttribute('aria-expanded',String(open));
}

function announce(message) {
  clearTimeout(noticeTimer);
  $('announce').textContent = message;
  $('announce').hidden = false;
  noticeTimer = setTimeout(() => { $('announce').hidden = true; }, 2600);
}

function modal(title,body) {
  stopReplay();
  $('dialogTitle').textContent = title;
  $('details').innerHTML = body;
  if (!$('popup').open) $('popup').showModal();
  $('details').scrollTop = 0;
}

function marks(r) {
  return [r.predicted, r.accepted !== null, r.reviewed];
}

function count(r) {
  return marks(r).filter(Boolean).length;
}

function renderProgress() {
  const full = programs.filter(x => count(progress[x.id])===3).length;
  const done = programs.reduce((n,x)=>n+count(progress[x.id]),0);
  $('count').textContent = full + ' / 9 课';
  $('meter').innerHTML = programs.map(u=>`<i><b style="width:${100*count(progress[u.id])/3}%"></b></i>`).join('');
  $('meter').title = done + ' / 27 项训练';
  for (const a of $('topics').querySelectorAll('a')) {
    const n = count(progress[a.dataset.id]);
    a.dataset.complete = n;
    a.title = '已完成 ' + n + ' / 3 项';
    a.querySelector('em').innerHTML = n === 3 ? icon('check',15) : '';
  }
  $('taskStatus').textContent = '本课任务 ' + count(entry) + ' / 3';
  for (const t of tabs) {
    const status = {learn:entry.predicted, debug:entry.accepted!==null, verify:entry.reviewed, apply:entry.notes.trim().length>0};
    t.classList.toggle('complete',status[t.dataset.key]);
  }
}

function passTask(key,value) {
  const old = count(entry);
  entry[key] = value;
  save();
  renderProgress();
  if (old < 3 && count(entry) === 3) announce('第 ' + number(currentIndex+1) + ' 课的三项训练已完成');
}

function nav() {
  const track = Math.floor(currentIndex/3);
  folded[track] = false;
  $('topics').innerHTML = groups.map((g,i)=>{
    const links = programs.slice(i*3, i*3+3).map((p,j)=>{
      const active = p.id === unit.id ? 'aria-current="page"' : '';
      return `<a data-id="${p.id}" href="#${p.id}" ${active}><span>${number(i*3+j+1)}</span>${p.title}<em></em></a>`;
    }).join('');
    return `<div class="group"><button aria-controls="list${i}" aria-expanded="${!folded[i]}">${icon(groupIcons[i],17)}${g}<span class="grow"></span>${icon('down',15)}</button>
      <div id="list${i}" ${folded[i]?'hidden':''}>${links}</div></div>`;
  }).join('');
  $('topics').querySelectorAll('button').forEach((button,i)=>{
    button.onclick = () => {
      folded[i] = !folded[i];
      button.setAttribute('aria-expanded',String(!folded[i]));
      $('list'+i).hidden = folded[i];
    };
  });
  const panel = $('topics').getBoundingClientRect();
  const target = $('topics').querySelector('[aria-current]').getBoundingClientRect();
  if (target.bottom>panel.bottom || target.top<panel.top) $('topics').scrollTop += target.top-panel.top-panel.height/3;
  $('title').textContent = textData.title;
  $('intro').textContent = textData.intro;
  $('trail').innerHTML = '<b>C++ ' + number(currentIndex+1) + '</b><i></i>' + groups[track];
  $('prev').disabled = currentIndex===0;
  $('next').querySelector('span').textContent = currentIndex===programs.length-1 ? '看档案' : '下一课';
  for (const a of tabs) {
    a.href = destination(a.dataset.key);
    if (a.dataset.key === page) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title = textData.title + ' · C++ 调试课';
  renderProgress();
}

function openPage() {
  stopReplay();
  setMenu(false);
  if ($('popup').open) $('popup').close();
  const [id,section] = location.hash.slice(1).split('/');
  currentIndex = Math.max(0, programs.findIndex(p=>p.id===id));
  unit = programs[currentIndex];
  textData = lessons[unit.id];
  page = tabs.some(t=>t.dataset.key===section) ? section : 'learn';
  entry = progress[unit.id];
  nav();
  const render = {learn:showLesson,debug:showDebug,verify:showVerify,apply:showPractice};
  render[page]();
  window.scrollTo(0,0);
}

function optionsCard(kind) {
  const content = textData[kind];
  const review = kind === 'audit';
  const title = review ? 'AI 评审 · 模拟建议' : '先预测一次';
  const choices = content[1].map(([label],i)=>`<button data-choice="${i}" class="option" aria-pressed="false">
    <b>${String.fromCharCode(65+i)}</b><span>${escapeText(label)}</span></button>`).join('');
  return `<section class="panel prose question"><h2>${icon(review?'inspect':'bulb')}${title}</h2>
    <p>${escapeText(content[0])}</p><div class="options">${choices}</div>
    <div id="verdict" role="status"></div></section>`;
}

function connectOptions(kind) {
  const data = textData[kind];
  const key = kind==='audit' ? 'reviewed' : 'predicted';
  function pick(choice) {
    const ok = choice===data[2];
    for (const button of document.querySelectorAll('[data-choice]')) {
      const selected = Number(button.dataset.choice)===choice;
      button.classList.toggle('right',selected && ok);
      button.setAttribute('aria-pressed',String(selected));
    }
    let footer = '';
    if (ok) {
      if (!entry[key]) passTask(key,true);
      if (kind==='predict') footer = to('debug','跟着执行一次','textButton');
      else if (entry.accepted===null) footer = '<p class="small">再为本课选一个能通过全部测试的实现。</p>';
      else footer = to('apply','进入工程实战','textButton');
    }
    $('verdict').innerHTML = `<div class="notice ${ok?'positive':'warn'}"><b>${ok?'判断正确':'再想一步'}</b><p>${escapeText(data[1][choice][1])}</p>${footer}</div>`;
  }
  for (const button of document.querySelectorAll('[data-choice]')) {
    button.onclick = () => pick(Number(button.dataset.choice));
  }
  if (entry[key]) pick(data[2]);
}

function references() {
  const items = textData.links.map(([name,href])=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${escapeText(name)} ${icon('arrow',15)}</a>`);
  return '<div class="refs">' + items.join('') + '</div>';
}

function arenaCard() {
  if (unit.id!=='wave') return '';
  const scene = entry.inputs[0]+'-'+entry.inputs[1]+'-'+entry.version+'-2';
  return `<section class="panel prose">
    <h2>${icon('launch')}综合实战 · 双端战斗回放</h2>
    <p>带着这次输入和当前策略，逐个追踪单位编号。尝试只看总生命，然后按每次受击和替补事件对照两端。</p>
    <a class="primary" href="../arena/index.html#${scene}">带入当前方案 ${icon('forward',16)}</a>
  </section>`;
}

function showLesson() {
  const terms = textData.terms.map(([term,definition])=>`<div><dt>${escapeText(term)}</dt><dd>${escapeText(definition)}</dd></div>`).join('');
  const walked = textData.walk.map(step=>'<li>'+escapeText(step)+'</li>').join('');
  $('screen').innerHTML = `<div class="work study">
    <div class="column">
      <section class="panel prose contrast">
        <h2>${icon('compare')}同一个问题，两种写法</h2>
        <p>${escapeText(textData.issue)}</p>
        <div class="languages">${programBox('TypeScript',textData.ts,'ts')}${programBox('C++17',textData.cpp)}</div>
        <div class="actionBar"><button class="textButton" id="readOn">${icon('down',16)}读懂这几行</button>${to('debug','开始单步调试')}</div>
      </section>
      <article class="panel prose article" id="lecture">
        <div class="miniLabel">${icon('book',16)}底层机制</div><h2>${escapeText(textData.heading)}</h2>
        <p>${escapeText(textData.explanation)}</p><dl class="glossary">${terms}</dl>
        <h3>拿一组输入走一遍</h3><ol class="procedure">${walked}</ol>
        <h3>回到游戏工程</h3><p>${escapeText(textData.why)}</p>
        <h3>延伸阅读</h3>${references()}
        <div class="actionBar">${to('debug','用断点验证推理')}</div>
      </article>
    </div>
    <div class="column questions">
      ${optionsCard('predict')}
      <section class="panel prose"><h2>${icon('flag')}本课要修到什么程度？</h2><p>${escapeText(textData.goal)}</p>
        <p class="small">${unit.options.length} 种实现 · ${unit.tests.length} 个测试 · 1 条编译诊断</p>
        <button id="how" class="textButton">第一次用调试器 ${icon('forward',15)}</button>
      </section>
      ${arenaCard()}
    </div>
  </div>`;
  $('how').onclick = showHelp;
  $('readOn').onclick = () => $('lecture').scrollIntoView({block:'start'});
  connectOptions('predict');
}

function variants() {
  const options = unit.options.map((name,i)=>`<button data-version="${i}" aria-pressed="${entry.version===i}"><b>${String.fromCharCode(65+i)}</b>${escapeText(name)}</button>`).join('');
  return `<section class="variantBox panel"><div><b>选择实现</b><span class="small">${unit.file}.cpp</span></div><div role="group" aria-label="选择代码版本">${options}</div></section>`;
}

function bindVersions() {
  for (const button of document.querySelectorAll('[data-version]')) {
    button.onclick = () => {
      const version = Number(button.dataset.version);
      if (version===entry.version) return;
      entry.version = version;
      save();
      if (page==='debug') showDebug();
      else showVerify();
      $('screen').querySelector('[data-version="'+version+'"]').focus({preventScroll:true});
    };
  }
}

function displayInput(pair) {
  return pair.map((n,i)=>{
    const input = unit.inputs[i];
    return input[4] ? input[4][n] : n;
  }).join('，');
}

function solve(data) {
  if (!execute) return [];
  return runSuite(unit,currentIndex,data,execute);
}

function valueFor(i,n) {
  if (n===null) return '任意';
  if (n===-1 && unit.id!=='ref') return '—';
  if (unit.id==='ref' && n===-1 && i===2) return '—';
  return String(n);
}

function rowText(values) {
  return values.map((n,i)=>valueFor(i,n)).join(' / ');
}

function fillTests(results) {
  const rows = unit.tests.map((test,i)=>{
    const r = results[i];
    let state = '待测';
    let style = '';
    let actual = '—';
    if (r) {
      actual = rowText(r.actual);
      style = r.pass ? 'pass' : 'fail';
      state = r.pass ? '通过' : '失败';
    }
    return `<tr><td>${displayInput(test.slice(0,2))}</td><td>${rowText(test.slice(2))}</td><td class="${style}">${actual}</td><td><button class="openCase ${style}" data-case="${i}" aria-label="载入第 ${i+1} 组并调试">${state} ${icon('arrow',14)}</button></td></tr>`;
  }).join('');
  $('testRows').innerHTML = rows;
  for (const button of document.querySelectorAll('[data-case]')) {
    button.onclick = () => {
      entry.inputs = unit.tests[Number(button.dataset.case)].slice(0,2);
      save();
      location.hash = destination('debug');
    };
  }
}

function runTests() {
  if (!execute) return;
  const results = solve(entry.version);
  fillTests(results);
  const n = results.filter(r=>r.pass).length;
  const countText = n + ' / ' + results.length + ' 通过';
  const error = results.findIndex(r=>!r.pass);
  if (error===-1) {
    passTask('accepted',entry.version);
    $('testStatus').innerHTML = `<div class="notice positive"><b>${icon('circ',17)} ${countText}</b><p>本课通过的方案已保存。还可以换一个输入，检验这些用例没有覆盖的情况。</p>${to('apply','下载源码与复盘','textButton')}</div>`;
  } else {
    const result = results[error];
    const detail = result.mismatches.map(i=>unit.fields[i]+' 应为 '+valueFor(i,result.expected[i])+'，实际为 '+valueFor(i,result.actual[i])).join('。');
    const retained = entry.accepted===null?'':'上次通过的方案仍然保留。';
    entry.counter = { version:entry.version, row:error };
    save();
    $('testStatus').innerHTML = `<div class="notice warn"><b>${countText}</b><p>第 ${error+1} 组中，${detail}。${retained}</p><button class="textButton" id="findBug">带着这组输入去调试 ${icon('forward',15)}</button></div>`;
    $('findBug').onclick = () => $('testRows').querySelector('[data-case="'+error+'"]').click();
  }
}

function showVerify() {
  const [broken,error,explain] = textData.diagnosis;
  $('screen').innerHTML = variants() + `<div class="work checks">
    <div class="column">
      <section class="panel prose testPanel">
        <h2>${icon('inspect')}用边界输入验收</h2>
        <p>${escapeText(textData.goal)}</p>
        <p class="small">输入依次为${unit.inputs.map(x=>x[0]).join('、')}。输出按${unit.fields.join('、')}的顺序排列。点每行右侧可载入这组输入。${unit.id==='vector'?'“任意”表示该格不参与判分，空容器无首尾编号。':''}</p>
        <div class="scrollTable"><table class="testTable"><thead><tr><th>输入</th><th>期望</th><th>实际</th><th>调试</th></tr></thead><tbody id="testRows"></tbody></table></div>
        <div class="actionBar">${to('debug','回到调试器','textButton')}<button id="runTests" class="primary">${icon('play',16)}运行 ${unit.tests.length} 组测试</button></div>
        <div id="testStatus" role="status"></div>
      </section>
      ${comparePanel()}
      ${unit.id==='ratio'?roundingPanel():''}
      <section class="panel prose compile">
        <div class="miniLabel">${icon('terminal',16)}另一类错误 · 读懂编译器</div>
        <h2>这段代码为什么编译不过？</h2>
        <p>下面是单独的最小案例。先找出有问题的表达式，再阅读 Clang 的实际报错。</p>
        ${programBox('C++17 · 编译不通过的样例',broken)}
        <pre class="errorLine">${escapeText(error)}</pre>
        <details class="example"><summary>揭晓原因和修改思路</summary><p>${escapeText(explain)}</p></details>
      </section>
    </div>
    <div class="column">
      ${optionsCard('audit')}
      <section class="panel prose"><h2>${icon('bulb')}验收说明</h2><p>期望值由课程预先给出，实际值取每次执行的最后一条观测。通过只覆盖这些输入，不能证明所有工程场景都正确。</p>
        <p class="small">AI 建议为预写案例，本课不会把代码或笔记发给模型。</p></section>
    </div>
  </div>`;
  bindVersions();
  connectOptions('audit');
  fillTests([]);
  setupPairs();
  if (unit.id==='ratio') setupRounding();
  $('runTests').disabled = !execute;
  $('runTests').onclick = runTests;
  if (entry.accepted===entry.version && execute) runTests();
}

function saveCpp(version) {
  download(unit.file+'-'+String.fromCharCode(65+version)+'.cpp',standalone(unit,version,entry.inputs),'text/plain');
}

function showPractice() {
  let passed = '还没有通过全部测试的方案。';
  if (entry.accepted!==null) passed = '已通过 · ' + unit.options[entry.accepted];
  const related = textData.related;
  $('screen').innerHTML = `<div class="work">
    <div class="column">
      <section class="panel prose">
        <h2>${icon('launch')}把规则移进练习工程</h2>
        <p>${escapeText(textData.transfer)}</p>
        <h3>交付证据</h3><p>${escapeText(textData.evidence)}</p>
        <a href="../index.html#${related[0]}" class="textButton wrapLink">${related[1]} ${icon('arrow',15)}</a>
      </section>
      ${arenaCard()}
      ${workshopCard()}
      <section class="panel prose">
        <h2>${icon('download')}带走可以运行的 C++17</h2>
        <p>当前方案 · ${escapeText(unit.options[entry.version])}。输入为 ${displayInput(entry.inputs)}。</p>
        <p class="small">${escapeText(passed)}</p>
        <div class="tools"><button class="primary" id="source">下载当前 .cpp</button>
          <button class="border" id="last" ${entry.accepted===null?'hidden':''}>下载通过版 .cpp</button>
          <button class="textButton" id="csv">导出当前观测 CSV</button></div>
        <h3>在本机编译</h3>
        <p>把当前文件保存到独立目录。如果没有 C++ 编译器，先在网页完成调试。已有开发环境时，在对应终端运行下面的命令。</p>
        <p class="small">Windows · MSVC 开发者命令行</p><pre class="math">cl /std:c++17 /EHsc /utf-8 ${unit.file}-${String.fromCharCode(65+entry.version)}.cpp /Fe:demo.exe\n.\\demo.exe</pre>
        <p class="small">macOS 或 Linux · Clang 或 GCC</p><pre class="math">c++ -std=c++17 -Wall -Wextra ${unit.file}-${String.fromCharCode(65+entry.version)}.cpp -o demo\n./demo</pre>
        <p class="small">程序每行打印观测点编号和四个变量。编号按源码里的标记命名，可重复或跳过。横线表示此时尚无该字段，打印值为 −1。容器容量等实现细节可能因平台不同。</p>
      </section>
    </div>
    <section class="panel prose">
      <h2>${icon('note')}我的调试复盘</h2>
      <p>记录第一次出现差异的位置、修复理由、验证证据和仍然可能失败的场景。</p>
      <label class="notesLabel" for="notes">个人笔记</label>
      <textarea id="notes" maxlength="6000" rows="12" placeholder="我原本预测…&#10;第一个与预期不同的状态…&#10;这个反例说明…&#10;换到实际项目仍需核实…"></textarea>
      <p class="small">仅保存在本机浏览器。请使用个人实验记录。下载的文件也包含这些笔记。</p>
      <div class="actionBar"><button id="report" class="border">${icon('download',15)}本课报告</button><button id="onward" class="primary">${currentIndex===8?'学习档案':'下一课'} ${icon('forward',16)}</button></div>
    </section>
  </div>`;
  $('notes').value = entry.notes;
  setupRepair();
  $('notes').oninput = () => {
    entry.notes = $('notes').value;
    save();
    renderProgress();
  };
  $('source').onclick = () => saveCpp(entry.version);
  $('last').onclick = () => saveCpp(entry.accepted);
  $('csv').disabled = !execute;
  $('csv').onclick = saveCsv;
  $('onward').onclick = advance;
  $('report').onclick = () => exportReport([unit]);
}

function advance() {
  if (currentIndex<programs.length-1) location.hash = programs[currentIndex+1].id;
  else showArchive();
}

function init() {
  for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));
  try {
    execute = makeRunner(wasmBytes);
  } catch {
    $('engineWarning').hidden = false;
    $('engineWarning').textContent = '当前浏览器无法启动 WebAssembly。原理、代码和笔记仍可使用，工程实战页可以下载程序在本地编译。';
  }
  progress = readProgress();
  $('menu').onclick = () => setMenu(!document.body.classList.contains('open'));
  $('topics').onclick = e => { if (e.target.closest('a')) setMenu(false); };
  document.querySelector('.curtain').onclick = () => setMenu(false);
  $('skip').onclick = e => { e.preventDefault(); $('content').focus(); };
  $('prev').onclick = () => { if (currentIndex>0) location.hash=programs[currentIndex-1].id; };
  $('next').onclick = advance;
  $('primer').onclick = showPrimer;
  $('archive').onclick = showArchive;
  $('guide').onclick = showHelp;
  $('close').onclick = () => $('popup').close();
  $('popup').onclick = e => {
    if (e.target===$('popup') || e.target.closest('a[href^="#"]')) $('popup').close();
  };
  window.addEventListener('hashchange',openPage);
  document.addEventListener('keydown', e => {
    if (e.key==='Escape') setMenu(false);
    if (page==='debug' && execute && !$('popup').open && !document.body.classList.contains('open')) debugKeys(e);
  });
  openPage();
}
