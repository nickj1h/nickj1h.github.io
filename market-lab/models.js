'use strict';

// 价格以分保存，费率以万分之一保存。界面和判题共用同一组计算结果。
const formats = [0, 1, 2, 3, 4].map(digits => new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: digits, maximumFractionDigits: digits
}));

function number(value, decimals = 0) {
  const unsigned = formats[decimals].format(Math.abs(value));
  if (value < 0 && unsigned !== formats[decimals].format(0)) return '−' + unsigned;
  return unsigned;
}

function signed(value, decimals = 0) {
  const amount = number(value, decimals);
  if (value > 0 && amount !== formats[decimals].format(0)) return '+' + amount;
  return amount;
}

function money(cents) {
  return '¥' + number(cents / 100, 2);
}

function range(label, min, max, step, initial, format) {
  return { label, min, max, step, initial, format };
}

function select(label, items, initial = 0) {
  return { label, items, min: 0, max: items.length - 1, step: 1, initial };
}

function stats(rows) {
  let output = '<dl class="metrics">';
  for (const [label, value] of rows) {
    output += '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  }
  return output + '</dl>';
}

function ring(percent, label, rows) {
  return `<div class="holdings">
    <div class="donut" style="--portion:${percent}%"><div><b>${number(percent, Number.isInteger(percent) ? 0 : 1)}%</b><span>${label}</span></div></div>
    ${stats(rows)}
  </div>`;
}

function table(headers, rows, footer) {
  let html = '<div class="tablebox"><table><thead><tr>';
  for (const h of headers) html += '<th scope="col">' + h + '</th>';
  html += '</tr></thead><tbody>';
  for (const row of rows) {
    html += '<tr><th scope="row">' + row[0] + '</th>';
    for (const cell of row.slice(1)) html += '<td>' + cell + '</td>';
    html += '</tr>';
  }
  html += '</tbody></table></div>';
  if (footer) html += '<p class="footnote">' + footer + '</p>';
  return html;
}

function note(text) {
  return '<div class="insight">' + text + '</div>';
}

function chart(label, contents, height = 208) {
  return `<svg class="chart" role="img" aria-label="${label}" viewBox="0 0 500 ${height}" xmlns="http://www.w3.org/2000/svg">${contents}</svg>`;
}

function barChart(rows, max, unit) {
  let result = '<div class="bar-chart">';
  for (let i = 0; i < rows.length; i++) {
    const [name, val, display] = rows[i];
    let fill = i === 0 ? 'solid' : 'tint';
    if (val < 0) fill = 'negative';
    const width = Math.min(100, 100 * Math.abs(val) / max);
    result += `<div><span>${name}</span><div class="bar-track"><b class="${fill}" style="width:${width}%"></b></div><strong>${display ?? number(val)}${unit}</strong></div>`;
  }
  return result + '</div>';
}

function flow(from, amount, to) {
  return `<div class="flow"><span>${from}</span><div><strong>${amount}</strong><span></span></div><span>${to}</span></div>`;
}

function matchOrder(limit, quantity) {
  const asks = [[1998, 100], [2001, 200], [2004, 500]];
  const fills = [];
  let total = 0;
  let left = quantity;
  for (const [ask, supply] of asks) {
    let filled = 0;
    if (ask <= limit) {
      filled = Math.min(left, supply);
      left -= filled;
      total += filled * ask;
    }
    fills.push([ask, supply, filled]);
  }
  const count = quantity - left;
  let average = '—';
  if (count > 0) {
    // 多档加权均价可能落在两分钱之间，避免把半分抹掉。
    const decimals = total % count === 0 ? 2 : 4;
    average = '¥' + number(total / count / 100, decimals);
  }
  return { fills, left, count, total, average };
}

function priceChart(open, close, path) {
  const high = Math.max(2030, open + 10, close + 10);
  const low = Math.min(1950, open - 10, close - 10);
  const previous = 2040;
  const pos = value => 182 - (value - 1920) * 0.95;
  const x = 388;
  let shade = 'flat';
  let kind = '平线';
  if (open < close) {
    shade = 'rising';
    kind = '阳线';
  } else if (open > close) {
    shade = 'falling';
    kind = '阴线';
  }
  const first = path === 0 ? high : low;
  const second = path === 0 ? low : high;
  const pts = [open, (first + open) / 2, first, (first + second) / 2, second, (second + close) / 2, close];
  const coords = pts.map((value, i) => (68 + i * 39) + ',' + pos(value)).join(' ');
  let svg = '';
  for (const p of [2080, previous, 2000, 1960, 1920]) {
    const y = pos(p);
    const label = p === previous ? '昨收 ' : '';
    const style = p === previous ? 'ref-line' : 'guide-line';
    svg += `<path class="${style}" d="M61 ${y}H480"/><text x="51" y="${y + 5}" text-anchor="end">${number(p / 100, 2)}</text>`;
    if (label) svg += `<text x="451" y="${y - 6}">${label}</text>`;
  }
  svg += `<path class="guide-line" d="M338 13V184"/>
    <polyline class="price-line" points="${coords}"/>
    <circle class="fill-brand" cx="68" cy="${pos(open)}" r="4"/>
    <circle class="fill-brand" cx="302" cy="${pos(close)}" r="4"/>
    <g class="${shade}"><path d="M${x} ${pos(high)}V${pos(low)}" stroke="currentColor" stroke-width="2"/>
    <rect x="${x - 15}" y="${Math.min(pos(open),pos(close))}" width="30" height="${Math.max(2, Math.abs(pos(close) - pos(open)))}" fill="currentColor"/></g>
    <text x="170" y="205" text-anchor="middle">盘中路径</text><text x="${x}" y="205" text-anchor="middle">${kind}</text>`;
  const summary = `开 ${number(open / 100, 2)}　高 ${number(high / 100, 2)}　低 ${number(low / 100, 2)}　收 ${number(close / 100, 2)}`;
  return '<div class="plot"><span class="ohlc">' + summary + '</span>' + chart(summary + '，' + kind, svg, 218) + '</div>';
}

function wealth(values) {
  let peak = 0;
  let drawdown = 0;
  for (const value of values) {
    peak = Math.max(peak, value);
    drawdown = Math.max(drawdown, 1 - value / peak);
  }
  const top = Math.max(15500, peak * 1.21);
  const y = v => 184 - v * 168 / top;
  const names = ['起点', '第一年', '第二年', '第三年'];
  const points = values.map((v, i) => (54 + 130 * i) + ',' + y(v)).join(' ');
  let svg = `<path class="ref-line" d="M24 ${y(12500)}H477"/><polygon class="fill-soft" points="54,184 ${points} 444,184"/><polyline class="price-line" points="${points}"/>`;
  for (let i = 0; i < values.length; i++) {
    const x = 54 + i * 130;
    const value = values[i];
    svg += `<circle class="fill-brand" cx="${x}" cy="${y(value)}" r="5"/><text class="strong" x="${x}" y="${y(value) - 14}" text-anchor="middle">${number(value,1)}</text><text x="${x}" y="206" text-anchor="middle">${names[i]}</text>`;
  }
  return { figure: '<div class="plot">' + chart('各年末金额，单位元。' + values.join('，'), svg, 220) + '</div>', drawdown };
}

const models = [
  {
    controls: [range('持有股数', 0, 100, 1, 20, n => n + ' 股')],
    view([n]) {
      return {
        before: ring(n, '持股比例', [['公司总股本', '100 股'], ['每股价格', '¥100'], ['你的持股价值', '¥' + number(n * 100)]]),
        pass: n === 25,
        feedback: `持有 ${n} 股，占 ${n}%，价值 ${number(n * 100)} 元。`
      };
    }
  },
  {
    controls: [select('小林向谁买', ['股东转让老股', '公司发行新股']), range('认购或受让股数', 5, 50, 5, 25, n => n + ' 股')],
    view([type, qty]) {
      const issued = type === 1;
      const total = issued ? 100 + qty : 100;
      const cash = issued ? 100 * qty : 0;
      const fraction = 2000 / total;
      const destination = issued ? '一叶咖啡' : '创始股东';
      return {
        before: flow('小林', '¥' + number(qty * 100), destination) +
          table(['项目', '交易前', '交易后'], [['总股本', '100 股', total + ' 股'], ['你的持股', '20 股', '20 股'], ['你的占比', '20%', number(fraction, 2) + '%']]),
        after: note('每股 100 元，公司收到 <b>¥' + number(cash) + '</b>。小林获得 ' + qty + ' 股。'),
        pass: issued && qty === 25,
        feedback: '公司收到 ' + number(cash) + ' 元，你的股数没变，占比为 ' + number(fraction, 2) + '%。'
      };
    }
  },
  {
    controls: [range('买入限价', 1995, 2006, 1, 2000, money), range('委托数量', 100, 1000, 100, 300, n => n + ' 股')],
    view([price, qty]) {
      const order = matchOrder(price, qty);
      const rows = order.fills.map(([ask, available, filled], i) => [
        ['卖一','卖二','卖三'][i], money(ask), available, '<b>' + filled + '</b>'
      ]);
      const summary = '成交 ' + order.count + ' 股，均价 ' + order.average + '，余 ' + order.left + ' 股排队。';
      return {
        before: table(['卖盘', '报价', '可卖 / 股', '成交 / 股'], rows, '每次调整都从相同的卖盘重新试单。') +
          stats([['成交金额', money(order.total)], ['已成交 / 排队', order.count + ' / ' + order.left + ' 股'], ['成交均价', order.average]]),
        pass: price === 2001 && qty === 300,
        feedback: summary
      };
    }
  },
  {
    controls: [range('开盘价', 1930, 2090, 10, 1960, money), range('收盘价', 1930, 2090, 10, 2000, money), select('盘中路径', ['先冲高', '先探底'])],
    view([open, close, path]) {
      const intraday = signed((close - open) / open * 100, 2) + '%';
      const daily = signed((close - 2040) / 2040 * 100, 2) + '%';
      return {
        before: priceChart(open, close, path) + note('开盘至收盘 <b>' + intraday + '</b>　相对昨收 <b>' + daily + '</b>'),
        pass: close === 2000 && open < close && path === 1,
        feedback: '开盘至收盘 ' + intraday + '，相对昨收 ' + daily + '。'
      };
    }
  },
  {
    controls: [select('每股拆成', ['1 股', '2 股', '4 股', '5 股']), range('独立的市场涨跌', -50, 50, 5, 0, n => signed(n) + '%')],
    view([index, move]) {
      const k = [1, 2, 4, 5][index];
      const price = 2000 * (1 + move / 100) / k;
      const amount = 6000 * (1 + move / 100);
      return {
        before: table(['报价与持股', '变动前', '变动后'], [
          ['总股本', '1 亿股', k + ' 亿股'], ['每股价格', '¥20.00', money(price)], ['公司市值', '20 亿元', number(price * k / 100, 1) + ' 亿元'],
          ['你的股数', '300 股', number(300 * k) + ' 股'], ['持股价值', '¥6,000', '¥' + number(amount)]
        ]),
        after: note('持股比例始终是 <b>0.0003%</b>。拆股后的价格还会受市场波动影响。'),
        pass: k === 2 && move === 0,
        feedback: '每股 ' + money(price) + '，持有 ' + number(300 * k) + ' 股，价值 ' + number(amount) + ' 元。'
      };
    }
  },
  {
    controls: [range('本月收到货款', 0, 100, 5, 100, n => n + ' 万元'), range('本月付现成本', 40, 100, 5, 80, n => n + ' 万元')],
    view([paid, cost]) {
      const profit = 100 - cost;
      const balance = paid - cost;
      return {
        before: table(['当月报表', '科目', '金额 / 万元'], [
          ['利润表', '营业收入', 100], ['利润表', '当月利润', '<b>' + signed(profit) + '</b>'],
          ['现金流量表', '经营现金流', '<b>' + signed(balance) + '</b>'],
          ['资产负债表', '期末现金', 100 + balance], ['资产负债表', '应收账款', 100 - paid]
        ], '期初现金 100 万元。本例不计税费、折旧和其他交易。'),
        after: note('期末资产 <b>' + (200 - cost) + ' 万元</b>，由现金和应收账款组成。'),
        pass: profit === 20 && balance === -20,
        feedback: '当月利润 ' + profit + ' 万元，经营现金流为 ' + signed(balance) + ' 万元。'
      };
    }
  },
  {
    controls: [range('股价', 5, 40, 1, 20, n => '¥' + n), range('过去 12 个月净利润', -10, 50, 1, 20, n => number(n / 10, 1) + ' 亿元')],
    view([price, profit]) {
      const eps = profit / 10;
      let pe = '不适用';
      let caption = '利润为零，不能计算倍数。';
      if (profit > 0) {
        pe = number(price / eps, 2) + ' 倍';
        caption = '每 1 元过去 12 个月的利润，对应 <b>' + number(price / eps, 2) + ' 元</b> 的市场报价。';
      } else if (profit < 0) {
        caption = '公司亏损，负市盈率不适合用来比较贵贱。';
      }
      return {
        before: '<div class="feature"><span>滚动市盈率 · PE (TTM)</span><strong>' + pe + '</strong><p>' + caption + '</p></div>' +
          stats([['总股本', '1 亿股'], ['市值', price + ' 亿元'], ['每股收益 EPS', number(eps, 2) + ' 元']]),
        pass: price === 20 && profit === 10,
        feedback: '每股收益为 ' + number(eps, 2) + ' 元，当前市盈率' + pe + '。'
      };
    }
  },
  {
    controls: [range('卖出价', 1700, 2300, 5, 1960, money), range('每股实收股息', 0, 150, 5, 60, money), range('买卖各自费率', 0, 50, 1, 0, n => number(n / 100, 2) + '%')],
    view([price, dividend, rate]) {
      const purchase = 300 * 2000;
      const sale = 300 * price;
      const buyFee = Math.round(purchase * rate / 10000);
      const saleFee = Math.round(sale * rate / 10000);
      const profit = sale + 300 * dividend - purchase - buyFee - saleFee;
      const percent = signed(profit / (purchase + buyFee) * 100, 2) + '%';
      return {
        before: table(['持有 300 股', '金额 / 元'], [
          ['买入本金（每股 20 元）', '6,000.00'], ['买卖价差合计', signed((sale - purchase) / 100, 2)],
          ['实收股息', signed(300 * dividend / 100, 2)], ['买卖费用合计', signed(-(buyFee + saleFee) / 100, 2)],
          ['净收益', '<b>' + signed(profit / 100, 2) + '</b>']
        ]) + note('持有期收益率 <b>' + percent + '</b>，不再投资股息。'),
        pass: profit === 0 && dividend === 60 && rate === 0,
        feedback: '当前净收益为 ' + signed(profit / 100, 2) + ' 元，收益率 ' + percent + '。'
      };
    }
  },
  {
    controls: [select('指数规则', ['等权', '市值加权']), range('一叶期初市值占比', 10, 90, 5, 40, n => n + '%'), range('一叶当日涨跌', -10, 10, 1, 6, n => signed(n) + '%')],
    view([type, size, move]) {
      const weight = type === 0 ? 1 / 3 : size / 100;
      const other = (1 - weight) / 2;
      const total = weight * move - other * 6;
      const end = 1000 * (1 + total / 100);
      const share = n => number(n * 100, 2) + '%';
      const contribution = n => signed(n, 2);
      return {
        before: table(['样本', '权重', '涨跌', '贡献¹'], [
          ['一叶咖啡', share(weight), signed(move) + '%', contribution(weight * move)],
          ['海岸物流', share(other), '−3%', contribution(-3 * other)],
          ['青山制造', share(other), '−3%', contribution(-3 * other)]
        ], '¹ 贡献的单位为百分点。权重显示值经过四舍五入。') +
          note('1,000 点 → <b>' + number(end, 2) + ' 点</b>　指数涨跌 <b>' + signed(total, 2) + '%</b>'),
        after: type === 0 ? '<p class="footnote">等权时，改变公司规模不会改变指数权重。</p>' : '',
        pass: type === 1 && size === 60 && move === 6,
        feedback: '一叶的指数权重为 ' + share(weight) + '，期末 ' + number(end, 2) + ' 点。'
      };
    }
  },
  {
    controls: [select('压力情景', ['单家公司遇挫', '市场普跌']), range('一叶期初权重', 0, 100, 5, 100, n => n + '%')],
    view([scenario, weight]) {
      const other = scenario === 0 ? 4 : -12;
      const result = (-20 * weight + other * (100 - weight)) / 100;
      return {
        before: ring(weight, '一叶权重', [['一叶咖啡涨跌', '−20%'], ['其他行业涨跌', signed(other) + '%'], ['组合涨跌', signed(result, 2) + '%']]) +
          table(['持仓', '期初 / 元', '损益 / 元'], [
            ['一叶咖啡', number(weight * 100), signed(-20 * weight)],
            ['其他行业', number(10000 - weight * 100), signed(other * (100 - weight))]
          ]),
        after: note('10,000 元在这次冲击后还剩 <b>' + number(10000 + result * 100) + ' 元</b>。'),
        pass: scenario === 1 && weight === 25,
        feedback: '一叶占 ' + weight + '%，组合整体变化为 ' + signed(result, 2) + '%。'
      };
    }
  },
  {
    controls: [range('第二年跌幅', 0, 50, 5, 20, n => n + '%'), range('第三年涨幅', 0, 1000, 1, 200, n => number(n / 10, 1) + '%')],
    view([decline, rise]) {
      const low = 12500 * (1 - decline / 100);
      const end = low * (1 + rise / 1000);
      const result = wealth([10000, 12500, low, end]);
      return {
        before: result.figure +
          stats([['三年累计收益率', signed((end / 10000 - 1) * 100, 2) + '%'], ['复合年化收益率', signed((Math.cbrt(end / 10000) - 1) * 100, 2) + '%'], ['最大回撤幅度', number(result.drawdown * 100, 1) + '%']]),
        after: note('第一年固定上涨 25%。第三年末金额为第一年高点的 <b>' + number(end / 125, 2) + '%</b>。'),
        pass: decline === 40 && Math.abs(end - 12500) <= 12.501,
        feedback: '最大回撤为 ' + decline + '%，期末达到原高点的 ' + number(end / 125, 2) + '%。'
      };
    }
  },
  {
    controls: [range('今年报表 EPS', 2, 6, 1, 4, n => n + ' 元'), range('报表市盈率', 3, 15, 1, 10, n => n + ' 倍'), range('每股一次性收益', 0, 2, 1, 0, n => n + ' 元')],
    view([eps, pe, once]) {
      const price = eps * pe;
      const recurring = eps - once;
      const adjusted = recurring > 0 ? number(price / recurring, 2) + ' 倍' : '不适用';
      return {
        before: barChart([['去年价格', 20], ['情景价格', price]], Math.max(40, price), ' 元') +
          table(['核对项目', '去年', '今年情景'], [
            ['报表 EPS', '2 元', eps + ' 元'], ['报表 PE', '10 倍', pe + ' 倍'],
            ['调整后 EPS', '2 元', recurring + ' 元'], ['调整后 PE', '10 倍', adjusted]
          ]),
        after: note('价格变动 <b>' + signed((price / 20 - 1) * 100) + '%</b>，单列一次性收益不改变情景股价。'),
        pass: eps === 4 && pe === 5 && once === 2,
        feedback: '情景价格为 ' + price + ' 元，调整后每股收益为 ' + recurring + ' 元，调整后市盈率' + adjusted + '。'
      };
    }
  }
];
