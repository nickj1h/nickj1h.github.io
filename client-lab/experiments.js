'use strict';

// 每个实验的检查和图形共享同一次计算，不从界面反推结果。
const tracks = ['实时循环与手感', '空间数学与动画', '对象与资源寿命', 'CPU、GPU 与并发', '网络与可复现性', '交付与系统取舍'];
const budget = 1000 / 60;
const almost = 1e-8;

function slider(id, label, min, max, step, start, unit) {
  return { id, label, min, max, step, start, unit };
}

function choice(id, label, choices, start = 0) {
  return { id, label, choices, min: 0, max: choices.length - 1, step: 1, start };
}

function initial(lab) {
  const state = {};
  for (const control of lab.controls) state[control.id] = control.start;
  return state;
}

function fixed(value, n = 2) {
  return Number(value).toFixed(n);
}

function summarize(samples, limit = budget) {
  const sorted = samples.slice().sort((a, b) => a - b);
  let sum = 0;
  let missed = 0;
  for (const t of samples) {
    sum += t;
    if (t > limit + almost) missed++;
  }
  const n = samples.length;
  return {
    fps: n * 1000 / sum,
    p95: sorted[Math.ceil(0.95 * n) - 1],
    p99: sorted[Math.ceil(0.99 * n) - 1],
    worst: sorted[n - 1],
    missed
  };
}

function motion(hz, mode, cap, discard) {
  // 在一秒回放中把 100 ms 合并为一次长帧。两条回放总时长完全相同。
  const count = hz / 10;
  const deltas = [];
  for (let i = 0; i < hz; i++) {
    if (i === count * 3) {
      deltas.push(0.1);
      i += count - 1;
    } else {
      deltas.push(1 / hz);
    }
  }
  let x = 0;
  let y = 0;
  let vy = 9;
  let carry = 0;
  let calls = 0;
  let worst = 0;
  let seconds = 0;
  const path = [{ x, y, seconds, steps: 0 }];
  function step(dt) {
    x += 12 * dt;
    vy -= 16 * dt;
    y += vy * dt;
    calls++;
  }
  for (const dt of deltas) {
    const before = calls;
    if (mode === 0) {
      step(1 / 60);
    } else if (mode === 1) {
      step(dt);
    } else {
      carry += dt;
      while (carry + almost >= 1 / 60 && calls - before < cap) {
        step(1 / 60);
        carry -= 1 / 60;
      }
      if (discard && carry + almost >= 1 / 60) {
        carry -= Math.floor((carry + almost) * 60) / 60;
      }
    }
    const steps = calls - before;
    worst = Math.max(worst, steps);
    seconds += dt;
    path.push({ x, y, seconds, steps });
  }
  return { x, y, path, worst, calls };
}

function simulateInput(pressed, p) {
  let pending = false;
  let freeAt = 300;
  const starts = [];
  for (let t = 0; t <= 550; t += 10) {
    if (t === pressed) pending = true;
    if (t - pressed > p.window) pending = false;
    if (pending && t >= freeAt) {
      starts.push(t);
      freeAt = t + 60;
      if (p.consume === 1) pending = false;
    }
  }
  return { pressed, starts };
}

function collide(wall, p) {
  // 半径为 1 的球沿正 x 轴从 0 走到 24，障碍宽 1。
  const radius = p.volume === 1 ? 1 : 0;
  const lo = wall - radius;
  const hi = wall + 1 + radius;
  const probes = [];
  let hit = null;
  if (p.method === 1) {
    if (lo <= 24 && hi >= 0) hit = Math.max(0, lo);
  } else {
    for (let i = 1; i <= p.parts; i++) {
      const x = 24 * i / p.parts;
      probes.push(x);
      if (x >= lo && x <= hi) {
        hit = x;
        break;
      }
    }
  }
  const error = hit === null ? Infinity : Math.abs(hit - (wall - 1));
  const cost = p.method === 1 ? 2 : probes.length;
  return { wall, lo, hi, hit, probes, cost, error };
}

