'use strict';

function predict(p) {
  // 以 1 为起始编号。服务器裁决第 3 次位移被障碍挡住。
  const deltas = [1, 1, 2, 1, -1, 2, 1, -1, 2, 1];
  const server = [0];
  for (let i = 0; i < deltas.length; i++) {
    const accepted = i === 2 ? 0 : deltas[i];
    server.push(server[i] + accepted);
  }
  const replies = { 5: 2, 7: 4, 8: 3, 10: 8 };
  let local = 0;
  let ack = 0;
  const path = [0];
  const rows = [];
  let maxGap = 0;
  let stale = 0;
  for (let seq = 1; seq <= deltas.length; seq++) {
    if (p.immediate === 1) local += deltas[seq - 1];
    const reply = replies[seq];
    if (reply) {
      const old = reply <= ack;
      if (!old || p.monotonic === 0) {
        if (old) stale++;
        ack = reply;
        local = server[ack];
        let first = seq;
        if (p.reconcile === 1) first = 0;
        if (p.reconcile === 2) first = ack;
        for (let i = first; i < seq; i++) local += deltas[i];
      }
      rows.push({ seq, reply, old, local });
    }
    // 参考路径在收到覆盖第 3 次操作的最新确认后才知道碰撞结果。
    let reference = server[seq];
    if (seq >= 3 && seq < 7) reference += deltas[2];
    maxGap = Math.max(maxGap, Math.abs(reference - local));
    path.push(local);
  }
  return { path, rows, maxGap, stale, server, deltas };
}

function interpolate(p) {
  // 收到与显示分离，时间均为 ms。客户端、服务器假设共享时轴。
  const transit = [30, 40, 20, 40, 110, 10, 30, 40, 20, 40, 30, 50, 30, 40, 110, 10, 30, 40, 20, 40, 30];
  const packets = [];
  for (let i = 0; i < transit.length; i++) {
    if (i !== 9) packets.push({ stamp: i * 50, arrival: i * 50 + transit[i] });
  }
  packets.sort((a, b) => a.arrival - b.arrival);
  const history = [];
  const frames = [];
  let next = 0;
  let held = 0;
  let misordered = 0;
  for (let now = 200; now <= 1000; now += 10) {
    while (next < packets.length && packets[next].arrival <= now) {
      const packet = packets[next++];
      history.push(packet.stamp);
      if (p.sort) history.sort((a, b) => a - b);
      if (history.length > 1 && history[history.length - 2] > history[history.length - 1]) misordered++;
    }
    const show = now - p.delay;
    const upper = history.findIndex(t => t >= show);
    let valid = upper >= 0;
    let x = position(history[history.length - 1]);
    if (valid && history[upper] === show) {
      x = position(show);
    } else if (upper > 0) {
      const left = history[upper - 1];
      const right = history[upper];
      const t = (show - left) / (right - left);
      x = position(left) * (1 - t) + position(right) * t;
    } else {
      valid = false;
    }
    if (!valid) held++;
    frames.push({ now, show, x, valid, trueX: position(show) });
  }
  function position(t) {
    return 5 + 4 * Math.sin(t * Math.PI / 360);
  }
  return { packets, frames, held, misordered };
}

function replay(p) {
  function trace(client) {
    let seed = 13;
    let left = 80;
    let right = 80;
    const result = [];
    function roll() {
      seed = (seed * 17 + 43) % 97;
      return 3 + seed % 8;
    }
    for (let tick = 1; tick <= 10; tick++) {
      if (client && p.random === 0 && tick === 3) roll();
      let target = tick % 2 === 0 ? 'B' : 'A';
      if (tick === 5) {
        target = 'A';
        if (client && p.tie === 0) target = 'B';
      }
      const damage = roll();
      if (target === 'A') left -= damage;
      else right -= damage;
      result.push({ tick, target, damage, left, right, seed });
    }
    return result;
  }
  const host = trace(false);
  const client = trace(true);
  const equal = host.map((a, i) => {
    const b = client[i];
    return a.seed === b.seed && a.target === b.target && a.damage === b.damage && a.left === b.left && a.right === b.right;
  });
  return { host, client, equal, first: equal.indexOf(false) };
}

