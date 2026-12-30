'use strict';

function asyncCase(steps, expected, p) {
  let ticket = 0;
  let open = true;
  let key = '';
  const issued = {};
  const writes = [];
  const events = [];
  for (const [time, action, id] of steps) {
    let result = '';
    if (action === '请求') {
      ticket++;
      key = id[0];
      issued[id] = ticket;
    } else if (action === '关闭') {
      open = false;
      if (p.cancel === 1) ticket++;
    } else if (action === '重开') {
      open = true;
    } else {
      let accept = open;
      if (p.guard === 1 && key !== id[0]) accept = false;
      if (p.guard === 2 && ticket !== issued[id]) accept = false;
      if (accept) {
        writes.push(id);
        result = '写入';
      } else {
        result = '忽略';
      }
    }
    events.push({ time, action, id, result });
  }
  return { events, ok: writes.join(',') === expected, writes: writes.join('、') || '无' };
}

function poolSimulation(capacity, reset) {
  const pool = [];
  const bursts = [12, 80, 20, 65, 24, 40];
  let created = 0;
  let contaminated = 0;
  let peakIdle = 0;
  const rows = [];
  for (let i = 0; i < bursts.length; i++) {
    const used = [];
    const before = created;
    for (let j = 0; j < bursts[i]; j++) {
      let item = pool.pop();
      if (!item) {
        item = { owner: null, listener: false };
        created++;
      }
      if (item.listener || item.owner !== null) contaminated++;
      item.owner = i;
      item.listener = true;
      used.push(item);
    }
    for (const item of used) {
      if (reset !== 0) item.owner = null;
      if (reset === 2) item.listener = false;
      if (pool.length < capacity) pool.push(item);
      // 超出配额的对象由销毁路径解除监听并销毁，这里不计入池中。
    }
    peakIdle = Math.max(peakIdle, pool.length * 0.25);
    rows.push({ demand: used.length, newCount: created - before, idle: pool.length });
  }
  return { created, contaminated, peakIdle, rows };
}

function memoryLayout(shape, stride, allFields) {
  // 冷启动、全相联的 32 行 LRU 教学缓存。单位为字节地址。
  const lines = new Set();
  const touched = new Set();
  const first = [];
  let misses = 0;
  function access(address) {
    const line = Math.floor(address / 64);
    const hit = lines.has(line);
    if (first.length < 40) first.push({ line, hit });
    if (hit) {
      lines.delete(line);
    } else {
      misses++;
      if (lines.size >= 32) lines.delete(lines.values().next().value);
    }
    lines.add(line);
    touched.add(line);
  }
  for (let start = 0; start < stride; start++) {
    for (let i = start; i < 1024; i += stride) {
      const fields = allFields ? 16 : 2;
      for (let j = 0; j < fields; j++) {
        if (shape === 0) {
          access(i * 64 + j * 4);
        } else if (shape === 1) {
          if (j < 2) access(i * 8 + j * 4);
          else access(8192 + i * 56 + (j - 2) * 4);
        } else {
          access(j * 4096 + i * 4);
        }
      }
    }
  }
  return { misses, distinct: touched.size, first };
}

