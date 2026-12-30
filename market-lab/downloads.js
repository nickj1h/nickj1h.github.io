'use strict';

// 所有导出均在本机生成。CSV 仅包含课堂数据和固定字段，不读研究笔记。
function downloadText(name, content, mime) {
  const file = new Blob([content], { type: mime + ';charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

const dataExports = {
  accounts: {
    title: '600519 年报摘录',
    build() {
      const data = [['年度','营业收入_元','营业总收入_元','归母净利润_元','扣非归母_元','基本EPS_元','加权ROE_%',
        '经营现金流净额_元','存款行净增加额_元','长期资产购建付现_元','期末归母净资产_元',
        '期末应收账款_元','期末应收票据_元','期末存货_元','期末合同负债_元','期末总资产_元','期末总负债_元',
        '酒类收入_元','酒类销量_吨']];
      for (const item of statements) {
        const row = balance.find(b => b.year === item.year);
        data.push([item.year, item.revenue, item.total, item.earnings, item.core, item.eps, item.roe,
          item.cfo, item.deposit, item.capex, item.equity, row?.receivable, row?.bills, row?.stock,
          row?.advances, row?.assets, row?.liabilities, item.wine, item.tons]);
      }
      return data;
    }
  },
  prices: {
    title: '70 个交易日日线',
    build() {
      const columns = ['交易日','600519开盘_元','最高_元','最低_元','收盘_元_不复权','成交量_手','沪深300收盘_点'];
      return [columns, ...historyRows];
    }
  },
  options: {
    title: '4 月 3 日期权链',
    build() {
      const data = [['研究日','到期日','行权价_点','认购收盘_点','认购成交_手','认购持仓_手','认沽收盘_点',
        '认沽成交_手','认沽持仓_手','上日认沽持仓_手','认沽结算_点','IF2504收盘_点','连续利率假设_%','剩余自然日','每点元数']];
      for (const row of chainRows) {
        data.push([series[anchor].date, series[deadline].date, ...row, atm.forward, optionRate * 100, atm.days, contractSize]);
      }
      return data;
    }
  },
  expiries: {
    title: '3850 沽三个期限',
    build() {
      const data = [['研究日','合约','到期日','剩余自然日','同月IF收盘_点','认沽收盘_点','认沽成交_手','连续利率假设_%']];
      for (const row of tenorQuotes) {
        data.push([series[anchor].date, row.code + '-P-3850', '2025-' + row.expiry, row.days,
          row.forward, row.premium, row.volume, optionRate * 100]);
      }
      return data;
    }
  },
  pcr: {
    title: 'IO2504 全部档位',
    build() {
      const data = [['交易日','行权价_点','认购成交_手','认购持仓_手','认购持仓变化_手','认沽成交_手','认沽持仓_手','认沽持仓变化_手']];
      for (const day of flowDetails) {
        for (const row of day.rows) data.push(['2025-' + day.day, ...row]);
      }
      return data;
    }
  },
  path: {
    title: '3850 沽逐日复盘',
    build() {
      const data = [['交易日','600519不复权收盘_元','沪深300收盘_点','IF2504收盘_点','IO2504-P-3850收盘_点',
        '认沽结算_点','认沽成交_手','认沽持仓_手','剩余自然日','连续利率假设_%','每点元数','到期交割结算指数_点']];
      for (const [i, quote] of putPath.entries()) {
        const stock = series[anchor + i];
        const days = remainingDays(i);
        const level = days === 0 ? 3764.52 : '';
        data.push([stock.date, stock.close, stock.indexClose, quote.future, quote.close,
          quote.settle, quote.volume, quote.oi, days, optionRate * 100, contractSize, level]);
      }
      return data;
    }
  }
};

function filesForLesson(n) {
  if (n <= 16 || n === 28) return ['accounts', 'prices'];
  if (n <= 20) return ['prices'];
  if (n === 25) return ['options', 'expiries'];
  if (n === 26) return ['pcr'];
  if (n === 27) return ['path', 'prices'];
  return ['options'];
}

function downloadMenu(n) {
  let content = '<div class="download-list">';
  for (const key of filesForLesson(n)) {
    content += '<button class="outline" data-csv="' + key + '">下载 ' + dataExports[key].title + ' CSV</button>';
  }
  content += '</div><p>表头标注了单位。空白表示本表未收录该项。';
  if (n <= 16 || n === 28) content += '做事前估值时，日线只取到 2025 年 4 月 3 日。';
  if (n >= 21 && n <= 27) content += '期权保留原始报价，便于独立复算。';
  return content + '</p>';
}

function downloadCsv(key) {
  const rows = dataExports[key].build();
  const lines = [];
  for (const row of rows) {
    const cells = [];
    for (const value of row) {
      const text = String(value ?? '').replaceAll('"', '""');
      cells.push('"' + text + '"');
    }
    lines.push(cells.join(','));
  }
  downloadText('Market-Lab-' + key + '.csv', '\uFEFF' + lines.join('\r\n') + '\r\n', 'text/csv');
}