const experiments = [
  {
    id: 'frame', label: '帧时间与长尾', title: '平均 60 FPS，为什么还会卡？',
    brief: '飞船进港时，导航图每 30 帧刷新一次。试着把刷新工作摊开，观察平均帧率和最慢的帧如何变化。',
    graph: '进港回放', scale: '120 帧 · 60 Hz 目标',
    goal: '每轮 50 ms 的工作必须在 24 帧内完成。保留诊断信息，消除超时帧。',
    controls: [
      slider('spread', '任务分摊', 1, 30, 1, 1, '帧'),
      choice('logging', '诊断采样', ['全量', '轻量', '关闭'])
    ],
    hint: '全量采样下每帧只剩 1.67 ms。换成轻量采样，再用 50 除以剩余预算，向上取整。',
    run(p) {
      const cost = 14 + [1, 0.25, 0][p.logging];
      const frames = [];
      for (let i = 0; i < 120; i++) {
        let ms = cost;
        if (i % 30 < p.spread) ms += 50 / p.spread;
        frames.push(ms);
      }
      const s = summarize(frames);
      return {
        metrics: [['平均帧率', fixed(s.fps, 1), 'FPS'], ['P99 帧时间', fixed(s.p99), 'ms'], ['超时帧', s.missed, '/ 120']],
        checks: [
          ['最慢帧 ≤ 16.67 ms', s.worst <= budget + almost, fixed(s.worst) + ' ms'],
          ['24 帧内完成刷新', p.spread <= 24, p.spread + ' 帧'],
          ['保留诊断采样', p.logging !== 2, ['全量', '轻量', '关闭'][p.logging]]
        ],
        data: { frames, cost, stats: s },
        caption: '每帧基础开销 ' + fixed(cost) + ' ms，工作帧再加 ' + fixed(50 / p.spread) + ' ms。高柱表示该帧更慢。'
      };
    }
  },
  {
    id: 'clock', label: '固定时间步', title: '同一次起跳，落点怎么变了？',
    brief: '给 30 Hz 和 120 Hz 的设备相同初速度。第 300 ms 时两台设备都停顿 100 ms，比较一秒后的状态。',
    graph: '轨迹对照', scale: '回放 1 s · 逻辑 60 Hz',
    goal: '两端都要复现参考结算点，且每个渲染帧最多执行 3 次模拟。先切换为固定步。',
    controls: [
      choice('mode', '推进方式', ['每帧一步', '直接用 dt', '固定步']),
      slider('cap', '固定步追帧上限', 1, 8, 1, 6, '步'),
      choice('remainder', '超额积压', ['丢弃', '保留'])
    ],
    hint: '30 Hz 的正常帧已经需要两步。要在停顿后消化积压，每帧必须允许多做一步，同时保留尚未模拟的时间。',
    run(p) {
      const paths = [motion(30, p.mode, p.cap, p.remainder === 0), motion(120, p.mode, p.cap, p.remainder === 0)];
      const ref = motion(60, 2, 6, false);
      const gap = Math.hypot(paths[0].x - paths[1].x, paths[0].y - paths[1].y);
      const errors = paths.map(a => Math.hypot(a.x - ref.x, a.y - ref.y));
      const error = Math.max(errors[0], errors[1]);
      const worst = Math.max(paths[0].worst, paths[1].worst);
      return {
        metrics: [['30 Hz 步数', paths[0].calls, '步'], ['120 Hz 步数', paths[1].calls, '步'], ['两端偏差', fixed(gap, 3), 'm']],
        checks: [
          ['两端恰好各跑 60 步', paths.every(a => a.calls === 60), paths[0].calls + ' / ' + paths[1].calls],
          ['两端距参考点 ≤ 1 mm', error <= 0.001, fixed(error, 3) + ' m'],
          ['单帧最多 3 步', worst <= 3, worst + ' 步']
        ],
        data: { paths, ref },
        caption: '参考点来自 60 次等长的半隐式欧拉积分。两端恰好相同，也可能同时丢了时间。'
      };
    }
  },
  {
    id: 'command', label: '手感与输入缓冲', title: '冲刺按早了一点，就该失效吗？',
    brief: '角色在 300 ms 时解除硬直。对三次独立回放设置缓冲窗口，既接住合理的提前输入，又拦住过期和重复指令。',
    graph: '指令时间线', scale: '采样间隔 10 ms',
    goal: '提前 80 ms 的输入应生效，提前 140 ms 的输入应过期。每次按下只触发一次。',
    controls: [
      slider('window', '缓冲窗口', 0, 200, 10, 0, 'ms'),
      choice('consume', '成功触发后', ['等到过期', '立即消费'])
    ],
    hint: '窗口包含右端点。即使按键已经松开，缓冲中的命令也可能在 60 ms 冷却结束后再次生效。',
    run(p) {
      const rows = [160, 220, 320].map(t => simulateInput(t, p));
      const triggers = rows.map(r => r.starts.length);
      return {
        metrics: [['过期输入', triggers[0], '次'], ['预输入', triggers[1], '次'], ['正常输入', triggers[2], '次']],
        checks: [
          ['160 ms 按下不生效', triggers[0] === 0, triggers[0] + ' 次'],
          ['220 ms 按下在 300 ms 生效', rows[1].starts[0] === 300, rows[1].starts.length ? rows[1].starts[0] + ' ms' : '丢失'],
          ['两次有效输入各消费一次', triggers[1] === 1 && triggers[2] === 1, triggers[1] + ' / ' + triggers[2]]
        ],
        data: { rows },
        caption: '每条航线独立开始，首段灰区是硬直，每次冲刺锁定 60 ms。蓝点为按下，橙色标记为实际触发。'
      };
    }
  },
  {
    id: 'aim', label: '坐标与点积', title: '如何只锁定扇区内的目标？',
    brief: '扫描器对准两个蓝色信标。兼顾方向和距离，避开橙色中继站。点按雷达也能改变朝向。',
    graph: '局部雷达', scale: '右为 0° · 逆时针',
    goal: '覆盖两个蓝色信标，避开全部橙色中继站。扇区面积不得超过 26 m²。',
    controls: [
      slider('heading', '朝向', 0, 360, 1, 0, '°'),
      slider('fov', '全视角', 10, 150, 1, 90, '°'),
      slider('reach', '扫描半径', 2, 10, 0.5, 10, 'm')
    ],
    hint: '两个信标相差 35°，最远 8 m。把朝向放到两者之间，再收窄扇区。注意更远的中继站。',
    run(p) {
      const rad = Math.PI / 180;
      const a = p.heading * rad;
      const targets = [[20, 6], [55, 8], [38, 9], [5, 5], [70, 7], [218, 6]].map(([angle, dist], i) => {
        const x = Math.cos(angle * rad) * dist;
        const y = Math.sin(angle * rad) * dist;
        const cos = (x * Math.cos(a) + y * Math.sin(a)) / dist;
        return { x, y, angle, dist, good: i < 2, inside: dist <= p.reach && cos + almost >= Math.cos(p.fov * rad / 2) };
      });
      const hits = targets.filter(t => t.good && t.inside).length;
      const bad = targets.filter(t => !t.good && t.inside).length;
      const area = p.reach * p.reach * p.fov * rad / 2;
      return {
        metrics: [['已锁定', hits, '/ 2'], ['误选', bad, '个'], ['扫描面积', fixed(area, 1), 'm²']],
        checks: [['覆盖两个蓝色信标', hits === 2, hits + ' 个'], ['不误选中继站', bad === 0, bad + ' 个'], ['面积 ≤ 26 m²', area <= 26, fixed(area) + ' m²']],
        data: { targets },
        caption: '两个目标的极坐标为 (20°, 6 m) 和 (55°, 8 m)。扇区边界计入命中。'
      };
    }
  },
  {
    id: 'sweep', label: '连续碰撞', title: '一帧跨过一堵墙，接触点在哪？',
    brief: '半径为 1 m 的探测球在一帧内从 0 飞到 24 m。墙厚 1 m，换三组位置验证检测方式。',
    graph: '穿越测试', scale: '1 帧 · 3 条独立轨道',
    goal: '三条轨道都要检出碰撞，球心首次接触位置误差不超过 0.05 m，每条至多消耗 3 个成本单位。',
    controls: [
      choice('method', '检测算法', ['离散采样', '区间扫描']),
      choice('volume', '碰撞形状', ['质点', '半径 1 m']),
      slider('parts', '离散采样分段', 1, 24, 1, 2, '段')
    ],
    hint: '离散采样加密会增加成本。先把墙向两侧扩展一个球半径，再求球心线段进入扩展区间的时刻。',
    run(p) {
      const rows = [7, 11.5, 17].map(w => collide(w, p));
      const hits = rows.filter(r => r.hit !== null).length;
      const cost = Math.max(rows[0].cost, rows[1].cost, rows[2].cost);
      const error = Math.max(rows[0].error, rows[1].error, rows[2].error);
      const label = Number.isFinite(error) ? fixed(error) : '漏检';
      return {
        metrics: [['检出', hits, '/ 3'], ['最大误差', label, Number.isFinite(error) ? 'm' : ''], ['单轨最高成本', cost, '份']],
        checks: [['三轨都检出', hits === 3, hits + ' / 3'], ['接触误差 ≤ 0.05 m', error <= 0.05, label], ['每轨成本 ≤ 3', cost <= 3, cost + ' 份']],
        data: { rows },
        caption: '蓝色空心标记为真实接触球心。模型把一次采样算 1 份、一次扫描算 2 份，并非硬件计时。'
      };
    }
  },
  {
    id: 'stride', label: '动画与位移', title: '速度对了，为什么脚还会滑？',
    brief: '角色以 3 m/s 移动，动画原始步幅是每周期 1.6 m，频率为每秒 1.5 周期。修正切换相位与步幅。',
    graph: '足迹对齐', scale: '观察 2 秒 · 匀速近似',
    goal: '两秒内累计滑移 ≤ 5 cm，切换时的脚相位连续。播放倍率和步幅缩放都不能太大。',
    controls: [
      slider('rate', '播放倍率', 0.8, 1.5, 0.01, 1, '×'),
      slider('stride', '步幅缩放', 0.9, 1.25, 0.01, 1, '×'),
      choice('align', '切换动作时', ['重新起步', '匹配相位'])
    ],
    hint: '两个倍率的乘积应接近 3 / 2.4。先让播放倍率接近 1.13，再调步幅，动作切换也要对齐。',
    run(p) {
      const speed = 1.6 * 1.5 * p.rate * p.stride;
      const drift = Math.abs(3 - speed) * 200;
      const phase = p.align ? 0 : 0.25;
      const natural = Math.abs(1 - p.rate) <= 0.15 + almost && Math.abs(1 - p.stride) <= 0.12 + almost;
      return {
        metrics: [['动画速度', fixed(speed, 3), 'm/s'], ['累计滑移', fixed(drift, 1), 'cm'], ['相位跳变', phase * 360, '°']],
        checks: [['累计滑移 ≤ 5 cm', drift <= 5 + almost, fixed(drift, 1) + ' cm'], ['保持接触相位', phase === 0, phase * 360 + '°'], ['调速 ±15%，步幅 ±12% 以内', natural, natural ? '合理' : '超限']],
        data: { speed, phase },
        caption: '上轨为逻辑位移，下轨为动画覆盖的距离。接触相位从前一片段的 ¼ 周期衔接，滑移单独计算。'
      };
    }
  },
];