function batchSequence(p) {
  const names = ['A', 'B', 'A', 'T', 'B', 'A', 'B', 'T'];
  const colors = { A: [1, 0.38, 0.11], B: [0.08, 0.7, 0.86], T: [0.98, 0.97, 0.78] };
  const sprites = names.map((name, i) => {
    let texture = name;
    if (p.atlas && name !== 'T') texture = 'AB';
    let pass = 'base';
    if (i === 1 && !p.tint) pass = 'instance';
    return { name, texture, index: i, pass, color: colors[name], key: texture + '/' + pass };
  });
  const submitted = sprites.slice();
  if (p.reorder) submitted.sort((a, b) => a.key.localeCompare(b.key));
  const groups = [];
  for (const sprite of submitted) {
    const last = groups[groups.length - 1];
    if (!last || last[0].key !== sprite.key) groups.push([sprite]);
    else last.push(sprite);
  }
  // 样本像素被所有半透明四边形覆盖，逐个执行 source-over。
  function composite(sequence) {
    const rgb = [0, 0, 0];
    for (const s of sequence) {
      for (let i = 0; i < 3; i++) {
        let channel = s.color[i];
        if (s.index === 1) channel *= 0.6;
        rgb[i] = 0.5 * channel + 0.5 * rgb[i];
      }
    }
    return rgb.map(c => Math.round(c * 255));
  }
  const target = composite(sprites);
  const actual = composite(submitted);
  const error = Math.max(Math.abs(target[0] - actual[0]), Math.abs(target[1] - actual[1]), Math.abs(target[2] - actual[2]));
  return { groups, submitted, target, actual, error };
}

function schedule(p) {
  const lanes = [[], [], []];
  const jobs = ['寻路', '姿态', '粒子'];
  const cost = [5, 4, 3];
  const snapshot = p.source === 1 ? 1 : 0;
  let start = 2;
  lanes[0].push({ title: '输入', at: 0, duration: 2 });
  if (snapshot) {
    lanes[0].push({ title: '拷贝', at: 2, duration: 1 });
    start++;
  }
  const end = [start, start];
  let barrier = start;
  for (let i = 0; i < cost.length; i++) {
    let lane = 0;
    if (p.workers === 2 && end[1] < end[0]) lane = 1;
    const at = Math.max(end[lane], barrier);
    lanes[lane + 1].push({ title: jobs[i], at, duration: cost[i] });
    end[lane] = at + cost[i];
    if (p.fence === 0) barrier = end[lane];
  }
  const simulationAt = p.fence === 0 ? barrier : start;
  lanes[0].push({ title: '写世界', at: simulationAt, duration: 4 });
  const finish = Math.max(end[0], end[1], simulationAt + 4);
  lanes[0].push({ title: '提交', at: finish, duration: 2 });
  const raced = !snapshot && p.fence !== 0;
  return { lanes, raced, elapsed: finish + 2, wait: finish - start - 4 };
}

