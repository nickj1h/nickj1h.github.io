'use strict';

const exerciseFiles = typeof module==='undefined' ? {listing,includes} : require('./programs.js');

// 每课下载一份独立的 C++17 修复作业。作业从有缺陷的方案 A 开始。
const tasks = {
  ratio:'检查除法两侧的类型。中间比例和最终像素都必须正确。请另外自选一个半像素边界。',
  ref:'保留原角色的身份，并保证过量伤害不会产生负生命。试一试只有 1 点生命的角色。',
  ptr:'按玩家实际选择治疗。无目标时不改变任何人，倒地队友不可治疗。',
  vector:'生成编号恰好连续的单位列表，避免把预留空间当成已经存在的元素。',
  scope:'保证每次申请都对应一次归还。用一个不能拷贝的局部对象覆盖成功、无效、取消三条路径。',
  move:'让背包接管原道具。不要复制道具，也不要手动销毁被智能指针管理的对象。',
  capture:'分别决定变量在请求创建时和完成时需要读取的值。保持本例同步调用的生命周期约束。',
  virtual:'让具体护甲规则在 apply 中生效，避免对象切片。再试一次伤害高于角色生命的输入。',
  wave:'让帧初的每个成员只受一次伤害。替补从下一帧起参与战斗，不得跳过前移的原始成员。'
};

function repairSource(p,variant=0) {
  const listingCode = exerciseFiles.listing(p,variant).built;
  const rows = p.tests.map(test=>{
    const values = test.map(n=>n===null?'Any':String(n));
    return '    {' + values[0]+', '+values[1]+', {'+values.slice(2).join(', ')+'}}';
  });
  return `// Client Lab · ${p.title} · C++17
// 任务  ${tasks[p.id]}
// 先直接编译运行，确认会有失败。接着只修改练习区中的业务逻辑。
// 保留 observe 的参数含义。它会在测试中保存最后一次观测到的四个值。
// 两个输入  ${p.inputs.map(t=>t[0]).join('、')}
// 四个字段  ${p.fields.join('、')}
// 如需新增输入，请将用例追加在固定用例后。网页复核时只复制原有用例输出。
${exerciseFiles.includes}
constexpr int Any = -999999;
int actual[4] = {};

void observe(int, int a, int b, int c, int d) {
    actual[0] = a;
    actual[1] = b;
    actual[2] = c;
    actual[3] = d;
}

// ----- 练习区开始 -----
${listingCode}
// ----- 练习区结束 -----

struct Test {
    int x, y, expected[4];
};

const Test cases[] = {
${rows.join(',\n')}
};

int main() {
    int failed = 0;
    int number = 0;
    for (const auto& t : cases) {
        ++number;
        for (int& field : actual) field = Any;
        demo(t.x, t.y);
        bool ok = true;
        for (int i = 0; i < 4; ++i) {
            if (t.expected[i] == Any) continue;
            if (actual[i] == t.expected[i]) continue;
            ok = false;
            std::printf("  field %d expected %d got %d\\n", i + 1, t.expected[i], actual[i]);
        }
        if (!ok) ++failed;
        std::printf("CHECK,${p.id},%d,%d,%d,%d,%d,%d,%d\\n",
                    number, t.x, t.y, actual[0], actual[1], actual[2], actual[3]);
        std::printf("case %d %s\\n", number, ok ? "PASS" : "FAIL");
    }
    std::printf("%d / %d passed\\n", number - failed, number);
    return failed == 0 ? 0 : 1;
}
`;
}

function parseChecks(p,data) {
  if (typeof data!=='string' || data.length>15000) throw Error('请只复制本次运行的终端输出。');
  const seen = new Set();
  const rows = [];
  for (const line of data.split(/\r\n?|\n/)) {
    const raw = line.trim();
    if (!raw.startsWith('CHECK,')) continue;
    const tokens = raw.split(',');
    if (tokens[1]!==p.id) throw Error('记录来自其他课，请检查练习文件名。');
    if (tokens.length!==9) throw Error('有一行 CHECK 不完整，请重新复制。');
    const values = [];
    for (const cell of tokens.slice(2)) {
      const n = Number(cell);
      if (!/^-?\d+$/.test(cell) || !Number.isSafeInteger(n)) throw Error('CHECK 字段必须是整数。');
      values.push(n);
    }
    const [number,x,y] = values;
    const test=p.tests[number-1];
    if (!test || test[0]!==x || test[1]!==y) throw Error('输入与本课固定用例不匹配。请只保留原有用例的记录。');
    if (seen.has(number)) throw Error('同一用例出现多次，请只粘贴最近一次结果。');
    const actual = values.slice(3);
    const expected = test.slice(2);
    const errors = [];
    for (const [i,n] of expected.entries()) {
      if (n!==null && actual[i]!==n) errors.push(i);
    }
    seen.add(number);
    rows.push({number,x,y,actual,expected,errors});
  }
  if (rows.length!==p.tests.length) throw Error('读到 '+rows.length+' 行 CHECK，需要本课完整的 '+p.tests.length+' 行。');
  return rows.sort((a,b)=>a.number-b.number);
}

