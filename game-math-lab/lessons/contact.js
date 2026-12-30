'use strict';

(() => {
  const mint = '#65e8c2';
  const gold = '#ffc66d';
  const blue = '#87baff';
  const red = '#ff8596';
  const lilac = '#c6a3ff';
  const white = '#f2f7ff';
  const tau = 2 * Math.PI;
  const eps = 1e-9;

  function fmt(value, digits = 2) {
    return String(Number(value.toFixed(digits)));
  }

  function polar(center, radius, angle) {
    return [center[0] + radius * Math.cos(angle), center[1] - radius * Math.sin(angle)];
  }

  // 前两课共用同一把尺。米制坐标向上为正，绘制时翻转纵轴。
  function screen(x, y) {
    return [360 + 28 * x, 224 - 28 * y];
  }

  function wallPosition(t) {
    return screen(-4 + 8 * t, -3 + 6 * t);
  }

  function nearest(s) {
    const raw = (8 * (s.x + 4) + 6 * (s.y + 3)) / 100;
    const t = Math.max(0, Math.min(1, raw));
    const qx = -4 + 8 * t;
    const qy = -3 + 6 * t;
    const distance = Math.hypot(s.x - qx, s.y - qy);
    const gap = distance - s.radius;
    let region = '墙身';
    if (t === 0) region = '端点 A';
    if (t === 1) region = '端点 B';

    let relation = '相切';
    let reason = '圆心到最近点的距离与半径相等，按接触规则计为命中。';
    if (gap > eps) {
      relation = '分离';
      reason = '还差 ' + fmt(gap, 4) + ' m 才能碰到墙。';
    } else if (gap < -eps) {
      relation = '相交';
      reason = '最近点在圆内，沿最短方向退出需移动 ' + fmt(-gap, 4) + ' m。';
    }
    let foot = '垂足在墙上，沿垂线量距离。';
    if (raw < 0 || raw > 1) {
      foot = '紫色垂足在延长线上，只能量到' + region + '。';
    }
    return {
      raw, t, qx, qy, distance, gap, region, relation,
      stats: [['投影参数 u', fmt(raw, 3)], ['最近距离', fmt(distance, 4) + ' m'], ['碰撞判定', relation]],
      calculation: 'u = [8 × ' + fmt(s.x + 4) + ' + 6 × ' + fmt(s.y + 3) + '] / 100 = ' + fmt(raw, 3) +
        '\nt = ' + fmt(t, 3) + '，Q = (' + fmt(qx, 3) + ', ' + fmt(qy, 3) + ')' +
        '\nd − r ≈ ' + fmt(distance, 4) + ' − ' + fmt(s.radius) + ' = ' + fmt(gap, 4) + ' m',
      verdict: foot + reason
    };
  }

  function drawWall(p, s, r) {
    const a = wallPosition(0);
    const b = wallPosition(1);
    const foot = wallPosition(r.raw);
    const q = screen(r.qx, r.qy);
    const center = screen(s.x, s.y);
    const radius = s.radius * 28;
    const tint = r.gap > eps ? mint : red;
    p.grid([360, 224], 28);
    p.line(wallPosition(-0.5), wallPosition(1.5), lilac + 'ac', 2, [7, 7]);
    p.line(a, b, '#0a172a', 15);
    p.line(a, b, '#49668a', 10);
    for (let i = 1; i < 10; i++) {
      const [x, y] = wallPosition(i / 10);
      p.line([x - 3, y - 4], [x + 3, y + 4], '#18273f', 2);
    }
    p.line(a, b, white, 2);
    for (const point of [a, b]) p.circle(point, 7, '#27466c', white, 2);

    // 把端点名放在圆心的另一侧，圆靠近墙时仍能分清 A、B。
    let side = 1;
    if (s.y * 4 < s.x * 3) side = -1;
    p.label([a[0] + side * 17, a[1] + side * 23], 'A', white);
    p.label([b[0] + side * 17, b[1] + side * 23], 'B', white);
    p.circle(center, radius, tint + '20', tint, 3);
    if (r.raw < 0 || r.raw > 1) {
      p.line(center, foot, lilac, 2, [5, 5]);
      p.circle(foot, 5, lilac, '#17213b', 1);
    }
    p.line(center, q, '#121f31', 6);
    p.line(center, q, gold, 3);
    p.handle(center, tint);
    const size = Math.min(1.1, radius / 28);
    p.sprite('slime', [center[0], center[1] + 20 * size], size);
    p.circle(q, 6, gold, '#251708', 2);
    p.label([24, 26], '圆心 P  (' + fmt(s.x) + ', ' + fmt(s.y) + ')', tint, 'left');
    p.label([696, 26], '最近点 Q · ' + r.region, gold, 'right');
    p.label([24, 421], '1 格 = 1 m　x →　y ↑', white, 'left', 17);
    p.label([696, 421], 'u = ' + fmt(r.raw, 3) + '　→　t = ' + fmt(r.t, 3), lilac, 'right', 17);
  }

  registerLesson({
    id: 13,
    name: '线段与圆碰撞',
    title: '角色擦过墙角，算不算撞到了墙？',
    intro: '弹簧把小怪拉向目标，途中有一段斜墙。已知圆心、半径和墙的两个端点，怎样让它既能贴墙走，也能顺利绕过墙角？',
    concept: 'Closest point on segment · circle collision · clamp',
    scene: 'forest',
    controls: [
      ['x', '圆心 x', -9, 9, 0.1, 2, 'm'],
      ['y', '圆心 y', -4, 4, 0.1, -2, 'm'],
      ['radius', '碰撞半径', 0.5, 2, 0.1, 1.5, 'm']
    ],
    presets: [
      ['墙身相切', { x: 2.5, y: 0, radius: 1.5 }],
      ['擦过右端', { x: 6, y: 3, radius: 2 }],
      ['越过墙角', { x: 7, y: 3, radius: 2 }]
    ],
    instruction: '拖动小怪越过 B，观察黄点何时不再跟着垂足移动。',
    predict: '从「擦过右端」切到「越过墙角」，圆还盖着延长线。它会继续撞墙吗？',
    trials: [['擦过右端', { x: 6, y: 3, radius: 2 }], ['越过墙角', { x: 7, y: 3, radius: 2 }]],
    observe(r) {
      return '最近 ' + MathLab.format(r.distance) + ' m · ' + r.relation;
    },
    explain: '向右挪 1 m 后，圆心离直线仅 1.8 m，离 B 却有 3 m。半径是 2 m，直线穿过圆，实体墙已经在圆外。',
    play: 'x',
    duration: 7200,
    drag(s, x, y) {
      return { x: (x - 360) / 28, y: (224 - y) / 28 };
    },
    compute: nearest,
    draw: drawWall,
    lecture: [
      {
        title: '把一整段墙的判断缩成一个点',
        body: [
          '俯视地图，向右是 x 正向，向上是 y 正向，每格 1 米。把小怪的碰撞范围简化为以 P 为圆心、半径 r 的实心圆。墙从 A(−4, −3) 延伸到 B(4, 3)，白色中心线是它的碰撞几何，绘制的边框不算厚度。',
          '只要墙上有一点离 P 不超过 r，就接触了。设想一根细绳，一端系在 P，另一端套在能沿墙滑动的环上。把绳子收至最短，环停下的位置就叫**最近点 Q**。如果连它都够不到圆，其他点当然也够不到。'
        ]
      },
      {
        title: '为什么要把点积除以长度的平方？',
        body: [
          '用方向 D = B − A 描述整段墙。表达式 A + tD 能走到直线上的任意位置，t 是走完整段的比例。走到一半时 t = 0.5，走到末端时 t = 1。',
          '把 P − A 投影到墙的单位方向 D / |D|，得到沿墙走了多少米。再除一次墙长，米数就变成比例 u。这两次除法合在一起就是除以 D·D。图中紫色虚线把可投影的直线延伸到了墙外。'
        ]
      },
      {
        title: '墙角给滑环装上了限位器',
        body: [
          '垂足落在两端之间时，绳子正好垂直于墙。一旦 u 超过 1，滑环最多只能走到 B。u 小于 0 时，它停在 A。把一个数压进指定区间的操作叫**截断**，常写成 `clamp`。黄色点显示截断后的 Q。',
          '让小怪绕墙走一圈，想象把圆心刚好接触墙的位置连起来。墙身两边是平行线，墙角处各接一段半圆。这个形状叫**胶囊体**，也能用来表示有厚度的刀刃或棍棒。'
        ]
      }
    ],
    derivation: [
      {
        title: '用直角三角形证明限位后的点最近',
        body: [
          '先在无限直线上求垂足 F。因为 P − F 与 D 垂直，点积为零。把 F 换成 A + uD，移项后就能解出 u。对墙上的任意点 X，PF 与 FX 组成直角三角形的两条直角边。',
          '第一项与 X 无关。要让距离最短，只需在 0 到 1 之间挑出离 u 最近的 t。这解释了为什么超出端点时不能继续使用垂距。'
        ],
        math: '(P − A − uD) · D = 0\nu = (P − A) · D / (D · D)\n|P − X|² = |P − F|² + (t − u)² |D|²'
      },
      {
        title: '复算初始位置的绳长',
        body: [
          'P 在 (2, −2)，所以 P − A = (6, 1)。墙长 10 米，投影长 5.4 米，垂足在墙内。代回坐标得到的 2.8 米比半径大 1.3 米，当前可以通行。'
        ],
        math: 'u = (6 × 8 + 1 × 6) / 100 = 0.54\nQ = (−4, −3) + 0.54 (8, 6) = (0.32, 0.24)\nd = √(1.68² + 2.24²) = 2.8 m'
      },
      {
        title: '找出一面看不见的墙',
        body: [
          '切到「越过墙角」。圆心在 (7, 3)，沿墙方向投影了 12.4 米。若遗漏截断，程序会在离起点 12.4 米的地方找到一个垂足，量出 1.8 米，错误地阻止半径 2 米的小怪继续走。',
          '问题就出在最后的 2.4 米。那一段根本没有墙。把最近点拉回 B 后，圆心与端点处于同一高度，横差 3 米，目测也能核验。排查地图边缘卡住的问题时，把垂足和最终最近点同时画出来，很容易发现两者何时分离。'
        ],
        math: 'u = 1.24，F = (5.92, 4.44)\n|P − F| = 1.8 m，|P − B| = 3 m'
      }
    ],
    transfer: [
      {
        title: '同一段代码也能测刀锋与目标',
        body: [
          '每次物理更新，把刀柄、刀尖和目标圆心都换到同一世界坐标系。只问有没有碰到时，比较距离平方与半径平方就够了。若刀身还有半径，把它加到目标半径上。两端重合时，整把刀退化为一个点，直接测点到圆心的距离。',
          '要推开角色，还需要从 Q 指向 P 的单位向量。当圆心恰好落在墙上，这个方向无法归一化。可根据上一次所在的墙侧选择法向，单向墙则按关卡约定的可通行侧处理。',
          '写回归测试时，试着交换墙的两端。对于这段双向墙，比例会从 t 变成 1 − t，最近点的世界坐标和最终碰撞结论都应保持不变。',
          '还有一个容易漏掉的用例。圆心 (−5.9, −3) 距离 A 正好 1.9 米。二进制浮点减法算出的距离却可能略大于 1.9。这里给半径留 10⁻⁹ 米的数值容差，再做平方比较。大世界坐标或单精度运算要按实际误差重新确定容差。'
        ]
      }
    ],
    snippet: `type V2 = { x: number, y: number }

function touchesWall(p: V2, r: number, a: V2, b: V2) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSq = dx * dx + dy * dy
  let t = 0
  if (lengthSq > 0) {
    const dot = (p.x - a.x) * dx + (p.y - a.y) * dy
    t = Math.min(1, Math.max(0, dot / lengthSq))
  }
  const gapX = p.x - (a.x + t * dx)
  const gapY = p.y - (a.y + t * dy)
  const limit = r + 1e-9
  return gapX * gapX + gapY * gapY <= limit * limit
}`,
    bridge: '这一帧还在墙左边，下一帧已经到了墙右边。两次检测都没有接触，怎样查出中途第一次碰撞的时刻？',
    task: {
      goal: '让圆在 B 处恰好接触墙，并让无限直线上的垂足越过 B。要求 u > 1 且最近距离等于半径。',
      hint: '把圆心放到与 B 相同的高度 y = 3，再向右移动一个半径。也可以从 B 沿斜方向走同样的距离。',
      reference: { x: 5.2, y: 3.9, radius: 1.5 },
      check(s, r) {
        return r.raw > 1 && Math.abs(r.gap) < eps;
      },
      feedback(s, r) {
        if (r.raw <= 1) return '垂足还没有越过 B。向右或向上移动圆心，使 u 大于 1。';
        if (r.gap > 0) return '最近点已经是 B，圆边还差 ' + fmt(r.gap, 4) + ' m。向 B 靠近。';
        return 'B 已经落在圆内。让圆心再离开 B ' + fmt(-r.gap, 4) + ' m。';
      },
      success: '紫色垂足越过了墙角，黄点仍在 B。你让圆边恰好经过了这个端点。'
    },
    quiz: {
      question: '墙的两端都缩到了 (1, 1)。半径 5 m 的圆心在 (4, 5)，按相切也算接触的规则，应怎么判？',
      choices: [
        ['墙长为零，跳过检测', '零长度仍留下一个可触碰的点。若跳过，点状机关就会失效。'],
        ['按点检测，恰好接触', '横差 3、纵差 4，距离正好 5。此时选任一端点作为 Q，无需执行投影除法。'],
        ['两端重合，圆心到墙的距离也是零', '两端重合只能说明墙长为零。圆心和这个点仍相隔 5 米，只有圆心也在 (1, 1) 时距离才为零。']
      ],
      answer: 1
    },
    repair: {
      title: '修复墙角外的误判',
      prompt: '输入 u 是无限直线上的投影比例。返回线段最近点的比例 t，A 对应 0，B 对应 1。',
      starter: 'Math.min(1, u)',
      solution: 'Math.min(1, Math.max(0, u))',
      hint: '目前只限制了 B 端。先考虑投影在 A 的后方时，滑环应该停在哪里。',
      cases: [
        ['墙身', { u: 0.54 }, 0.54],
        ['越过 B', { u: 1.24 }, 1],
        ['落在 A 前方', { u: -0.3 }, 0],
        ['恰好在 A', { u: 0 }, 0],
        ['恰好在 B', { u: 1 }, 1]
      ]
    },
    formula: 't = clamp((P − A)·D / (D·D), 0, 1)，|P − (A + tD)|² ≤ r²'
  });

  function sweep(s) {
    // 相对位置为 (t − centerTime, h)。速度 1 m/ms，时间直接以 ms 计。
    const centerTime = 10 + s.cx;
    const b = -2 * centerTime;
    const c = centerTime * centerTime + s.h * s.h - 9;
    const delta = 4 * (9 - s.h * s.h);
    const hit = delta >= 0;
    let enter = null;
    let exit = null;
    let interval = 0;
    let stop = s.clock;
    let roots = 'Δ < 0，没有实根';
    let verdict = '轨迹离靶心最近也有 ' + fmt(Math.abs(s.h)) + ' m，超过两半径之和 3 m。';
    if (hit) {
      const half = Math.sqrt(delta) / 2;
      enter = centerTime - half;
      exit = centerTime + half;
      interval = 2 * half;
      stop = Math.min(enter, s.clock);
      roots = 't₁ ≈ ' + fmt(enter, 3) + ' ms，t₂ ≈ ' + fmt(exit, 3) + ' ms';
      if (delta === 0) {
        verdict = '两个根重合，恰好相切。穿越区间长度为零，接触依然发生。';
      } else if (s.clock + eps < enter) {
        verdict = '当前尚未碰到。继续播放，金色弹丸会在第一次接触时停下。';
      } else {
        verdict = '金色弹丸停在接触点，蓝色空心圆继续按原速度运动。只检查首尾两帧会漏掉这次命中。';
      }
    }
    let first = '无接触';
    if (hit) first = fmt(enter, 3) + ' ms';
    return {
      hit, enter, exit, stop, interval, delta,
      stats: [['两端检测', '均未命中'], ['首次接触', first], ['自由穿越时长', fmt(interval, 3) + ' ms']],
      calculation: 't² − ' + fmt(-b) + 't + ' + fmt(c) + ' = 0' +
        '\nΔ = ' + fmt(-b) + '² − 4 × ' + fmt(c) + ' = ' + fmt(delta) + '\n' + roots,
      verdict
    };
  }

  function drawSweep(p, s, r) {
    const target = screen(s.cx, 0);
    const shot = screen(r.stop - 10, s.h);
    const ghost = screen(s.clock - 10, s.h);
    const start = screen(-10, s.h);
    const end = screen(10, s.h);
    const timeX = time => 80 + 28 * time;
    p.grid([360, 224], 28);
    p.circle(target, 84, lilac + '13', lilac + 'eb', 2);
    p.circle(target, 56, '#49273e', red, 3);
    p.circle(target, 43, '#23263d', '#bf5a70', 2);
    p.circle(target, 28, '#642f43', red, 2);
    p.circle(target, 14, '#252940', red, 2);
    p.circle(target, 7, red);
    for (let i = 0; i < 8; i++) {
      const angle = tau * i / 8;
      p.line(polar(target, 45, angle), polar(target, 53, angle), red, 3);
    }
    p.arrow(start, end, blue, 2, [8, 6]);
    for (const point of [start, end]) {
      p.circle(point, 28, blue + '12', blue + 'ac', 2);
      p.line([point[0], point[1] + 30], [point[0], 380], blue + '66', 1, [3, 6]);
    }
    if (r.hit) {
      const enter = screen(r.enter - 10, s.h);
      const exit = screen(r.exit - 10, s.h);
      p.line(enter, exit, red + 'c9', 5);
      p.circle(exit, 5, red, '#31182a', 2);
      p.line(enter, [enter[0], 386], gold + '9f', 1.5, [4, 6]);
      p.circle(enter, 5, gold);
      p.line(enter, target, white + 'bc', 2, [4, 4]);
    }
    p.line(start, shot, gold, 3);
    p.circle(shot, 28, '#623e21', gold, 2.5);
    p.circle(shot, 22, '#b06d29', '#f6a343', 1);
    p.circle(shot, 14, gold);
    p.circle([shot[0] + 4, shot[1] - 5], 7, '#fff2bb');
    if (r.hit && s.clock + eps >= r.enter) {
      const contact = [(2 * shot[0] + target[0]) / 3, (2 * shot[1] + target[1]) / 3];
      p.circle(contact, 10, gold + '56');
      p.circle(contact, 5, white, gold, 1.5);
    }
    if (s.clock > r.stop + eps) p.circle(ghost, 28, blue + '1b', blue, 2);
    p.handle(ghost, blue);

    p.label([22, 26], '金色 · 遇靶即停', gold, 'left');
    p.label([360, 26], '紫圈 · 半径之和 3 m', lilac);
    p.label([698, 26], '蓝色 · 自由飞行', blue, 'right');
    p.line([80, 390], [640, 390], '#102033', 10);
    p.line([80, 390], [640, 390], blue + '8c', 4);
    if (r.hit) {
      p.line([timeX(r.enter), 390], [timeX(r.exit), 390], red, 6);
      p.circle([timeX(r.enter), 390], 6, gold, '#171526', 2);
    }
    for (let i = 0; i <= 20; i += 5) {
      const x = timeX(i);
      p.line([x, 384], [x, 398], white, 1.5);
      p.label([x, 421], i + ' ms', white, 'center', 16);
    }
    p.poly([[ghost[0] - 7, 372], [ghost[0] + 7, 372], [ghost[0], 383]], blue);
  }

  registerLesson({
    id: 14,
    name: '高速连续碰撞',
    title: '两帧都没打中，子弹怎么穿过了靶心？',
    intro: '一帧持续 20 ms，弹丸从 x = −10 m 匀速飞到 10 m。靶子静止。即使帧首和帧尾都没碰到，也要找出它第一次触靶的毫秒数。',
    concept: 'Continuous collision detection · CCD · time of impact · quadratic equation',
    scene: 'cave',
    controls: [
      ['h', '弹道高度', -4, 4, 0.1, 1.8, 'm'],
      ['cx', '靶心 x', -4, 4, 0.1, 0, 'm'],
      ['clock', '帧内回放', 0, 20, 0.1, 4, 'ms']
    ],
    presets: [
      ['穿过目标', { h: 1.8, cx: 0, clock: 14 }],
      ['恰好擦边', { h: 3, cx: 0, clock: 14 }],
      ['高出 10 cm', { h: 3.1, cx: 0, clock: 14 }]
    ],
    instruction: '拖蓝圈改变高度和时刻，播放后对比两条运动轨迹。',
    predict: '把弹道从 3 m 抬高到 3.1 m，第一次接触会推迟多少？',
    trials: [['高度 3 米', { h: 3, clock: 14 }], ['高度 3.1 米', { h: 3.1, clock: 14 }]],
    observe(r) {
      return r.hit ? '接触于 ' + MathLab.format(r.enter) + ' ms' : '无接触';
    },
    explain: '高度 3 m 时，t = 10 ms 有唯一的切点。再抬高 10 cm，轨迹与紫圈完全分离，接触时刻便不存在了。',
    play: 'clock',
    duration: 6200,
    drag(s, x, y) {
      const clock = (x - 80) / 28;
      if (y >= 369) return { clock };
      return { h: (224 - y) / 28, clock };
    },
    compute: sweep,
    draw: drawSweep,
    lecture: [
      {
        title: '一帧里发生的事，帧尾可能看不见',
        body: [
          '沿用上一课的米制坐标，每格 1 米，向右为 x 正向，向上为 y 正向。弹丸半径 1 米，靶子半径 2 米，靶心在 (x₀, 0)。一毫秒飞一米的弹丸，经过一帧就跨越了十个自身直径。',
          '只在更新前后检查形状是否重叠，叫**离散碰撞检测**。在这里，两次检查都说安全。要在命中位置生成火花、触发护盾，还得知道这一帧里从哪一刻开始接触。追踪整个时间区间的做法叫**连续碰撞检测**。'
        ]
      },
      {
        title: '让运动的圆缩成一个点',
        body: [
          '两圆第一次相切时，连心线上刚好排下两个半径，圆心相距 3 米。于是可以只跟踪弹丸中心，把靶子的检测半径扩大到 3 米。图中的紫圈就是这个边界，红色圆仍表示真实靶子。',
          '回放时，金色弹丸触靶即停，蓝圈显示忽略碰撞时会飞到的位置。时间尺上的红段表示蓝圈中心在紫圈内的时段。两条运动共用一条直线，你可以比较停下来的位置和本来会走多远。'
        ]
      },
      {
        title: '为什么二次方程会有两个答案？',
        body: [
          '令 t 表示帧内经过的毫秒数。弹丸中心在 (−10 + t, h)。把到靶心的距离平方写出来，横向距离是时间的一次式，平方后自然出现 t²。',
          '直线穿过圆时，一次进入，一次离开。两个根都满足边界条件，较小的根才是从外面飞来时的首次接触。若只擦到一点，进入和离开的时刻重合。飞得再高一些，就没有实数解。'
        ]
      }
    ],
    derivation: [
      {
        title: '从连心距离推出接触时刻',
        body: [
          '把两物体中心的初始差记作 m，相对速度记作 v，半径和记作 R。点积展开后得到三个系数。判别式 Δ 描述直线与圆的交点数，实际命中还要把时间限制在本帧内。'
        ],
        math: '|m + vt|² = R²\na = v·v，b = 2m·v，c = m·m − R²\nΔ = b² − 4ac，t = (−b ± √Δ) / (2a)'
      },
      {
        title: '一条弦就能复算两次相交',
        body: [
          '初始靶心横坐标为 0，弹道高 1.8 米。圆心到弦的垂线平分弦，半弦长为 2.4 米。弹丸在 10 ms 时离靶心最近，因此早 2.4 ms 接触，晚 2.4 ms 离开。',
          '如果需要火花的位置，沿弹心指向靶心走 1 米即可。首次相切时弹心在 (−2.4, 1.8)，接触点在 (−1.6, 1.2)，恰好位于真实靶子的边缘。'
        ],
        math: '(t − 10)² + 1.8² = 3²\n√(9 − 3.24) = 2.4\nt₁ = 7.6 ms，t₂ = 12.4 ms'
      },
      {
        title: '相切时，怎样辨认浮点误差？',
        body: [
          '把高度调到 3 米，再左右移动靶子。只要水平线与靶心的距离不变，就一直相切。若检测结果随着靶心横坐标闪烁，先打印判别式。两个接近的大数相减时，最后几位舍入误差足以让理论上的零变成微小的负数。',
          '本例可以先在纸上消掉横坐标，直接用高度求判别式。通用二维检测很难总有这种简化，下面的代码按两项的大小估计舍入误差，仅把估计范围内的判别式视为零。这个容差只针对数值计算，玩法所需的命中宽容度应单独加到半径中。'
        ],
        math: 'b = −2(10 + x₀)，c = (10 + x₀)² + h² − 9\nΔ = 4(10 + x₀)² − 4c = 4(9 − h²)'
      }
    ],
    transfer: [
      {
        title: '把首次接触放回物理更新',
        body: [
          '帧初已重叠时返回 0。分离且相对静止时没有新接触。先用扫过的包围盒筛掉不可能命中的对象，再对剩余对象求根并选最早的有效时刻。若碰撞后反弹，还要用新速度处理这一帧剩下的时间。',
          '下面把较小根的分子和分母同乘共轭项，避免两个相近的大数相减。若重力使轨迹显著弯曲，应按误差要求分段或改用匹配轨迹的求交方法。'
        ]
      }
    ],
    snippet: `// 相对位置用米，相对速度用米/毫秒，返回毫秒。
function firstContact(
  x: number, y: number, vx: number, vy: number,
  radiusSum: number, frameMs: number
): number | null {
  const c = x * x + y * y - radiusSum * radiusSum
  if (c <= 0) return 0
  const a = vx * vx + vy * vy
  const b = 2 * (x * vx + y * vy)
  if (a === 0 || b >= 0) return null
  let delta = b * b - 4 * a * c
  const tolerance = 8 * Number.EPSILON * (b * b + 4 * a * c)
  if (delta < -tolerance) return null
  if (Math.abs(delta) <= tolerance) delta = 0
  const time = 2 * c / (-b + Math.sqrt(delta))
  if (time > frameMs) return null
  return time
}`,
    bridge: '接触点确定了，火花应该朝哪个方向飞？下一课从一张只记录高度的图中，求出表面朝向和受光强度。',
    task: {
      goal: '让首次接触落在 5.95 至 6.05 ms，自由穿过紫圈的时长落在 4.75 至 4.85 ms。两个区间均含端点。',
      hint: '先用弹道高度控制弦长，再左右移动靶心，平移整个接触时段。调回放时间只改变观察时刻。',
      reference: { h: -1.8, cx: -1.6, clock: 6 },
      check(s, r) {
        if (!r.hit) return false;
        return Math.abs(r.enter - 6) <= 0.05 + eps && Math.abs(r.interval - 4.8) <= 0.05 + eps;
      },
      feedback(s, r) {
        if (!r.hit) return '轨迹在紫圈外。先把弹道高度的绝对值降到 3 m 以内。';
        if (r.interval < 4.75) return '自由穿越时长太短。向靶心水平线靠近，让弦变长。';
        if (r.interval > 4.85) return '自由穿越时长太长。把弹道调得离靶心水平线更远。';
        if (r.enter > 6) return '弦长合适，但接触太晚。将靶心左移约 ' + fmt(r.enter - 6) + ' m。';
        return '弦长合适，但接触太早。将靶心右移约 ' + fmt(6 - r.enter) + ' m。';
      },
      success: '你用高度控制了接触区间的长度，用靶心横坐标控制了区间的位置。上下对称的弹道都能做到。'
    },
    quiz: {
      question: '另一枚弹丸在本帧开始时已经与靶子重叠，方程的两个根是 −2 ms 和 3 ms。从本帧开始算，最早应何时报告接触？',
      choices: [
        ['−2 ms', '负根给出沿当前速度倒推的进入时刻，已经落在本帧开始之前。'],
        ['3 ms', '这个正根表示即将分离。等待 3 ms 会忽略整个帧初的重叠状态。'],
        ['0 ms', '初始距离已经小于半径之和，第一步就应报告接触，再由响应逻辑决定如何分开。']
      ],
      answer: 2
    },
    repair: {
      title: '修正火花出现在靶子背面的问题',
      prompt: '输入 a、b、c 对应 at² + bt + c = 0。已知 a > 0 且两个根均为非负实数，返回较早的接触时刻。',
      inputError(v) {
        if (v.a <= 0) return 'a 应为正。静止或一次方程要单独处理。';
        if (v.b * v.b < 4 * v.a * v.c) return '判别式为负，两条轨迹没有实数接触时刻。';
        if (v.b > 0 || v.c < 0) return '两根的和为 −b/a，积为 c/a。两根都非负时，b 不能为正，c 不能为负。';
      },
      starter: '(-b + Math.sqrt(b*b - 4*a*c)) / (2*a)',
      solution: '(-b - Math.sqrt(b*b - 4*a*c)) / (2*a)',
      hint: '两个候选值的分母相同且为正。检查根号项前面的符号。',
      cases: [
        ['穿过目标', { a: 1, b: -20, c: 94.24 }, 7.6],
        ['改变相对速度', { a: 4, b: -20, c: 16 }, 1],
        ['擦边重根', { a: 1, b: -12, c: 36 }, 6],
        ['起步就相切', { a: 1, b: -8, c: 0 }, 0],
        ['分数时刻', { a: 2, b: -7, c: 3 }, 0.5]
      ]
    },
    formula: '|m + vt|² = (r₁ + r₂)²，帧初分离时取帧内最早实根'
  });

  function irradiance(dot) {
    return 0.12 + 0.88 * Math.max(0, dot);
  }

  function surfaceSample(s) {
    const azimuth = s.angle * tau / 360;
    const lx = 0.8 * Math.cos(azimuth);
    const ly = 0.8 * Math.sin(azimuth);
    const slope = 2 * s.height / 9;
    const gx = -slope * s.x;
    const gy = -slope * s.y;
    const length = Math.hypot(gx, gy, 1);
    const nx = -gx / length;
    const ny = -gy / length;
    const nz = 1 / length;
    const dot = Math.min(1, Math.max(-1, nx * lx + ny * ly + nz * 0.6));
    const angle = Math.acos(dot);
    const intensity = irradiance(dot);
    const percent = fmt(intensity * 100, 2) + '%';
    let verdict = '法线与光向量夹角越小，同样大的表面截获的光越多。当前亮度为 ' + percent + '。';
    if (dot <= eps) {
      verdict = '光线擦过或来自表面背后，直接受光为零，只剩 12% 环境底光。';
    } else if (s.height === 0) {
      verdict = '平面上所有法线都竖直向上。灯的水平角度再怎么变，点积始终是 0.6。';
    } else if (Math.abs(s.x) < eps && Math.abs(s.y) < eps) {
      verdict = '圆顶中心的坡度为零。即使抬高圆顶，中心法线也始终指向正上方。';
    }
    return {
      slope, nx, ny, nz, lx, ly, dot, angle, intensity, percent, azimuth,
      stats: [['坡度大小', fmt(Math.hypot(gx, gy), 3)], ['法线与光夹角', fmt(angle * 360 / tau, 1) + '°'], ['线性亮度', percent]],
      calculation: '∇h ≈ (' + fmt(gx, 3) + ', ' + fmt(gy, 3) + ')，n ≈ (' + fmt(nx, 3) + ', ' + fmt(ny, 3) + ', ' + fmt(nz, 3) + ')' +
        '\nL ≈ (' + fmt(lx, 3) + ', ' + fmt(ly, 3) + ', 0.6)，n·L ≈ ' + fmt(dot, 4) +
        '\nI = 0.12 + 0.88 × max(0, n·L) ≈ ' + fmt(intensity, 5),
      verdict
    };
  }

  // 固定青绿色材质。先在线性空间乘受光比例，再按 sRGB 曲线编码。
  function encodeSRGB(linear) {
    if (linear <= 0.0031308) return Math.round(255 * 12.92 * linear);
    return Math.round(255 * (1.055 * Math.pow(linear, 1 / 2.4) - 0.055));
  }

  function makeDomeTexture() {
    const image = document.createElement('canvas');
    image.width = 324;
    image.height = 324;
    const ctx = image.getContext('2d');
    const raster = ctx.createImageData(324, 324);
    const colors = [];
    for (let i = 0; i <= 1024; i++) {
      const level = i / 1024;
      colors.push([encodeSRGB(0.105 * level), encodeSRGB(0.84 * level), encodeSRGB(0.71 * level)]);
    }
    return { image, ctx, raster, colors, slope: null, angle: null };
  }

  let domeTexture;
  function paintDome(p, r) {
    if (!domeTexture) domeTexture = makeDomeTexture();
    const texture = domeTexture;
    if (texture.slope !== r.slope || texture.angle !== r.azimuth) {
      // 每个像素取样于格子中心。光源与坡度不变时，拖动探针无需重算整张图。
      const pixels = texture.raster.data;
      for (let j = 0; j < 324; j++) {
        const y = (161.5 - j) / 54;
        for (let i = 0; i < 324; i++) {
          const x = (i - 161.5) / 54;
          if (x * x + y * y > 9) continue;
          const u = r.slope * x;
          const v = r.slope * y;
          const dot = (u * r.lx + v * r.ly + 0.6) / Math.sqrt(u * u + v * v + 1);
          const rgb = texture.colors[Math.round(irradiance(dot) * 1024)];
          const offset = (324 * j + i) * 4;
          pixels[offset] = rgb[0];
          pixels[offset + 1] = rgb[1];
          pixels[offset + 2] = rgb[2];
          pixels[offset + 3] = 255;
        }
      }
      texture.ctx.putImageData(texture.raster, 0, 0);
      texture.slope = r.slope;
      texture.angle = r.azimuth;
    }
    p.ctx.drawImage(texture.image, 43, 62);
  }

  function drawDome(p, s, r) {
    const center = [205, 224];
    const sample = [205 + 54 * s.x, 224 - 54 * s.y];
    p.circle(center, 177, '#09182b', '#40647e', 2);
    p.circle(center, 164, '#0b2233', '#87baff99', 2);
    for (let n = 0; n < 72; n++) {
      const step = tau * n / 72;
      let length = 4;
      if (n % 9 === 0) length = 10;
      p.line(polar(center, 175 - length, step), polar(center, 175, step), blue + 'c0', 1.5);
    }
    paintDome(p, r);
    p.path([[97, 116], [313, 116], [313, 332], [97, 332], [97, 116]], white + '89', 1.5, [4, 5]);
    p.line([97, 224], [313, 224], '#0921374d', 1.5);
    p.line([205, 116], [205, 332], '#0921374d', 1.5);
    const lamp = polar(center, 171, r.azimuth);
    p.circle(lamp, 14, gold + '4a');
    p.circle(lamp, 8, gold, '#513326', 2);
    p.circle(lamp, 4, '#fffae0');
    p.handle(sample, white);
    p.label([205, 22], '俯视 · x 向右，y 向上', white, 'center', 17);
    p.label([205, 425], '采样点 (' + fmt(s.x) + ', ' + fmt(s.y) + ') m', white, 'center', 17);

    // 两向量共面，保持夹角不变，将法线旋转至竖直，便于读取有符号投影。
    const root = [513, 211];
    const up = [513, 101];
    const light = polar(root, 110, Math.PI / 2 - r.angle);
    const foot = [513, 211 - 110 * r.dot];
    p.label([548, 36], '在两个向量所在的平面上', white, 'center', 17);
    p.label([471, 75], '法线 n', mint, 'center', 17);
    p.label([617, 75], '光向量 L', gold, 'center', 17);
    p.line([417, 211], [676, 211], white + '65', 1.5);
    p.line([513, 100], [513, 266], mint + '8c', 1.5, [4, 4]);
    p.line(foot, light, white + 'a9', 1.5, [4, 4]);
    const arc = [];
    for (let i = 0; i <= 40; i++) arc.push(polar(root, 36, Math.PI / 2 - r.angle * i / 40));
    p.path(arc, lilac, 3);
    p.arrow(root, up, mint, 5);
    p.arrow(root, light, gold, 3);
    p.circle(foot, 5, white, '#111c2a', 1.5);
    p.circle(root, 4, white);
    p.label([548, 287], '点积   ' + fmt(r.dot, 4), lilac);
    const diffuse = Math.max(0, r.dot);
    const meters = [
      ['直接受光', diffuse, gold],
      ['含底光', r.intensity, mint]
    ];
    for (let j = 0; j < meters.length; j++) {
      const [name, value, color] = meters[j];
      const y = 337 + j * 53;
      p.label([409, y], name, white, 'left', 16);
      p.line([499, y], [603, y], '#20354b', 9);
      if (value > eps) p.line([499, y], [499 + 104 * value, y], color, 9);
      p.label([695, y], fmt(value * 100, 1) + '%', color, 'right', 16);
    }
  }

  registerLesson({
    id: 15,
    name: '梯度与表面受光',
    title: '只有一张高度图，怎样让圆盾受光？',
    intro: '圆盾的每个位置只有一个高度。光源绕着盾牌转动时，亮面应该跟着移动。怎样从高度求出表面朝向，再算出每个像素的亮度？',
    concept: 'Height field · gradient · normal · Lambert diffuse shading · central difference',
    scene: 'grid',
    controls: [
      ['x', '采样点 x', -2, 2, 0.1, 1.5, 'm'],
      ['y', '采样点 y', -2, 2, 0.1, 0, 'm'],
      ['height', '圆顶高度 H', 0, 3, 0.25, 2.25, 'm'],
      ['angle', '光源方位角', 0, 360, 5, 0, '°']
    ],
    presets: [
      ['向阳坡', { x: 1.5, y: 0, height: 2.25, angle: 0 }],
      ['背光坡', { x: 1.5, y: 0, height: 2.25, angle: 180 }],
      ['压成平面', { x: 1.5, y: 0, height: 0, angle: 180 }]
    ],
    instruction: '在方框内拖动白点，播放灯光旋转，观察点积与亮度。',
    predict: '在「向阳坡」处，把灯转过 180°，相同的高度会产生相同的亮度吗？',
    trials: [['光源方位 0°', { angle: 0 }], ['光源方位 180°', { angle: 180 }]],
    observe(r) {
      return '线性亮度 ' + r.percent;
    },
    explain: '法线 (0.6, 0, 0.8) 始终不变，光向量的 x 分量从 0.8 变为 −0.8。点积由 0.96 降到 0，亮度从 96.48% 降到 12%。',
    play: 'angle',
    duration: 9500,
    drag(s, x, y) {
      return { x: (x - 205) / 54, y: (224 - y) / 54 };
    },
    compute: surfaceSample,
    draw: drawDome,
    lecture: [
      {
        title: '同一高度的两侧，为什么明暗不同？',
        body: [
          '设想站在一面巨大的圆盾正前方。水平向右是 x，竖直向上是 y，朝你凸起是 z，三个方向都用米。给定平面位置就能查到一个高度 z = h(x,y)，这样的数据叫**高度场**。这块盾半径 3 米，中心最高，边缘高度为零。',
          '盾牌左右两侧有许多点高度相同，右边的灯却能照亮其中一侧。决定照明的线索藏在相邻位置的高度差里。朝右迈一小步，若高度降低，表面就朝右倾。'
        ]
      },
      {
        title: '用两条沿着表面走的路找到朝向',
        body: [
          '沿 x 和 y 各走一小步，用高度变化除以水平步长，得到两个局部坡度 hₓ 和 hᵧ。将它们放在一起就是**梯度** ∇h，它在平面上指向高度增长最快的方向。',
          '要描述朝向，我们需要一根垂直于局部表面的箭头，称作**法线**。沿 x 前进时，切线方向为 (1, 0, hₓ)。沿 y 前进则是 (0, 1, hᵧ)。让法线与这两条切线的点积都为零，就能得到它的三个分量。'
        ]
      },
      {
        title: '同一束光斜着照，单位面积收到多少？',
        body: [
          '正对光源时，一块小面片能截住最多的平行光。倾斜后，它在垂直光线的平面上的投影面积缩为原来的 cos θ 倍。这给出了**朗伯漫反射**模型里的角度因子。把单位法线 n 与指向灯的单位向量 L 点乘，就得到这个余弦。',
          '负值表示光源在表面背侧，直接受光取零。这里另留 12% 底光表示简化的环境照明。右图把 n 转到竖直方向，同时转动 L，保留它们的夹角。白点是 L 在法线轴上的投影。'
        ]
      }
    ],
    derivation: [
      {
        title: '从抛物面求出单位法线',
        body: [
          '要求中心高度为 H，半径 3 米处降到零。选择随半径平方线性下降的曲面。对 x 求偏导时保持 y 不动，对 y 也同理。令法线的 z 分量先取 1，再由垂直关系解出 x、y 分量，最后归一化。'
        ],
        math: 'h = H [1 − (x² + y²) / 9]\n∇h = (−2Hx / 9, −2Hy / 9)\nN = (−hₓ, −hᵧ, 1)，n = N / |N|'
      },
      {
        title: '把右坡一个像素算到底',
        body: [
          '取 H = 2.25、x = 1.5、y = 0。右坡每向右走一小步，高度约下降步长的 0.75 倍。灯的水平分量长度固定为 0.8，竖直分量为 0.6，方位角从正 x 轴逆时针量起。'
        ],
        math: 'N = (0.75, 0, 1)，|N| = 1.25\nn·L = 0.6 × 0.8 + 0.8 × 0.6 = 0.96\nI = 0.12 + 0.88 × 0.96 = 0.9648'
      },
      {
        title: '只给几个离散高度，还能还原这个坡度吗？',
        body: [
          '仍在右坡原来的位置，假设地图每隔四分之一米记录一个高度。左边和右边的读数分别为 1.859375 米和 1.484375 米。用跨越两格的落差除以两格的总距离，恰好得到刚才解析求导的结果。',
          '为什么能这么准？中心两侧等距，二次项产生的附加高度相同，做差后相互抵消。面对更复杂的地形，测量步长会影响结果。跨得过远会抹掉小凹槽，跨得过近又容易把高度量化带来的微小误差放大。'
        ],
        math: 'h(x, 0) = 2.25 − 0.25x²\nhₓ ≈ [h(1.75, 0) − h(1.25, 0)] / 0.5\n= (1.484375 − 1.859375) / 0.5 = −0.75'
      }
    ],
    transfer: [
      {
        title: '贴图里没有解析函数怎么办？',
        body: [
          '在片元着色器里读取左右和上下四个高度，用两端高度差除以它们相隔的实际距离。这种**中心差分**需要知道一个纹素横跨多少米。若贴图向下为正，先把上下顺序换回世界坐标的约定。',
          '静态地形可以提前存好法线，动态波纹可以每次重算。示例先在线性空间把材质颜色乘以 I，再编码为屏幕颜色，所以不要直接把屏幕色值当线性光强。此模型只处理局部朝向，山峰遮住远处的光还需要额外的可见性判断。'
        ]
      }
    ],
    snippet: `// 输入是相邻高度（米），dx 和 dy 是相邻纹素距离，必须为正。
// L 是同一坐标系中指向光源的单位向量。
function shade(
  left: number, right: number, down: number, up: number,
  dx: number, dy: number, L: [number, number, number]
) {
  const gx = (right - left) / (2 * dx)
  const gy = (up - down) / (2 * dy)
  const length = Math.hypot(gx, gy, 1)
  const cosine = (-gx * L[0] - gy * L[1] + L[2]) / length
  return 0.12 + 0.88 * Math.max(0, cosine)
}`,
    bridge: '若一格纹素跨过了好几条细小波纹，算出的坡度还可信吗？下一课让车轮在镜头里倒转，观察采样如何改变我们看见的运动。',
    task: {
      goal: '让采样点的单位法线满足 nₓ ≥ 0.35 且 nᵧ ≥ 0.35，同时把含底光的线性亮度提高到至少 99.5%。',
      hint: '把采样点移向右上方，让灯与它同方位。再调圆顶高度，使法线的 z 分量接近灯的 0.6。',
      reference: { x: 1.4, y: 1.4, height: 3, angle: 45 },
      check(s, r) {
        return r.nx >= 0.35 && r.ny >= 0.35 && r.intensity >= 0.995;
      },
      feedback(s, r) {
        if (s.height === 0) return '先把平面抬成圆顶，平面法线的水平分量永远是 0。';
        if (r.nx < 0.35) return 'nₓ 只有 ' + fmt(r.nx, 3) + '。把采样点向右移或提高圆顶。';
        if (r.ny < 0.35) return 'nᵧ 只有 ' + fmt(r.ny, 3) + '。把采样点向上移或提高圆顶。';
        if (r.nz > 0.69) return '法线仍偏竖直。增大高度或远离盾心，让坡度更陡。';
        if (r.nz < 0.51) return '坡度过陡。试着降低圆顶或向盾心移动一点。';
        return '让灯和采样点同方位，再微调坡度。当前亮度是 ' + r.percent + '。';
      },
      success: '你让法线朝右上方倾斜，并让它几乎和光向量重合。此时受光已经接近上限。'
    },
    quiz: {
      question: '相邻高度值完全不变，只把地形沿 x 拉宽为原来的两倍。原本非零的 x 坡度应怎样变化？',
      choices: [
        ['缩为原来的一半', '同一段高度变化现在发生在两倍的水平距离上。中心差分的分母加倍，坡度减半。'],
        ['保持不变', '只读高度差会漏掉物理尺寸。把两块相邻地砖拉宽，原来的落差会摊得更平。'],
        ['增大为原来的两倍', '坡度是高度差除以水平距离。拉宽改变的是分母，只有抬高落差才会增大分子。']
      ],
      answer: 0
    },
    repair: {
      title: '修复过陡的法线',
      prompt: 'left 和 right 是中心左右各一格的高度，step 是从中心走到相邻格的水平距离，单位均为米。求 x 方向的中心差分坡度。',
      inputError(v) {
        if (v.step <= 0) return '水平采样步长 step 必须为正。';
      },
      starter: '(right - left) / step',
      solution: '(right - left) / (2 * step)',
      hint: '从左格走到右格，需要跨过多少个 step？',
      cases: [
        ['缓坡', { left: 1, right: 1.5, step: 0.5 }, 0.5],
        ['向右下降', { left: 2, right: 0.5, step: 1 }, -0.75],
        ['两边等高', { left: 3, right: 3, step: 0.25 }, 0],
        ['地形拉宽', { left: 1, right: 1.5, step: 1 }, 0.25],
        ['跨越零高度', { left: -1, right: 2, step: 0.75 }, 2]
      ]
    },
    formula: 'n = normalize(−hₓ, −hᵧ, 1)，I = 0.12 + 0.88 max(0, n·L)'
  });

  function signed(value) {
    if (value > eps) return '+' + fmt(value, 2);
    if (value < -eps) return '−' + fmt(-value, 2);
    return '0';
  }

  function wheelSample(s) {
    const wraps = Math.floor(s.frequency / s.rate + 0.5);
    const alias = s.frequency - wraps * s.rate;
    const ambiguous = Math.abs(alias) === s.rate / 2;
    const frame = Math.floor(s.time * s.rate + eps);
    const frameTime = frame / s.rate;
    const actualStep = 360 * s.frequency / s.rate;
    const shortStep = 360 * alias / s.rate;
    let perceived = signed(alias);
    let shortest = signed(shortStep) + '°';
    let verdict = '每次采样都前进不到半圈。若已知轮速处于这个范围，最短转角能还原真实运动。';
    if (ambiguous) {
      perceived = '±' + fmt(Math.abs(alias));
      shortest = '±180°';
      verdict = '相邻两帧相差半圈，两个方向距离相等。仅凭当前样本无法选出方向。';
    } else if (alias === 0) {
      verdict = '每帧恰好跨过整数圈，所有采样点的位置一样。镜头中的标记看起来静止。';
    } else if (alias < 0) {
      verdict = '从一张快照走到下一张，顺时针的路更短。采样点也能由慢速倒转的车轮产生。';
    } else if (wraps > 0) {
      verdict = '样本之间漏掉了整圈。虽然最短路径仍是正转，估计出的转速已经偏低。';
    }
    let detail = 'fₐ = ' + fmt(s.frequency) + ' − ' + wraps + ' × ' + s.rate + ' = ' + fmt(alias) + ' Hz';
    if (ambiguous) detail += '（半圈边界，同样符合正向）';
    return {
      frame, frameTime, alias, ambiguous, shortStep, perceived,
      stats: [['实际每帧', fmt(actualStep, 1) + '°'], ['最短转角', shortest], ['低频解释', perceived + ' Hz']],
      calculation: '每帧转角 = 360° × ' + fmt(s.frequency) + ' / ' + s.rate + ' ≈ ' + fmt(actualStep, 2) + '°' +
        '\n' + detail + '\n样本编号 k = ' + frame + '，时刻 ' + frame + ' / ' + s.rate + ' ≈ ' + fmt(frameTime, 4) + ' s',
      verdict
    };
  }

  function drawWheel(p, center, phase, color) {
    p.circle(center, 83, '#0c1c2c', '#07101b', 6);
    p.circle(center, 78, '#14283b', '#59728a', 7);
    p.circle(center, 68, '#0a1727', '#334e68', 3);
    for (let i = 0; i < 8; i++) {
      const a = phase + i * tau / 8;
      p.poly([
        polar(center, 14, a - 0.34), polar(center, 68, a - 0.09),
        polar(center, 68, a + 0.09), polar(center, 14, a + 0.34)
      ], '#2a4562', '#52708c', 1);
      p.line(polar(center, 18, a), polar(center, 65, a), '#6c8da5', 2);
      p.circle(polar(center, 76, a), 3, '#adbed1', '#183144', 1.5);
    }
    p.line(center, polar(center, 72, phase), color, 8);
    const mark = polar(center, 73, phase);
    p.circle(mark, 14, color + '40');
    p.circle(mark, 9, color, '#081323', 2);
    p.circle(mark, 4, white);
    p.circle(center, 19, '#294967', blue, 1.5);
    p.circle(center, 11, '#0c2035', '#456580', 2);
    p.poly([polar(center, 7, 0), polar(center, 7, tau / 4), polar(center, 7, tau / 2), polar(center, 7, 3 * tau / 4)], color);
  }

  function wheelArc(p, center, end, length, radius, color) {
    if (Math.abs(length) < eps) return;
    const points = [];
    for (let i = 0; i <= 32; i++) {
      points.push(polar(center, radius, end - length + length * i / 32));
    }
    p.path(points, color, 2.5);
    const head = Math.min(0.18, Math.abs(length)) * Math.sign(length);
    p.arrow(polar(center, radius, end - head), polar(center, radius, end), color, 3);
  }

  function drawAliasing(p, s, r) {
    const live = [173, 135];
    const held = [547, 135];
    const phase = tau * s.frequency * s.time;
    const samplePhase = tau * s.frequency * r.frameTime;
    drawWheel(p, live, phase, mint);
    drawWheel(p, held, samplePhase, gold);
    wheelArc(p, live, phase, 1.45, 92, mint);
    if (r.ambiguous) {
      wheelArc(p, held, samplePhase, Math.PI, 92, gold);
      wheelArc(p, held, samplePhase, -Math.PI, 92, gold);
    } else {
      wheelArc(p, held, samplePhase, r.shortStep * tau / 360, 92, gold);
    }
    p.label([173, 21], '连续运动 · +' + fmt(s.frequency) + ' Hz', mint);
    p.label([547, 21], '逐帧观察 · ' + r.perceived + ' Hz', gold);
    p.label([360, 111], s.rate + ' 帧/秒', white);
    p.arrow([315, 146], [405, 146], blue, 3, [5, 4]);
    p.label([173, 247], 't = ' + fmt(s.time, 3) + ' s', white, 'center', 17);
    p.label([547, 247], 'k = ' + r.frame + '　' + fmt(r.frameTime, 3) + ' s', white, 'center', 17);

    p.label([45, 284], '标记 x 投影', white, 'left', 16);
    p.label([253, 284], '实际曲线', mint, 'center', 16);
    p.label([423, 284], '低频拟合', lilac, 'center', 16);
    p.label([675, 284], '● 采样点', gold, 'right', 16);
    const trace = (time, frequency) => [56 + 608 * time, 350 - 39 * Math.cos(tau * frequency * time)];
    for (let i = 0; i <= 4; i++) {
      const x = 56 + 152 * i;
      p.line([x, 307], [x, 396], blue + '46', 1);
      p.label([x, 422], fmt(i / 4) + ' s', white, 'center', 16);
    }
    for (const y of [311, 350, 389]) p.line([56, y], [664, y], blue + '46', 1);
    const original = [];
    const fit = [];
    for (let i = 0; i <= 720; i++) {
      original.push(trace(i / 720, s.frequency));
      fit.push(trace(i / 720, r.alias));
    }
    p.path(original, mint, 2);
    p.path(fit, lilac, 2.5, [6, 5]);
    for (let k = 0; k <= s.rate; k++) {
      const point = trace(k / s.rate, s.frequency);
      p.circle(point, 4.5, gold, '#182039', 1.5);
    }
    const cursor = trace(s.time, s.frequency);
    p.line([cursor[0], 303], [cursor[0], 397], white, 2);
    p.circle(cursor, 5.5, white, '#0c1728', 2);
    p.circle(trace(r.frameTime, s.frequency), 8, 'none', gold, 2);
  }

  registerLesson({
    id: 16,
    name: '时间采样与混叠',
    title: '一直向前转的车轮，为什么看起来在倒转？',
    intro: '轮上只有一根带亮点的辐条。左边连续转动，右边每隔固定时间拍一次，保持到下一张。仅看这些快照，能判断车轮真的倒转了吗？',
    concept: 'Temporal sampling · aliasing · frequency spectrum · Nyquist · wagon-wheel effect',
    scene: 'grid',
    controls: [
      ['frequency', '实际转速', 0.5, 24, 0.5, 9, 'Hz'],
      ['rate', '采样频率', 4, 60, 1, 12, 'Hz'],
      ['time', '回放时刻', 0, 1, 0.001, 0.15, 's']
    ],
    presets: [
      ['看似倒转', { frequency: 9, rate: 12, time: 0.15 }],
      ['正反难辨', { frequency: 9, rate: 18, time: 0.15 }],
      ['恢复正转', { frequency: 9, rate: 24, time: 0.15 }]
    ],
    instruction: '拖动下方时间线，观察两条曲线在金色采样点相遇。',
    predict: '车轮每秒正转 9 圈，每秒拍 12 张。如果总按最短转角连接相邻两帧，会得到怎样的运动？',
    trials: [['每秒 12 帧', { rate: 12 }], ['每秒 24 帧', { rate: 24 }]],
    observe(r) {
      return '看似 ' + r.perceived + ' 圈/秒';
    },
    explain: '每帧实际前进 270°，与后退 90° 落在同一点。每秒 12 次后退 1/4 圈，看起来就像每秒倒转 3 圈。',
    play: 'time',
    duration: 12000,
    drag(s, x) {
      return { time: (x - 56) / 608 };
    },
    compute: wheelSample,
    draw: drawAliasing,
    lecture: [
      {
        title: '两张照片之间，轮子究竟转了几圈？',
        body: [
          '把车轮半径看成 1，亮点从最右端出发，逆时针为正。每秒转过的圈数 f 用赫兹（Hz）表示。每秒等间隔拍摄 fₛ 张照片，就是对位置做**时间采样**。慢放一秒的过程，右轮只会在拍照时跳到新位置。',
          '第一张照片里标记在正右，下一张在正下。它可能顺时针走了四分之一圈，也可能逆时针走了四分之三圈，还可能多转了好几圈。若只看位置，整圈的信息没有留下来。'
        ]
      },
      {
        title: '用最短转角补上丢失的运动',
        body: [
          '假设相邻快照间转过的角度不到半圈，我们就能选出唯一的短弧。右轮外侧的金色箭头表示这条弧。真实运动一旦超出假设，慢速运动和快速运动就可能产生完全相同的采样序列。这种现象叫**混叠**。',
          '下方把亮点的水平坐标画成时间曲线，顶端代表 x = 1，底端代表 x = −1。实线记录真实转动，紫色虚线记录短弧推断的转动。金点处两者重合，点与点之间却能差得很远。单看水平投影无法分辨正反，方向还要结合轮上亮点的竖直坐标。'
        ]
      },
      {
        title: '把一个转动的例子推广到频谱',
        body: [
          '把随时间变化的信号拆成不同频率的正弦、余弦成分，记录每个成分的强弱和相位，就得到**频谱**。等间隔采样后，相差整数倍采样频率的旋转分量会落在同一组样本上。高频信息就会混进低频范围。',
          '如果能保证信号中最高频率是 B，并满足理想带限重建的条件，取 fₛ > 2B 可以避开频谱重叠。fₛ / 2 称作奈奎斯特频率。试试恰好每帧转半圈，正转与反转连竖直坐标都相同。'
        ]
      }
    ],
    derivation: [
      {
        title: '证明相差整数圈的两条轨迹无法区分',
        body: [
          '用 k 从 0 开始给照片编号，编号 k 对应的时刻是 k / fₛ。图上同时画出 0 秒和 1 秒的点，最后一个点也是下一秒的开头。把频率改成 f − m fₛ，其中 m 是整数。相位差为 2πmk，刚好是整圈数，两轴上的正弦和余弦都没有变化。'
        ],
        math: 'tₖ = k / fₛ，θₖ = 2π f k / fₛ\nθ′ₖ = 2π (f − m fₛ) k / fₛ = θₖ − 2πmk\n(cos θ′ₖ, sin θ′ₖ) = (cos θₖ, sin θₖ)'
      },
      {
        title: '怎样选出绝对值最小的频率？',
        body: [
          '让 f / fₛ 减去最接近它的整数，余下的就是每帧转过的最短圈数。这里把恰好半圈约定到负侧，界面同时提示方向有歧义。默认值为 9 和 12，余数是 −0.25 圈，乘回采样率得到 −3 Hz。'
        ],
        math: 'm = floor(f / fₛ + 0.5)\nfₐ = f − m fₛ，−fₛ / 2 ≤ fₐ < fₛ / 2\n9 − 1 × 12 = −3 Hz'
      }
    ],
    transfer: [
      {
        title: '让镜头里的细节经得起降采样',
        body: [
          '若去掉特殊标记，八根完全相同的辐条每转八分之一圈就重复一次，基本重复频率会升到 8f，尖锐图案还有更高的频率成分。做运动模糊时，可以在快门时间内多次取样再平均，先压低高频变化。',
          '固定物理步长能让仿真更稳定，显示端仍可能混叠。排查时记录真实展示时间和角度，先查采样间隔是否均匀。下面的折算只适用于等间隔采样和匀速转动。'
        ]
      },
      {
        title: '同样的现象也会出现在远处的屋瓦上',
        body: [
          '把时间轴换成一条水平扫描线，把每秒几圈换成每米几条瓦缝。镜头拉远后，一个像素可能横跨好几条瓦缝。若每次只取中心颜色，移动镜头时就会忽明忽暗，还可能凭空出现宽条纹。',
          '可以先把附近颜色按覆盖面积平均，再缩小贴图。实际渲染常把一系列逐级缩小的贴图保存为多级渐远纹理，称为 Mipmap。它提前做了部分平均工作，代价是多占显存，同时牺牲一部分远处细节。'
        ]
      }
    ],
    snippet: `function inspectWheel(hz: number, sampleHz: number) {
  if (sampleHz <= 0) throw new Error('采样频率必须为正')
  const wholeTurns = Math.floor(hz / sampleHz + 0.5)
  const apparentHz = hz - wholeTurns * sampleHz
  const stepDegrees = 360 * apparentHz / sampleHz
  const ambiguous = Math.abs(Math.abs(stepDegrees) - 180) < 1e-8
  return { apparentHz, stepDegrees, ambiguous }
}`,
    bridge: '把所有点等间隔排好，会让某些规律恰好躲在点之间。若改成随机撒点，怎样保证不同区域都得到公平的采样机会？',
    task: {
      goal: '实际正转至少 16 Hz，每秒至少采样 20 次，让最短转角推断出的转速恰好为 −2 Hz，且方向无半圈歧义。',
      hint: '让一秒内的真实圈数比拍照张数少两圈。这样每次取样都离转满一圈还差一点。',
      reference: { frequency: 18, rate: 20, time: 0.15 },
      check(s, r) {
        return s.frequency >= 16 && s.rate >= 20 && !r.ambiguous && r.alias === -2;
      },
      feedback(s, r) {
        if (s.frequency < 16) return '先把真实车轮加速到至少 16 Hz。';
        if (s.rate < 20) return '采样频率还不到 20 Hz。留意采样点增多后短弧怎样变化。';
        if (r.ambiguous) return '每次前进恰好半圈，两种方向相同。把每帧圈数调到略小于一整圈。';
        if (r.alias >= 0) return '当前短弧没有倒转。让真实转速略低于采样频率，使每帧旋转接近整圈。';
        return '已出现倒转。当前低频解是 ' + fmt(r.alias) + ' Hz，试着把两项频率的差调到 2 Hz。';
      },
      success: '正转与倒转在每个采样点都一样。保持真实转速，再提高采样率到它的两倍以上，就能验证短弧解释何时恢复正确。'
    },
    quiz: {
      question: '车轮每秒正转 12 圈，相机每秒正好拍 12 张。唯一标记在连续照片中会怎样？',
      choices: [
        ['每次前进半圈', '前进半圈需要每圈拍两张。把采样率改成 24 Hz，才会看到这种交替。'],
        ['一直停在同一位置', '每次拍照正好隔一整圈，下一张与上一张相同。轮子在两张之间仍完成了一圈。'],
        ['每秒倒转 12 圈', '倒转 12 圈也能产生这些照片，但它不是最短路径的解。相邻标记之间连零角度就能重合。']
      ],
      answer: 1
    },
    repair: {
      title: '让频率折回带符号的区间',
      prompt: 'f 是可正可负的真实频率，fs 是正采样频率。返回与 f 等价且位于 [−fs/2, fs/2) 的频率，半圈统一取负。',
      inputError(v) {
        if (v.fs <= 0) return '采样频率 fs 必须为正。';
      },
      starter: 'f % fs',
      solution: 'f - fs * Math.floor(f / fs + 0.5)',
      hint: '先算每次采样之间转了几圈。减去离它最近的整圈数，再换回每秒的单位。',
      cases: [
        ['看似倒转', { f: 9, fs: 12 }, -3],
        ['足够密集', { f: 9, fs: 24 }, 9],
        ['半圈边界', { f: 6, fs: 12 }, -6],
        ['转满一圈', { f: 12, fs: 12 }, 0],
        ['跨越多圈', { f: 27.5, fs: 10 }, -2.5],
        ['真实反转', { f: -9, fs: 12 }, 3]
      ]
    },
    formula: 'fₐ = f − fₛ × floor(f / fₛ + 1/2)，半圈边界方向不定'
  });
})();
