'use strict';

// 让课堂合约与手动输入共用定价、边界检查及反推函数。
function numericField(id, label, placeholder = '') {
  return `<label>${label}<input id="${id}" type="number" step="any" autocomplete="off" placeholder="${placeholder}"></label>`;
}

function quoteFor(button) {
  const quote = { forward: atm.forward, strike: 3850, premium: atm.premium, days: atm.days, date: '04-03' };
  if (button.dataset.strike !== undefined) {
    const row = strikes[Number(button.dataset.strike)];
    quote.strike = row.strike;
    quote.premium = row.put;
  } else if (button.dataset.day !== undefined) {
    const n = Number(button.dataset.day);
    quote.forward = putPath[n].future;
    quote.premium = putPath[n].close;
    quote.days = remainingDays(n);
    quote.date = dateText(anchor + n);
  } else if (index === 22) {
    quote.premium = progress[index].values[1] / 10;
    if (quote.premium !== atm.premium) quote.date = '';
  }
  return quote;
}

function warning(message) {
  return '<div class="notice" role="status">' + message + '</div>';
}

function boundNote(result) {
  if (!Number.isFinite(result.low)) return '';
  return `<p>正的有限 IV 要求报价严格介于 ${number(result.low, 4)} 与 ${number(result.high, 4)} 之间。</p>`;
}

function solveBook(forward, strike, days, put, rate) {
  const bid = $('iv-bid').valueAsNumber;
  const ask = $('iv-ask').valueAsNumber;
  if ($('iv-bid').validity.badInput || $('iv-ask').validity.badInput) return warning('买卖价请填数字。');
  if (Number.isNaN(bid) && Number.isNaN(ask)) return '';
  if (!Number.isFinite(bid) || !Number.isFinite(ask)) return warning('请同时填写同一时刻的买一和卖一。');
  if (ask < bid) return warning('买一高于卖一，请检查是否为同一时刻、同一合约。');
  const mid = (bid + ask) / 2;
  const rows = [];
  for (const [label, value] of [['买一', bid], ['中间价', mid], ['卖一', ask]]) {
    const result = implied(forward, strike, days, value, put, rate);
    if (result.error) return warning(label + '无法反推。' + result.error) + boundNote(result);
    rows.push([label, number(value, 4), rateText(result.vol)]);
  }
  let noteText = '反推使用报价中点。两端 IV 的平均值可能和它不同。买入要看卖一与可成交数量。';
  const trade = $('iv-quote').valueAsNumber;
  if (trade < bid || trade > ask) {
    noteText = '输入的成交价落在盘口之外，请检查时点。旧成交不能直接代替当前买卖报价。';
  }
  return table(['盘口', '期权价格', '年化 IV'], rows) + note(noteText);
}

function refreshQuote() {
  const put = $('iv-side').value === 'put';
  const forward = $('iv-forward').valueAsNumber;
  const strike = $('iv-strike').valueAsNumber;
  const days = $('iv-days').valueAsNumber;
  const rate = $('iv-rate').valueAsNumber / 100;
  const price = $('iv-quote').valueAsNumber;
  const resultBox = $('iv-result');
  const bookBox = $('iv-book-result');
  bookBox.replaceChildren();
  if (![forward, strike, days, rate].every(Number.isFinite)) {
    resultBox.innerHTML = warning('请填齐远期价格、行权价、期限与利率。');
    return;
  }
  if (days > 3650 || Math.abs(rate) > 1 || Math.max(forward, strike) > 1e9) {
    resultBox.innerHTML = warning('请检查天数、点数和利率单位。练习限十年以内、利率绝对值不超过 100%、价格不超过十亿。');
    return;
  }
  if (days < 0) {
    resultBox.innerHTML = warning('剩余天数不能为负。');
    return;
  }
  bookBox.innerHTML = solveBook(forward, strike, days, put, rate);
  if (Number.isNaN(price) && bookBox.querySelector('table')) {
    resultBox.innerHTML = '<p>已使用下方盘口。另填一笔成交价可查看对应 IV。</p>';
    return;
  }
  const result = implied(forward, strike, days, price, put, rate);
  if (result.error) {
    resultBox.innerHTML = warning(result.error) + boundNote(result);
    return;
  }
  const scale = result.vol * Math.sqrt(days / 365);
  const check = black76(forward, strike, days, result.vol, put, rate);
  const label = put ? '认沽 Put' : '认购 Call';
  resultBox.innerHTML = `<div class="feature quote-value">
    <div><span>${label} · 年化 IV</span><strong>${number(result.vol * 100, 3)}%</strong></div>
    <div>代回模型为 <b>${number(check, 4)}</b><br>期限波动尺度约 <b>${rateText(scale)}</b><br>折合约 ${number(scale * forward, 2)} 个价格单位</div>
  </div><p>以 IV × √(天数 / 365) 粗估波动尺度，不表示涨跌方向或价格界限。</p>` + boundNote(result);
}

