'use strict';

const $ = id=>document.getElementById(id);
let run;
let plan=0;
let count=3;
let inputs=[2,1,2];
let filter=2;
let result;
let current=0;
let timer=0;
let toast=0;
let summaryData;

function say(message) {
  $('announce').textContent=message;
  $('announce').hidden=false;
  clearTimeout(toast);
  toast=setTimeout(()=>{ $('announce').hidden=true; },2400);
}

function fragment() {
  return '#'+count+'-'+inputs.join('')+'-'+plan+'-'+filter;
}

function address() {
  return 'https://nickj1h.github.io/client-lab/arena/'+fragment();
}

function readHash() {
  const found=location.hash.match(/^#([1-6])-([1-3]{1,6})-([0-3])-([0-2])$/);
  if (!found) return;
  count=Number(found[1]);
  inputs=found[2].split('').map(Number);
  plan=Number(found[3]);
  filter=Number(found[4]);
}

function stop() {
  clearInterval(timer);
  timer=0;
  $('play').textContent='播放';
  if (result && current===result.timeline.length-1) $('play').textContent='重播';
}

function selectScene(scene,standard=2) {
  inputs=scene.sequence.slice();
  count=scene.count;
  plan=scene.plan;
  filter=standard;
  refresh();
}

function paintInput() {
  $('count').value=count;
  $('strategy').value=plan;
  $('criterion').value=filter;
  for (const [i,item] of scenes.entries()) {
    const active=item.plan===plan && item.count===count && item.sequence.join('')===inputs.join('');
    $('scene'+i).setAttribute('aria-pressed',String(active));
  }
  const numbers=inputs.map((d,i)=>`<button title="第 ${i+1} 帧，点击切换伤害" aria-label="第 ${i+1} 帧伤害 ${d}，点击切换" data-input="${i}">${d}</button>`);
  $('inputs').innerHTML=numbers.join('')+`<button id="less" aria-label="删除最后一帧" ${inputs.length===1?'disabled':''}>−</button>
    <button id="more" aria-label="增加一帧" ${inputs.length===6?'disabled':''}>+</button>`;
  $('less').onclick=()=>{
    inputs.pop();
    refresh();
    if (inputs.length===1) $('more').focus({preventScroll:true});
    else $('less').focus({preventScroll:true});
  };
  $('more').onclick=()=>{
    inputs.push(1);
    refresh();
    if (inputs.length===6) $('less').focus({preventScroll:true});
    else $('more').focus({preventScroll:true});
  };
  for (const button of document.querySelectorAll('[data-input]')) {
    button.onclick=()=>{
      const index=Number(button.dataset.input);
      inputs[index]=1+inputs[index]%3;
      refresh();
      $('inputs').children[index].focus({preventScroll:true});
    };
  }
}

function labelOf(row) {
  if (row.end) return '第 '+row.frame+' 帧末';
  if (row.k===0) return '第 '+row.frame+' 帧开始';
  return '第 '+row.frame+' 帧，事件 '+row.k;
}

function viewUnits(box,record,event) {
  const cells=record.slots.map(actor=>{
    const active=event && event[3]===actor.lane;
    let kind='';
    if (active) kind=event[1]===2 ? 'born' : 'hit';
    let health='';
    for (let k=0;k<4;k++) health+='<i class="'+(k<actor.hp?'on':'')+'"></i>';
    const name='战位 '+actor.lane+'，单位 '+actor.id+'，生命 '+actor.hp+'。查看战位历史';
    return `<button data-lane="${actor.lane}" aria-label="${name}" class="ship ${kind} ${actor.hp?'':'gone'}">
      <span class="serial">#${actor.id}</span><svg viewBox="0 0 108 76" aria-hidden="true"><use href="#drone"/></svg>
      <span class="hp">${health}</span><span class="value">${actor.hp} HP</span></button>`;
  });
  $(box).innerHTML=cells.join('');
  $(box).style.setProperty('--n',count);
  $(box+'Word').textContent=describe(event);
  $(box+'Sum').textContent=record.alive+' 架  /  '+record.total+' HP';
}

function seek(index) {
  if (index!==current) $('verdict').replaceChildren();
  current=Math.max(0,Math.min(index,result.timeline.length-1));
  const row=result.timeline[current];
  viewUnits('left',row.x,row.left);
  viewUnits('right',row.y,row.right);
  $('tick').textContent='第 '+row.frame+' / '+inputs.length+' 帧 · 伤害 '+inputs[row.frame-1];
  $('position').textContent='步骤 '+(current+1)+' / '+result.timeline.length;
  $('timeline').value=current;
  $('timeline').style.setProperty('--fill',100*current/(result.timeline.length-1)+'%');
  $('back').disabled=current===0;
  $('start').disabled=current===0;
  $('step').disabled=current===result.timeline.length-1;
  $('end').disabled=row.end;
  for (const [i,button] of Array.from($('frames').children).entries()) {
    button.setAttribute('aria-pressed',String(i+1===row.frame));
  }
  for (const [i,tr] of Array.from($('rows').children).entries()) tr.classList.toggle('selected',current===i);
  if (!timer || $('step').disabled) stop();
}

function jump(index,scroll=false) {
  stop();
  seek(index);
  if (scroll) document.querySelector('.board').scrollIntoView({block:'start'});
}

function play() {
  if (timer) {
    stop();
    return;
  }
  if (current===result.timeline.length-1) seek(0);
  $('play').textContent='暂停';
  timer=setInterval(()=>seek(current+1),850);
}

function buildRows() {
  $('timeline').max=result.timeline.length-1;
  $('frames').innerHTML=inputs.map((d,i)=>`<button data-frame="${i}" aria-label="跳到第 ${i+1} 帧">F${i+1} <b>−${d}</b></button>`).join('');
  for (const [i,button] of Array.from($('frames').children).entries()) {
    button.onclick=()=>{
      const start=i===0?0:result.ends[i-1]+1;
      jump(start);
    };
  }
  const rows=result.timeline.map((row,i)=>{
    const status=row.matching[2]?'相同':'不同';
    const code=row.end?'末':row.k;
    return `<tr data-at="${i}"><td><button aria-label="回看${labelOf(row)}">${row.frame} / ${code}</button></td>
      <td>${describe(row.left)}</td><td>${describe(row.right)}</td><td class="${row.matching[2]?'':'different'}">${status}</td></tr>`;
  });
  $('rows').innerHTML=rows.join('');
}

function refresh() {
  stop();
  paintInput();
  if (!run) return;
  result=recordBattle(run,count,inputs,plan);
  summaryData=null;
  $('results').replaceChildren();
  $('verdict').replaceChildren();
  $('checked').replaceChildren();
  if ($('paste').value) $('checked').textContent='已保留上次粘贴的记录。请核对输入后再比对。';
  $('prompt').textContent=filter===2 ? '按事件顺序逐步对照。把回放停在第一次不同的事件，缺少一条事件也算不同。' :
    '在每帧结束时比较'+criteria[filter]+'。单步到你认为最早不一致的帧末，再做判断。';
  buildRows();
  seek(0);
  try {
    history.replaceState(null,'',fragment());
  } catch {
    // 离线浏览器可能不允许修改本地文件地址，界面仍能继续使用。
  }
}

function reasonAt(index) {
  if (index<0) {
    const strict=result.first[2];
    if (strict!==-1) return '当前标准下没有差异。切到“完整的事件序列”再检查，这组输入的执行顺序或内容确实不同。';
    return '同样的输入产生了相同的记录。再改变伤害和战位数，或者检验下方的 234 场短战斗。';
  }
  const row=result.timeline[index];
  if (filter===0) {
    return '帧末参考端总生命为 '+row.x.total+'，客户端为 '+row.y.total+'。往前找第一条多出或缺失的事件，了解误差从哪里开始。';
  }
  if (filter===1) {
    const id=row.x.slots.findIndex((a,i)=>a.id!==row.y.slots[i].id || a.hp!==row.y.slots[i].hp);
    const a=row.x.slots[id], b=row.y.slots[id];
    return '战位 '+(id+1)+' 应该是 #'+a.id+'，生命 '+a.hp+'。客户端却是 #'+b.id+'，生命 '+b.hp+'。点这架机体可以沿用同一战位追踪。';
  }
  if (!row.left && row.right) return '参考端已完成本帧的业务事件。客户端多出“'+describe(row.right)+'”。检查这架机体出生时是否已经存在于帧初名单。';
  if (!row.right && row.left) return '客户端提前完成。少了“'+describe(row.left)+'”。移除一个成员后，后面成员的下标怎样变化？';
  if (plan===3) return '两边访问的第一个目标已经不同。即使每架都受击一次，击毁顺序也可能改变新编号的归属。';
  if (plan===2) return '参考端是“'+describe(row.left)+'”，客户端是“'+describe(row.right)+'”。移除前一个成员后，检查下标递增时跳过了谁。';
  return '参考端为“'+describe(row.left)+'”，客户端为“'+describe(row.right)+'”。';
}

function grade(answer) {
  stop();
  const first=result.first[filter];
  const reveal=answer==='show';
  const correct=answer===first;
  let label='再查一次';
  let why;
  if (reveal || correct) {
    if (first!==-1) jump(first,reveal);
    label=first===-1?'本局在当前标准下一致':labelOf(result.timeline[first])+'首次不一致';
    if (correct) label='判断正确 · '+label;
    why=reasonAt(first);
  } else if (answer===-1) why='确实存在分歧。按“'+criteria[filter]+'”这个标准重新检查一次。';
  else if (filter!==2 && !result.timeline[current].end) why='当前标准只比较帧末状态。先点“帧末”，再判断这一帧。';
  else if (first<0) why='这一步没有违反当前的规则。若后面也没有差异，可以选择“全程一致”。';
  else if (answer<first) why='这时还没有出现分歧，沿事件顺序往后走。';
  else why='第一次差异出现在更早的位置。回看一下本帧或前一帧。';
  const positive=correct || reveal;
  $('verdict').innerHTML=`<div class="notice ${positive?'positive':'warn'}"><b>${label}</b><p>${why}</p></div>`;
}

function testPlan() {
  stop();
  summaryData=shortRuns(run,plan);
  const sections=criteria.map((name,i)=>{
    const example=summaryData.examples[i];
    let link='<span class="ok">通过</span>';
    if (example) link=`<button class="textButton" data-load="${i}">载入反例</button>`;
    return `<div><span>${name}</span><b>${summaryData.stats[i]} / 234</b>${link}</div>`;
  });
  $('results').innerHTML=sections.join('')+'<p class="small">按每局全部帧判分。这里只验证 1 到 3 帧的固定范围，无法推出更大场景必然正确。</p>';
  for (const button of document.querySelectorAll('[data-load]')) {
    button.onclick=()=>{
      const k=Number(button.dataset.load);
      selectScene(summaryData.examples[k],k);
      document.querySelector('.board').scrollIntoView({block:'start'});
    };
  }
}

function inspectLane(e) {
  const button=e.target.closest('[data-lane]');
  if (!button) return;
  stop();
  const lane=Number(button.dataset.lane);
  const events=result.timeline.map((row,step)=>{
    const a=row.left && row.left[3]===lane;
    const b=row.right && row.right[3]===lane;
    if (!a && !b) return '';
    const left=a?describe(row.left):'—';
    const right=b?describe(row.right):'—';
    return `<tr data-at="${step}"><td><button>${row.frame} / ${row.k}</button></td><td>${left}</td><td>${right}</td></tr>`;
  });
  $('dialogTitle').textContent='战位 '+lane+' · 单位交接记录';
  $('details').innerHTML=`<p>初始单位 #${lane}，生命 ${1+(lane-1)%3}。每个编号只代表一架机体。横线表示另一端在这一步没有处理这个战位。点击行可回到对应画面。</p>
    <div class="scrollTable"><table><thead><tr><th>帧 / 事件</th><th>参考端</th><th>客户端</th></tr></thead><tbody>${events.join('')}</tbody></table></div>`;
  $('popup').showModal();
  $('details').scrollTop=0;
}

function openRow(e) {
  const row=e.target.closest('[data-at]');
  if (!row) return;
  if ($('popup').open) $('popup').close();
  jump(Number(row.dataset.at),true);
}

function setSection(name) {
  stop();
  for (const button of document.querySelectorAll('[data-tab]')) {
    const id=button.dataset.tab;
    button.setAttribute('aria-pressed',String(id===name));
    $(id).hidden=id!==name;
  }
}

function exportFile(name,body) {
  const a=document.createElement('a');
  const objectURL=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));
  a.href=objectURL;
  a.download=name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(objectURL),6000);
}

