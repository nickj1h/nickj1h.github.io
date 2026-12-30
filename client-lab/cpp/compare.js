'use strict';

function inputBox(input,i) {
  const [label,min,max,initial,names] = input;
  let field;
  if (names) {
    const options = names.map((name,k)=>`<option value="${k}">${name}</option>`).join('');
    field = `<select id="pairInput${i}">${options}</select>`;
  } else {
    field = `<input id="pairInput${i}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${initial}" step="1" required>`;
  }
  return `<label>${label} ${names?'':'('+min+'–'+max+')'}${field}</label>`;
}

function comparePanel() {
  const otherVersions = unit.options.map((item,i)=>{
    if (i===entry.version) return '';
    return `<option value="${i}">${String.fromCharCode(65+i)} · ${escapeText(item)}</option>`;
  }).join('');
  const available = unit.inputs.reduce((n,input)=>n*(input[2]-input[1]+1),1);
  return `<section class="panel prose pairCheck">
    <div class="miniLabel">${icon('compare',16)}设计一个能分辨方案的测试</div>
    <h2>它们会从哪组输入开始分歧？</h2>
    <p>假设两份代码都能编译。选一组输入，尽量让一个通过、另一个失败。如果两个结果相同，怎样知道它们是否正确？</p>
    <div class="pairFields">
      <div><span>当前实现</span><b>${String.fromCharCode(65+entry.version)} · ${escapeText(unit.options[entry.version])}</b></div>
      <label>对照实现<select id="rival">${otherVersions}</select></label>
      ${unit.inputs.map(inputBox).join('')}
    </div>
    <div class="tools"><button class="primary" id="checkPair">检验我的输入</button>
      <button class="border" id="scan">遍历 ${available.toLocaleString('zh-CN')} 组</button></div>
    <div id="pairResult" role="status"></div><div id="summary" role="status"></div>
    <details class="example"><summary>怎样独立推算期望？</summary>
      <p>${rules[unit.id].reason}</p><p>${rules[unit.id].think}</p>
    </details>
    <p class="small">期望由独立的 JavaScript 规则计算，实际值分别取两份 C++ 程序的最后一次观测。遍历只覆盖本课允许的整数输入和判分字段。这项加练不影响进度。</p>
  </section>`;
}

function showPair(result,other) {
  const {x,y,expected,left,right,passes,changed} = result;
  const [goodA,goodB] = passes;
  let title;
  if (goodA!==goodB) title='这组输入能区分正确与错误的结果';
  else if (goodA) title='这组输入两者都通过了，还要换个条件';
  else if (changed) title='两边给出了不同的错误结果';
  else title='两者给出了相同的错误结果';
  const labels = [String.fromCharCode(65+entry.version),String.fromCharCode(65+other)];
  const lines = unit.fields.map((name,i)=>{
    const target = expected[i];
    function cell(n) {
      const bad = target!==null && target!==n;
      return `<td class="${bad?'fail':''}">${valueFor(i,n)}${bad?' ×':''}</td>`;
    }
    return `<tr><td>${name}</td><td>${valueFor(i,target)}</td>${cell(left[i])}${cell(right[i])}</tr>`;
  });
  const headings = labels.map((name,i)=>`<th>${name} · ${passes[i]?'通过':'失败'}</th>`);
  $('pairResult').innerHTML=`<div class="notice ${goodA!==goodB?'positive':'warn'}"><b>${title}</b><p>${reportInputs(unit,[x,y])}</p></div>
    <div class="scrollTable"><table><thead><tr><th>字段</th><th>题意</th>${headings.join('')}</tr></thead><tbody>${lines.join('')}</tbody></table></div>
    <div class="tools"><button class="textButton" id="seeLeft">调试方案 ${labels[0]} ${icon('forward',15)}</button>
      <button class="textButton" id="seeRight">调试方案 ${labels[1]} ${icon('forward',15)}</button></div>`;
  function jump(version) {
    entry.version=version;
    entry.inputs=[x,y];
    save();
    location.hash=destination('debug');
  }
  $('seeLeft').onclick=()=>jump(entry.version);
  $('seeRight').onclick=()=>jump(other);
}