function showQuote(button) {
  const q = quoteFor(button);
  let context = '已载入第 23 课的假设报价。';
  if (q.date) context = '起始值为 2025-' + q.date + ' 的 IO2504-P-' + q.strike + ' 与同到期 IF 收盘。';
  const html = `<div class="tool-body" id="iv-form">
    <p>${context}仅适用于以远期为输入的欧式期权示例，利率假设为 2%。修改数值即重新反推。</p>
    <div class="fields">
      <label>期权方向<select id="iv-side"><option value="put">认沽 Put</option><option value="call">认购 Call</option></select></label>
      ${numericField('iv-quote', '期权报价')}
      ${numericField('iv-forward', '同到期远期 F')}
      ${numericField('iv-strike', '行权价 K')}
      ${numericField('iv-days', '剩余自然日')}
      ${numericField('iv-rate', '连续年利率 %')}
    </div>
    <div id="iv-result" aria-live="polite"></div>
    <h3>买卖价差会让 IV 差多少？</h3>
    <p>历史日表没有同步盘口。可填自己的两侧报价，用相同单位，不乘合约乘数。</p>
    <div class="fields">
      ${numericField('iv-bid', '买一 Bid', '选填')}
      ${numericField('iv-ask', '卖一 Ask', '选填')}
    </div>
    <div id="iv-book-result" aria-live="polite"></div>
    <div class="tool-actions"><button class="outline" id="iv-reset">恢复起始值</button><button class="bare" data-go="22">第 23 课 · 定价原理 ${icon('right')}</button></div>
  </div>`;
  showDialog('用报价反推 IV', html);
  function restore() {
    $('iv-side').value = 'put';
    $('iv-forward').value = q.forward;
    $('iv-strike').value = q.strike;
    $('iv-days').value = q.days;
    $('iv-quote').value = q.premium;
    $('iv-rate').value = optionRate * 100;
    $('iv-bid').value = '';
    $('iv-ask').value = '';
    refreshQuote();
  }
  $('iv-form').oninput = refreshQuote;
  $('iv-reset').onclick = restore;
  restore();
}


// 草稿直接存表单文本，保留未填完的数值，不用 0 替代空白。
const memoKey = 'market-lab.research.v1';
const memoFields = ['company','date','source','price','eps','payout','pending','growth','discount','terminal','evidence','judgment','risk','review'];
const totalRevenue2024 = statements[2].total;
let memoSession = {};
let memoMode = 'case';

function newDraft(mode) {
  const draft = {};
  for (const field of memoFields) draft[field] = '';
  draft.pending = '0';
  if (mode === 'custom') return draft;
  const [growth, discount] = progress[27].values;
  return Object.assign(draft, {
    company: '贵州茅台 · 600519', date: '2025-04-03', source: '2024 年报第 5、21、63、66 页，4 月 3 日收盘价',
    price: String(researchPrice), eps: String(baseEPS), payout: '75', pending: '27.624',
    growth: String(growth), discount: String(discount), terminal: '3'
  });
}

function loadDraft(mode, raw) {
  const clean = newDraft(mode);
  for (const field of memoFields) {
    if (typeof raw?.[field] === 'string') clean[field] = raw[field].slice(0, 2000);
  }
  return clean;
}

function readNotebook() {
  try {
    const data = JSON.parse(localStorage.getItem(memoKey));
    if (!data) return;
    for (const key of ['case', 'custom']) {
      if (data[key]) memoSession[key] = loadDraft(key, data[key]);
    }
    if (data.snapshot) memoSession.snapshot = loadDraft('case', data.snapshot);
    memoSession.revealed = data.revealed === true;
  } catch {
    // 无本地存储时仍可在本页书写和下载。
  }
}