function exportTrace() {
  const out=['frame,step,ts_event,cpp_event,same_event,ts_total,cpp_total'];
  for (const row of result.timeline) {
    const left='"'+describe(row.left)+'"';
    const right='"'+describe(row.right)+'"';
    const k=row.end?'end':row.k;
    out.push([row.frame,k,left,right,Number(row.matching[2]),row.x.total,row.y.total].join(','));
  }
  exportFile('replay-comparison.csv','\uFEFF'+out.join('\n')+'\n');
}

function exportReport() {
  const out=['# Client Lab · 战斗回放复盘','','[复现实验]('+address()+')','','- '+plans[plan],
    '- 初始战位数 '+count,'- 伤害序列 '+inputs.join('、'),'','## 当前预设程序的第一次偏差',''];
  for (const [k,idx] of result.first.entries()) {
    let description='本局一致';
    if (idx>=0) {
      const row=result.timeline[idx];
      description=labelOf(row)+'。'+describe(row.left)+' / '+describe(row.right);
      if (k===1) {
        for (const [i,x] of row.x.slots.entries()) {
          const y=row.y.slots[i];
          if (x.hp!==y.hp || x.id!==y.id) description+='。战位 '+x.lane+' 为 #'+x.id+' ('+x.hp+' HP) 与 #'+y.id+' ('+y.hp+' HP)';
        }
      }
    }
    out.push('- '+criteria[k]+' · '+description);
  }
  if (summaryData) {
    out.push('','## 当前策略的短局通过数','');
    for (const [i,n] of summaryData.stats.entries()) out.push('- '+criteria[i]+' · '+n+' / 234');
  }
  out.push('','## 我的修复记录','','- 第一处偏差由哪个操作引起？','- 最小能区分两份实现的输入是什么？',
    '- 修复后哪些记录一致，还有哪些条件没有测到？','- 贴上自己的程序、构建信息和验证结果。','');
  exportFile('battle-notes.md',out.join('\n'));
}

