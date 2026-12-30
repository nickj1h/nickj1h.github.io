'use strict';

const cppRecordKey = 'client-lab.cpp.v1';

function freshRecord(p) {
  return { version:0, inputs:p.inputs.map(input=>input[3]), predicted:false, reviewed:false,
    accepted:null, notes:'', counter:null };
}

function isVersion(v) {
  return Number.isInteger(v) && v>=0 && v<=2;
}

function validRecord(record,p,index) {
  if (!record || !isVersion(record.version)) return false;
  if (typeof record.predicted!=='boolean' || typeof record.reviewed!=='boolean') return false;
  if (typeof record.notes!=='string' || record.notes.length>6000) return false;
  if (!Array.isArray(record.inputs) || record.inputs.length!==2) return false;
  for (const [i,n] of record.inputs.entries()) {
    if (!Number.isInteger(n) || n<p.inputs[i][1] || n>p.inputs[i][2]) return false;
  }
  if (record.accepted!==null) {
    if (!isVersion(record.accepted)) return false;
    if (execute && !runSuite(p,index,record.accepted,execute).every(row=>row.pass)) return false;
  }
  const bad = record.counter;
  if (bad!==null) {
    if (!bad || !isVersion(bad.version)) return false;
    if (!Number.isInteger(bad.row) || bad.row<0 || bad.row>=p.tests.length) return false;
    if (execute && runSuite(p,index,bad.version,execute)[bad.row].pass) return false;
  }
  return true;
}

function normalizeRecord(r) {
  let counter = null;
  if (r.counter!==null) counter = {version:r.counter.version, row:r.counter.row};
  return { version:r.version, inputs:r.inputs.slice(), predicted:r.predicted, reviewed:r.reviewed,
    accepted:r.accepted, notes:r.notes, counter };
}

function readProgress() {
  let found = {};
  try {
    const raw = localStorage.getItem(cppRecordKey);
    if (raw) found = JSON.parse(raw);
  } catch {
    $('saved').textContent='无法读取本地进度，可通过学习档案导入备份';
  }
  const records = {};
  for (const [index,p] of programs.entries()) {
    let saved = found?.[p.id];
    if (validRecord(saved,p,index)) records[p.id] = normalizeRecord(saved);
    else records[p.id] = freshRecord(p);
  }
  return records;
}

function save() {
  try {
    localStorage.setItem(cppRecordKey,JSON.stringify(progress));
  } catch {
    $('saved').textContent='写入失败，离开页面前请从学习档案导出备份';
  }
}

function download(name,contents,kind) {
  const link = document.createElement('a');
  const file = new Blob([contents], {type:kind+';charset=utf-8'});
  const address = URL.createObjectURL(file);
  link.href = address;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(address),8000);
}

function reportInputs(p,pair) {
  return pair.map((n,i)=>{
    const [label,,,,names] = p.inputs[i];
    const value = names ? names[n] : n;
    return label+' '+value;
  }).join('，');
}

function reportCase(p,r,index,lines) {
  if (r.counter===null) return;
  const {row,version} = r.counter;
  const test = p.tests[row];
  lines.push('### 上次失败的反例','','方案 '+p.options[version]+'，第 '+(row+1)+' 组，'+reportInputs(p,test.slice(0,2))+'。','');
  if (!execute) return;
  const result = runSuite(p,index,version,execute)[row];
  for (const f of result.mismatches) {
    lines.push('- '+p.fields[f]+' 应为 '+result.expected[f]+'，实际为 '+result.actual[f]);
  }
  lines.push('');
  if (r.accepted===null) return;
  const repaired = runSuite(p,index,r.accepted,execute)[row];
  for (const f of result.mismatches) lines.push('- 换成通过版后，'+p.fields[f]+' 为 '+repaired.actual[f]);
  lines.push('');
}