const tickCases = [
  { name: '常规', dt: [2, 2, 2], expected: [1, 1, 1] },
  { name: '跨期', dt: [5], expected: [2] },
  { name: '错相', dt: [3, 1, 3], expected: [1, 1, 1] },
  { name: '短帧', dt: [1, 1], expected: [0, 1] },
  { name: '超时', dt: [9], expected: [3] }
];

function mutatedTicks(dt, bug) {
  let clock = 0;
  let next = 2;
  const hits = [];
  for (const step of dt) {
    clock += step;
    let count = 0;
    let cutoff = Math.min(clock, 6);
    if (bug === 0) cutoff = Math.min(cutoff, 5);
    if (bug === 3) cutoff = clock;
    while (next <= cutoff) {
      count++;
      next += 2;
      if (bug === 1) break;
    }
    if (bug === 2 && count > 0) next = clock + 2;
    hits.push(count);
  }
  return hits;
}

function releasePlan(p) {
  const scenes = [
    { name: '广场', cpu: 9.5, draw: 4, pixel: 14, base: 92 },
    { name: '遭遇战', cpu: 14.5, draw: 5, pixel: 12, base: 116 },
    { name: '跃迁门', cpu: 10.2, draw: 3, pixel: 16.5, base: 125 }
  ];
  const upload = [2, 4, 8][p.rate];
  const wait = 21 + Math.ceil(24 / upload);
  const spare = 15 * p.lead - wait;
  const rows = [];
  for (const scene of scenes) {
    const cpu = scene.cpu - p.split * 2 + 0.75 * upload;
    const gpu = scene.draw + scene.pixel * (p.scale / 100) ** 2;
    const memory = scene.base + 24 * p.lead + 6 * p.split;
    rows.push({ name: scene.name, cpu, gpu, memory, span: Math.max(cpu, gpu) });
  }
  const peak = Math.max(rows[0].span, rows[1].span, rows[2].span);
  const memory = Math.max(rows[0].memory, rows[1].memory, rows[2].memory);
  return { rows, peak, memory, spare, wait, upload };
}