function saveNotebook() {
  try {
    localStorage.setItem(memoKey, JSON.stringify(memoSession));
    $('memo-state').textContent = '已保存在当前浏览器';
  } catch {
    $('memo-state').textContent = '仅当前页面保留，请下载笔记';
  }
}

function evaluateDraft(draft) {
  const inputs = {};
  const required = ['price','eps','payout','pending','growth','discount','terminal'];
  for (const key of required) {
    const text = draft[key].trim();
    const value = Number(text);
    if (!text || !Number.isFinite(value)) return { error: '填齐价格和六项模型输入，就能比较三种情景。' };
    inputs[key] = value;
  }
  const { price, eps, payout, pending, growth, discount, terminal } = inputs;
  if (price <= 0 || pending < 0) return { error: '参考价必须为正，待收股息不能为负。无待收股息请填 0。' };
  if (eps <= 0 || payout <= 0 || payout > 100) {
    return { error: '这套股息模型不适用。请先核实常态盈利与可持续派息能力，再决定是否用 DDM。仍可记录证据与疑问。' };
  }
  if (growth <= -97 || terminal <= -100 || discount <= 1 || discount - 1 <= terminal) {
    return { error: '情景无法折现。三个情景的折现率都须为正且高于永续增长率，增速须高于 −100%。请特别检查积极情景的折现率。' };
  }
  const cases = scenarioSet(growth/100, discount/100, eps, payout/100, pending, terminal/100);
  for (const scenario of cases) {
    if (!Number.isFinite(scenario.result?.total)) return { error: '计算超出有效范围，请检查输入的单位和数量级。' };
  }
  return { price, cases };
}

function readMemoFields() {
  const draft = memoSession[memoMode];
  for (const key of memoFields) draft[key] = $('memo-' + key).value;
  const value = evaluateDraft(draft);
  const box = $('memo-range');
  if (value.error) box.innerHTML = warning(value.error);
  else box.innerHTML = valuationRange(value.cases, value.price);
  $('memo-feedback').textContent = '';
  saveNotebook();
}

function memoText(draft) {
  const analysis = evaluateDraft(draft);
  const lines = [
    '研究对象　' + draft.company, '研究日　' + draft.date, '资料与页码　' + draft.source,
    '参考价 ' + draft.price + ' 元，常态 EPS ' + draft.eps + ' 元，派息比例 ' + draft.payout + '%',
    '待收旧年度股息 ' + draft.pending + ' 元，假设 0.25 年后支付。',
    '未来五年每股盈利年增速 ' + draft.growth + '%，股权折现率 ' + draft.discount + '%，永续增长 ' + draft.terminal + '%。'
  ];
  if (analysis.error) {
    lines.push(analysis.error);
  } else {
    for (const c of analysis.cases) {
      lines.push(c.name + '情景　增长 ' + rateText(c.growth) + '，折现 ' + rateText(c.rate) + '，每股模型值 ' + yuan(c.result.total));
    }
  }
  lines.push('', '经营证据与假设依据', draft.evidence, '', '我的估值判断', draft.judgment, '', '推翻条件与核验日期', draft.risk);
  return lines.join('\n');
}

function verifiedRows() {
  const previous = statements[2];
  const actual = reviewYear;
  const rows = [];
  for (const [label, old, value] of [
    ['营业总收入', totalRevenue2024, actual.total],
    ['营业收入', previous.revenue, actual.revenue],
    ['归母净利润', previous.earnings, actual.earnings],
    ['经营现金流净额', previous.cfo, actual.cfo]
  ]) {
    rows.push([label, number(old/1e8, 2), number(value/1e8, 2), percentText((value/old - 1)*100)]);
  }
  rows.push(['EPS（元）', number(previous.eps,2), number(actual.eps,2), percentText((actual.eps / previous.eps - 1)*100)]);
  return rows;
}