function exportReport(list) {
  const lines = ['# Client Lab · C++ 调试复盘','',new Date().toLocaleDateString('zh-CN')+' · '+list.length+' 课',''];
  for (const p of list) {
    const r = progress[p.id];
    const info = lessons[p.id];
    const index = programs.indexOf(p);
    const address = 'https://nickj1h.github.io/client-lab/cpp/#'+p.id;
    lines.push('## '+number(index+1)+' ['+info.title+']('+address+')','',info.goal,'');
    for (const [i,done] of marks(r).entries()) lines.push('- ['+(done?'x':' ')+'] '+taskNames[i]);
    lines.push('','当前方案为「'+p.options[r.version]+'」，'+reportInputs(p,r.inputs)+'。','');
    if (r.accepted!==null) {
      lines.push('通过方案为「'+p.options[r.accepted]+'」，已通过 '+p.tests.length+' 组预设输入。','');
    }
    reportCase(p,r,index,lines);
    lines.push('### 工程迁移','',info.transfer,'',info.evidence,'','### 我的笔记','');
    if (r.notes.trim()) {
      for (const line of r.notes.split(/\r\n?|\n/)) lines.push('    '+line);
    } else lines.push('待记录第一次偏差、理由、证据与剩余风险。');
    lines.push('');
  }
  const label = list.length===1 ? list[0].file : 'all';
  download('cpp-'+label+'-notes.md',lines.join('\n'),'text/markdown');
}

async function importProgress(file) {
  if (!file) return;
  const output = $('importStatus');
  output.textContent = '';
  try {
    if (file.size>1024*1024) throw Error();
    const doc = JSON.parse(await file.text());
    if (doc.format!=='client-lab.cpp' || doc.version!==1) throw Error();
    const records = {};
    for (const [i,p] of programs.entries()) {
      const candidate = doc.progress[p.id];
      if (!validRecord(candidate,p,i)) throw Error();
      records[p.id] = normalizeRecord(candidate);
    }
    if (!output.isConnected || !$('popup').open) return;
    if (!confirm('这会用备份替换本浏览器的 9 课 C++ 记录和笔记。工程主课不受影响。确认导入吗？')) {
      output.textContent='已取消，现有记录未变。';
      return;
    }
    progress = records;
    save();
    openPage();
    announce('已导入 C++ 课程进度');
  } catch {
    output.textContent='无法导入。请使用此课程导出的完整 JSON 备份，大小需在 1 MB 内。原有记录未变。';
  }
}

function showArchive() {
  const labels = taskNames.concat(['笔记']);
  const keys = ['learn','debug','verify','apply'];
  let score = 0;
  const rows = programs.map((p,i)=>{
    const r = progress[p.id];
    score += count(r);
    const cells = marks(r).concat([Boolean(r.notes.trim())]).map((done,j)=>{
      const text = done ? icon('check',17) : '·';
      return `<a class="${done?'hit':''}" aria-label="${p.title} · ${labels[j]}${done?'已完成':'未完成'}" href="${destination(keys[j],p.id)}">${text}</a>`;
    });
    return `<div class="archiveRow"><a href="#${p.id}">${number(i+1)} ${p.title}</a>${cells.join('')}</div>`;
  });
  modal('C++ 学习档案',`<p>已完成 <b>${score} / 27</b> 项训练。每课先做预测，运行边界测试验证方案，再评审一次 AI 建议。笔记可选，点表内的格子可以跳转。</p>
    <div class="archiveRow"><b>课题</b>${labels.map(t=>'<b>'+t+'</b>').join('')}</div>${rows.join('')}
    <h3>带走你的证据</h3>
    <p class="small">Markdown 报告保留反例、通过方案、迁移任务和个人笔记。跨设备复习时使用 JSON 备份。C++ 调试课和 18 节工程主课分别保存进度。</p>
    <div class="tools"><button id="allMarkdown" class="primary">导出报告</button>
      <button id="backup" class="border">备份 JSON</button><button id="importBtn" class="border">导入备份</button>
      <input id="backupFile" type="file" hidden accept=".json,application/json"></div>
    <p role="status" id="importStatus"></p>`);
  $('allMarkdown').onclick = () => exportReport(programs);
  $('backup').onclick = () => download('client-lab-cpp.json',JSON.stringify({format:'client-lab.cpp',version:1,progress},null,2),'application/json');
  $('importBtn').onclick = () => $('backupFile').click();
  $('backupFile').onchange = e => {
    importProgress(e.target.files[0]);
    e.target.value = '';
  };
}

