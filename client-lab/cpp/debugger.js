'use strict';

let log = [];
let stepAt = 0;
let currentListing;
let breakpoints = new Set();

function stopReplay() {
  clearInterval(timer);
  timer = 0;
  if ($('play')) {
    $('play').innerHTML = icon('play',15) + '继续';
    $('play').title = '运行到断点或末尾';
    if (log.length && stepAt===log.length-1) $('play').innerHTML = icon('cycle',15)+'重播';
  }
}

function debugKeys(e) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  const editing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  if (editing) return;
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
    e.preventDefault();
    walk(e.key==='ArrowLeft' ? -1 : 1);
  }
  if (e.key===' ' && !e.target.closest('button,a,summary')) {
    e.preventDefault();
    toggleRun();
  }
}

function walk(delta) {
  stopReplay();
  seek(stepAt+delta);
}

function seek(toIndex) {
  stepAt = Math.max(0,Math.min(log.length-1,toIndex));
  const record = log[stepAt];
  const old = log[stepAt-1];
  const [title,reason] = unit.events[record.step];
  const line = currentListing.probes[record.step];
  $('stateHeader').textContent = '第 ' + (stepAt+1) + ' / ' + log.length + ' 步';
  $('eventTitle').textContent = title;
  $('explain').textContent = reason;
  $('lineAt').textContent = 'L' + line;
  $('backStep').disabled = stepAt===0;
  $('frontStep').disabled = stepAt===log.length-1;
  $('scrub').value = stepAt;
  $('scrub').style.setProperty('--fill',100*stepAt/Math.max(1,log.length-1)+'%');
  for (const row of document.querySelectorAll('.line')) {
    row.classList.toggle('current', Number(row.dataset.line)===line);
  }
  for (const row of document.querySelectorAll('[data-index]')) {
    const active = Number(row.dataset.index)===stepAt;
    row.classList.toggle('selectedRow',active);
    if (active) row.setAttribute('aria-current','step');
    else row.removeAttribute('aria-current');
  }
  $('stateGrid').innerHTML = record.values.map((n,i)=>{
    const before = old ? watched(old, i) : '—';
    const value = watched(record,i);
    const changed = old && before!==value;
    let change = '初始';
    if (old) change = changed ? before + ' → ' + value : '不变';
    return `<div class="watch ${changed?'changed':''}"><span>${unit.fields[i]}</span><b>${value}</b><small>${change}</small></div>`;
  }).join('');
  const listingBox = $('listing');
  const active = listingBox.querySelector('.current');
  const y = active.offsetTop;
  if (y<listingBox.scrollTop+18 || y+active.offsetHeight>listingBox.scrollTop+listingBox.clientHeight-16 || stepAt===0) {
    listingBox.scrollTop = Math.max(0, y-listingBox.clientHeight*0.35);
  }
  if (!timer) stopReplay();
}

function watched(row,i) {
  if (unit.id==='ref' && row.step===0 && i===1) return '—';
  return valueFor(i,row.values[i]);
}

function toggleRun() {
  if (timer) {
    stopReplay();
    return;
  }
  if (stepAt===log.length-1) seek(0);
  $('play').innerHTML = icon('pause',15)+'暂停';
  $('play').title = '暂停回放';
  timer = setInterval(()=>{
    seek(stepAt+1);
    const hit = breakpoints.has(log[stepAt].step);
    if (hit || stepAt===log.length-1) {
      stopReplay();
      if (hit) announce('已停在第 ' + currentListing.probes[log[stepAt].step] + ' 行');
    }
  },730);
}

function listingView() {
  return currentListing.lines.map((line,i)=>{
    const event = currentListing.probes.indexOf(i+1);
    let marker = '<span class="emptyGutter">' + (i+1) + '</span>';
    if (event>=0) {
      marker = `<button class="gutter" aria-pressed="false" data-break="${event}" title="切换断点" aria-label="在第 ${i+1} 行切换断点"><i></i>${i+1}</button>`;
    }
    return `<div class="line" data-line="${i+1}">${marker}<code>${paint(line)}</code></div>`;
  }).join('');
}

function inputPanel() {
  return unit.inputs.map(([label,min,max,start,choices],i)=>{
    if (choices) {
      const options = choices.map((s,k)=>`<option value="${k}" ${entry.inputs[i]===k?'selected':''}>${s}</option>`).join('');
      return `<label class="debugInput"><span>${label}</span><select id="param${i}">${options}</select></label>`;
    }
    return `<div class="setting range"><div><label class="label" for="param${i}">${label}</label><output id="read${i}" for="param${i}"></output></div>
      <input type="range" id="param${i}" min="${min}" max="${max}" step="1" value="${entry.inputs[i]}"></div>`;
  }).join('');
}

function paintInputs() {
  for (let i=0;i<2;i++) {
    const field = $('param'+i);
    field.value = entry.inputs[i];
    if (field.type!=='range') continue;
    $('read'+i).textContent = field.value;
    field.style.setProperty('--fill',100*(Number(field.value)-Number(field.min))/(Number(field.max)-Number(field.min))+'%');
  }
}