function workshopCard() {
  return `<section class="panel prose repairLab">
    <div class="miniLabel">${icon('code',16)}独立编程作业</div>
    <h2>把有缺陷的程序修到测试通过</h2>
    <p>${tasks[unit.id]}</p>
    <p>下载的练习从方案 A 开始，附带 ${unit.tests.length} 组断言。先原样跑一次，确认能复现失败。只改文件中标出的练习区，保留观测和测试。修好后再自己加一个最容易漏掉的输入。</p>
    <button class="primary" id="repairDownload">${icon('download',16)}下载 ${unit.file}_task.cpp</button>
    <details class="example"><summary>怎么编译这份作业？</summary>
      <p class="small">在文件所在目录，用 MSVC 开发者命令行运行</p>
      <pre class="math">cl /std:c++17 /EHsc /utf-8 ${unit.file}_task.cpp /Fe:task.exe\n.\\task.exe</pre>
      <p class="small">在使用 GCC 或 Clang 的终端中运行</p>
      <pre class="math">c++ -std=c++17 -Wall -Wextra ${unit.file}_task.cpp -o task\n./task</pre>
      <p>返回值 1 表示存在失败的用例。field 后的数字按文件开头列出的字段顺序从 1 开始编号。任一字段有差异时，先缩小到一个输入，再在对应的业务语句处打断点。</p>
    </details>
    <label for="repairLog" class="notesLabel">粘贴一次运行的完整输出</label>
    <textarea id="repairLog" rows="5" spellcheck="false" maxlength="15000" placeholder="CHECK,${unit.id},1,…"></textarea>
    <div class="tools"><button class="border" id="checkLog">复核输出</button>
      <button class="textButton" id="seedLog">试用方案 A 的记录</button></div>
    <div id="reviewLog" role="status"></div>
    <p class="small">这里仅读取 CHECK 行的数字，不运行粘贴的代码。这些记录不会上传或保留，也不计入网页成绩。通过记录无法证明源码没有其他缺陷。</p>
  </section>`;
}

function verifyOutput() {
  const text = $('repairLog').value;
  let checks;
  try {
    checks=parseChecks(unit,text);
  } catch (err) {
    $('reviewLog').innerHTML='<div class="notice warn">'+escapeText(err.message)+'</div>';
    return;
  }
  const failed=checks.filter(row=>row.errors.length>0);
  const title=(checks.length-failed.length)+' / '+checks.length+' 组记录符合预期';
  if (!failed.length) {
    $('reviewLog').innerHTML=`<div class="notice positive"><b>${title}</b><p>回到本地工程，增加一个新用例，检验规则是否还能成立。把选择它的理由记在复盘里。</p></div>`;
    return;
  }
  const first=failed[0];
  const details=first.errors.map(i=>unit.fields[i]+' 应为 '+valueFor(i,first.expected[i])+'，实际为 '+valueFor(i,first.actual[i])).join('。');
  $('reviewLog').innerHTML=`<div class="notice warn"><b>${title}</b>
    <p>先检查第 ${first.number} 组，${reportInputs(unit,[first.x,first.y])}。${details}。</p>
    <button class="textButton" id="debugLog">用此输入调试原始方案 A ${icon('forward',15)}</button></div>`;
  $('debugLog').onclick=()=>{
    entry.version=0;
    entry.inputs=[first.x,first.y];
    save();
    location.hash=destination('debug');
  };
}

function setupRepair() {
  $('repairDownload').onclick=()=>download(unit.file+'_task.cpp',repairSource(unit),'text/plain');
  $('repairLog').oninput=()=>{ $('reviewLog').textContent=''; };
  $('checkLog').onclick=verifyOutput;
  $('seedLog').disabled=!execute;
  $('seedLog').onclick=()=>{
    const rows=solve(0).map((r,i)=>['CHECK',unit.id,i+1].concat(r.input,r.actual).join(','));
    $('repairLog').value=rows.join('\n');
    verifyOutput();
  };
}

if (typeof module!=='undefined') module.exports={repairSource,parseChecks};