function operatingReview() {
  const old = statements[2];
  const actual = reviewYear;
  const tons = actual.tons / old.tons - 1;
  const averageRevenue = (actual.wine / actual.tons) / (old.wine / old.tons) - 1;
  const sales = actual.wine / old.wine - 1;
  const adjusted = actual.cfo - actual.deposit;
  const change = adjusted / (old.cfo - old.deposit) - 1;
  return [
    '回到第 13 课。酒类销量同比 ' + percentText(tons * 100) + '，平均吨收入 ' + percentText(averageRevenue * 100) +
      '，合起来酒类收入 ' + percentText(sales * 100) + '。如果只押注销量，就会漏掉产品组合与单位收入的变化。',
    '回到第 14 课。存款行从 +' + number(old.deposit / 1e8, 2) + ' 亿变为 ' + signed(actual.deposit / 1e8, 2) +
      ' 亿。两年都剔除这行，2025 年经营现金流约为 ' + number(adjusted / 1e8, 2) + ' 亿元，同比 ' + percentText(change * 100) + '。再区分金融业务和卖酒回款。'
  ];
}

function revealReport() {
  const box = $('memo-check');
  box.replaceChildren();
  if (memoMode !== 'case') return;
  if (!memoSession.snapshot) {
    box.innerHTML = '<p>先写下判断和反例。保存后会保留一份不能改写的原始判断，后续可继续编辑草稿。</p><button id="freeze" class="primary">保存原始判断</button>';
    $('freeze').onclick = () => {
      const draft = memoSession.case;
      const value = evaluateDraft(draft);
      if (value.error) {
        $('memo-feedback').textContent = value.error;
        return;
      }
      for (const field of ['evidence','judgment','risk']) {
        if (!draft[field].trim()) {
          $('memo-feedback').textContent = '请写下依据、结论和会让你改变判断的证据。可以保留不确定性。';
          $('memo-' + field).focus();
          return;
        }
      }
      memoSession.snapshot = { ...draft };
      saveNotebook();
      revealReport();
      $('reveal').focus();
    };
    return;
  }
  box.innerHTML = '<details><summary>查看原始判断 · 只读</summary><div class="snapshot" id="original"></div></details>';
  $('original').textContent = memoText(memoSession.snapshot);
  if (!memoSession.revealed) {
    box.insertAdjacentHTML('beforeend', '<button id="reveal" class="primary">揭晓 2025 年报</button>');
    $('reveal').onclick = () => {
      memoSession.revealed = true;
      saveNotebook();
      revealReport();
      $('memo-check').scrollIntoView({block: 'start'});
    };
    return;
  }
  const source = references.mtNext[1];
  const estimate = baseEPS * (1 + Number(memoSession.snapshot.growth) / 100);
  const gap = (totalRevenue2024 * 1.09 - reviewYear.total) / 1e8;
  box.insertAdjacentHTML('beforeend', `<h3>对照 2025 年报</h3>
    ${table(['合并口径','2024 年','2025 年','同比'], verifiedRows())}
    <p>除每股收益外均为亿元。2024 年报所列目标是营业总收入增长约 9%，按此计算约 1,898.17 亿元。实际低约 ${number(gap, 2)} 亿元。</p>
    ${note('原始假设对应首年 EPS 约 ' + yuan(estimate) + '，实际 ' + yuan(reviewYear.eps) + '，相差 ' + signed(reviewYear.eps - estimate, 2) + ' 元。')}
    <h3>回到业务，解释误差</h3>
    <p>${operatingReview().join('</p><p>')}</p>
    <p>首年偏差只能检验部分假设，无法用一年业绩判定五年估值对错。</p>
    <div class="sources"><a href="${source}" target="_blank" rel="noopener noreferrer">核对 2025 年报第 6、10、61、64 页 ${icon('external')}</a></div>`);
}

