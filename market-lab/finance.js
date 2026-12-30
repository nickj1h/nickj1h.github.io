'use strict';

const baseEPS = statements[2].eps;
const totalShares = 1256197800;

// 所有比率都先用小数运算。只有界面显示和控件使用百分数。
function multipleScenario(growth, exitPE, required, eps = baseEPS, price = researchPrice) {
  const finalEPS = eps * (1 + growth) ** 3;
  const end = finalEPS * exitPE;
  const yearly = Math.cbrt(end / price) - 1;
  const needed = Math.cbrt(price / (eps * exitPE)) * (1 + required) - 1;
  return { finalEPS, end, yearly, needed };
}

function dividendModel(growth, rate, terminal, eps = baseEPS, payout = 0.75, stub = 27.624) {
  if (rate <= terminal || rate <= -1 || growth <= -1 || eps <= 0 || payout <= 0) return null;
  // 旧年度尚未发放的末期分红单列。新年度起才滚动五笔年度股息。
  const pending = stub / (1 + rate) ** 0.25;
  const dividends = [];
  let interim = 0;
  let dividend = eps * payout;
  for (let year = 1; year <= 5; year++) {
    dividend *= 1 + growth;
    const present = dividend / (1 + rate) ** year;
    dividends.push({ year, dividend, present });
    interim += present;
  }
  const future = dividend * (1 + terminal) / (rate - terminal);
  const residual = future / (1 + rate) ** 5;
  return { pending, dividends, interim, residual, total: pending + interim + residual };
}

