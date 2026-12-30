'use strict';

// 每次只切换一个条件，让读者先预测，再把两种情景带回同一个模拟器。
const comparisons = [
  {
    pair: [[10], [30]],
    question: '如果你从其他股东手中再买 20 股，整家公司的报价会变吗？',
    options: ['变为三倍', '保持不变', '降至三分之一'], correct: 1,
    why: '你从持有 10 股变为持有 30 股，另外的股东少了 20 股。总股数仍是 100 股。如果每股价格仍为 100 元，全体股份合计仍为 10,000 元。'
  },
  {
    pair: [[0, 50], [1, 50]],
    question: '同样买 50 股，你原有的 20 股在哪种情形下会被稀释？',
    options: ['A · 老股转让', 'B · 发行新股', '两者都稀释'], correct: 1,
    why: 'A 只更换股东，分母是 100。B 增加 50 股，分母变成 150。你的股数相同，但在 B 中每股对应的份额更小。'
  },
  {
    pair: [[2004, 300], [2004, 800]],
    question: '两笔单子的买入限价完全相同。哪一笔的成交均价更高？',
    options: ['A · 300 股', 'B · 800 股', '限价一样，均价就一样'], correct: 1,
    why: 'A 用前两档就能成交。B 还需要买入第三档的 500 股，单价 20.04 元。多出来的股份拉高了均价，这就是交易数量和盘口深度共同产生的影响。'
  },
  {
    pair: [[1960, 2000, 0], [1960, 2000, 1]],
    question: '保持开、高、低、收不动，把盘中冲高和探底的顺序对调。哪一项能区分这两天？',
    options: ['K 线实体', '日涨跌幅', '分时价格线'], correct: 2,
    why: '两种路径都从 19.60 元走到 20 元，触及相同的最高价和最低价。四个数字可以总结价格范围，却没有记录最高价和最低价各自出现的时间。'
  },
  {
    pair: [[0, -50], [1, 0]],
    question: '两边的单股价格都变成 10 元。哪一边的股东真的损失了一半持股价值？',
    options: ['A · 市场跌了 50%', 'B · 一拆二', '两边都损失一半'], correct: 0,
    why: 'B 的股东获得双倍股数，抵消了每股价格的调整。A 的股数没有变化。先看计价单位有没有变化，再去算损益。'
  },
  {
    pair: [[100, 80], [40, 80]],
    question: '只改变收款时间，同一期已经确认的收入和成本都不动。哪个指标会跟着变化？',
    options: ['本期利润', '经营现金流', '当期交付的订单总额'], correct: 1,
    why: 'A 本月收齐货款。B 还有 60 万元应收款，利润相同，经营现金流却少了 60 万元。若下月收回这笔钱，届时现金流会增加，不能把它重复记为新收入。'
  },
  {
    pair: [[20, 20], [20, 5]],
    question: '价格不变，盈利缩小到四分之一，市盈率会怎样变化？',
    options: ['缩小到四分之一', '不变', '扩大到四倍'], correct: 2,
    why: '股价没变，但每股带来的利润变少。同一笔钱对应的盈利缩小到原来的四分之一，每一元利润对应的价格就变成原来的四倍。'
  },
  {
    pair: [[1940, 60, 0], [1940, 60, 20]],
    question: '股息刚好补足价差损失。计入买卖费用后，哪一个情景仍然保本？',
    options: ['只有 A', '只有 B', '两个都保本'], correct: 0,
    why: 'B 买入支出 12 元费用，卖出再付 11.64 元。股息已经用来填补价差，额外的 23.64 元就变成净亏损。'
  },
  {
    pair: [[0, 80, 6], [1, 80, 6]],
    question: '一叶占全市场市值 80%，当天只有它上涨。哪个指数更受它影响？',
    options: ['A · 等权指数', 'B · 市值加权指数', '成分股相同，影响相同'], correct: 1,
    why: '等权时一叶的权重约 33.33%，市值加权时为 80%。即使样本完全相同，最大的公司在两个指数里的影响也可能相差很远。'
  },
  {
    pair: [[0, 25], [1, 25]],
    question: '持仓不变，一叶都跌 20%。哪种情景下其他行业也在放大亏损？',
    options: ['A · 单家公司遇挫', 'B · 市场普跌', '权重没变，结果相同'], correct: 1,
    why: 'A 中其他行业上涨抵消了一部分损失。B 中它们也下跌，贡献了 9 个百分点的额外损失。分散到多个行业仍然暴露于它们共有的风险。'
  },
  {
    pair: [[20, 200], [20, 250]],
    question: '两个情景的最大回撤相同。哪一个在第三年末刚好重回第一年末的高点？',
    options: ['A · 反弹 20%', 'B · 反弹 25%', '两个都能回到高点'], correct: 1,
    why: '第二年末都只剩 10,000 元。补回 2,500 元，需要在较小的基数上增长 25%。回到原高点不代表过去没有经历过回撤。'
  },
  {
    pair: [[4, 5, 0], [4, 5, 2]],
    question: '财报每股盈利和当前价格完全相同。剔除一次性收益后，哪一边每元调整后盈利的价格更高？',
    options: ['A · 全部来自持续经营', 'B · 一半是一次性收益', '报表相同，所以一样'], correct: 1,
    why: 'A 中用 20 元买到 4 元调整后盈利，B 中只有 2 元。即使看到的是相同的报表市盈率，利润来源也可能改变判断。'
  }
];

function openComparison() {
  const example = comparisons[index];
  const model = models[index];
  const [a, b] = example.pair;
  const rows = model.controls.map((control, i) => {
    const show = value => control.items ? control.items[value] : control.format(value);
    return [control.label, show(a[i]), show(b[i])];
  });
  let html = table(['条件', '情景 A', '情景 B'], rows);
  html += '<section class="predict"><h3>' + example.question + '</h3>';
  example.options.forEach((text, choice) => {
    html += '<button class="choice" data-guess="' + choice + '" aria-pressed="false">' + text + '</button>';
  });
  html += '</section><div id="contrast" role="status"></div>';
  showDialog('对照实验 · ' + lessons[index].name, html);
  const answers = $('modal-body').querySelectorAll('[data-guess]');
  for (const btn of answers) {
    btn.onclick = () => {
      for (const other of answers) {
        other.className = 'choice';
        other.setAttribute('aria-pressed', other === btn);
      }
      const good = Number(btn.dataset.guess) === example.correct;
      const result = good ? '预测正确。' : '再比较一下。';
      btn.classList.add(good ? 'correct' : 'wrong');
      let content = '<p><strong>' + result + '</strong>' + example.why + '</p>';
      example.pair.forEach((settings, i) => {
        content += `<div class="scenario"><p><b>${'AB'[i]}　</b>${model.view(settings).feedback}</p>
          <button class="outline" data-load="${i}">载入 ${'AB'[i]}</button></div>`;
      });
      $('contrast').innerHTML = content;
      for (const action of $('contrast').querySelectorAll('button')) {
        action.onclick = () => {
          progress[index].values = example.pair[Number(action.dataset.load)].slice();
          $('modal').close();
          renderControls();
          calculate();
          saveProgress();
          focusSection(document.querySelector('.lab'));
        };
      }
      $('contrast').scrollIntoView({ block: 'nearest' });
    };
  }
}

$('compare').onclick = openComparison;