function downloadMemo() {
  const draft = memoSession[memoMode];
  const lines = ['# 公司研究笔记', ''];
  function addBlock(title, text) {
    lines.push('## ' + title, '');
    for (const line of text.split('\n')) lines.push('    ' + line);
    lines.push('');
  }
  if (memoMode === 'case' && memoSession.snapshot) addBlock('原始判断', memoText(memoSession.snapshot));
  addBlock('当前草稿', memoText(draft));
  if (memoMode === 'case') {
    lines.push('[2024 年报](' + references.mt[1] + ') · [研究日行情](' + references.mtQuote[1] + ')', '');
    if (memoSession.revealed) {
      const rows = verifiedRows().map(row => row.join('　'));
      addBlock('事后核验（亿元，EPS 除外）', ['指标　2024 年　2025 年　同比', ...rows].join('\n'));
      addBlock('回到业务，解释误差', operatingReview().join('\n'));
      lines.push('[2025 年报](' + references.mtNext[1] + ')', '');
    }
  }
  addBlock('复盘与下一步', draft.review);
  lines.push('情景估值采用两阶段税前股息折现。仅供研究练习，不构成投资建议。');
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'Market-Lab-' + memoMode + '-' + (draft.date || 'notes') + '.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}


function switchNotebook(mode) {
  memoMode = mode;
  if (!memoSession[mode]) memoSession[mode] = newDraft(mode);
  const draft = memoSession[mode];
  const preset = mode === 'case';
  for (const button of $('memo-switch').children) {
    button.setAttribute('aria-pressed', button.dataset.mode === mode);
  }
  for (const key of memoFields) $('memo-' + key).value = draft[key];
  for (const key of ['company','date','source','price','eps','pending']) {
    $('memo-' + key).readOnly = preset;
  }
  $('memo-import').hidden = !preset;
  $('memo-intro').textContent = preset
    ? '先停在研究日。锁定已披露的每股收益、分红预案与收盘价，改动你对未来的假设。'
    : '请用同一研究日能取得的资料。自选公司保留一份草稿，换公司前可先下载。';
  readMemoFields();
  revealReport();
}

function showNotebook() {
  const html = `<div class="tool-body" id="memo-form">
    <div id="memo-switch">
      <button data-mode="case">贵州茅台案例</button><button data-mode="custom">自选公司</button>
    </div>
    <p id="memo-intro"></p>
    <div class="fields">
      <label class="company-field">企业与代码<input id="memo-company" placeholder="公司简称 · 代码" maxlength="90"></label>
      <label>研究日<input type="date" id="memo-date"></label>
      <label class="full-field">资料与页码<textarea id="memo-source" rows="2" placeholder="年报版本、页码、行情来源" maxlength="600"></textarea></label>
      ${numericField('memo-price','参考价 · 元')}
      ${numericField('memo-eps','常态 EPS · 元')}
      ${numericField('memo-payout','假设派息比例 %')}
      ${numericField('memo-pending','待收旧年度股息 · 元 / 股')}
    </div>
    <h3>比较三组假设</h3>
    <p>旧年度待收股息假设在三个月后支付。第一笔新年度股息在一年后支付。保守情景把增长调低 3 个百分点、折现调高 1 个百分点，积极情景反过来。</p>
    <div class="fields three">
      ${numericField('memo-growth','前五年 EPS 增长 %')}
      ${numericField('memo-discount','股权折现率 %')}
      ${numericField('memo-terminal','永续增长 %')}
    </div>
    <div id="memo-range" aria-live="polite"></div>
    <button class="inline-link" id="memo-import">重新带入第 28 课的假设</button>
    <h3>写下判断</h3>
    <label>经营证据与假设依据<textarea id="memo-evidence" rows="3" maxlength="2000" placeholder="增长来自销量、产品组合还是提价？哪一行现金流能交叉验证？"></textarea></label>
    <label>我的估值判断<textarea id="memo-judgment" rows="3" maxlength="2000" placeholder="价格要求怎样的增长？哪一个假设最脆弱？也可以写暂时无法判断的原因。"></textarea></label>
    <label>推翻条件与下次核验日期<textarea id="memo-risk" rows="2" maxlength="2000" placeholder="出现什么数据就需要改判？到哪一份报告里找？"></textarea></label>
    <div id="memo-check"></div>
    <p id="memo-feedback" role="status"></p>
    <label>复盘与下一步<textarea id="memo-review" rows="3" maxlength="2000" placeholder="误差来自业务、模型还是数据？下次要核对什么？"></textarea></label>
    <div class="tool-actions"><span id="memo-state"></span><button id="memo-download" class="primary">下载 Markdown 笔记</button></div>
  </div>`;
  showDialog('独立研究笔记', html);
  $('memo-switch').onclick = event => {
    const target = event.target.closest('button');
    if (target) switchNotebook(target.dataset.mode);
  };
  $('memo-import').onclick = () => {
    const draft = newDraft('case');
    for (const key of ['growth','discount','payout','terminal']) $('memo-' + key).value = draft[key];
    readMemoFields();
  };
  $('memo-download').onclick = downloadMemo;
  $('memo-form').oninput = readMemoFields;
  switchNotebook(memoMode);
}

function showContracts() {
  const [dayIndex, initialMetric] = progress[25].values;
  const { day, rows } = flowDetails[dayIndex];
  const body = [];
  for (const [strike, calls, callOI, , puts, putOI, putChange] of rows) {
    const label = `<label><input type="checkbox" value="${strike}" checked> ${strike}</label>`;
    body.push([label,number(calls),number(puts),number(callOI),number(putOI),signed(putChange)]);
  }
  const html = `<div class="tool-body">
    <p>2025-${day} · IO2504 全部 ${rows.length} 个行权价，数量均为手。勾选纳入统计的档位。最后一列是当日认沽持仓相对上一交易日的变化。</p>
    <div class="audit-menu" id="scope">
      <button data-scope="all">全部档位</button><button data-scope="near">课中 9 档</button>
      <button data-scope="one">只看 3850</button><button data-scope="none">清空选择</button>
    </div>
    <div id="scope-result" aria-live="polite"></div>
    <div id="contracts">${table(['行权价','购成交','沽成交','购持仓','沽持仓','沽增减'], body)}</div>
    <div id="scope-tip"></div>
    <p>先分别合计认沽与认购，再用前者除以后者。只统计 3650 至 4050 的九档会漏掉两翼。单档成交和持仓排名都不能直接给出方向。</p>
    <div class="sources">${sourceLinks({sources:['archive']})}</div>
  </div>`;
  showDialog('逐档核算 PCR', html);
  const checks = $('contracts').querySelectorAll('input');
  function formatRatio(puts, calls) {
    if (calls === 0) return '无定义';
    return number(puts/calls, 3);
  }
  function updateTotals() {
    const selected = [];
    let topVolume = 0;
    let topOpen = 0;
    for (let i = 0; i < checks.length; i++) {
      if (!checks[i].checked) continue;
      selected.push(rows[i]);
      topVolume = Math.max(topVolume, rows[i][4]);
      topOpen = Math.max(topOpen, rows[i][5]);
    }
    const total = sumContracts(selected);
    const volume = formatRatio(total.puts,total.calls);
    const open = formatRatio(total.putOI,total.callOI);
    const amounts = [
      '成交 PCR　'+number(total.puts)+' ÷ '+number(total.calls)+' = '+volume,
      '持仓 PCR　'+number(total.putOI)+' ÷ '+number(total.callOI)+' = '+open
    ];
    $('scope-result').innerHTML = note('已选 '+total.count+' 档<br><b>'+amounts[initialMetric]+'</b><br>'+amounts[1-initialMetric]);
    const summary = [];
    if (topVolume > 0) {
      const strikes = selected.filter(row => row[4] === topVolume).map(row => row[0]);
      summary.push('认沽成交最多在 ' + strikes.join('、') + '，共 ' + number(topVolume) + ' 手。');
    }
    if (topOpen > 0) {
      const strikes = selected.filter(row => row[5] === topOpen).map(row => row[0]);
      summary.push('认沽持仓最多在 ' + strikes.join('、') + '，共 ' + number(topOpen) + ' 手。');
    } else if (total.count > 0) {
      summary.push('所选档位没有未平仓认沽。');
    } else {
      summary.push('请勾选至少一个行权价，分母为零时比值没有定义。');
    }
    $('scope-tip').textContent = summary.join('');
  }
  $('scope').onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    const mode = button.dataset.scope;
    for (const input of checks) {
      const strike = Number(input.value);
      let include = false;
      if (mode === 'all') include = true;
      else if (mode === 'near') include = strike >= 3650 && strike <= 4050;
      else if (mode === 'one') include = strike === 3850;
      input.checked = include;
    }
    updateTotals();
    const first = $('contracts').querySelector('input:checked');
    const wrapper = $('contracts').querySelector('.tablebox');
    wrapper.scrollTop = 0;
    if (first) wrapper.scrollTop = Math.max(0, first.closest('tr').offsetTop - 54);
  };
  $('contracts').onchange = updateTotals;
  updateTotals();
}

readNotebook();
document.querySelector('.lab').addEventListener('click', event => {
  const button = event.target.closest('[data-tool]');
  if (!button) return;
  if (button.dataset.tool === 'iv') showQuote(button);
  if (button.dataset.tool === 'memo') showNotebook();
  if (button.dataset.tool === 'balance') showBalance();
  if (button.dataset.tool === 'business') showBusiness();
  if (button.dataset.tool === 'contracts') showContracts();
});