function refreshRun() {
  stopReplay();
  paintInputs();
  if (!execute) return;
  log = execute(currentIndex,entry.version,entry.inputs[0],entry.inputs[1]);
  $('scrub').max = log.length-1;
  $('history').innerHTML = log.map((row,i)=>{
    const line = currentListing.probes[row.step];
    const fields = row.values.map((n,j)=>{
      const label = watched(row,j);
      const changed = i>0 && label!==watched(log[i-1],j);
      return `<td class="${changed?'different':''}">${label}</td>`;
    }).join('');
    return `<tr data-index="${i}"><td><button aria-label="跳到第 ${i+1} 步">${number(i+1)} <i>L${line}</i></button></td><td>${unit.events[row.step][0]}</td>${fields}</tr>`;
  }).join('');
  for (const row of document.querySelectorAll('[data-index]')) {
    row.onclick = () => {
      stopReplay();
      seek(Number(row.dataset.index));
    };
  }
  seek(0);
}

function saveCsv() {
  const data = execute(currentIndex,entry.version,entry.inputs[0],entry.inputs[1]);
  const numbered = listing(unit,entry.version).probes;
  const lines = [['步骤','观测点','显示行','事件'].concat(unit.fields).join(',')];
  data.forEach((row,i)=>{
    lines.push([i+1,row.step,numbered[row.step],unit.events[row.step][0]].concat(row.values).join(','));
  });
  download(unit.file+'-'+String.fromCharCode(65+entry.version)+'.csv','\uFEFF'+lines.join('\n')+'\n','text/csv');
}

function showDebug() {
  stopReplay();
  breakpoints = new Set();
  currentListing = listing(unit,entry.version);
  $('screen').innerHTML = variants() + `<div class="work debugBoard">
    <section class="editor">
      <div class="editorTitle">${icon('code',17)} <b>${unit.file}.cpp</b><span class="grow"></span>
        <span class="live">C++17</span><button id="source" title="下载当前实现" aria-label="下载当前实现">${icon('download',18)}</button>
      </div>
      <div id="listing" tabindex="0" aria-label="代码，行号带圆点的行可以设置断点">${listingView()}</div>
      <div class="editorFoot"><span id="breakCount">点行号旁的圆点设断点</span><span class="grow"></span><button id="detailsBtn">${icon('help',14)}调试说明</button></div>
      <div class="transport">
        <button id="restart" class="square" title="回到第一步" aria-label="回到第一步">${icon('cycle',17)}</button>
        <button id="backStep">${icon('back',15)}上一步</button>
        <button id="frontStep">下一步 ${icon('forward',15)}</button>
        <button id="play" class="primary">${icon('play',16)}继续</button>
      </div>
      <input type="range" min="0" id="scrub" step="1" value="0" aria-label="回看指定的执行步骤">
    </section>
    <div class="column">
      <section class="panel settingsBox">
        <div class="panelHeader"><h2>${icon('tune',17)}运行输入</h2><button id="restore" class="light">${icon('cycle',14)}恢复</button></div>
        <div class="inputs">${inputPanel()}</div>
      </section>
      <section class="panel watchBox" aria-live="polite">
        <div class="panelHeader"><h2>变量观察</h2><span class="small" id="stateHeader"></span></div>
        <div id="stateGrid"></div>
        <h3><span id="lineAt"></span><span id="eventTitle"></span></h3>
        <p id="explain"></p>
        <div class="actionBar"><button class="textButton" id="clue">${icon('bulb',15)}排查提示</button>${to('verify','去跑测试')}</div>
        <p id="hintText" hidden>${escapeText(textData.tip)}</p>
      </section>
    </div>
  </div>
  <section class="panel prose logBox">
    <div class="panelHeader"><h2>${icon('journal')}本次执行记录</h2><button id="csv" class="textButton">${icon('download',16)}导出 CSV</button></div>
    <p class="small">浏览器执行随课附带的 C++17 WebAssembly 程序。每行记录一次真实观测，点击可跳到对应步骤。横线表示尚无该值。</p>
    <div class="scrollTable"><table><thead><tr><th>步骤</th><th>事件</th>${unit.fields.map(s=>'<th>'+s+'</th>').join('')}</tr></thead><tbody id="history"></tbody></table></div>
  </section>`;
  bindVersions();
  $('detailsBtn').onclick = showHelp;
  $('source').onclick = () => saveCpp(entry.version);
  $('clue').onclick = () => { $('hintText').hidden = !$('hintText').hidden; };
  for (const button of document.querySelectorAll('[data-break]')) {
    button.onclick = () => {
      const k = Number(button.dataset.break);
      if (breakpoints.has(k)) breakpoints.delete(k);
      else breakpoints.add(k);
      button.setAttribute('aria-pressed',String(breakpoints.has(k)));
      $('breakCount').textContent = breakpoints.size ? '已设置 ' + breakpoints.size + ' 个断点' : '点行号旁的圆点设断点';
    };
  }
  for (let i=0;i<2;i++) {
    $('param'+i).oninput = e => {
      entry.inputs[i] = Number(e.target.value);
      save();
      refreshRun();
    };
  }
  $('restore').onclick = () => {
    entry.inputs = unit.inputs.map(input=>input[3]);
    save();
    refreshRun();
  };
  if (execute) {
    $('play').onclick = toggleRun;
    $('restart').onclick = () => { stopReplay(); seek(0); };
    $('frontStep').onclick = () => walk(1);
    $('backStep').onclick = () => walk(-1);
    $('scrub').oninput = e => { stopReplay(); seek(Number(e.target.value)); };
    $('csv').onclick = saveCsv;
  } else {
    for (const el of document.querySelectorAll('.transport button,#scrub,.gutter,#csv')) el.disabled=true;
    $('explain').textContent='打开工程实战标签下载独立源码。';
  }
  refreshRun();
}

init();