experiments.push(
  {
    id: 'predict', label: '预测与重算', title: '操作立刻响应，确认后也不回弹',
    brief: '服务器判定第 3 条移动撞墙。客户端先收到第 4 条确认，又收到迟到的第 3 条。选择预测、重算与过期处理策略。',
    graph: '本机与权威位置', scale: '10 次输入 · 累计确认',
    goal: '本地操作立即生效。以已知确认信息为准，消除预测算法本身造成的偏差，并拒绝陈旧快照。',
    controls: [
      choice('immediate', '本机输入', ['等待确认', '立即预测']),
      choice('reconcile', '快照校正后', ['直接覆盖', '重放全部', '只放未确认']),
      choice('monotonic', '旧确认包', ['照常应用', '丢弃'])
    ],
    hint: '确认号 k 表示快照已包含第 k 条的处理结果。重放从 k + 1 开始，且不能让确认号倒退。',
    run(p) {
      const m = predict(p);
      return {
        metrics: [['预测额外误差', m.maxGap, 'm'], ['旧包被应用', m.stale, '次'], ['最终位置', m.path[10], 'm']],
        checks: [['首条输入立刻显示', m.path[1] === 1, m.path[1] + ' m'], ['相对正确预测无额外偏差', m.maxGap === 0, m.maxGap + ' m'], ['拒绝过期确认', m.stale === 0, m.stale + ' 次误用']],
        data: m,
        caption: '蓝线是服务器最终裁决，橙线是本机显示。撞墙结果在第 7 次输入时才得知，之前的合理预测误差不罚分。'
      };
    }
  },
  {
    id: 'snapshot', label: '快照插值', title: '别人走走停停，该等多少毫秒？',
    brief: '服务器每 50 ms 发送位置。途中丢一包并出现两次乱序。调整远端角色的显示延迟，观察找不到右侧样本的时刻。',
    graph: '远端移动回放', scale: '200–1000 ms · 81 次采样',
    goal: '避免按到达顺序误排快照，在显示延迟不超过 150 ms 时给每次显示找到足够样本。',
    controls: [
      slider('delay', '显示延迟', 0, 200, 10, 50, 'ms'),
      choice('sort', '快照缓存顺序', ['按抵达时间', '按服务器时间'])
    ],
    hint: '丢包使相邻快照的时间间隔扩到 100 ms，还要给后一个包留出传输时间。乱序也需要单独处理。',
    run(p) {
      const m = interpolate(p);
      return {
        metrics: [['样本不足', m.held, '/ 81'], ['次序错误', m.misordered, '次'], ['显示延迟', p.delay, 'ms']],
        checks: [['没有样本不足', m.held === 0, m.held + ' 次'], ['缓存按时间递增', m.misordered === 0, m.misordered + ' 次逆序'], ['显示延迟 ≤ 150 ms', p.delay <= 150, p.delay + ' ms']],
        data: m,
        caption: '虚线是同一显示时刻的理想轨迹，橙点为无法插值、改用最新缓存位置的采样。实验只处理其他玩家。'
      };
    }
  },
  {
    id: 'replay', label: '确定性与回放', title: '战报不一致，先找最早的分歧',
    brief: '双方种子都是 13。客户端第 3 步播放特效，第 5 步出现等距目标，但本机容器顺序恰好相反。',
    graph: '逐步对照', scale: '10 次决策 · A / B 两目标',
    goal: '保持表现效果，修复随机流与选择规则。每步的随机状态、目标、伤害与剩余生命都要相同。',
    controls: [
      choice('random', '表现随机数', ['与逻辑共用', '独立随机流']),
      choice('tie', '距离相同时', ['按插入顺序', '按稳定 ID'])
    ],
    hint: '先消除第 3 步的额外随机调用，再看首个不一致是否移动到第 5 步。在相同随机值下，选中的目标也可能不同。',
    run(p) {
      const m = replay(p);
      const sameRng = m.host.every((a, i) => a.seed === m.client[i].seed);
      const sameTarget = m.host.every((a, i) => a.target === m.client[i].target);
      const first = m.first < 0 ? '无' : '第 ' + (m.first + 1) + ' 步';
      return {
        metrics: [['首次分歧', first, ''], ['相同步数', m.equal.filter(Boolean).length, '/ 10'], ['本机剩余生命', m.client[9].left + ' / ' + m.client[9].right, '']],
        checks: [['每步随机状态相同', sameRng, sameRng ? '一致' : '有分歧'], ['等距选择相同', sameTarget, sameTarget ? '一致' : '有分歧'], ['全过程一致', m.first < 0, first]],
        data: m,
        caption: '每格写出目标和伤害。红格表示该步至少一个字段不同，后续差异可能只是前一处错误传播的结果。'
      };
    }
  },
  {
    id: 'stream', label: '大世界流送', title: '跑得太快，地图还没加载好',
    brief: '每 20 帧跨过一个区块，每块 24 MiB。读盘与解码需要 18 帧，再分帧上传。更早预读会挤占常驻内存。',
    graph: '流送窗口', scale: '每块 24 MiB · 60 Hz',
    goal: '到达前完成上传，保持后方至少一块可供折返。预留容量最多 96 MiB，并满足帧预算。',
    controls: [
      slider('lead', '向前预取', 1, 4, 1, 1, '块'),
      slider('rate', '每帧上传', 1, 8, 1, 8, 'MiB'),
      slider('back', '身后留存', 0, 2, 1, 2, '块')
    ],
    hint: '当前区块也占一个槽。先给身后留一块，再计算前方最多能预取几块。上传不能把一帧挤爆。',
    run(p) {
      const transfer = Math.ceil(24 / p.rate);
      const ready = 18 + transfer;
      const deadline = 20 * p.lead;
      const peak = 13.2 + 0.8 * p.rate;
      const memory = 24 * (1 + p.lead + p.back);
      return {
        metrics: [['就绪余量', deadline - ready, '帧'], ['最忙帧', fixed(peak, 1), 'ms'], ['预留容量', memory, 'MiB']],
        checks: [['按时就绪且上传不积压', ready <= deadline && transfer <= 20, ready + ' / ' + deadline + ' 帧'], ['最忙帧 ≤ 16.67 ms', peak <= budget, fixed(peak, 1) + ' ms'], ['留后路且容量 ≤ 96 MiB', p.back >= 1 && memory <= 96, '后 ' + p.back + ' 块 · ' + memory + ' MiB']],
        data: { ready, deadline, transfer },
        caption: '单条上传队列，读盘可与前块上传重叠。若传一块超过 20 帧，队列还会积压，图中只显示单块耗时。'
      };
    }
  },
  {
    id: 'tests', label: '回归与变异测试', title: 'AI 说测试通过，哪些错误仍会漏掉？',
    brief: '持续效果每 2 个时间单位结算一次，在 6 到期并包含末跳。选择最少的一组帧步长序列，让四种故意写错的实现都露馅。',
    graph: '变异检出矩阵', scale: '每列一种缺陷',
    goal: '最多选两个用例，检出全部四个缺陷。比较的是每帧触发次数序列，而非最后一帧的总数。',
    controls: tickCases.map((row, i) => choice('case' + i, row.name + ' [' + row.dt.join(',') + ']', ['不选', '选用'], i === 0 ? 1 : 0)),
    hint: '有一类错误只有大步跨过到期时间才出现。另一类要让第 1 帧多出一点余量，再用下一帧验证它是否被保留。',
    run(p) {
      const matrix = tickCases.map((row, i) => {
        const outputs = [0, 1, 2, 3].map(bug => mutatedTicks(row.dt, bug));
        const kills = outputs.map(result => result.join(',') !== row.expected.join(','));
        return { chosen: p['case' + i] === 1, row, kills, outputs };
      });
      const active = matrix.filter(m => m.chosen);
      const found = [0, 1, 2, 3].map(i => active.some(m => m.kills[i]));
      const total = found.filter(Boolean).length;
      return {
        metrics: [['选用测试', active.length, '/ 5'], ['检出缺陷', total, '/ 4'], ['存活变异', 4 - total, '个']],
        checks: [['检出全部已知错误', total === 4, total + ' / 4'], ['最多两个用例', active.length <= 2, active.length + ' 个']],
        data: { matrix, found },
        caption: '亮格表示该用例能发现对应错误。故意变异分别是漏末跳、每帧只跳一次、丢余量、过期后仍结算。'
      };
    }
  },
  {
    id: 'ship', label: '综合上线验收', title: '三种场景，只交付一套配置',
    brief: '广场、遭遇战、跃迁门分别压迫不同资源。找出能守住画面下限、帧预算、流送期限与内存上限的共同配置。',
    graph: '发行候选对比', scale: '3 场景 · 1 套设置',
    goal: '目标 60 Hz、分辨率比例至少 90%、内存预算 180 MiB，且所有区块按时就绪。解释为什么再降分辨率也救不了 CPU。',
    controls: [
      slider('scale', '分辨率比例', 70, 100, 5, 100, '%'),
      choice('split', '模拟任务', ['串行', '快照并行']),
      choice('rate', '单帧上传量', ['2 MiB', '4 MiB', '8 MiB'], 2),
      slider('lead', '向前预取', 1, 4, 1, 1, '块')
    ],
    hint: '先看内存允许几块，再算上传的最小带宽。CPU 超时时单独调低画质没有用。GPU 像素成本按分辨率比例的平方变化。',
    run(p) {
      const m = releasePlan(p);
      return {
        metrics: [['最忙场景', fixed(m.peak), 'ms'], ['峰值内存', m.memory, 'MiB'], ['流送余量', m.spare, '帧']],
        checks: [['三场景都 ≤ 16.67 ms', m.peak <= budget, fixed(m.peak) + ' ms'], ['分辨率 ≥ 90%', p.scale >= 90, p.scale + '%'], ['驻留内存 ≤ 180 MiB', m.memory <= 180, m.memory + ' MiB'], ['流送余量非负', m.spare >= 0, m.spare + ' 帧']],
        data: m,
        caption: '按稳定流水线估算吞吐，帧时间取 CPU 和 GPU 的较大者。此处没有测量输入延迟、同步等待或驱动开销。'
      };
    }
  }
);