function inspectText() {
  try {
    const bad=checkLog($('paste').value,result.leftTrace);
    if (!bad) {
      $('checked').innerHTML='<div class="notice positive"><b>完整事件顺序一致</b><p>这次输入通过了。再换一局检查相邻单位同时阵亡的情况。</p></div>';
      return;
    }
    const expected=bad.expected?bad.expected.join(','):'已结束';
    const actual=bad.actual?bad.actual.join(','):'已结束';
    $('checked').innerHTML=`<div class="notice warn"><b>第 ${bad.k+1} 条数据首次不同</b>
      <p>参考端　${expected}<br>本地端　${actual}</p>
      <p>${describe(bad.expected)} / ${describe(bad.actual)}</p></div>`;
  } catch (err) {
    $('checked').textContent=err.message;
  }
}

async function copyLink() {
  const url=address();
  try {
    await navigator.clipboard.writeText(url);
    say('已复制包含战位、输入、策略和验收标准的链接');
  } catch {
    window.prompt('复制下方链接即可复现实验',url);
  }
}

function init() {
  $('tabs').querySelectorAll('button').forEach(button=>{
    button.onclick=()=>setSection(button.dataset.tab);
  });
  $('strategy').innerHTML=plans.map((name,i)=>`<option value="${i}">${name}</option>`).join('');
  $('presets').innerHTML=scenes.map((s,i)=>`<button id="scene${i}"><span>0${i+1}</span>${s.name}</button>`).join('');
  for (const [i,scene] of scenes.entries()) $('scene'+i).onclick=()=>selectScene(scene);
  readHash();
  $('count').onchange=e=>{ count=Number(e.target.value); refresh(); };
  $('strategy').onchange=e=>{ plan=Number(e.target.value); refresh(); };
  $('criterion').onchange=e=>{ filter=Number(e.target.value); refresh(); };
  $('reset').onclick=()=>selectScene(scenes[0]);
  $('cpp').onclick=()=>exportFile('battle.cpp',cppDownload(plan,count,inputs));
  $('ts').onclick=()=>exportFile('reference.ts',tsDownload(count,inputs));
  $('copyLink').onclick=copyLink;
  try {
    run=makeBattle();
  } catch {
    $('warning').hidden=false;
    $('warning').textContent='浏览器未能启动 WebAssembly。可以阅读推演，或从“本地修复”下载两个程序。';
    $('experiment').hidden=true;
    $('presets').hidden=true;
    document.querySelector('[data-tab="events"]').hidden=true;
    for (const id of ['report','seed','inspect','paste']) $(id).disabled=true;
    return;
  }
  $('start').onclick=()=>jump(0);
  $('back').onclick=()=>jump(current-1);
  $('step').onclick=()=>jump(current+1);
  $('end').onclick=()=>jump(result.ends[result.timeline[current].frame-1]);
  $('play').onclick=play;
  $('timeline').oninput=e=>jump(Number(e.target.value));
  $('left').onclick=inspectLane;
  $('right').onclick=inspectLane;
  $('rows').onclick=openRow;
  $('details').onclick=openRow;
  $('close').onclick=()=>$('popup').close();
  $('popup').onclick=e=>{ if (e.target===$('popup')) $('popup').close(); };
  $('guess').onclick=()=>grade(current);
  $('clean').onclick=()=>grade(-1);
  $('reveal').onclick=()=>grade('show');
  $('test').onclick=testPlan;
  $('export').onclick=exportTrace;
  $('report').onclick=exportReport;
  $('seed').onclick=()=>{
    $('paste').value=csvText(result.rightTrace);
    inspectText();
  };
  $('paste').oninput=()=>$('checked').replaceChildren();
  $('inspect').onclick=inspectText;
  window.addEventListener('hashchange',()=>{ readHash(); refresh(); });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); });
  document.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || $('popup').open) return;
    if (e.target.closest('input,select,textarea,summary,a')) return;
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault();
      jump(e.key==='ArrowLeft'?current-1:current+1);
    }
    if (e.key===' ' && !e.target.closest('button')) {
      e.preventDefault();
      play();
    }
  });
  refresh();
}

init();