experiments.push(
  {
    id: 'async', label: '异步与复用', title: '窗口关了，旧头像怎么又回来了？',
    brief: '同一个头像槽会被反复使用。请求可能乱序返回，窗口也可能被隐藏后重开。复用期间节点一直有效。',
    graph: '响应时间线', scale: '三次独立复现 · ms',
    goal: '让三个场景只提交当前请求的结果。即使资源键相同，旧版本也不能覆盖新版本。',
    controls: [
      choice('guard', '回调检查', ['仅可见性', '再比资源键', '再比请求号']),
      choice('cancel', '关闭窗口时', ['保留请求号', '递增请求号'])
    ],
    hint: '同键刷新时 A1 和 A2 的资源键都是 A。关窗若没有下一次请求，也要让上一次请求号失效。',
    run(p) {
      const rows = [
        asyncCase([[0, '请求', 'A1'], [30, '请求', 'B1'], [60, '返回', 'B1'], [95, '返回', 'A1']], 'B1', p),
        asyncCase([[0, '请求', 'A1'], [30, '请求', 'A2'], [60, '返回', 'A2'], [95, '返回', 'A1']], 'A2', p),
        asyncCase([[0, '请求', 'A1'], [30, '关闭', ''], [60, '重开', ''], [95, '返回', 'A1']], '', p)
      ];
      return {
        metrics: [['换人写入', rows[0].writes, ''], ['同键写入', rows[1].writes, ''], ['重开写入', rows[2].writes, '']],
        checks: [['换人只写入 B1', rows[0].ok, rows[0].writes], ['同键只写入 A2', rows[1].ok, rows[1].writes], ['重开空槽不写入', rows[2].ok, rows[2].writes]],
        data: { rows },
        caption: 'A1 和 A2 属于同一资源的两次请求。第三条时间线重开时应保持占位图，没有启动新请求。'
      };
    }
  },
  {
    id: 'pool', label: '池化与内存', title: '对象池多大才够用？',
    brief: '特效分六波爆发，每波结束时全部归还。观察池容量如何影响新建次数、闲置内存和旧回调。',
    graph: '特效突发负载', scale: '6 波 · 初始空池',
    goal: '减少新建次数，同时限制闲置内存。复用的对象不能带回上一波的拥有者或监听。',
    controls: [
      slider('capacity', '空闲池上限', 0, 80, 1, 12, '个'),
      choice('reset', '归还时清理', ['只隐藏', '清拥有者', '清引用并解绑'])
    ],
    hint: '80 个是峰值需求，不代表要常驻 80 个。12 MiB 能保留多少个 0.25 MiB 的实例？',
    run(p) {
      const m = poolSimulation(p.capacity, p.reset);
      return {
        metrics: [['总新建', m.created, '个'], ['峰值闲置', fixed(m.peakIdle), 'MiB'], ['脏复用', m.contaminated, '次']],
        checks: [['新建 ≤ 105 个', m.created <= 105, m.created + ' 个'], ['闲置 ≤ 12 MiB', m.peakIdle <= 12, fixed(m.peakIdle) + ' MiB'], ['脏复用为零', m.contaminated === 0, m.contaminated + ' 次']],
        data: m,
        caption: '每个实例按 0.25 MiB 独占内存估算。超出上限的对象由销毁路径清理，共享贴图和运行时开销另计。'
      };
    }
  },
  {
    id: 'handle', label: 'C++ 生命周期', title: '数组扩容后，你还拿着谁的地址？',
    brief: 'C++ 容器为新元素搬家，随后第 2 个槽被另一个对象占用。比较地址、下标和带代次的句柄。',
    graph: '对象迁移', scale: 'vector · 稳定槽位模型',
    goal: '搬家后仍能找到原对象 B。B 退场后，旧请求必须失效，且新对象 D 要能被正常访问。',
    controls: [
      choice('ref', '保存的标识', ['元素指针', '槽下标', '下标与代次']),
      choice('reuse', '回收槽位时', ['保持代次', '代次加一'])
    ],
    hint: '地址描述存放位置。下标可以在容器搬家后重新查找，但槽位换人也要能识别。',
    run(p) {
      const moved = p.ref !== 0;
      const version = 1 + p.reuse;
      const stale = moved && (p.ref === 1 || version === 1);
      let second = '拒绝';
      if (stale) second = '误指 D';
      if (!moved) second = '已失效';
      return {
        metrics: [['扩容后', moved ? '读到 B' : '悬空', ''], ['复用旧标识', second, ''], ['槽位代次', version, '']],
        checks: [['扩容后仍找到 B', moved, moved ? '有效' : '无效地址'], ['B 退场后拒绝旧请求', moved && !stale, second], ['新标识找到 D', true, '读到 D']],
        data: { moved, stale, version },
        caption: '强制发生一次重新分配，回收时原地替换槽，不移动其余下标。悬空指针只画示意，绝不解引用。'
      };
    }
  },
  {
    id: 'cache', label: '数据布局与缓存', title: '同样是遍历 1024 人，差距在哪？',
    brief: '每个角色有 16 个 float，但移动系统只读两个。模拟冷缓存下的一次热字段扫描和一次完整扫描。',
    graph: '缓存访问', scale: '64 B / 行 · 32 行 LRU',
    goal: '角色数据总量固定。减少读取热字段的缺失，同时让完整扫描的缺失保持在预算内。',
    controls: [
      choice('layout', '内存排布', ['整对象 AoS', '冷热分离', '逐列 SoA']),
      choice('order', '访问顺序', ['每隔 32 个', '连续'])
    ],
    hint: '一行可装 8 组连续的热字段。若相邻角色在很久后才访问，缓存行可能早就被逐出。',
    run(p) {
      const stride = p.order === 0 ? 32 : 1;
      const hot = memoryLayout(p.layout, stride, false);
      const full = memoryLayout(p.layout, stride, true);
      return {
        metrics: [['热读缺失', hot.misses, '次'], ['全读缺失', full.misses, '次'], ['热读带入量', hot.misses / 16, 'KiB']],
        checks: [['热读缺失 ≤ 160 次', hot.misses <= 160, hot.misses + ' 次'], ['全读缺失 ≤ 1100 次', full.misses <= 1100, full.misses + ' 次']],
        data: { hot, full },
        caption: '上、下轨分别显示两次冷启动扫描的前 40 次读取。按字段读取，所有列的起点对齐，无预取，结果不代表实机耗时。'
      };
    }
  },
  {
    id: 'draw', label: '合批与正确性', title: '批次少了，颜色怎么变了？',
    brief: '8 个半透明图元在一个像素处重叠。A、B 是图标，T 是独立字体页。第二个图标需要单独调暗。',
    graph: '绘制顺序', scale: '8 个图元 · α = 0.5',
    goal: '在保持重叠像素完全一致的前提下，把提交次数压到 4 批以内。',
    controls: [
      choice('atlas', '贴图组织', ['图标分离', '图标同图集']),
      choice('tint', '调暗方式', ['材质实例', '顶点颜色']),
      choice('reorder', '绘制顺序', ['保留层级', '按状态排序'])
    ],
    hint: '先试试按状态排序，留意像素差。用图集统一纹理，并把逐图元差异放到顶点数据里，能否保留原序？',
    run(p) {
      const b = batchSequence(p);
      return {
        metrics: [['连续批次', b.groups.length, '批'], ['状态切换', b.groups.length - 1, '次'], ['最大通道差', b.error, '/ 255']],
        checks: [['连续提交 ≤ 4 批', b.groups.length <= 4, b.groups.length + ' 批'], ['重叠像素与原序一致', b.error === 0, '差 ' + b.error]],
        data: b,
        caption: '图元从左往右提交。只有相邻且纹理和材质状态相同的项才合批，假设其他渲染状态一致。'
      };
    }
  },
  {
    id: 'jobs', label: '任务图与竞争', title: '加了线程，为什么还要等？',
    brief: '主线程读取输入后，要写世界 4 ms。三个独立任务需要读取写入前的世界，耗时分别为 5、4、3 ms。提交依赖全部结果。',
    graph: '任务调度', scale: '主线程 + 至多 2 个工作线程',
    goal: '总时间控制在 14 ms 内，且不能让工作线程与主线程对同一份世界数据并发读写。',
    controls: [
      slider('workers', '工作线程数', 1, 2, 1, 1, '条'),
      choice('source', '任务输入', ['共享可变世界', '复制只读快照']),
      choice('fence', '等待位置', ['逐个等待', '提交前汇合'])
    ],
    hint: '复制要花 1 ms，但可以换来安全重叠。两个工作线程按最早空闲分发，想想哪条轨道最后结束。',
    run(p) {
      const plan = schedule(p);
      return {
        metrics: [['总跨度', plan.elapsed, 'ms'], ['主线程空等', plan.wait, 'ms'], ['读写冲突', plan.raced ? '有风险' : '无', '']],
        checks: [['总跨度 ≤ 14 ms', plan.elapsed <= 14, plan.elapsed + ' ms'], ['共享数据无并发读写', !plan.raced, plan.raced ? '冲突' : '安全']],
        data: plan,
        caption: '输入与提交各 2 ms。工作线程只写独立输出。红色代表存在数据竞争，此时耗时仅为调度示意，不是有效结果。'
      };
    }
  }
);
