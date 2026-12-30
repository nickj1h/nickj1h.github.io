'use strict';

// 每个回合先展示当天信息。提交仓位变化后才开放下一天，不接入行情或交易服务。
const tape = [
  { o: 1960, h: 2030, l: 1950, c: 2000, vol: 12, title: '门店客流增加', news: '昨天收于 20.40 元。今天开盘更低，收盘却高于开盘。开局持有 300 股，另有 4,000 元现金。先算算股票占总资产的比例。', lesson: 4 },
  { o: 2010, h: 2160, l: 1990, c: 2100, vol: 21, title: '新品销量超出预期', news: '门店公布首周销量，但没有披露折扣和原料成本。销量上升能让你直接推断利润也按相同比例增长吗？', lesson: 6 },
  { o: 2160, h: 2280, l: 2070, c: 2200, vol: 24, title: '公布年度利润', news: '每股收益从 2 元涨到 4 元。用今天的报价除以 4 元，先算出报表市盈率，再想想还有什么信息值得核对。', lesson: 7 },
  { o: 2140, h: 2160, l: 1970, c: 2020, vol: 32, title: '报表附注受到关注', news: '每股 4 元收益中，2 元来自出售旧楼。若单列这笔收益，剩余盈利的估值倍数会如何变化？', lesson: 12 },
  { o: 1950, h: 2030, l: 1810, c: 1840, vol: 29, title: '消费板块普遍回落', news: '其他消费公司也在下跌。看看持仓股数如何改变账户损失，再对比股票自身的跌幅。', lesson: 10 },
  { o: 1810, h: 1960, l: 1780, c: 1920, vol: 17, title: '价格出现反弹', news: '收盘回到了 19.20 元。上一次高点是 22 元。要回到那个价位，股价从这里还需要上涨约 14.58%。', lesson: 11 },
  { o: 1980, h: 2130, l: 1920, c: 2080, vol: 24, title: '部分大客户提前回款', news: '上季度已确认的应收款转成现金。这会增加本期经营现金流，但同一批销售不能再确认一次收入。', lesson: 6 },
  { o: 2110, h: 2190, l: 2010, c: 2040, vol: 16, title: '第八日收盘', news: '对照两条资产路径，找出哪一次调整对结果影响最大。不同持仓下，即使面对同一组价格，收益与回撤也会不同。', lesson: 11 }
];
const replayKey = 'market-replay.v1';
const initialAccount = { cash: 400000, shares: 300, total: 1000000, peak: 1000000, loss: 0 };

function stepAccount(account, day, delta) {
  const today = tape[day];
  const tomorrow = tape[day + 1];
  if (!tomorrow || ![-100, 0, 100].includes(delta)) return null;
  const cash = account.cash - delta * today.c;
  const shares = account.shares + delta;
  if (cash < 0 || shares < 0) return null;
  const total = cash + shares * tomorrow.c;
  const peak = Math.max(account.peak, total);
  const loss = Math.max(account.loss, 1 - total / peak);
  return { cash, shares, total, peak, loss };
}

function replayTimeline(decisions) {
  const rows = [{ portfolio: initialAccount, benchmark: initialAccount }];
  for (const change of decisions) {
    const day = rows.length - 1;
    const prev = rows[day];
    const portfolio = stepAccount(prev.portfolio, day, change);
    if (!portfolio) break;
    const benchmark = stepAccount(prev.benchmark, day, 0);
    rows.push({ portfolio, benchmark });
  }
  return rows;
}

function restoreReplay() {
  try {
    const saved = JSON.parse(localStorage.getItem(replayKey));
    if (Array.isArray(saved) && saved.length < tape.length) {
      const timeline = replayTimeline(saved);
      if (timeline.length === saved.length + 1) return saved;
    }
  } catch {}
  return [];
}

let decisions = restoreReplay();

function marketFigure(day) {
  const ypos = price => 202 - (price - 1750) * 0.32;
  let drawing = '';
  for (const price of [1800, 1900, 2000, 2100, 2200, 2300]) {
    const y = ypos(price);
    drawing += `<path class="guide-line" d="M45 ${y}H491"/><text x="34" y="${y + 5}" text-anchor="end">${price / 100}</text>`;
  }
  drawing += '<path class="guide-line" d="M45 214H491"/><text x="34" y="240" text-anchor="end">量</text>';
  for (let i = 0; i < tape.length; i++) {
    const x = 74 + 55 * i;
    drawing += `<text x="${x}" y="282" text-anchor="middle">D${i + 1}</text>`;
    if (i > day) {
      drawing += `<text x="${x}" y="115" text-anchor="middle">·</text>`;
      continue;
    }
    const d = tape[i];
    const shade = d.c > d.o ? 'rising' : 'falling';
    drawing += `<g class="${shade}">
      <path stroke="currentColor" stroke-width="2" d="M${x} ${ypos(d.h)}V${ypos(d.l)}"/>
      <rect fill="currentColor" x="${x-11}" y="${ypos(Math.max(d.o,d.c))}" width="22" height="${Math.abs(ypos(d.c)-ypos(d.o))}"/>
      <rect fill="currentColor" opacity=".55" x="${x-11}" y="${258 - d.vol * 1.2}" width="22" height="${d.vol * 1.2}"/></g>`;
  }
  return chart('模拟 K 线和成交量，已揭晓 ' + (day + 1) + ' 个交易日', drawing, 294);
}

