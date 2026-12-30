'use strict';

function showBalance() {
  const [past, current] = balance.slice(-2);
  const fields = [
    ['应收账款', 'receivable'], ['应收票据', 'bills'], ['存货', 'stock'],
    ['合同负债', 'advances'], ['资产总计', 'assets'], ['负债合计', 'liabilities']
  ];
  const rows = [];
  for (const [label, key] of fields) {
    rows.push([label, number(past[key]/1e8, 2), number(current[key]/1e8, 2), signed((current[key]-past[key])/1e8, 2)]);
  }
  showDialog('对照合并资产负债表', `<div class="tool-body">
    <p>贵州茅台 · 年末余额，单位亿元。先看哪一行减少，再找有没有其他项目反向变化。增减用原始金额计算，显示值有舍入。</p>
    <div id="balance-table">${table(['科目','2023 年','2024 年','增减'], rows)}</div>
    <h3>挑一个问题核查</h3>
    <div class="audit-menu">
      <button data-inspect="0">回款更快了？</button>
      <button data-inspect="1">库存过多？</button>
      <button data-inspect="2">预收减少？</button>
      <button data-inspect="3">负债多吗？</button>
    </div>
    <div id="audit-result" aria-live="polite"></div>
    <div class="sources">${sourceLinks({sources:['mtChanges','mtBalance']})}</div>
  </div>`);
  const oldSum = past.receivable + past.bills;
  const newSum = current.receivable + current.bills;
  const topics = [
    {
      targets: [0,1],
      key: '应收账款减少，但应收账款与票据两项合计从 ' + number(oldSum/1e8,2) + ' 亿升到 ' + number(newSum/1e8,2) + ' 亿元。',
      explanation: '年报第 13 页提到子公司增加银行承兑汇票销售。票据与普通赊销的信用风险和变现时间不同。继续核对票据期限、承兑方和销售收现。只看两项余额也无法推断全年回款速度。'
    },
    {
      targets: [2],
      key: '存货账面金额增长 ' + rateText(current.stock/past.stock - 1) + '，第 10 页酒类实物库存增长 5.52%。',
      explanation: '金额和吨数有不同的计量单位与范围。酒类要储存陈酿，生产中的基酒和待售成品不能混为一谈。先看存货附注的构成，再找渠道库存和实际零售情况。经销商的存货通常不在这张表里。'
    },
    {
      targets: [3],
      key: '合同负债同比 ' + percentText((current.advances/past.advances - 1)*100) + '，年报解释为经销商预付货款减少。',
      explanation: '客户先交款、公司尚未履约，就会出现合同负债。期末余额也受发货节奏影响。比较多个同季时点，检查预收减少的同时，发货、终端动销、现金收付发生了什么变化。'
    },
    {
      targets: [4,5],
      key: '负债总额 ÷ 资产总额，从 ' + rateText(past.liabilities/past.assets) + ' 变为 ' + rateText(current.liabilities/current.assets) + '。',
      explanation: '资产负债率包含经营性负债和财务公司吸收存款。要评估偿债压力，继续找有息借款、到期安排、受限资金及可用于偿债的现金，不能直接把总负债都当成银行贷款。'
    }
  ];
  function selectTopic(i) {
    const info = topics[i];
    const lines = $('balance-table').querySelectorAll('tbody tr');
    lines.forEach((line, j) => line.classList.toggle('emphasis', info.targets.includes(j)));
    for (const button of document.querySelectorAll('[data-inspect]')) {
      button.setAttribute('aria-pressed', Number(button.dataset.inspect) === i);
    }
    $('audit-result').innerHTML = note(info.key) + '<p>' + info.explanation + '</p>';
  }
  for (const button of document.querySelectorAll('[data-inspect]')) {
    button.onclick = () => selectTopic(Number(button.dataset.inspect));
  }
  selectTopic(0);
}

// 营业总收入、归母净利润和股数对应同一经营主体与预测期限。
function businessScenario(salesGrowth, margin, shareChange, pe, target) {
  const revenue = statements[2].total * (1 + salesGrowth) ** 3;
  const shares = totalShares * (1 + shareChange);
  const eps = revenue * margin / shares;
  const growth = Math.cbrt(eps / baseEPS) - 1;
  const requiredEPS = researchPrice * (1 + target) ** 3 / pe;
  const requiredMargin = requiredEPS * shares / revenue;
  const requiredSalesGrowth = Math.cbrt(requiredEPS * shares / (margin * statements[2].total)) - 1;
  return { revenue, shares, eps, growth, requiredEPS, requiredMargin, requiredSalesGrowth };
}