function showPrimer() {
  modal('第一次读 C++',`<p>先把变量和它代表的对象画出来。下面只有一个角色，但出现了三个名字。读到函数调用时，用手指在纸上追踪真正被改写的那个格子。</p>
    ${programBox('C++17 · 名字与对象',`struct Hero { int hp; };
Hero player{10};
Hero copy = player;
Hero& same = player;

copy.hp -= 3;
same.hp -= 2;`)}
    <p>花括号里的 10 初始化角色的 hp。copy 拿到自己的那一份生命，扣 3 后剩 7。声明里的 &amp; 把 same 绑定到 player。修改 same 会让 player 从 10 变成 8。把这两步倒过来执行，这次结果会改变吗？</p>
    <details class="example"><summary>展开推理</summary><p>这里只交换最后两句扣血。对象已经分开，最终仍是 7 和 8。如果连复制动作也推迟到 same 扣血之后，copy 会从 8 开始，最终只剩 5。时间顺序同样是规则的一部分。</p></details>
    <h3>读一条声明时从变量名往外看</h3>
    <dl class="glossary">
      <div><dt>int hp</dt><dd>声明一个整数。在 TypeScript 里你常写 number。C++ 的整数和浮点数有不同的运算规则。局部整数可写成 int hp{0} 明确初值。</dd></div>
      <div><dt>const Hero&amp; h</dt><dd>h 是引用，const 约束这条访问路径，不能靠它改写普通成员。外部依然可能修改这个对象。</dd></div>
      <div><dt>Hero* p</dt><dd>指针存放地址，可以用 nullptr 表示没有目标。对象仍存活且地址有效时，p-&gt;hp 等价于 (*p).hp。仅检查非空无法证明它仍存活。</dd></div>
      <div><dt>std::vector&lt;Hero&gt;</dt><dd>std 是标准库命名空间，:: 用于限定名字。尖括号说明这个动态数组存的是 Hero 对象，点号可以访问对象的成员或方法。</dd></div>
      <div><dt>{ } 和 ;</dt><dd>函数体和分支用花括号界定范围。很多声明、表达式和结构体定义末尾要有分号。离开作用域时，其中构造成功的自动对象会逆序析构。</dd></div>
    </dl>
    <h3>怎么从源码走到一帧游戏</h3>
    <ol class="procedure"><li>预处理把需要的头文件纳入当前编译单元。编译器检查语法和类型，再为目标平台生成目标代码。报错时先定位第一条相关诊断。</li>
      <li>链接器把目标文件与所需库中的定义组合起来。只声明函数却没提供被调用的定义，就可能在这里失败。</li>
      <li>运行程序，再用输入检验行为。练习文件从 main 调用 demo。引擎里的同类逻辑常由一帧更新、事件或回调触发，还要确认谁调用了它以及对象活多久。</li></ol>
    <h3>推荐练法</h3>
    <p>先用网页完成前两课。再下载第二课的源码，找到 demo，给扣血语句打断点。单步查看形参和调用者的 hp，也观察它们的地址。通过工程实战页的命令在本机编译时，可给 GCC / Clang 加 -O0 -g，给 MSVC 加 /Od /Zi，便于查看局部变量。</p>
    <div class="tools"><a href="#ratio" class="primary">先看整数除法</a><a href="#ref/debug" class="border">调试扣血案例</a></div>`);
}

function showHelp() {
  modal('怎样用调试器检验猜想',`<p>目标是找出第一次与预测不同的状态。把“扣血没生效”改成一句能被检验的话，例如“扣血发生在副本上，离开函数后，外面的角色仍有 10 点生命”。</p>
    <ol class="procedure">
      <li>选方案，设输入，先写出你预计的最终值。切换方案会保留输入、清空断点，并重新执行。</li>
      <li>按“下一步”走到下一次观测。亮起的源码行通常刚执行完，花括号处表示进入分支或作用域。右边或下方的变量卡标出相对上一步的变化。</li>
      <li>点击带小圆点的行号设断点，按“继续”停在下一次命中处。循环中的同一行能多次命中。点执行记录或拖时间轴可回到任一步。</li>
      <li>把失败输入交给另一套实现。检查两个方案从哪一步开始分歧，再跑预设测试，确认修复没有破坏其他规则。</li>
    </ol>
    <h3>键盘和观测值</h3>
    <p>调试页用左右方向键前后移动，空格播放或暂停。焦点在输入控件中时优先调整控件。横线表示该时刻没有这个字段，原始 CSV 用 −1 标记。扣血实验中真实的负生命会显示为负数。</p>
    <h3>这里运行了什么？</h3>
    <p>浏览器在本机运行预编译的 C++17 WebAssembly 样例，随后回看它输出的观测记录。只有标好的行能暂停。时间轴快慢只影响回放，不能用于估算 CPU 性能。下载版保留 observe 调用，行号会改变，请对照编号和变量名。</p>
    <p>要修改任意源码，去“工程实战”下载当前 .cpp，在本地编译器里继续。每课还有一条独立的 Clang 诊断供练习。网页无需上传代码。</p>
    <div class="tools">${to('debug','进入本课调试器')}<a class="border" href="#ref/debug">练习追踪扣血</a></div>`);
}