function reviewFigure(rows) {
  const actual = rows.map(r => r.portfolio.total / 100);
  const base = rows.map(r => r.benchmark.total / 100);
  const min = Math.min(...actual, ...base) - 200;
  const max = Math.max(...actual, ...base) + 200;
  const y = n => 166 - 136 * (n - min) / (max - min);
  let drawing = '';
  for (const value of [min, 10000, max]) {
    drawing += `<path class="guide-line" d="M75 ${y(value)}H482"/><text x="62" y="${y(value)+5}" text-anchor="end">${number(value)}</text>`;
  }
  for (const values of [actual, base]) {
    const points = values.map((v, i) => (80 + i * 56) + ',' + y(v)).join(' ');
    const style = values === base ? 'benchmark' : 'price-line';
    drawing += `<polyline class="${style}" points="${points}"/>`;
  }
  for (let i = 0; i < rows.length; i++) {
    drawing += `<text x="${80 + i * 56}" y="195" text-anchor="middle">D${i + 1}</text>`;
  }
  return chart('绿实线是模拟账户，灰虚线是始终持有 300 股的账户，单位元', drawing, 206);
}

function percentChange(account) {
  return signed((account.total / initialAccount.total - 1) * 100, 2) + '%';
}

function accountView(rows) {
  const day = rows.length - 1;
  const account = rows[day].portfolio;
  const quotes = tape[day];
  const price = quotes.c;
  const previous = day === 0 ? 2040 : tape[day - 1].c;
  const change = signed((price - previous) / previous * 100, 2) + '%';
  const direction = quotes.c > quotes.o ? '阳线' : '阴线';
  const buyDisabled = account.cash < price * 100 ? ' disabled' : '';
  const sellDisabled = account.shares < 100 ? ' disabled' : '';
  const daily = account.total - rows[Math.max(0, day - 1)].portfolio.total;
  const weight = account.shares * price / account.total * 100;
  const start = day === 0 ? '初始资产' : '账户总资产';
  return `<div class="replay-screen">
    <section>
      <div class="quote row"><h3>一叶咖啡</h3><b>${money(price)}</b><span>${change} · ${direction}</span></div>
      <div class="ohlc-line">开 ${money(quotes.o)}　高 ${money(quotes.h)}　低 ${money(quotes.l)}　量 ${quotes.vol} 万股</div>
      ${marketFigure(day)}
      <div class="headline"><h3>${quotes.title}</h3><p>${quotes.news}</p><button class="bare" data-go="${quotes.lesson - 1}">回看第 ${pad(quotes.lesson)} 课 ${icon('right')}</button></div>
    </section>
    <section>
      <div class="account-head"><span>${start}</span><strong>${money(account.total)}</strong><span>本期变动 ${signed(daily / 100, 2)} 元</span></div>
      ${stats([['现金', money(account.cash)], ['股票持仓', account.shares + ' 股'], ['股票占比', number(weight, 1) + '%'], ['最大回撤', number(account.loss * 100, 2) + '%'], ['累计收益率', percentChange(account)]])}
      <div class="trade"><h3>下一天，你想持有多少股？</h3>
        <div class="trade-buttons">
          <button class="outline" data-trade="-100"${sellDisabled}>卖 100 股</button>
          <button class="outline" data-trade="0">不变</button>
          <button class="outline" data-trade="100"${buyDisabled}>买 100 股</button>
        </div>
        <p>点击后按本日收盘价调整持仓，并揭晓下一天。每 100 股需 ${money(price * 100)}，现金或股份不足时无法操作。</p>
      </div>
    </section>
  </div>`;
}

function actionLabel(change) {
  if (change === 100) return '买 100 股';
  if (change === -100) return '卖 100 股';
  return '不变';
}

