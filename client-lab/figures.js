'use strict';

// 构造教学图中的静态几何，所有数值均来源于当前实验的一次计算。
const ink = '#ebf6fb';
const soft = '#a1b7c8';
const blue = '#68c5ff';
const mint = '#47ddbd';
const orange = '#ffa063';
const red = '#ff8277';
const grid = '#30465b';
const paper = '#11273b';

function line(x1, y1, x2, y2, color = grid, w = 1.4, dash = '') {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
    '" stroke="' + color + '" stroke-width="' + w + '" stroke-dasharray="' + dash + '"/>';
}

function rect(x, y, width, height, fill, r = 4, opacity = 1) {
  return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(width, 0) + '" height="' + Math.max(0, height) +
    '" fill="' + fill + '" rx="' + r + '" opacity="' + opacity + '"/>';
}

function circle(x, y, r, fill, stroke = 'none', w = 1.5) {
  return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '"/>';
}

function txt(x, y, text, color = soft, size = 14, anchor = 'start', weight = 450) {
  return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" text-anchor="' + anchor + '" fill="' + color + '" font-weight="' + weight + '">' + text + '</text>';
}

function poly(points, color, dash = '', width = 3) {
  const coords = points.map(pt => fixed(pt[0], 1) + ',' + fixed(pt[1], 1)).join(' ');
  return '<polyline fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-dasharray="' + dash + '" stroke-linejoin="round" points="' + coords + '"/>';
}

function axis(x, y, w, h, columns = 8, rows = 4) {
  let s = '';
  for (let i = 0; i <= columns; i++) s += line(x + w * i / columns, y, x + w * i / columns, y + h, grid, 1, '3 5');
  for (let i = 0; i <= rows; i++) s += line(x, y + h * i / rows, x + w, y + h * i / rows, grid, 1);
  return s;
}

function key(x, y, label, fill) {
  return circle(x, y - 5, 5, fill) + txt(x + 13, y, label, ink, 15);
}

function fig(body, height = 340) {
  return '<svg class="figure" aria-hidden="true" viewBox="0 0 660 ' + height + '">' + body + '</svg>';
}

function barTrace(frames, limit, maxValue, cursor) {
  let s = '';
  const left = 51;
  const w = 582;
  const stride = w / frames.length;
  const y = ms => 112 - 90 * ms / maxValue;
  s += line(left, 112, left + w, 112);
  if (112 - y(limit) >= 15) s += txt(left - 10, 116, '0', soft, 13, 'end');
  s += txt(left - 10, y(maxValue) + 5, fixed(maxValue, 0), soft, 13, 'end');
  s += line(left, y(maxValue), left + w, y(maxValue), grid, 1, '4 4');
  for (let i = 0; i < frames.length; i++) {
    const y1 = y(frames[i]);
    const color = frames[i] > limit + almost ? orange : mint;
    s += rect(left + i * stride, y1, Math.max(stride * 0.70, 0.9), Math.max(1, 112 - y1), color, 0.8);
  }
  s += line(left, y(limit), left + w, y(limit), '#ffdb9e', 1.6, '4 4');
  s += txt(left - 8, y(limit) + 4, fixed(limit, 1), '#ffdb9e', 13, 'end');
  const tickCount = Math.min(4, frames.length - 1);
  for (let i = 0; i <= tickCount; i++) {
    let index = 0;
    if (i > 0) index = Math.round(i * frames.length / tickCount) - 1;
    const x = left + (index + 0.35) * stride;
    s += txt(x, 134, index + 1, soft, 13, 'middle');
  }
  if (cursor) {
    s += '<g id="cursor">' + line(0, 10, 0, 114, ink, 1.6) + '<path d="M-4 8h8l-4 6z" fill="white"/></g>';
  }
  return fig(s, 145);
}

