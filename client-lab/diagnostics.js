'use strict';

// 独立固定样本。核对的是每一步结算后、下一步开始前的逻辑状态。
const replayFields = ['tick', 'target', 'damage', 'hpA', 'hpB', 'seed'];
const goldenTrace = [
  [1, 'A', 9, 71, 80, 70],
  [2, 'B', 8, 71, 72, 69],
  [3, 'A', 7, 64, 72, 52],
  [4, 'B', 9, 64, 63, 54],
  [5, 'A', 3, 61, 63, 88],
  [6, 'B', 7, 61, 56, 84],
  [7, 'A', 3, 58, 56, 16],
  [8, 'B', 3, 58, 53, 24],
  [9, 'A', 10, 48, 53, 63],
  [10, 'B', 10, 48, 43, 47]
];

function traceCsv(rows) {
  return [replayFields.join(',')].concat(rows.map(row => row.join(','))).join('\n');
}

function parseReplay(source) {
  if (source.length > 2500) throw new Error('只需粘贴这十步的回放输出。');
  const lines = source.trim().split(/\r?\n/);
  if (lines[0].trim() === replayFields.join(',')) lines.shift();
  if (lines.length !== goldenTrace.length) throw new Error('需要十条记录，可带表头。请只粘贴程序打印的 CSV。');
  return lines.map((line, i) => {
    const cells = line.split(',').map(s => s.trim());
    if (cells.length !== 6) throw new Error('第 ' + (i+1) + ' 条记录应有六列。');
    if (!/^[AB]$/.test(cells[1])) throw new Error('第 ' + (i+1) + ' 条记录的目标只能是 A 或 B。');
    return cells.map((cell, j) => {
      if (j === 1) return cell;
      if (!/^-?\d+$/.test(cell) || !Number.isSafeInteger(Number(cell))) {
        throw new Error('第 ' + (i+1) + ' 条的 ' + replayFields[j] + ' 列必须是整数。');
      }
      return Number(cell);
    });
  });
}

function compareTrace(rows) {
  let first = null;
  let different = 0;
  for (let i = 0; i < goldenTrace.length; i++) {
    const diff = replayFields.filter((field,j) => rows[i][j] !== goldenTrace[i][j]);
    if (diff.length) {
      different++;
      if (!first) first = { i, diff };
    }
  }
  return { first, different };
}

function showTraceReport() {
  const report = $('replayReport');
  let rows;
  try {
    rows = parseReplay($('replayInput').value);
  } catch (err) {
    report.textContent = err.message;
    return;
  }
  const {first, different} = compareTrace(rows);
  if (!first) {
    report.innerHTML = '<div class="notice positive"><b>10 步全部一致</b><p>下一步交换容器顺序，关闭特效，再换一个种子让两端互相对照。这一次通过只覆盖了给定输入。</p></div>';
    return;
  }
  const {i, diff} = first;
  let tip = '回到上一条相同记录，检查到本步的全部状态写入。';
  if (diff.includes('tick')) tip = '先核对步号。检查漏记、重复采样和比较时刻。';
  else if (diff.includes('seed')) tip = '检查该步消费随机数的次数和顺序。表现逻辑是否改变了战斗随机流？';
  else if (diff.includes('target')) tip = '检查目标评分相同的情况。谁决定了排序，规则还是容器的遍历顺序？';
  else if (diff.includes('damage')) tip = '随机状态相同时，检查伤害映射和施加时刻。';
  let grid = '<table class="samples"><thead><tr><th>字段</th><th>期望</th><th>实际</th></tr></thead><tbody>';
  for (let j = 0; j < replayFields.length; j++) {
    const type = diff.includes(replayFields[j]) ? 'fail' : 'pass';
    grid += `<tr><th>${replayFields[j]}</th><td>${goldenTrace[i][j]}</td><td class="${type}">${rows[i][j]}</td></tr>`;
  }
  report.innerHTML = `<div class="notice warn"><b>最早分歧在第 ${i+1} 条，共 ${different} 条不同</b><p>${tip}</p></div>${grid}</tbody></table>`;
}