function growthForPrice(rate, terminal, price = researchPrice) {
  if (rate <= terminal) return null;
  let lo = -0.9;
  let hi = 1;
  if (dividendModel(lo, rate, terminal).total > price) return null;
  if (dividendModel(hi, rate, terminal).total < price) return null;
  for (let count = 0; count < 50; count++) {
    const mid = (lo + hi) / 2;
    if (dividendModel(mid, rate, terminal).total < price) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function averageAt(day, length, field = 'close') {
  if (day < length - 1) return null;
  let sum = 0;
  for (let j = day - length + 1; j <= day; j++) sum += series[j][field];
  return sum / length;
}

function strengthAt(day, length, field) {
  if (day < length) return null;
  let up = 0;
  let down = 0;
  for (let i = 1; i <= day; i++) {
    const change = series[i][field] - series[i - 1][field];
    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);
    if (i <= length) {
      up += gain / length;
      down += loss / length;
    } else {
      up = (up * (length - 1) + gain) / length;
      down = (down * (length - 1) + loss) / length;
    }
  }
  let value = 50;
  if (up + down > 0) value = 100 * up / (up + down);
  return { up, down, value };
}

function realized(day, length, field) {
  if (length < 2 || day < length) return null;
  const returns = [];
  let total = 0;
  for (let i = day - length + 1; i <= day; i++) {
    const r = Math.log(series[i][field] / series[i - 1][field]);
    returns.push(r);
    total += r;
  }
  const mean = total / length;
  let sum = 0;
  for (const r of returns) sum += (r - mean) ** 2;
  const daily = Math.sqrt(sum / (length - 1));
  return { mean, daily, annual: daily * Math.sqrt(252), last: returns.at(-1) };
}

function pathSince(start, end, key) {
  let peak = series[start][key];
  let loss = 0;
  const values = [];
  for (let i = start; i <= end; i++) {
    const price = series[i][key];
    peak = Math.max(peak, price);
    loss = Math.max(loss, 1 - price / peak);
    values.push((price / series[start][key] - 1) * 100);
  }
  return { values, net: values.at(-1), loss: loss * 100 };
}

// IF 同到期收盘近似远期，利率为教学假设，单位为年。现金结算每点 100 元。
const contractSize = 100;
const optionRate = 0.02;
const atm = tenorQuotes[0];

function normalDensity(x) {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function normalCDF(x) {
  // 在中心区间按正态积分的收敛级数展开，极远尾部直接取极限。
  if (x >= 8) return 1;
  if (x <= -8) return 0;
  let term = x;
  let sum = x;
  for (let k = 1; k <= 180; k++) {
    term *= x * x / (2 * k + 1);
    sum += term;
    if (Math.abs(term) <= 1e-16 * Math.abs(sum)) break;
  }
  return Math.min(1, Math.max(0, 0.5 + sum * normalDensity(x)));
}

function optionBounds(forward, strike, days, rate, put) {
  const discount = Math.exp(-rate * days / 365);
  const spread = put ? strike - forward : forward - strike;
  const ceiling = put ? strike : forward;
  return { low: discount * Math.max(spread, 0), high: discount * ceiling };
}

function black76(forward, strike, days, volatility, put = true, rate = optionRate) {
  if (forward <= 0 || strike <= 0 || days < 0 || volatility < 0) return null;
  const time = days / 365;
  const scale = volatility * Math.sqrt(time);
  const df = Math.exp(-rate * time);
  if (scale === 0) return optionBounds(forward, strike, days, rate, put).low;
  const d1 = Math.log(forward / strike) / scale + scale / 2;
  const d2 = d1 - scale;
  if (put) return df * (strike * normalCDF(-d2) - forward * normalCDF(-d1));
  return df * (forward * normalCDF(d1) - strike * normalCDF(d2));
}

function implied(forward, strike, days, price, put = true, rate = optionRate) {
  const values = [forward, strike, days, price, rate];
  if (!values.every(Number.isFinite) || forward <= 0 || strike <= 0 || price < 0) {
    return { error: '请填写有效报价，远期价和行权价都要大于零。' };
  }
  if (days <= 0) return { error: '合约已到期，价格无法识别波动率。' };
  const { low, high } = optionBounds(forward, strike, days, rate, put);
  if (price < low - 1e-9 || price >= high) {
    return { error: '报价超出模型界限。请检查时点、远期价格、合约方向和报价单位。', low, high };
  }
  if (Math.abs(price - low) < 1e-9) {
    return { error: '价格在理论下界，只有零波动极限。请先排除无成交或过期报价。', low, high };
  }
  let lo = 0;
  let hi = 1;
  while (hi < 16 && black76(forward, strike, days, hi, put, rate) < price) hi *= 2;
  if (black76(forward, strike, days, hi, put, rate) < price) {
    return { error: '超过当前求解区间，请核对输入。', low, high };
  }
  const trace = [];
  for (let i = 0; i < 56; i++) {
    const vol = (lo + hi) / 2;
    const quote = black76(forward, strike, days, vol, put, rate);
    if (i < 14) trace.push({ lo, hi, vol, quote });
    if (quote < price) lo = vol;
    else hi = vol;
  }
  return { vol: (lo + hi) / 2, low, high, trace };
}

const baseIV = implied(atm.forward, 3850, atm.days, atm.premium).vol;
function sensitivities(forward, strike, days, vol) {
  const time = days / 365;
  const root = Math.sqrt(time);
  const discount = Math.exp(-optionRate * time);
  const d1 = Math.log(forward / strike) / (vol * root) + vol * root / 2;
  const delta = -discount * normalCDF(-d1);
  const gamma = discount * normalDensity(d1) / (forward * vol * root);
  const vega = discount * forward * normalDensity(d1) * root / 100;
  const theta = black76(forward, strike, days - 1, vol) - black76(forward, strike, days, vol);
  return { delta, gamma, vega, theta };
}

function stressPut(move, points, elapsed) {
  const { forward, days, premium } = atm;
  const { delta, gamma, vega, theta } = sensitivities(forward, 3850, days, baseIV);
  const direction = delta * move + 0.5 * gamma * move ** 2;
  const time = theta * elapsed;
  const varianceMove = vega * points;
  const projected = black76(forward + move, 3850, days - elapsed, baseIV + points / 100);
  return { direction, time, varianceMove, approx: direction + varianceMove + time, projected, change: projected - premium };
}

function strikePayoff(row, settlement, lots) {
  const gross = Math.max(row.strike - settlement, 0) * contractSize * lots;
  const cost = row.put * contractSize * lots;
  const net = gross - cost;
  return { gross, cost, net, breakEven: row.strike - row.put };
}