const figures = {
  frame(p, d) {
    return '<div class="flight"><img class="sky" src="harbor.svg" alt=""><img id="ship" src="skiff.svg" alt="科幻飞船以模拟帧间隔飞过山谷"><div id="telemetry"></div></div>' +
      '<div class="traceTitle"><span>帧时间 <b>ms</b></span><span class="keyMint">预算内</span><span class="keyOrange">超预算</span></div>' +
      barTrace(d.frames, budget, 70, true);
  },
  clock(p, d) {
    let s = key(38, 30, '30 Hz', orange) + key(159, 30, '120 Hz', blue) + key(285, 30, '参考 · 固定 60 步', mint);
    const xMax = Math.max(14, d.paths[1].x + 1, d.paths[0].x + 1);
    const yMin = Math.min(-0.5, d.paths[1].y - 0.5, d.paths[0].y - 0.5);
    const X = x => 56 + x / xMax * 568;
    const Y = y => 55 + (3.25 - y) / (3.25 - yMin) * 225;
    s += axis(56, 55, 568, 225);
    s += line(56, Y(0), 624, Y(0), '#567488');
    s += txt(10, 63, 'Y / m');
    s += txt(623, 311, 'X / m', soft, 14, 'end');
    s += txt(43, Y(0) + 5, '0', soft, 13, 'end');
    for (const v of [0, 6, 12]) s += txt(X(v), 303, v, soft, 14, 'middle');
    const paths = [d.ref, d.paths[1], d.paths[0]];
    paths.forEach((r, i) => {
      const color = [mint, blue, orange][i];
      const pts = r.path.map(a => [X(a.x), Y(a.y)]);
      s += poly(pts, color, ['', '10 5', '4 7'][i], [6, 4, 2.8][i]);
      s += circle(X(r.x), Y(r.y), 10 - 3 * i, color, paper);
    });
    s += txt(38, 330, '终点高度    30 Hz  ' + fixed(d.paths[0].y, 3) + ' m      120 Hz  ' + fixed(d.paths[1].y, 3) + ' m      参考  ' + fixed(d.ref.y, 3) + ' m', ink);
    return fig(s);
  },
  command(p, d) {
    const X = t => 105 + t * 0.93;
    let s = key(40, 32, '按下', blue) + key(144, 32, '输入有效期', mint) + key(307, 32, '触发冲刺', orange);
    s += line(X(300), 63, X(300), 281, orange, 1.5, '4 5');
    s += txt(X(300), 57, '解锁', orange, 14, 'middle');
    for (const t of [0, 100, 200, 300, 400, 500]) s += txt(X(t), 309, t, soft, 14, 'middle');
    s += txt(618, 309, 'ms');
    d.rows.forEach((row, i) => {
      const y = 102 + 72 * i;
      s += txt(26, y + 4, row.pressed + ' ms', ink, 15);
      s += rect(X(0), y - 15, X(300) - X(0), 30, grid);
      s += line(X(0), y, X(550), y, '#4f6b80');
      s += rect(X(row.pressed), y - 7, Math.max(2, p.window * 0.93), 14, mint, 5, 0.62);
      s += circle(X(row.pressed), y, 6.5, blue, paper, 2);
      for (const stamp of row.starts) {
        s += line(X(stamp), y - 17, X(stamp), y + 11, orange, 3);
        s += txt(X(stamp), y - 22, stamp, orange, 14, 'middle');
      }
    });
    return fig(s);
  },
  aim(p, d) {
    const rad = Math.PI / 180;
    const h = p.heading * rad;
    const half = p.fov * rad / 2;
    const x = angle => 203 + 14 * p.reach * Math.cos(angle);
    const y = angle => 169 - 14 * p.reach * Math.sin(angle);
    let s = '';
    for (let i = 2; i <= 10; i += 2) s += circle(203, 169, i * 14, 'none', grid);
    s += line(51, 169, 358, 169, '#52758a') + line(203, 16, 203, 322, '#52758a');
    s += txt(360, 173, '0°') + txt(215, 24, '90°');
    s += '<path d="M203 169L' + x(h + half) + ' ' + y(h + half) + ' A ' + p.reach * 14 + ' ' + p.reach * 14 +
      ' 0 0 1 ' + x(h - half) + ' ' + y(h - half) + 'Z" stroke="' + mint + '" stroke-width="2" fill="#34b69741"/>';
    s += line(203, 169, x(h), y(h), mint, 1.5, '5 4') + circle(203, 169, 4, ink);
    s += txt(416, 41, '扫描结果', ink, 17, 'start', 650);
    d.targets.forEach((a, i) => {
      const color = a.good ? blue : orange;
      const cx = 203 + a.x * 14;
      const cy = 169 - a.y * 14;
      if (a.inside) s += circle(cx, cy, 10, 'none', ink);
      s += circle(cx, cy, 5, color, paper);
      const name = String.fromCharCode(65 + i);
      s += txt(cx - 13, cy - 6, name, ink, 13, 'middle');
      s += key(421, 83 + i * 37, name, color);
      s += txt(464, 83 + i * 37, a.angle + '°  /  ' + a.dist + ' m', soft, 14);
      s += txt(622, 83 + i * 37, a.inside ? '锁定' : '—', a.inside ? color : soft, 14, 'end');
    });
    s += txt(413, 317, '点按左侧雷达调整方向', mint, 14);
    return fig('<g id="radar">' + s + '</g>');
  },
  sweep(p, d) {
    let s = key(36, 30, '真实球心', blue) + key(190, 30, '检测到的位置', orange) + key(378, 30, '墙体', ink);
    const X = x => 65 + 21 * x;
    for (let x = 0; x <= 24; x += 4) s += txt(X(x), 313, x + ' m', soft, 14, 'middle');
    d.rows.forEach((row, i) => {
      const y = 87 + i * 82;
      s += txt(25, y + 5, i + 1, ink);
      s += line(X(0), y, X(24), y, '#59758c', 2);
      s += rect(X(row.lo), y - 22, (row.hi - row.lo) * 21, 44, '#ffffff1c');
      s += rect(X(row.wall), y - 29, 21, 58, '#bcd1de', 2);
      s += circle(X(row.wall - 1), y, 9, 'none', blue, 2.5);
      for (const x of row.probes) s += circle(X(x), y, 3, soft);
      if (row.hit !== null) {
        s += circle(X(row.hit), y, p.volume ? 21 : 4, '#fea26044', orange, 2.5);
        s += circle(X(row.hit), y, 3, orange);
        s += txt(635, y + 5, fixed(row.hit, 1) + ' m', orange, 14, 'end');
      } else s += txt(635, y + 5, '漏检', red, 14, 'end');
    });
    return fig(s);
  },
  stride(p, d) {
    let s = key(40, 35, '目标位移', blue) + key(210, 35, '动画位移', orange);
    const end = Math.max(6.5, 2 * d.speed + 0.5);
    const X = m => 55 + m / end * 551;
    for (let i = 0; i <= end; i++) {
      s += line(X(i), 66, X(i), 221, grid);
      s += txt(X(i), 245, i + ' m', soft, 13, 'middle');
    }
    [3, d.speed].forEach((speed, i) => {
      const y = 108 + i * 76;
      const color = i ? orange : blue;
      s += rect(X(0), y - 2, X(2 * speed) - X(0), 4, color);
      const frequency = 1.5 * p.rate;
      const phase = i ? 0.25 - d.phase : 0.25;
      for (let j = 1; j < 14; j++) {
        const t = (j * 0.5 - phase) / frequency;
        if (t > 2) break;
        const x = X(speed * t);
        const fy = y + (j % 2 ? -13 : 13);
        s += rect(x - 9, fy - 5, 18, 10, color, 5) + circle(x + 12, fy, 3, color);
      }
      s += circle(X(2 * speed), y, 6, color) + txt(X(2 * speed), y - 24, fixed(2 * speed) + ' m', color, 14, 'end');
    });
    s += txt(45, 288, '接触相位', ink, 16);
    s += txt(154, 288, '切换前 90°', blue, 15);
    s += txt(330, 288, '切换后 ' + (90 - d.phase * 360) + '°', orange, 15);
    s += txt(45, 320, '同一频率下，脚印位置同时受距离与相位影响。', soft);
    return fig(s);
  },
  async(p, d) {
    let s = key(37, 33, '请求', blue) + key(165, 33, '写入', orange) + key(293, 33, '忽略', mint);
    for (const time of [0, 30, 60, 95]) s += txt(144 + time * 4.65, 309, time + ' ms', soft, 14, 'middle');
    d.rows.forEach((row, i) => {
      const y = 98 + 77 * i;
      s += txt(25, y + 5, ['换人', '同键', '重开'][i], row.ok ? mint : ink, 16);
      s += line(105, y, 620, y, '#496579', 2);
      for (const e of row.events) {
        let color = soft;
        if (e.action === '请求') color = blue;
        if (e.result === '写入') color = orange;
        if (e.result === '忽略') color = mint;
        const x = 144 + e.time * 4.65;
        s += circle(x, y, 5.5, color);
        s += txt(x, y - 13, e.action + ' ' + e.id, color, 14, 'middle');
        s += txt(x, y + 25, e.result, color, 14, 'middle');
      }
    });
    return fig(s);
  },
  pool(p, d) {
    let s = key(38, 31, '从池借出', blue) + key(197, 31, '新建', orange) + key(323, 31, '波后闲置', mint);
    s += axis(62, 63, 562, 208, 6, 4);
    for (let i = 0; i <= 80; i += 20) s += txt(45, 276 - i * 2.6, i, soft, 14, 'end');
    const pts = [];
    d.rows.forEach((r, i) => {
      const x = 109 + 93.6 * i;
      const top = 271 - r.demand * 2.6;
      s += rect(x - 22, top, 44, r.demand * 2.6, blue);
      s += rect(x - 22, top, 44, r.newCount * 2.6, orange, 2);
      s += txt(x, top - 9, r.demand, ink, 15, 'middle');
      s += txt(x, 304, '第 ' + (i + 1) + ' 波', soft, 14, 'middle');
      pts.push([x, 271 - r.idle * 2.6]);
    });
    s += poly(pts, mint);
    for (const [x, y] of pts) s += circle(x, y, 5.5, mint, paper);
    return fig(s);
  },
  handle(p, d) {
    let s = key(35, 30, '旧对象 B', blue) + key(192, 30, '新对象 D', orange);
    const rowNames = ['初始', '扩容搬家', '复用槽 1'];
    for (let i = 0; i < 3; i++) {
      const y = 62 + 88 * i;
      s += txt(28, y + 29, rowNames[i], ink, 15);
      const base = i === 0 ? 126 : 195;
      const names = ['A', i === 2 ? 'D' : 'B', 'C', '—'];
      for (let j = 0; j < (i === 0 ? 2 : 4); j++) {
        let color = grid;
        if (j === 1) color = i === 2 ? orange : blue;
        s += rect(base + j * 62, y, 57, 43, color, 6);
        s += txt(base + 28 + j * 62, y + 27, names[j], j === 1 ? paper : ink, 18, 'middle', 650);
      }
      const labels = ['代次 1', d.moved ? '找到 B' : '地址失效', d.stale ? '误指 D' : '旧标识无效'];
      s += txt(611, y + 27, labels[i], i === 0 ? ink : mint, 15, 'end');
    }
    s += line(216, 108, 282, 148, d.moved ? blue : red, 2, '4 4');
    s += line(283, 196, 283, 236, d.stale ? red : mint, 2, '4 4');
    s += txt(29, 318, '旧槽位  (1, 1)          新槽位  (1, ' + d.version + ')', soft, 15);
    return fig(s);
  },
  cache(p, d) {
    let s = key(36, 31, '命中', mint) + key(153, 31, '缺失', orange);
    [d.hot, d.full].forEach((r, i) => {
      const y = 74 + i * 132;
      s += txt(30, y, i === 0 ? '只读 2 个热字段' : '读取全部 16 个字段', ink, 16, 'start', 600);
      s += txt(621, y, '不同缓存行  ' + r.distinct, soft, 14, 'end');
      for (let j = 0; j < r.first.length; j++) {
        const entry = r.first[j];
        const x = 30 + (j % 20) * 30;
        const top = y + 16 + Math.floor(j / 20) * 34;
        s += rect(x, top, 26, 29, entry.hit ? mint : orange, 3, entry.hit ? 0.72 : 1);
      }
    });
    s += txt(31, 322, '每格为一次字段读取，按从左到右、从上到下的顺序排列。', soft, 14);
    return fig(s);
  },
  draw(p, d) {
    let s = key(33, 33, '图标 A', orange) + key(174, 33, '图标 B', blue) + key(317, 33, '字体 T', ink);
    let i = 0;
    for (const batch of d.groups) {
      const begin = i;
      for (const item of batch) {
        const color = { A: orange, B: blue, T: ink }[item.name];
        const x = 32 + i * 75;
        s += rect(x, 72, 66, 61, color, 7, item.index === 1 ? 0.61 : 1);
        s += txt(x + 33, 110, item.name, paper, 22, 'middle', 700);
        s += txt(x + 33, 158, '#' + (item.index + 1), soft, 14, 'middle');
        i++;
      }
      s += rect(32 + begin * 75, 55, (i - begin) * 75 - 9, 6, mint, 3);
    }
    s += txt(30, 190, '上方每条绿线代表一次批量提交，下方编号为原始层级。', soft, 14);
    [d.target, d.actual].forEach((rgb, j) => {
      const x = 31 + j * 302;
      s += rect(x, 217, 288, 88, '#1c374f', 7);
      s += rect(x + 14, 232, 59, 58, 'rgb(' + rgb.join(',') + ')', 6);
      s += txt(x + 90, 249, j ? '当前重叠像素' : '原序重叠像素', ink, 16);
      s += txt(x + 90, 278, 'RGB  ' + rgb.join(' · '), soft, 15);
    });
    return fig(s);
  },
  jobs(p, d) {
    let s = axis(102, 58, 520, 219, 11, 3);
    s += key(37, 29, '主线程', blue) + key(162, 29, '只读任务', mint) + key(312, 29, '冲突风险', red);
    for (let i = 0; i <= 22; i += 2) s += txt(102 + i * 520 / 22, 305, i, soft, 14, 'middle');
    s += txt(626, 328, 'ms', soft, 13, 'end');
    d.lanes.forEach((lane, index) => {
      const y = 73 + 73 * index;
      s += txt(23, y + 26, ['主线程', '工作 1', '工作 2'][index], ink, 15);
      for (const task of lane) {
        const x = 102 + task.at * 520 / 22;
        const w = task.duration * 520 / 22;
        let color = index === 0 ? blue : mint;
        if (d.raced && (index > 0 || task.title === '写世界')) color = red;
        s += rect(x + 1, y, w - 2, 42, color, 4);
        if (task.duration === 1) s += txt(x + w / 2, y + 26, '拷', paper, 13, 'middle');
        else s += txt(x + w / 2, y + 26, task.title, paper, 14, 'middle', 650);
      }
    });
    s += line(102 + d.elapsed * 520 / 22, 48, 102 + d.elapsed * 520 / 22, 279, orange, 2, '4 4');
    return fig(s);
  }
};