function replayTool() {
  popup('双端回放练习', `<p>在相同的十步输入下，TypeScript 参考端与 C++17 客户端的战报不同。你的任务是修复两处错误，保留特效和相反的候选顺序。先预测第一处差异会出在哪一步。</p>
    <div class="tools"><a download href="practice/replay.ts" class="border">${icon('download',15)}参考端 .ts</a>
    <a download href="practice/replay.cpp" class="border">${icon('download',15)}调试端 .cpp</a>
    <button id="golden" class="textButton">${icon('download',15)}期望 CSV</button></div>
    <details class="panel tip workflow"><summary>${icon('code',16)}如何编译与运行</summary>
      <p>在独立目录中打开终端。使用已安装的 TypeScript 编译器和 Node.js 运行参考端。使用支持 C++17 的编译器运行调试端。可先只做网页练习。</p>
      <pre>tsc replay.ts --strict --target ES2020\nnode replay.js</pre>
      <p>在 Windows 的 MSVC 开发者命令行中</p><pre>cl /std:c++17 /EHsc /utf-8 replay.cpp\n.\\replay.exe</pre>
      <p>在 macOS 或 Linux 的终端中</p><pre>c++ -std=c++17 replay.cpp -o replay\n./replay</pre>
      <p>复制每次程序的输出到下面，先校验参考端。每次只修一个问题，重新编译并运行，观察首个分歧是否向后移动。</p>
    </details>
    <label for="replayInput">逐步结算结果 · CSV</label>
    <textarea rows="6" id="replayInput" maxlength="2500" spellcheck="false" placeholder="tick,target,damage,hpA,hpB,seed&#10;1,A,9,71,80,70"></textarea>
    <div class="tools"><button class="primary" id="checkTrace">对比参考</button><button class="border" id="faulty">载入错误样本</button><button class="border" id="fromLab">载入实验 15 当前值</button><button class="border" id="lastPass" hidden>载入上次通过的配置</button></div>
    <div role="status" id="replayReport"></div>
    <p class="small">数据只在本机比较。六列依次为步号、目标、伤害、A 和 B 的剩余生命、结算后的战斗随机状态。关闭此窗口会清空本次粘贴的内容。</p>
    <div class="links"><a href="#replay">打开实验 15 ${icon('forward',14)}</a><a href="#replay/field">记录排查过程 ${icon('forward',14)}</a></div>`);
  const loadTrace = p => {
    const rows = replay(p).client.map(r => [r.tick, r.target, r.damage, r.left, r.right, r.seed]);
    $('replayInput').value = traceCsv(rows);
    showTraceReport();
  };
  $('golden').onclick = () => downloadText('reference.csv', traceCsv(goldenTrace) + '\n', 'text/csv');
  $('checkTrace').onclick = showTraceReport;
  $('faulty').onclick = () => loadTrace({random:0, tie:0});
  $('fromLab').onclick = () => loadTrace(records.replay.p);
  if (records.replay.validLab) {
    $('lastPass').hidden = false;
    $('lastPass').onclick = () => loadTrace(records.replay.validLab);
  }
  $('replayInput').oninput = () => $('replayReport').replaceChildren();
}

function enlargeDiagram() {
  const copy = $('diagram').querySelector('.figure').cloneNode(true);
  const cursor = copy.querySelector('#cursor');
  if (cursor) cursor.remove();
  popup(lab.graph, `<div class="zoomPane" tabindex="0" aria-label="实验图，窄屏可向右滚动">${copy.outerHTML}</div>
    <p>${currentOutput.caption}</p><p class="small">这是当前参数的静态图。窄屏可左右滑动查看。关闭后返回实验调整参数。</p>`);
}
