'use strict';

const yuan = value => '¥' + number(value, 2);
const rateText = value => number(value * 100, 2) + '%';
const percentText = value => signed(value, 2) + '%';
const dateText = i => series[i].date.slice(5);
const dateRange = () => range('交易日 · 2025', 39, deadline, 1, anchor, dateText);
const security = initial => select('标的', ['贵州茅台', '沪深 300'], initial);
const strikeRange = initial => range('行权价', 0, strikes.length - 1, 1, initial, i => number(strikes[i].strike) + ' 点');
const marker = (name, data) => '<div class="data-band"><b>' + name + '</b><span>' + data + '</span></div>';
const stamp = label => marker('贵州茅台 · 600519', label);
const optionStamp = label => marker('沪深 300 · IO2504', label);
const choiceButton = (parameter, value, title) => `<button class="preset" data-set="${parameter}" data-to="${value}">${title}</button>`;

function linePanel(label, items, lines, config = {}) {
  const left = 63;
  const right = 472;
  const top = 21;
  const bottom = 186;
  const values = [];
  for (const line of lines) {
    for (const value of line.data) {
      if (value !== null) values.push(value);
    }
  }
  if (config.candles) {
    for (const candle of config.candles) values.push(candle.high, candle.low);
  }
  if (config.zero) values.push(0);
  const margin = Math.max((Math.max(...values) - Math.min(...values)) * 0.10, 0.01);
  const lower = config.min ?? Math.min(...values) - margin;
  const upper = config.max ?? Math.max(...values) + margin;
  const x = i => left + (right - left) * i / Math.max(1, items.length - 1);
  const y = v => bottom - (bottom - top) * (v - lower) / (upper - lower);
  let svg = '';
  const labels = config.levels ?? [upper, (upper + lower) / 2, lower];
  for (const val of labels) {
    const decimals = config.digits ?? 1;
    svg += `<path class="guide-line" d="M${left} ${y(val)}H${right}"/><text x="54" y="${y(val) + 5}" text-anchor="end">${number(val, decimals)}</text>`;
  }
  if (config.zero) svg += `<path class="ref-line" d="M${left} ${y(0)}H${right}"/>`;
  let baseline = bottom;
  if (config.candles) {
    baseline += 55;
    const maxVol = Math.max(...config.candles.map(c => c.volume));
    svg += '<text x="53" y="230" text-anchor="end">量</text>';
    config.candles.forEach((d, i) => {
      const position = x(i);
      let shade = 'flat';
      if (d.close > d.open) shade = 'rising';
      else if (d.close < d.open) shade = 'falling';
      const h = 40 * d.volume / maxVol;
      const start = y(Math.max(d.open, d.close));
      const body = Math.max(1.4, Math.abs(y(d.open) - y(d.close)));
      svg += `<g class="${shade}"><path d="M${position} ${y(d.high)}V${y(d.low)}" stroke="currentColor" stroke-width="1.4"/>
        <rect x="${position - 4}" y="${start}" width="8" height="${body}" fill="currentColor"/>
        <rect x="${position - 4}" y="${baseline - h}" width="8" height="${h}" fill="currentColor" opacity=".6"/></g>`;
    });
  }
  if (config.reference !== undefined) {
    svg += `<path class="ref-line" d="M${x(config.reference)} 14V${baseline}"/>`;
  }
  let legend = '';
  lines.forEach(({ name, data, hue, dots, probe }) => {
    const pts = [];
    const color = hue ?? 'var(--accent)';
    data.forEach((v, i) => {
      if (v === null) return;
      pts.push(x(i) + ',' + y(v));
      if (dots) svg += `<circle cx="${x(i)}" cy="${y(v)}" fill="${color}" r="3.5"/>`;
    });
    svg += `<polyline fill="none" stroke="${color}" stroke-width="3" points="${pts.join(' ')}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const point = probe ?? config.marker;
    if (point) {
      svg += `<circle cx="${x(point.position)}" cy="${y(point.value)}" fill="${color}" stroke="var(--paper)" stroke-width="2" r="6"/>`;
    }
    if (config.selected !== undefined) {
      const selected = config.selected;
      svg += `<circle cx="${x(selected)}" cy="${y(data[selected])}" fill="${color}" stroke="var(--paper)" stroke-width="2" r="6"/>`;
    }
    legend += '<span style="--key:' + color + '">' + name + '</span>';
  });
  const ticks = new Set([0, Math.floor((items.length - 1) / 2), items.length - 1]);
  for (const i of ticks) {
    svg += `<text x="${x(i)}" y="${baseline + 24}" text-anchor="middle">${items[i]}</text>`;
  }
  if (config.cursor && items.length > 1) {
    const width = (right - left) / (items.length - 1);
    for (let i = 0; i < items.length; i++) {
      const value = config.cursor.start + i;
      if (value < config.cursor.min) continue;
      const from = Math.max(left - 9, x(i) - width / 2);
      const to = Math.min(right + 9, x(i) + width / 2);
      svg += `<rect data-set="${config.cursor.param}" data-to="${value}" x="${from}" y="5" width="${to-from}" height="${baseline+25}" fill="transparent"><title>${items[i]}</title></rect>`;
    }
  }
  let prompt = '';
  if (config.atStart) prompt = '<div class="advance">' + choiceButton(0, 1, '推进到下一个交易日 ' + icon('arrow')) + '</div>';
  return '<div class="plot finance-plot"><div class="keys">' + legend + '</div>' + chart(label, svg, baseline + 34) + prompt + '</div>';
}

function rangeValues(low, high) {
  const items = [];
  for (let i = low; i <= high; i++) items.push(i);
  return items;
}

function spotSummary(row) {
  return '<p class="bar-values">开 ' + number(row.open,2) + '　高 ' + number(row.high,2) + '　低 ' + number(row.low,2) + '　收 ' + number(row.close,2) + '</p>';
}

function remainingDays(n) {
  const start = Date.parse(series[anchor + n].date);
  const expiry = Date.parse(series[deadline].date);
  return (expiry - start) / 86400000;
}

function dailyVolatility(n) {
  const rows = [];
  for (let i = 0; i <= n; i++) {
    const row = putPath[i];
    const days = remainingDays(i);
    const result = implied(row.future, 3850, days, row.close);
    let cell = '到期';
    if (!result.error) {
      cell = `<button class="preset" data-tool="iv" data-day="${i}">${rateText(result.vol)}</button>`;
    }
    rows.push([dateText(anchor + i), number(row.future, 1), number(row.close, 1), cell]);
  }
  let review = '';
  if (n === deadline - anchor) {
    const future = realized(deadline, n, 'indexClose');
    const past = realized(anchor, 20, 'indexClose');
    review = note('研究日前 20 个交易日的指数 HV 为 <b>' + rateText(past.annual) +
      '</b>，研究日这档 Put 的 IV 为 <b>' + rateText(baseIV) + '</b>。研究日收盘到交割日收盘，' +
      n + ' 条指数对数收益的年化样本波动率为 <b>' + rateText(future.annual) +
      '</b>。这只是事后的一条路径，首日跳跌影响很大。两段 HV 都按 √252 年化，IV 的剩余时间按自然日。');
  }
  return '<details><summary>逐日对照收盘与 IV</summary>' +
    table(['日期','IF 收盘','Put 收盘','年化 IV'], rows) +
    '<p>点选 IV 复算。每天用 IF2504 近似远期、2% 假设利率和实际剩余自然日。深度实值时，报价的小误差可能显著改变 IV。到期当天无法反推。</p>' + review + '</details>';
}

function scenarioSet(growth, rate, eps = baseEPS, payout = .75, stub = 27.624, terminal = .03) {
  const cases = [
    ['保守', growth - .03, rate + .01],
    ['基准', growth, rate],
    ['积极', growth + .03, rate - .01]
  ];
  return cases.map(([name, g, r]) => ({ name, growth: g, rate: r, result: dividendModel(g, r, terminal, eps, payout, stub) }));
}

function valuationRange(cases, price) {
  const rows = [];
  for (const item of cases) {
    let amount = '不收敛';
    if (item.result) amount = yuan(item.result.total);
    rows.push([item.name, rateText(item.growth), rateText(item.rate), amount]);
  }
  const actual = cases.map(c => c.result?.total);
  let badge = '至少一种情景不满足折现率高于永续增速，无法比较。';
  if (actual.every(Number.isFinite)) {
    if (price < actual[0]) badge = '参考价低于三个情景的模型值。';
    else if (price > actual[2]) badge = '参考价高于三个情景的模型值。';
    else badge = '参考价落在情景区间内。';
  }
  return table(['情景', '前五年增速', '折现率', '模型值'], rows) + note('参考价 <b>' + yuan(price) + '</b>。' + badge);
}

const scenarioGrowth = () => range('前五年增长', 0, 220, 1, 80, v => number(v / 10, 1) + '%');
const scenarioRate = initial => range('股权折现率', 6, 12, 1, initial, v => v + '%');

models.push(
  {
    controls: [
      select('酒类销量同比', ['0%', '+5%', '+10%', '+13.73%'], 3),
      range('平均吨收入同比', -50, 100, 1, 0, n => signed(n/10, 1) + '%')
    ],
    view([i, mix]) {
      const volume = [0, .05, .10, .1373][i];
      const sales = (1 + volume) * (1 + mix/1000) - 1;
      const rows = statements.map(s => [s.year, number(s.revenue/1e8, 2), number(s.earnings/1e8, 2), number(s.core/1e8, 2)]);
      return {
        before: stamp('合并报表 · 亿元') + table(['年度','营业收入','归母','扣非归母'], rows) +
          barChart([['销量增速', volume*100, number(volume*100, 2)], ['收入增速', sales*100, number(sales*100, 2)]], 26, '%'),
        after: note('酒类收入模拟增速 <b>' + percentText(sales*100) + '</b>，年报披露 +15.89%。') +
          '<button class="inline-link" data-tool="balance">对照资产负债表找证据 ↗</button>',
        pass: i === 3 && Math.round(sales * 10000) === 1589,
        feedback: '销量变化 ' + rateText(volume) + '，平均吨收入变化 ' + signed(mix/10,1) + '%，酒类收入变化 ' + percentText(sales*100) + '。'
      };
    }
  },
  {
    controls: [select('合并经营现金流', ['报表原数','剔除存款行']), select('购建付现', ['扣除前','扣除后'])],
    view([deposits, investment]) {
      const amounts = [];
      const rows = statements.map(s => {
        let result = s.cfo;
        if (deposits) result -= s.deposit;
        if (investment) result -= s.capex;
        amounts.push(result);
        return [s.year, number(s.cfo/1e8,2), signed(s.deposit/1e8,2), number(s.capex/1e8,2)];
      });
      const change = (amounts[2] / amounts[1] - 1) * 100;
      return {
        before: stamp('合并现金流 · 亿元') + table(['年度','经营净额','存款行','购建付现'], rows) +
          barChart(amounts.map((v,i)=>[statements[i].year + ' 年',v/1e8,number(v/1e8,2)]), 1000, ' 亿'),
        after: note('所选口径下，2024 年同比 <b>' + percentText(change) + '</b>。剔除项目只用于观察敏感性。') +
          '<button class="inline-link" data-tool="balance">追查预收款、票据和存货 ↗</button>',
        pass: deposits === 1 && investment === 0,
        feedback: '2023 年 ' + number(amounts[1]/1e8,2) + ' 亿元，2024 年 ' + number(amounts[2]/1e8,2) + ' 亿元，同比 ' + percentText(change) + '。'
      };
    }
  },
  {
    controls: [
      range('第三年末 PE', 12, 32, 1, 20, n => n + ' 倍'),
      range('目标年涨幅', 0, 20, 1, 8, n => n + '%'),
      range('假设 EPS 年增速', -100, 400, 1, 80, n => number(n/10, 1) + '%')
    ],
    view([pe, target, growth]) {
      const v = multipleScenario(growth/1000, pe, target/100);
      const diff = (v.yearly * 100) - target;
      return {
        before: stamp('2025-04-03 · 纯价格回报') +
          stats([['研究日收盘 / 静态 PE', '1,568.88 元 / 22.86 倍'],['第三年 EPS', yuan(v.finalEPS)],['第三年末情景价', yuan(v.end)],['年化价格回报', percentText(v.yearly*100)]]) +
          note('达到目标需要 EPS 每年增长 <b>' + rateText(v.needed) + '</b>，本例暂时排除股息。'),
        after: '<button class="inline-link" data-tool="business">用经营数据检验增长 ↗</button>',
        pass: pe === 20 && target === 8 && Math.abs(diff) <= 0.05,
        feedback: '要求增长 ' + rateText(v.needed) + '。情景股价年化变化 ' + percentText(v.yearly*100) + '，与所设目标相差 ' + number(Math.abs(diff),2) + ' 个百分点。'
      };
    }
  },
  {
    controls: [scenarioGrowth(), scenarioRate(8), range('永续增长', 0, 8, 1, 3, n => n + '%')],
    view([h, r, g]) {
      const v = dividendModel(h/1000, r/100, g/100);
      const band = stamp('两阶段 DDM · 税前每股');
      if (!v) {
        return { before: band + '<div class="feature"><strong>终值不收敛</strong>永续增长必须低于折现率。请返回经济上可持续的参数。</div>', pass:false, feedback:'折现率必须严格高于永续增长率。' };
      }
      const needed = growthForPrice(r/100, g/100);
      const gap = v.total - researchPrice;
      const terminalWeight = v.residual / v.total;
      const info = needed === null ? '超出反推范围' : rateText(needed);
      return {
        before: band + stats([['待发末期股息现值', yuan(v.pending)], ['五年股息现值', yuan(v.interim)], ['终值现值 · 占 ' + rateText(terminalWeight), yuan(v.residual)], ['模型合计', yuan(v.total)]]) +
          note('研究日价格 <b>¥1,568.88</b>，反推出前五年增长约 <b>' + info + '</b>。'),
        after: '<details><summary>展开逐年现金流</summary>' + table(['时点','预计股息','折算到今天'],v.dividends.map(d=>['第 ' + d.year + ' 年', yuan(d.dividend),yuan(d.present)])) + '</details>',
        pass: r === 8 && g === 3 && Math.abs(gap) <= 5,
        feedback: '模型值 ' + yuan(v.total) + '，与历史价相差 ' + signed(gap,2) + ' 元。终值占比 ' + rateText(terminalWeight) + '。'
      };
    }
  },
  {
    controls: [range('交易日 · 2025',30,deadline,1,anchor,dateText), select('均线窗口', ['5 日','10 日','20 日','30 日'], 2)],
    view([day, j]) {
      const length = [5,10,20,30][j];
      const row = series[day];
      const ids = rangeValues(day - 25, day);
      const mean = averageAt(day,length);
      const slope = mean - averageAt(day-1,length);
      const volume = row.volume / averageAt(day-1,5,'volume');
      const plot = linePanel('贵州茅台收盘与移动平均线，单位元。下方是逐日成交手数的相对高度。', ids.map(dateText), [
        { name: 'MA' + length + ' · 元', data: ids.map(i=>averageAt(i,length)), hue:'var(--gold)' }
      ], { candles:ids.map(i=>series[i]),digits:0,cursor:{param:0,start:ids[0],min:30} });
      return {
        before: stamp(row.date + ' · 不复权') + spotSummary(row) + plot +
          stats([['均价 / 日变化', yuan(mean) + ' / ' + signed(slope,2)],['当日 ' + number(row.volume) + ' 手 / 前 5 日均量', number(volume,2) + ' 倍']]),
        pass: day === anchor && length === 5 && slope < 0 && mean < row.close,
        feedback: '收盘 ' + yuan(row.close) + '，MA' + length + ' 为 ' + yuan(mean) + '，均线变化 ' + signed(slope,2) + ' 元，成交量为此前五日均量的 ' + number(volume,2) + ' 倍。'
      };
    }
  },
  {
    controls: [security(0),dateRange(),select('平滑期数',['6 期','14 期','21 期'],1)],
    view([asset, day, choice]) {
      const window = [6,14,21][choice];
      const key = asset === 0 ? 'close' : 'indexClose';
      const result = strengthAt(day, window, key);
      const ids = rangeValues(Math.max(window,day-23), day);
      const values = ids.map(i=>strengthAt(i,window,key).value);
      const label = asset === 0 ? '贵州茅台' : '沪深 300';
      const plot = linePanel(label + ' RSI 变化',ids.map(dateText),[{name:'RSI(' + window + ') · 0 至 100', data:values}], {min:0,max:100,levels:[100,70,30,0],digits:0,selected:ids.length-1});
      return {
        before: marker(label,series[day].date) + plot + stats([['平滑涨额 / 跌额', number(result.up,2) + ' / ' + number(result.down,2)], ['RSI(' + window + ')', number(result.value,2)]]),
        pass: day === anchor+1 && asset === 1 && window === 14,
        feedback: label + ' ' + dateText(day) + ' 的 RSI(' + window + ') = ' + number(result.value,2) + '。'
      };
    }
  },
  {
    controls: [security(0),dateRange(),select('收益条数',['5 日','10 日','20 日','30 日'],2)],
    view([asset,day,j]) {
      const key = asset === 0 ? 'close' : 'indexClose';
      const size = [5,10,20,30][j];
      const v = realized(day,size,key);
      const ids = rangeValues(Math.max(size,day-23),day);
      const value = ids.map(i=>100*realized(i,size,key).annual);
      const label = asset === 0 ? '贵州茅台' : '沪深 300';
      return {
        before: marker(label, series[day].date) +
          linePanel('滚动历史波动率百分数',ids.map(dateText),[{name:size + ' 日历史波动率 · 年化 %',data:value}],{selected:ids.length-1}) +
          stats([['日标准差 × √252',rateText(v.daily) + ' × 15.87'],['年化 HV', rateText(v.annual)]]),
        after: note(dateText(day-size) + ' 到 ' + dateText(day) + '，使用 ' + (size+1) + ' 个收盘价。'),
        pass: day === anchor && asset === 1 && size === 20,
        feedback: label + '最近 ' + size + ' 个交易日的年化历史波动率为 ' + rateText(v.annual) + '。'
      };
    }
  },
  {
    controls: [range('从 4 月 3 日推进',0,10,1,0,n=>n+' 个交易日')],
    view([n]) {
      const day = anchor + n;
      const stock = pathSince(anchor, day, 'close');
      const market = pathSince(anchor, day, 'indexClose');
      const excess = stock.net - market.net;
      const ticks = rangeValues(anchor, deadline).map(dateText);
      return {
        before: marker('累计价格涨跌 · %',series[day].date) +
          linePanel('茅台与沪深 300 同起点累计涨跌',ticks,[
            {name:'贵州茅台',data:stock.values},{name:'沪深 300',data:market.values,hue:'var(--gold)'}
          ],{min:-8,max:3,levels:[3,0,-4,-8],zero:true,selected:n,atStart:n === 0}) +
          table(['观察对象','累计涨跌','最大回撤'],[['贵州茅台',percentText(stock.net),rateText(stock.loss/100)],['沪深 300',percentText(market.net),rateText(market.loss/100)]]),
        after: note('茅台相对指数 <b>' + signed(excess,2) + ' 个百分点</b>。均以 4 月 3 日收盘为起点。'),
        pass: n === 1 && excess > 0,
        feedback: dateText(day) + ' 茅台 ' + percentText(stock.net) + '，沪深 300 ' + percentText(market.net) + '，相差 ' + signed(excess,2) + ' 个百分点。'
      };
    }
  },
  {
    controls: [strikeRange(3), select('对照字段', ['成交量','持仓量','收盘 IV'])],
    view([i,field]) {
      const s = strikes[i];
      const selected = ['成交','持仓','IV'][field];
      const rows = strikes.map((item,j)=>{
        let a = number(item.callVolume);
        let b = number(item.putVolume);
        if (field === 1) {
          a = number(item.callOI);
          b = number(item.putOI);
        } else if (field === 2) {
          a = rateText(implied(atm.forward,item.strike,15,item.call,false).vol);
          b = rateText(implied(atm.forward,item.strike,15,item.put).vol);
        }
        const active = i === j ? 'active' : '';
        const button = `<button class="pick-strike ${active}" data-set="0" data-to="${j}" aria-pressed="${i === j}" aria-label="选择行权价 ${item.strike}">${item.strike}</button>`;
        return [a,number(item.call,1),button,number(item.put,1),b];
      });
      const kind = s.strike > series[anchor].indexClose ? '实值' : '虚值';
      const costCents = Math.round(s.put * contractSize * 100);
      const info = 'IO2504-P-' + s.strike + ' 为' + kind + '认沽，成本 ' + number(costCents/100) + ' 元，成交 ' + number(s.putVolume) + ' 手，持仓 ' + number(s.putOI) + ' 手。';
      return {
        before: optionStamp('04-03 → 04-18 · 15 天') +
          '<div class="chain"><div class="chain-head"><span>认购 Call</span><span>现货 3,861.50</span><span>认沽 Put</span></div>' +
          table([selected,'收盘','行权价','收盘',selected],rows,'价格为点，成交及持仓为手。IV 为课程反推值。') + '</div>' + note(info),
        after: '<p class="footnote">Put 较上日持仓变化 ' + signed(s.putOI - s.prevOI) + ' 手。日结算 ' + number(s.putSettle,1) + ' 点。</p>' +
          '<button class="inline-link" data-tool="iv" data-strike="' + i + '">用这一档 Put 反推 IV ↗</button>',
        pass: costCents === 392000 && s.putVolume === 8929,
        feedback: info
      };
    }
  },
  {
    controls: [strikeRange(4),range('假设交割点位',34000,43000,2,38300,n=>number(n/10,1))],
    view([i,points]) {
      const row = strikes[i];
      const x = points / 10;
      const payoff = strikePayoff(row, x, 1);
      const levels = rangeValues(0,90).map(n=>3400+n*10);
      const data = levels.map(v=>strikePayoff(row,v,1).net / 10000);
      const graph = linePanel('一手认沽到期损益，万元，横轴为交割点位',levels,[
        {name:'净损益 · 万元 / 横轴为交割点位',data}
      ],{zero:true,marker:{position:(x-3400)/10,value:payoff.net/10000},digits:2});
      return {
        before: optionStamp('P-' + row.strike + ' · 一手') + graph +
          stats([['权利金 / 行权额',yuan(payoff.cost)+' / '+yuan(payoff.gross)],['到期净损益',signed(payoff.net,2)+' 元']]),
        after: choiceButton(1, Math.round(payoff.breakEven*10), '定位盈亏平衡点 ' + number(payoff.breakEven,1)),
        pass: row.strike === 3850 && Math.abs(payoff.net)<.01,
        feedback: '交割点位 ' + number(x,1) + '，行权额 ' + yuan(payoff.gross) + '，扣除权利金后净损益 ' + signed(payoff.net,2) + ' 元。'
      };
    }
  },
  {
    controls: [range('试算 IV',500,3500,1,2000,n=>number(n/100,2)+'%'),range('认沽报价 · 点',200,800,2,392,n=>number(n/10,1))],
    view([guess,points]) {
      const price = points/10;
      const result = implied(atm.forward,3850,15,price);
      const estimate = black76(atm.forward,3850,15,guess/10000);
      const error = estimate-price;
      const levels = rangeValues(5,35);
      const curve = levels.map(v=>black76(atm.forward,3850,15,v/100));
      const trace = result.trace.slice(1,12).map(step => {
        const mid = Math.round(step.vol * 10000);
        let action = number(step.vol * 100, 2) + '%';
        if (mid >= 500 && mid <= 3500) action = choiceButton(0, mid, action);
        return [number(step.lo*100,2)+'–'+number(step.hi*100,2), action, number(step.quote,3)];
      });
      let direction = '已贴近目标报价';
      if (error > .03) direction = '模型价偏高，降低试算 IV';
      if (error < -.03) direction = '模型价偏低，提高试算 IV';
      return {
        before: optionStamp('3850 沽 · 2025-04-03') +
          '<p class="bar-values">F 3,861.6　K 3,850　T 15/365　r 2%（假设）</p>' +
          linePanel('横轴为试算年化 IV 百分数，纵轴为期权点数',levels,[
            {name:'模型价 · 点',data:curve,probe:{position:guess/100-5,value:estimate}},
            {name:'报价 · 横轴 IV %',data:levels.map(()=>price),hue:'var(--gold)',probe:{position:guess/100-5,value:price}}
          ],{digits:0,reference:guess/100-5}) +
          stats([['试算价 / 报价',number(estimate,3)+' / '+number(price,1)+' 点'],['误差',signed(error,3)+' 点']]) +
          note(direction + '。' + (points === 392 ? '报价取真实收盘。' : '已切换到假设报价。')),
        after: '<details class="iterations"><summary>查看二分过程与结果</summary><p>从 0% 至 100% 开始，首轮中点为 50%，下表从第二轮起列出。点中点可载入，滑块最小步长 0.01 个百分点。</p>' +
          table(['区间 %','中点','模型点数'],trace) + note('收敛到 <b>' + number(result.vol*100,3) + '%</b>，剩余期限波动尺度约 ' + rateText(result.vol*Math.sqrt(15/365)) + '。') +
          '</details><button class="inline-link" data-tool="iv">用自己的报价反推 IV ↗</button>',
        pass: points === 392 && Math.abs(error)<=.03,
        feedback: '目标 ' + number(price,1) + ' 点，试算 ' + number(estimate,3) + ' 点。' + direction + '，误差 ' + signed(error,3) + ' 点。'
      };
    }
  },
  {
    controls: [
      range('远期变动 · 点',-100,100,5,-20,n=>signed(n)),
      range('IV 变动 · 百分点',-8,12,1,0,n=>signed(n)),
      range('流逝自然日',0,10,1,1,n=>n+' 天')
    ],
    view([move,vol,time]) {
      const v = stressPut(move,vol,time);
      const numbers = [v.direction,v.varianceMove,v.time,v.approx,v.change];
      const rows = ['方向与曲率','波动变化','时间流逝','三项近似合计','模型重算差额'].map((name,i)=>[name,signed(numbers[i],3),signed(numbers[i]*100,2)]);
      return {
        before: optionStamp('3850 沽 · 情景模拟') +
          table(['损益归因','点数','元 / 手'],rows) + note('新 IV <b>' + rateText(baseIV+vol/100) + '</b>，剩余 ' + (15-time) + ' 天。认沽从 39.20 变为 <b>' + number(v.projected,3) + ' 点</b>。'),
        pass: move === -20 && time === 1 && Math.abs(100*v.change+370)<1,
        feedback: '三项近似 ' + signed(v.approx*100,2) + ' 元，联合重定价 ' + signed(v.change*100,2) + ' 元 / 手。'
      };
    }
  },
  {
    controls: [
      select('切片',['同到期','同执行价']),
      range('取样位置',0,8,1,4,i=>number(strikes[i].strike))
    ],
    tenorControl: range('到期月份',0,2,1,0,i=>tenorQuotes[i].expiry),
    view([mode,i]) {
      const wing = mode === 0;
      let items = [];
      let label;
      let extra;
      let j = i;
      if (wing) {
        items = strikes.map(s=>{
          const put = s.strike < atm.forward;
          const price = put ? s.put : s.call;
          const type = put ? '沽' : '购';
          const iv = implied(atm.forward,s.strike,15,price,put).vol;
          return { x:s.strike, title:s.strike+type, iv, price, volume:put ? s.putVolume : s.callVolume };
        });
        label = '同到期 · 横轴为行权价';
        extra = '3,850 沽基准 ' + rateText(baseIV) + '。取远期下方 Put、上方 Call。';
      } else {
        j = Math.min(i,2);
        items = tenorQuotes.map(t=>({
          x:t.days+' 天', title:t.code + ' 3850 沽', iv:implied(t.forward,3850,t.days,t.premium).vol, price:t.premium, volume:t.volume
        }));
        label = '同一行权价 · 横轴为剩余天数';
        extra = '各月 IF 收盘分别为 3,861.6、3,855.8、3,837 点。月份间价内外程度略有差别。';
      }
      const item = items[j];
      const diff = (item.iv-baseIV)*100;
      const graph = linePanel('横轴按样本等距排列，纵轴为年化 IV 百分数',items.map(t=>t.x),[
        {name:'年化 IV % · '+label,data:items.map(t=>t.iv*100),dots:true}
      ], {selected:j,cursor:{param:1,start:0}});
      return {
        before: marker('2025-04-03',item.title) + graph +
          stats([['收盘 / 成交',number(item.price,1)+' 点 / '+number(item.volume)+' 手'],['IV / 与 4 月 3850 沽差',rateText(item.iv)+' / '+signed(diff,2)+' 个百分点']]),
        after: '<p class="footnote">' + extra + ' 横轴等距显示各样本。</p>',
        pass: wing && i === 1,
        feedback: item.title + ' 的 IV 为 ' + rateText(item.iv) + '，与 4 月 3,850 沽相差 ' + signed(diff,2) + ' 个百分点。'
      };
    }
  },
  {
    controls: [select('交易日',['04-02','04-03','04-07','04-18'],1),select('PCR 口径',['成交','持仓'])],
    view([i,kind]) {
      const row = flows[i];
      const puts = kind === 0 ? row.puts : row.putOI;
      const calls = kind === 0 ? row.calls : row.callOI;
      const ratio = calls > 0 ? number(puts/calls,3) : '无定义';
      const values = flows.map(f=>[f.day,number(f.puts/f.calls,3),f.callOI>0 ? number(f.putOI/f.callOI,3) : '无定义']);
      const units = kind === 0 ? '成交' : '持仓';
      return {
        before: optionStamp(row.count + ' 档 · 2025-' + row.day) + table(['月份内合计','成交 PCR','持仓 PCR'],values) +
          barChart([['Put '+units,puts],['Call '+units,calls]], Math.max(puts,calls,1),' 手'),
        after: note('认沽 ÷ 认购 = <b>' + ratio + '</b>。' + (calls === 0 ? '到期后持仓归零，分母为零。' : '日表按单边手数计。')) +
          '<button class="inline-link" data-tool="contracts">查看全部 ' + row.count + ' 档，逐档核算 PCR ↗</button>',
        pass: i === 2 && kind === 1,
        feedback: row.day + ' ' + units + ' PCR 为 ' + ratio + '，认沽 ' + number(puts) + ' 手，认购 ' + number(calls) + ' 手。'
      };
    }
  },
  {
    controls: [range('交易日 · 2025',0,10,1,0,i=>dateText(anchor+i)),select('买入认沽',['0 手','1 手','2 手'],1)],
    view([n,lots]) {
      const path = putPath.slice(0,n+1);
      const end = n === putPath.length - 1;
      const q = putPath[n];
      const stock = path.map((_,i)=>(series[anchor+i].close-researchPrice)*200);
      const options = path.map((p,i)=>{
        const price = i === putPath.length-1 ? p.settle : p.close;
        return (price - atm.premium)*contractSize*lots;
      });
      const total = stock.map((s,i)=>s+options[i]);
      const pnl = total[n];
      const label = end ? '到期结算' : '期权收盘';
      const mark = end ? q.settle : q.close;
      return {
        before: marker('持股 200 股 · 3850 沽', series[anchor+n].date) +
          linePanel('观察仓累计金额变化，单位万元', putPath.map((_,i)=>dateText(anchor+i)),[
            {name:'股票 · 万元',data:stock.map(v=>v/10000),hue:'var(--gold)'},
            {name:'合计 · 万元',data:total.map(v=>v/10000)}
          ],{selected:n,zero:true,min:-2,max:6,atStart:n === 0}) +
          table(['项目','计价','损益 / 元'],[['茅台',yuan(series[anchor+n].close),signed(stock[n],2)],[label,number(mark,2)+' 点',signed(options[n],2)],['组合',lots+' 手认沽','<b>'+signed(pnl,2)+'</b>']]),
        after: note('期权成交 ' + number(q.volume) + ' 手，持仓 ' + number(q.oi) + ' 手。' + (end ? '交割基准为 3,764.52 点，期权最后成交为 85.60 点。' : '收盘只用于盯市，未锁定盈亏。')) + dailyVolatility(n),
        pass: end && lots === 1 && Math.abs(pnl-4040)<.01,
        feedback: dateText(anchor+n) + ' 股票 ' + signed(stock[n],2) + ' 元，认沽 ' + signed(options[n],2) + ' 元，合计 ' + signed(pnl,2) + ' 元。'
      };
    }
  },
  {
    controls: [range('基准前五年增长',0,20,1,8,n=>n+'%'),scenarioRate(9)],
    view([h,r]) {
      const scenarios = scenarioSet(h/100,r/100);
      const [low, center, high] = scenarios.map(s=>s.result.total);
      return {
        before: stamp('研究日 2025-04-03') + valuationRange(scenarios,researchPrice) +
          '<p class="footnote">基准为 2024 年 EPS 68.64 元，分配率 75%，永续增长 3%。历史末期分红按预案单列。</p>',
        after: '<button class="primary tool-launch" data-tool="memo">打开独立研究笔记 ' + icon('arrow') + '</button><p class="footnote">可填写自选公司，保存原始判断并下载笔记。练习只核验模型条件，文字供自主复盘。</p>',
        pass: h === 8 && center < researchPrice && high >= researchPrice,
        feedback:'保守情景 ' + yuan(low) + '，基准 ' + yuan(center) + '，积极情景 ' + yuan(high) + '。'
      };
    }
  }
);