function searchPairs() {
  const a=entry.version;
  const b=Number($('rival').value);
  const stats=scanPairs(unit,currentIndex,a,b,execute);
  const columns=['均通过','仅 '+String.fromCharCode(65+a)+' 通过','仅 '+String.fromCharCode(65+b)+' 通过','均失败'];
  const amounts=[stats.both,stats.onlyA,stats.onlyB,stats.neither];
  const cells=columns.map((name,i)=>`<div><span>${name}</span><b>${amounts[i].toLocaleString('zh-CN')}</b></div>`);
  let description=`在 ${stats.total} 组输入里，${stats.different} 组的判分字段出现了不同的结果。`;
  if (!stats.witness) description+='没有一组能让两者一对一错。请对照题意或换一份实现。';
  const sample = stats.witness || stats.wrong;
  let action='';
  if (sample) {
    const prompt = stats.witness ? '载入第一组一对一错的输入' : '载入第一组都答错的输入';
    action=`<button id="oneCase" class="textButton">${prompt} ${icon('forward',15)}</button>`;
  }
  $('summary').innerHTML=`<div class="scanCounts">${cells.join('')}</div>
    <p>${description}</p>${action}`;
  if (sample) $('oneCase').onclick=()=>{
    $('pairInput0').value=sample.x;
    $('pairInput1').value=sample.y;
    showPair(sample,b);
    $('pairResult').scrollIntoView({block:'nearest'});
  };
}

function setupPairs() {
  const fields=[$('pairInput0'),$('pairInput1')];
  for (const [i,element] of fields.entries()) {
    element.value=entry.inputs[i];
    element.oninput=()=>{ $('pairResult').innerHTML=''; };
  }
  $('rival').onchange=()=>{
    $('pairResult').innerHTML='';
    $('summary').innerHTML='';
  };
  $('checkPair').disabled=!execute;
  $('scan').disabled=!execute;
  $('checkPair').onclick=()=>{
    for (const field of fields) {
      if (!field.reportValidity()) return;
    }
    const [x,y]=fields.map(f=>Number(f.value));
    const b=Number($('rival').value);
    const result=comparePair(unit,currentIndex,entry.version,b,x,y,execute);
    showPair(result,b);
  };
  $('scan').onclick=searchPairs;
}

function roundingPanel() {
  return `<section class="panel prose rounding">
    <div class="miniLabel">${icon('bulb',16)}一次真实的课件排错</div>
    <h2>29 点生命，为什么少画了 1 像素？</h2>
    <p>这节课最初先把生命转成浮点比例，再乘宽度、加 0.5、向下取整。37 点生命的验收通过了。换成 29 点和 50 像素宽，数学结果 14.5 应当进到 15。下面在浏览器中按刚才的顺序重新计算，保留 17 位有效数字。</p>
    <div class="tools"><button id="scanFloats" class="border">搜索所有舍入反例</button><label id="whichFloat" hidden>反例 <select id="floatCase"></select></label></div>
    <pre class="math" id="precision"></pre>
    <p id="floatSummary" role="status"></p>
    <details class="example"><summary>为什么不直接加一个很小的数？</summary>
    <p>在本题范围内，生命乘宽度是一个很小的整数，精确计算很便宜。随意加一个正数会把靠近阈值、原本应该舍去的数也推过去。新的实现用千分数，恰好能覆盖这里的所有比例。对任意上限可优先考虑直接用整数分子和分母，并检查取值范围。</p>
    <p>上面的复现使用 JavaScript 的双精度数。先在这里找到输入，再带到本课的 C++ 调试器，观察处理相同输入时第 3 和第 4 步做了什么。</p></details>
    <button class="textButton" id="floatTry">用这组输入调试当前 C++ 实现 ${icon('forward',15)}</button>
  </section>`;
}

function setupRounding() {
  function show(sample) {
    const {hp,width,direct,actual,target}=sample;
    $('precision').textContent=[
      hp+' ÷ 100 ≈ '+(hp/100).toPrecision(17),
      '浮点比例 × '+width+' ≈ '+direct.toPrecision(17),
      '加 0.5 再向下取整 → '+actual,
      '整数计算 ('+hp+' × '+width+' + 50) ÷ 100 取整 → '+target
    ].join('\n');
    $('floatTry').onclick=()=>{
      entry.inputs=[hp,width];
      save();
      location.hash=destination('debug');
    };
  }
  show(rounding(29,50));
  $('scanFloats').onclick=()=>{
    const misses=findRoundingCases(unit);
    const total=unit.inputs.reduce((n,v)=>n*(v[2]-v[1]+1),1);
    $('floatSummary').textContent=`遍历 ${total} 组输入后，找到了 ${misses.length} 组舍入偏差。选择另一组，检查精确值和浮点近似值各自落在阈值的哪一侧。`;
    if (!misses.length) return;
    $('whichFloat').hidden=false;
    $('floatCase').innerHTML=misses.map((x,i)=>`<option value="${i}">${x.hp} 点 · ${x.width} 像素</option>`).join('');
    $('floatCase').onchange=e=>show(misses[Number(e.target.value)]);
    show(misses[0]);
  };
}