Object.assign(figures, {
  predict(p, d) {
    let s = key(37, 30, '权威位置', blue) + key(223, 30, '本机显示', orange) + key(408, 30, '收到累计确认', mint);
    const max = Math.max(10, Math.max.apply(null, d.path) + 1);
    const X = k => 51 + 57 * k;
    const Y = n => 267 - n * 185 / max;
    s += axis(51, 82, 570, 185, 10, 5);
    for (const row of d.rows) {
      const color = row.old ? red : mint;
      s += line(X(row.seq), 67, X(row.seq), 267, color, 1.5, '4 4');
      s += txt(X(row.seq), 59, 'ACK ' + row.reply, color, 13, 'middle');
    }
    s += poly(d.server.map((value, i) => [X(i), Y(value)]), blue, '', 6);
    s += poly(d.path.map((value, i) => [X(i), Y(value)]), orange, '5 5', 3);
    d.path.forEach((value, i) => {
      s += txt(X(i), 293, '#' + i, soft, 13, 'middle');
      s += circle(X(i), Y(value), 4.5, orange, paper);
      s += txt(X(i), Y(value) - 10, value, ink, 14, 'middle');
    });
    s += txt(32, 325, 'ACK 代表已处理的最后一个连续输入序号，红色标记是过期确认。', soft, 14);
    return fig(s);
  },
  snapshot(p, d) {
    let s = key(39, 31, '理想轨迹', blue) + key(211, 31, '插值轨迹', mint) + key(390, 31, '缺少样本', orange);
    const X = t => 49 + (t - 200) / 800 * 564;
    const Y = v => 265 - 20 * v;
    s += axis(49, 65, 564, 200);
    s += poly(d.frames.map(f => [X(f.now), Y(f.trueX)]), blue, '7 5', 5);
    s += poly(d.frames.map(f => [X(f.now), Y(f.x)]), mint, '', 2.5);
    for (const f of d.frames) {
      if (!f.valid) s += circle(X(f.now), Y(f.x), 3, orange, paper, 1);
    }
    for (let t = 200; t <= 1000; t += 100) s += txt(X(t), 293, t, soft, 13, 'middle');
    s += txt(52, 325, '本机时钟 / ms    ·    显示时刻 = 当前时钟 − ' + p.delay + ' ms', soft, 14);
    return fig(s);
  },
  replay(p, d) {
    let s = key(33, 29, '逐步一致', mint) + key(216, 29, '至少一项不同', red);
    for (let i = 0; i < 10; i++) {
      const x = 110 + i * 55;
      const color = d.equal[i] ? mint : red;
      s += txt(x, 71, i + 1, ink, 15, 'middle');
      for (let track = 0; track < 2; track++) {
        const a = track ? d.client[i] : d.host[i];
        const y = 87 + track * 84;
        s += rect(x - 24, y, 48, 65, color, 5, 0.15);
        s += txt(x, y + 25, a.target + '−' + a.damage, color, 15, 'middle', 650);
        s += txt(x, y + 50, a.seed, soft, 14, 'middle');
      }
    }
    s += txt(23, 71, '步骤') + txt(23, 114, '服务端', ink) + txt(23, 137, '随机值');
    s += txt(23, 198, '本机', ink) + txt(23, 221, '随机值');
    let note = '所有记录相同。现在试着破坏一条规则，再找首处分歧。';
    if (d.first >= 0) {
      const a = d.host[d.first];
      const b = d.client[d.first];
      note = '最早分歧在第 ' + a.tick + ' 步。服务端剩余 ' + a.left + ' / ' + a.right + '，本机剩余 ' + b.left + ' / ' + b.right + '。';
    }
    s += rect(20, 266, 620, 54, '#1d384e', 8);
    s += txt(330, 298, note, ink, 15, 'middle');
    return fig(s);
  },
  stream(p, d) {
    let s = key(37, 27, '已保留', orange) + key(187, 27, '当前块', mint) + key(330, 27, '预读', blue);
    for (let i = -2; i <= 4; i++) {
      const x = 37 + (i + 2) * 85;
      let color = mint;
      if (i < 0) color = orange;
      if (i > 0) color = blue;
      const active = i >= -p.back && i <= p.lead;
      const label = i > 0 ? '+' + i : String(i);
      s += rect(x, 56, 72, 86, active ? color : grid, 7, active ? 0.94 : 0.5);
      s += txt(x + 36, 95, i === 0 ? '当前' : label, active ? paper : soft, 17, 'middle', 650);
      s += txt(x + 36, 121, active ? '24 MiB' : '空', active ? paper : soft, 13, 'middle');
    }
    s += txt(35, 181, '单块准备时间', ink, 15);
    const X = t => 40 + 7.15 * t;
    s += rect(X(0), 202, 7.15 * 18, 34, blue);
    s += rect(X(18), 202, 7.15 * d.transfer, 34, mint);
    s += txt(X(9), 224, '读盘解码 18', paper, 15, 'middle', 650);
    s += line(X(d.deadline), 178, X(d.deadline), 253, orange, 2);
    s += txt(X(d.deadline), 167, '抵达', orange, 14, 'middle');
    for (let i = 0; i <= 80; i += 10) s += txt(X(i), 266, i, soft, 14, 'middle');
    s += txt(38, 309, '上传 ' + d.transfer + ' 帧    /    就绪 ' + d.ready + ' 帧    /    允许 ' + d.deadline + ' 帧', mint, 16);
    return fig(s);
  },
  tests(p, d) {
    let s = '';
    const labels = ['漏末跳', '单帧限一次', '丢余量', '超时仍跳'];
    s += txt(26, 36, '测试 / 正确输出', ink, 14);
    labels.forEach((name, i) => {
      s += txt(241 + 109 * i, 36, name, d.found[i] ? mint : soft, 14, 'middle', 600);
    });
    d.matrix.forEach((item, i) => {
      const y = 56 + 47 * i;
      s += rect(16, y, 626, 40, item.chosen ? '#244158' : '#192f44');
      s += txt(28, y + 25, item.row.name + '  [' + item.row.expected.join(',') + ']', item.chosen ? ink : soft, 14);
      item.kills.forEach((hit, j) => {
        let color = soft;
        if (item.chosen && hit) color = mint;
        s += txt(241 + j * 109, y + 25, hit ? '[' + item.outputs[j].join(',') + ']' : '·', color, 15, 'middle', 600);
      });
    });
    s += txt(330, 321, '格内数字为错误实现的实际输出，小圆点表示与正确输出相同。', soft, 14, 'middle');
    return fig(s);
  },
  ship(p, d) {
    let s = key(37, 30, 'CPU', blue) + key(144, 30, 'GPU', mint) + key(249, 30, '超时', orange);
    const X = t => 114 + 21 * t;
    s += line(X(budget), 52, X(budget), 294, '#ffe0b0', 2, '5 5');
    s += txt(X(budget), 42, '16.67 ms', '#ffe0b0', 14, 'middle');
    d.rows.forEach((r, i) => {
      const y = 69 + 78 * i;
      s += txt(21, y + 19, r.name, ink, 15);
      s += txt(21, y + 42, r.memory + ' MiB', r.memory <= 180 ? soft : red, 13);
      [r.cpu, r.gpu].forEach((value, j) => {
        const bar = y + j * 26;
        let color = j ? mint : blue;
        if (value > budget) color = orange;
        s += rect(X(0), bar, 21 * value, 17, color, 3);
        s += txt(X(value) + 7, bar + 14, fixed(value), ink, 14);
      });
    });
    s += txt(25, 320, '流送耗时 ' + d.wait + ' 帧     抵达期限 ' + (p.lead * 15) + ' 帧     上传 ' + d.upload + ' MiB / 帧', soft, 15);
    return fig(s);
  }
});