function showBusiness() {
  const [pe, target] = progress[14].values;
  const previous = statements[1];
  const base = statements[2];
  const ratio = base.earnings / base.total;
  const denominator = number(totalShares / 1e8, 3);
  showDialog('用经营数据检验增长', `<div class="tool-body" id="business">
    <p>沿用当前实验的第三年末 ${pe} 倍 PE 与目标年涨幅 ${target}%。先从经营数据估出每股收益，再看它与价格所需的盈利差多远。</p>
    <div class="equation">每股收益 ≈ 营业总收入 × 归母利润占比 ÷ 加权平均股数</div>
    <p>这里的占比用归母净利润除以营业总收入，2023 年为 ${rateText(previous.earnings/previous.total)}，2024 年为 ${rateText(ratio)}。股数以 2024 年的 ${denominator} 亿股为起点。</p>
    <div class="fields">
      ${numericField('biz-sales', '未来三年总收入年增速 %')}
      ${numericField('biz-margin', '第三年归母利润占比 %')}
      ${numericField('biz-shares', '三年股数累计变化 %')}
      <button class="outline" id="biz-restore">恢复初始假设</button>
    </div>
    <div id="biz-output" aria-live="polite"></div>
    <p>初始情景把一年约 9% 的经营目标延伸为三年假设，并保持利润占比、股数近似不变。分别改变一个数，检查需要的利润率或收入增长有没有经营依据。</p>
    <div class="tool-actions"><span id="biz-caption"></span><button class="primary" id="biz-load">带回第 15 课 ${icon('arrow')}</button></div>
    <div class="sources">${sourceLinks({sources:['mt','mtTarget','mtInc']})}</div>
  </div>`);
  let candidate;
  function updateBusiness() {
    const sales = $('biz-sales').valueAsNumber;
    const margin = $('biz-margin').valueAsNumber;
    const shares = $('biz-shares').valueAsNumber;
    const valid = [sales, margin, shares].every(Number.isFinite);
    $('biz-load').disabled = true;
    $('biz-caption').textContent = '';
    if (!valid || sales <= -100 || shares <= -100 || margin <= 0 || margin > 100) {
      $('biz-output').innerHTML = warning('请填齐三项假设。收入增长和股数变化须高于 −100%，归母利润占比在本实验中须为正且不超过 100%。');
      return;
    }
    const result = businessScenario(sales/100, margin/100, shares/100, pe, target/100);
    if (!Object.values(result).every(Number.isFinite)) {
      $('biz-output').innerHTML = warning('计算超出有效范围，请检查单位。');
      return;
    }
    const rows = [
      ['第三年营业总收入', number(result.revenue / 1e8,2) + ' 亿元'],
      ['第三年 EPS / 价格所需 EPS', yuan(result.eps) + ' / ' + yuan(result.requiredEPS)],
      ['情景 EPS 年增速', rateText(result.growth)]
    ];
    const memo = '股数假设不变时，按你的收入路径需要归母利润占比 ' + rateText(result.requiredMargin) +
      '。若采用你的利润占比，则需要收入每年增长 ' + rateText(result.requiredSalesGrowth) + '。';
    $('biz-output').innerHTML = stats(rows) + note(memo);
    candidate = Math.round(result.growth * 1000);
    const control = models[14].controls[2];
    if (candidate < control.min || candidate > control.max) {
      $('biz-caption').textContent = '超出主实验 −10% 至 40% 的范围';
      return;
    }
    $('biz-caption').textContent = '按主实验步长取 ' + control.format(candidate);
    $('biz-load').disabled = false;
  }
  function resetBusiness() {
    $('biz-sales').value = 9;
    $('biz-margin').value = (ratio * 100).toFixed(3);
    $('biz-shares').value = 0;
    updateBusiness();
  }
  $('business').oninput = updateBusiness;
  $('biz-restore').onclick = resetBusiness;
  $('biz-load').onclick = () => {
    $('modal').close();
    setParameter(2, candidate);
    focusSection(document.querySelector('.lab'));
  };
  resetBusiness();
}