function reportView(rows) {
  const { portfolio, benchmark } = rows[rows.length - 1];
  const difference = (portfolio.total - benchmark.total) / 100;
  const history = [];
  let largest = 0;
  let selected = 0;
  for (let i = 0; i < decisions.length; i++) {
    const previous = rows[i].portfolio;
    const next = rows[i + 1].portfolio;
    const gain = (next.total - previous.total) / 100;
    const impact = (next.shares - 300) * (tape[i + 1].c - tape[i].c) / 100;
    history.push(['D' + (i + 1), actionLabel(decisions[i]), next.shares, signed(gain, 2)]);
    if (Math.abs(impact) > Math.abs(largest)) {
      largest = impact;
      selected = i;
    }
  }
  let reason = '你始终持有 300 股，两条路径完全重合。试着只改第一天的仓位，再比较回撤变化。';
  if (largest !== 0) {
    const selectedShares = rows[selected + 1].portfolio.shares;
    const move = (tape[selected + 1].c - tape[selected].c) / 100;
    reason = '与始终持有 300 股相比，单日损益差异最大的是第 ' + (selected + 1) + ' 天到第 ' + (selected + 2) + ' 天。持有 ' + selectedShares + ' 股，每股变动 ' + signed(move, 2) + ' 元，两者当期相差 ' + signed(largest, 2) + ' 元。';
  }
  return `<div class="replay-screen">
    <section>
      <h3>第 8 日收盘 · ${money(tape[7].c)}</h3>
      ${marketFigure(7)}
      ${table(['决策日', '操作', '操作后 / 股', '次日损益 / 元'], history)}
    </section>
    <section>
      <h3>两种持仓的资产变化</h3>
      <p>绿实线为你的账户，灰虚线为持有 300 股和 4,000 元现金不动。单位为元。</p>
      ${reviewFigure(rows)}
      ${table(['复盘指标', '你的账户', '持仓不变'], [
        ['期末资产', money(portfolio.total), money(benchmark.total)],
        ['收益率', percentChange(portfolio), percentChange(benchmark)],
        ['最大回撤', number(portfolio.loss * 100, 2) + '%', number(benchmark.loss * 100, 2) + '%']
      ])}
      <div class="headline"><h3>期末相差 ${signed(difference, 2)} 元</h3><p>${reason}</p><p>相同报价下，股数决定每天的损益幅度。一次回放无法证明一种操作方式更好。</p><button class="bare" data-go="10">回看复利与回撤 ${icon('right')}</button></div>
    </section>
  </div>`;
}

function renderReplay() {
  const rows = replayTimeline(decisions);
  const end = rows.length === tape.length;
  const dayTitle = end ? '八日复盘' : '第 ' + rows.length + ' / 8 日';
  const title = '行情回放 · ' + dayTitle;
  const panel = end ? reportView(rows) : accountView(rows);
  const actions = `<div class="replay-foot">
    <div class="row">
      <button class="bare" id="undo"${decisions.length === 0 ? ' disabled' : ''}>${icon('left')}撤回一步</button>
      <button class="bare" id="again"${decisions.length === 0 ? ' disabled' : ''}>${icon('reset')}重新开始</button>
    </div>
    <p>虚构行情，按已知收盘价即时成交，不计税费、滑点或分红。回撤按日末资产计算。消息与行情并列呈现，不能据此推断因果关系。</p>
  </div>`;
  if (!$('modal').open) {
    showDialog(title, panel + actions);
    $('modal').classList.add('wide');
  } else {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = panel + actions;
  }
  $('modal-body').scrollTop = 0;
  $('modal-title').setAttribute('tabindex', '-1');
  $('modal-title').focus({preventScroll:true});
  for (const button of $('modal-body').querySelectorAll('[data-trade]')) {
    button.onclick = () => {
      const delta = Number(button.dataset.trade);
      const next = stepAccount(rows.at(-1).portfolio, rows.length - 1, delta);
      if (!next) return;
      decisions.push(delta);
      updateReplay();
    };
  }
  $('undo').onclick = () => {
    decisions.pop();
    updateReplay();
  };
  $('again').onclick = () => {
    decisions = [];
    updateReplay();
  };
}

function updateReplay() {
  try {
    localStorage.setItem(replayKey, JSON.stringify(decisions));
  } catch {
    offline();
  }
  renderReplay();
}

$('replay').onclick = renderReplay;

function followReplayLink() {
  if (location.hash === '#replay') {
    renderReplay();
  } else if ($('modal').open && $('modal').classList.contains('wide')) {
    $('modal').close();
  }
}

$('modal').addEventListener('close', () => {
  if (location.hash === '#replay') history.replaceState(null, '', '#1');
});
window.addEventListener('hashchange', followReplayLink);
followReplayLink();
