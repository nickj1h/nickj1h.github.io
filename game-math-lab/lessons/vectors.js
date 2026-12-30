'use strict';

(() => {
  const mint = '#65e8c2';
  const gold = '#ffc66d';
  const blue = '#87baff';
  const red = '#ff8596';
  const lilac = '#c6a3ff';
  const white = '#f2f7ff';
  const rad = Math.PI / 180;
  const f = MathLab.format;
  const start = [190, 304];
  const unit = 62;

  function locate(x, y) {
    return [start[0] + x * unit, start[1] - y * unit];
  }

  function ring(p, at, color, size) {
    p.ctx.save();
    p.ctx.translate(...at);
    p.ctx.scale(1, 0.45);
    p.ctx.shadowColor = color;
    p.ctx.shadowBlur = 16;
    p.circle([0, 0], size, '#091524aa', color, 3.5);
    p.ctx.restore();
  }

  function drawWalk(p, s, r) {
    const [ax, ay] = start;
    const target = locate(s.x, s.y);
    const [bx, by] = target;
    const corner = [bx, ay];
    const player = locate(r.px, r.py);
    p.grid(start, unit);
    p.line([26, ay], [690, ay], '#c1ebe938', 1.5);
    p.line([ax, 20], [ax, 428], '#c1ebe938', 1.5);
    if (r.distance === 0) {
      ring(p, start, mint, 32);
      p.sprite('hero', start, 1.58);
      p.label([ax + 124, ay - 45], '起终点重合 · 停止', gold);
      return;
    }
    const midX = (ax + bx) / 2;
    const midY = (ay + by) / 2;
    const dx = Math.sign(s.x);
    const dy = Math.sign(s.y);
    // 短箭头或移动中的角色会挡住标注，此时把三个读数放到轨迹另一侧。
    const annotateTriangle = s.x >= 3.5 && s.y >= 1.5 && s.progress === 0;
    if (s.x !== 0 && s.y !== 0) {
      p.poly([start, corner, target], '#56edba0d');
      p.line(start, corner, gold, 3, [7, 8]);
      p.line(corner, target, blue, 3, [7, 8]);
      p.path([[bx - dx * 15, ay], [bx - dx * 15, ay - dy * 15], [bx, ay - dy * 15]], '#d5e4ecbf', 2);
      if (annotateTriangle) {
        p.label([midX, ay + 28], 'Δx = ' + f(s.x), gold);
        p.label([bx + 63, midY], 'Δy = ' + f(s.y), blue);
      }
    }
    const offset = [r.ux * 36, -r.uy * 36];
    if (r.distance > 1.2) {
      const head = [bx - offset[0], by - offset[1]];
      p.ctx.save();
      p.ctx.shadowBlur = 14;
      p.ctx.shadowColor = '#13ffb69c';
      p.arrow([ax + offset[0] * 0.7, ay + offset[1] * 0.7], head, '#79f8c7', 5.3);
      p.ctx.restore();
    }
    if (annotateTriangle) {
      const lx = midX - r.uy * 38;
      const ly = midY - r.ux * 36;
      p.label([lx, ly], f(r.distance) + ' m', mint, 'center', 21);
    } else {
      const labelX = bx < 370 ? 628 : 90;
      p.label([labelX, 40], 'Δx = ' + f(s.x), gold);
      p.label([labelX, 80], 'Δy = ' + f(s.y), blue);
      p.label([labelX, 120], f(r.distance) + ' m', mint, 'center', 21);
    }
    p.circle(start, 6, mint, '#093f38');
    ring(p, target, gold, 29);
    const remaining = Math.hypot(player[0] - bx, player[1] - by);
    if (remaining > 70) p.sprite('target', target, 1.52, bx > 575);
    else p.handle(target, gold);
    if (s.progress < 100) ring(p, player, mint, 32);
    p.sprite('hero', player, 1.58, s.x < 0);
    if (s.progress === 100) p.label([bx, by + 31], '已到达', gold);
  }

  registerLesson({
    id: 1, name: '向量与归一化', concept: 'Vector · Normalization',
    title: '怎样让角色朝任意方向匀速移动？',
    intro: '点击地面，角色就跑向旗帜。无论旗帜在正前方还是斜上方，规定的移动速度都是每秒 2 米。每一帧，横向和纵向各该走多远？',
    scene: 'forest',
    controls: [
      ['x', '水平位移 Δx', -2, 7, 0.5, 4, 'm'],
      ['y', '垂直位移 Δy', -1.5, 3.5, 0.5, 3, 'm'],
      ['speed', '移动速度 v', 0.5, 5, 0.5, 2, 'm/s'],
      ['progress', '路程进度', 0, 100, 1, 0, '%']
    ],
    presets: [
      ['水平 5 米', { x: 5, y: 0, progress: 0 }],
      ['斜向 5 米', { x: 4, y: 3, progress: 0 }],
      ['起终点重合', { x: 0, y: 0, progress: 0 }]
    ],
    instruction: '拖动旗帜或点击地面改变目标，每格代表 1 米。',
    predict: '把旗帜从 (4, 3) 移到 (5, 0)，速度不变。角色会更早到达吗？',
    trials: [['斜向 (4, 3)', { x: 4, y: 3 }], ['水平 (5, 0)', { x: 5, y: 0 }]],
    observe(r) {
      return '用时 ' + r.stats[2][1];
    },
    explain: '两条路线都长 5 米。按每秒 2 米移动，都需要 2.5 秒。改变的是两个方向分到的速度，合成后的速度没有变。分别播放一次还能看清两条路线的差别。',
    play: 'progress',
    drag(s, x, y) {
      return { x: (x - start[0]) / unit, y: (start[1] - y) / unit, progress: 0 };
    },
    compute(s) {
      const distance = Math.hypot(s.x, s.y);
      const seconds = distance / s.speed;
      const progress = s.progress / 100;
      const px = s.x * progress;
      const py = s.y * progress;
      const ux = distance > 0 ? s.x / distance : 0;
      const uy = distance > 0 ? s.y / distance : 0;
      const direction = '(' + f(ux) + ', ' + f(uy) + ')';
      let calculation = 'd = √[(' + f(s.x) + ')² + (' + f(s.y) + ')²] = ' + f(distance, 3) + ' m';
      let verdict = '速度分量为 (' + f(s.speed * ux) + ', ' + f(s.speed * uy) + ') m/s。当前已走 ' + f(distance * progress) + ' 米，角色在 (' + f(px) + ', ' + f(py) + ')。';
      if (distance === 0) {
        verdict = '角色就在旗帜处，应直接停止。零向量不存在单位方向，不能拿两个分量除以零。';
      } else {
        calculation += '\nû = Δp / d ≈ ' + direction + '\nt = d / v ≈ ' + f(seconds, 3) + ' s';
      }
      return {
        distance, seconds, px, py, ux, uy, playDuration: seconds * 1000,
        stats: [['直线距离', f(distance) + ' m'], ['单位方向', distance ? direction : '未定义'], ['到达用时', f(seconds) + ' s']],
        calculation, verdict
      };
    },
    draw: drawWalk,
    lecture: [
      {
        title: '从两个位置，得到一个方向',
        body: [
          '地图给出了角色和旗帜的坐标。假设角色站在 A(2, 1)，旗帜插在 B(6, 4)。从 A 走到 B，要向右走 4 米、向上走 3 米。把这两段变化写成一对数，就得到了**位移向量**。',
          '位置告诉你“在哪里”，位移告诉你“往哪走、走多远”。把整张地图平移，让角色落在原点，旗帜就到了实验图里的 (4, 3)。两点的差保持不变，这就是为什么用终点减起点。'
        ],
        math: 'Δp = B − A = (6 − 2, 4 − 1) = (4, 3) m'
      },
      {
        title: '斜着走时，速度为什么容易超标？',
        body: [
          '图里橙色和蓝色虚线是互相垂直的**分量**，绿色箭头是实际路线。用勾股定理，箭头的长度是 √(4² + 3²) = 5 米。把坐标的绝对值相加得到 7 米，那是只能沿格子边走时的路程。',
          '如果每个方向都给 2 m/s，同时按住右和上，合成速度就会变成 √8 ≈ 2.83 m/s。固定速度约束的是整根箭头的长度，两个分量必须一起分配这 2 米。'
        ]
      },
      {
        title: '把“往哪走”和“走多快”分开',
        body: [
          '要保留方向，两个分量必须按相同比例缩放。要去掉 5 米这个长度，就把每个分量都除以 5。得到 (0.8, 0.6)，它的长度刚好是 1。这个操作叫**归一化**，得到的箭头叫**单位向量**。',
          '再把单位向量乘上速度 2 m/s，就得到 (1.6, 1.2) m/s。每过 0.1 秒，角色便向右移动 0.16 米、向上移动 0.12 米。方向由目标决定，移动快慢由速度决定。'
        ],
        math: 'û = (4, 3) / 5 = (0.8, 0.6)\nv = 2û = (1.6, 1.2) m/s'
      },
      {
        title: '最后一步该走多远？',
        body: [
          '假设还差 0.03 米就到终点，这一帧计划走 0.2 米。走完计划步长会越过终点，下一帧方向又会反转。把实际步长限制在剩余距离内就能准确停下。',
          '试试“起终点重合”。此时位移长度为零，任何朝向都能解释当前位置。客户端可以直接停止并保留角色上次的朝向。'
        ]
      }
    ],
    derivation: [
      {
        title: '从等速约束解出缩放量',
        body: [
          '令位移 d = (x, y)，且 d ≠ 0。需要与 d 同向的速度向量 v，故存在非负数 k 使 v = kd。标量速率记为 s。长度约束给出下式。',
          '因为 k ≥ 0，可以取平方根并解出 k。先除以长度得到的比例没有单位，再乘以 s，输出才是米每秒。'
        ],
        math: 's² = (kx)² + (ky)² = k²(x² + y²)\nk = s / √(x² + y²)\nv = s · d / ‖d‖'
      },
      {
        title: '为什么分帧后还能到达同一点？',
        body: [
          '目标静止时，出发点 A 与单位方向 û 固定。时间段 Δt 内的位移是速度乘时间。各帧时长加起来相同，理论上合位移也相同。到达后距离用 D 封顶，所以掉帧也不会越过旗帜。',
          '初始预设里，60 FPS 的平均帧间隔是 1/60 秒，单帧沿路线走 1/30 米。150 帧正好 2.5 秒。30 FPS 每帧走 1/15 米，75 帧也正好到达。浮点累计会有微小误差，工程中应使用实际帧间隔。'
        ],
        math: 'D = ‖B − A‖\np(t) = A + û · min(st, D)\nΔp = (1.6, 1.2) × 1/60 ≈ (0.02667, 0.02) m'
      }
    ],
    transfer: [
      {
        title: '接进客户端更新循环',
        body: ['触控坐标先转换到角色所在的坐标系，再计算位移。父节点不同的两个局部坐标不能直接相减。示例把 dt 约定为秒，速度为非负数，返回新位置。下面的函数可以独立用两组坐标测试。']
      },
      {
        title: '先看你需要的是哪一个量',
        body: ['只判断是否进入半径 R 时，在 R ≥ 0 的条件下比较 dx² + dy² ≤ R² 就够了。要得到单位方向仍然需要长度或其倒数。大量角色的热路径可复用输出对象，先测分配与帧时间，再决定是否改写。']
      }
    ],
    snippet: `type Point = { x: number, y: number };

function stepTo(a: Point, b: Point, speed: number, dt: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const step = speed * dt;
  if (length <= step) return { x: b.x, y: b.y };

  const scale = step / length;
  return { x: a.x + scale * dx, y: a.y + scale * dy };
}`,
    task: {
      goal: '把旗帜放在角色右上方，让直线距离为 2.5 米，恰好用 1 秒到达。横向和纵向都要有位移。',
      hint: '把 3、4、5 这组三角形边长同时减半。速度等于路程除以时间。',
      reference: { x: 2, y: 1.5, speed: 2.5 },
      check(s, r) {
        return s.x > 0 && s.y > 0 && Math.abs(r.distance - 2.5) < 1e-6 && Math.abs(r.seconds - 1) < 1e-6;
      },
      feedback(s, r) {
        if (s.x <= 0 || s.y <= 0) return '右上方要求两个分量都为正。';
        if (Math.abs(r.distance - 2.5) > 1e-6) return '当前路程是 ' + f(r.distance) + ' 米。两个分量的平方和应当等于 6.25。';
        return '路程已经正确。把速度调到一秒能跑完这段路。';
      },
      success: '你用同一个缩放比例保留了方向，再独立设置了速率。交换两个正分量，距离和用时仍然相同。'
    },
    quiz: {
      question: '摇杆给出方向 (−3, 4)，期望速率为 10 m/s。0.1 秒内，角色应该移动多少？',
      choices: [
        ['(−3, 4) 米', '直接乘速率和时间会保留摇杆向量的长度 5。这样一秒会跑 50 米。'],
        ['(−0.6, 0.8) 米', '先除以 5，再乘 10 × 0.1。结果长度正好 1 米，符号也保留了左上的方向。'],
        ['(0.6, 0.8) 米', '长度是 1 米，但横向符号被翻转了。归一化只改变长度，不能把左变成右。']
      ], answer: 1
    },
    repair: {
      title: '修好斜向移动的距离计算',
      prompt: 'dx、dy 是两轴位移，单位为米。现有公式沿格子边累计路程，请让它返回直线距离。重合时应为 0。',
      starter: 'Math.abs(dx) + Math.abs(dy)',
      solution: 'Math.sqrt(dx * dx + dy * dy)',
      hint: '两个分量垂直。把平方和开根，或使用 Math.hypot。',
      cases: [['水平', { dx: 5, dy: 0 }, 5], ['斜向', { dx: 4, dy: 3 }, 5], ['负方向', { dx: -5, dy: -12 }, 13], ['重合', { dx: 0, dy: 0 }, 0], ['小步', { dx: 0.6, dy: -0.8 }, 1]]
    },
    bridge: '已经知道往哪走了，怎样让角色转身时绕更短的那一边？',
    formula: 'û = (B − A) / ‖B − A‖，A ≠ B'
  });


  function anglePoint(center, length, degrees) {
    return [center[0] + length * Math.cos(degrees * rad), center[1] - length * Math.sin(degrees * rad)];
  }

  function arc(p, center, radius, from, sweep, color, width, dash = []) {
    const points = [];
    const steps = Math.max(2, Math.ceil(Math.abs(sweep) / 3));
    for (let i = 0; i <= steps; i++) points.push(anglePoint(center, radius, from + sweep * i / steps));
    p.path(points, color, width, dash);
  }

  function bearing(x, y) {
    const degrees = Math.atan2(y, x) / rad;
    return (degrees + 360) % 360;
  }

  function turnDelta(a, b) {
    return (b - a + 540) % 360 - 180;
  }

  const hub = [340, 225];

  registerLesson({
    id: 2, name: '三角函数与转向', concept: 'Sine · Cosine · atan2',
    title: '从 350° 转到 10°，该往哪边转？',
    intro: '炮台在跟踪越过正右方的目标。角度数字一瞬间从 350° 掉到 10°，如果直接插值，炮口会扫过几乎一整圈。',
    scene: 'cave',
    controls: [
      ['from', '初始朝向', 0, 359, 1, 350, '°'],
      ['to', '目标方位', 0, 359, 1, 10, '°'],
      ['progress', '转身进度', 0, 100, 1, 0, '%']
    ],
    presets: [['跨过零度', { from: 350, to: 10, progress: 0 }], ['反向跨零', { from: 15, to: 330, progress: 0 }], ['恰好相反', { from: 45, to: 225, progress: 0 }]],
    play: 'progress', duration: 2600,
    instruction: '拖动金色目标。绿色走最短弧，红色按角度差直接转。',
    predict: '目标从 350° 跨过正右方来到 10°。转到一半时，按原始角度直接插值，炮口会朝哪里？',
    trials: [['转到 50%', { progress: 50 }], ['转到 100%', { progress: 100 }]],
    observe(r) {
      return '直接插值 ' + r.direct + '° · 短弧 ' + r.current + '°';
    },
    explain: '默认值的平均数是 180°，正好指向左边。短弧走到一半时是 360°，与 0° 指向同一方向。把进度设为 50%，两根箭头就会背对背。',
    drag(s, x, y) {
      if (Math.hypot(x - hub[0], y - hub[1]) < 1) return {};
      return { to: Math.round(bearing(x - hub[0], hub[1] - y)) % 360, progress: 0 };
    },
    compute(s) {
      const raw = s.to - s.from;
      const delta = turnDelta(s.from, s.to);
      const t = s.progress / 100;
      const direct = (s.from + raw * t + 360) % 360;
      const current = (s.from + delta * t + 360) % 360;
      let verdict = '原始角差已经在最短区间内，两种转法重合。';
      if (Math.abs(delta) === 180) verdict = '两侧都是半圈。本实验把差值归入 [−180°, 180°)，因此选择顺时针。';
      else if (raw !== delta) verdict = '直接插值当前指向 ' + f(direct) + '°。绿色箭头少走 ' + f(Math.abs(raw) - Math.abs(delta)) + '°，终点仍然相同。';
      const dx = f(Math.cos(current * rad), 3);
      const dy = f(Math.sin(current * rad), 3);
      return {
        raw, delta, current, direct,
        stats: [['直接相减', raw + '°'], ['最短转角', delta + '°'], ['当前朝向', f(current) + '°']],
        calculation: 'Δ = (' + raw + ' + 540) % 360 − 180 = ' + delta + '°\n方向 = (cos θ, sin θ) ≈ (' + dx + ', ' + dy + ')',
        verdict
      };
    },
    draw(p, s, r) {
      const center = hub;
      p.circle(center, 176, '#080f23a6', '#86b8de50');
      for (let a = 0; a < 360; a += 5) {
        const major = a % 30 === 0;
        const inner = major ? 161 : 169;
        const color = major ? '#cee8ff9e' : '#9fbdea59';
        p.line(anglePoint(center, inner, a), anglePoint(center, 175, a), color, major ? 2 : 1);
      }
      for (const a of [0, 90, 180, 270]) {
        p.line(center, anglePoint(center, 162, a), '#718eae66', 1.5, [5, 6]);
        p.label(anglePoint(center, 202, a), a + '°', '#c7d8f1');
      }
      arc(p, center, 145, s.from, r.raw, red, 3, [6, 6]);
      arc(p, center, 126, s.from, r.delta, mint, 7);
      p.line(center, anglePoint(center, 156, s.from), '#d8e6ff87', 2, [4, 5]);
      p.line(center, anglePoint(center, 156, s.to), gold, 2.5, [4, 6]);
      p.arrow(center, anglePoint(center, 140, r.direct), red, 4);
      p.arrow(center, anglePoint(center, 122, r.current), mint, 7);
      p.handle(anglePoint(center, 155, s.to), gold);
      p.circle(center, 19, '#233857', '#adcde5', 3);
      p.circle(center, 9, mint, '#111c38');
      p.label([25, 29], '最短弧', mint, 'left');
      p.label([25, 67], '直接插值', red, 'left');
      p.label([683, 413], '目标 ' + s.to + '°', gold, 'right');
    },
    lecture: [
      {
        title: '方向可以用一个数表示吗？',
        body: [
          '上一课把方向写成两个分量。只要箭头长度固定为 1，它的终点就在单位圆上。选正右方为零度，规定逆时针为正，给出一个转角就能在这个圆上定位终点。',
          '终点的水平坐标叫**余弦**，竖直坐标叫**正弦**。它们是单位箭头在两条坐标轴上投下的有符号长度。朝向 120° 时，箭头朝左上，x 为负，y 为正。这样，动画师给的朝向就能变成投射物的速度方向。'
        ],
        math: 'u(θ) = (cos θ, sin θ)\nu(120°) = (−½, √3/2)'
      },
      {
        title: '从点击位置反求炮口方位',
        body: [
          '设目标相对炮台的偏移为 (x, y)。只算 y/x 会丢掉象限信息，(1, 1) 与 (−1, −1) 的比值都等于 1，方向却正好相反。函数 **atan2(y, x)** 分别读取两个符号，也能处理 x 为零的竖直方向。',
          'JavaScript 的三角函数使用弧度。弧度用圆弧长度除以半径衡量转角，一整圈对应 2π。浏览器坐标向下为正，先把 y 差值翻过来再求角。点击圆心时没有目标方位，保留原朝向。'
        ]
      },
      {
        title: '数字跨过零点，方向仍然连续',
        body: [
          '每多转一整圈，数字变了，方向却相同。350° 到 10° 的直接角差是 −340°，给它加上 360° 就变成 +20°。我们需要从所有相差整圈的候选里，挑绝对值最小的一个。',
          '将角差移到以零为中心的半开区间，正数表示逆时针，负数表示顺时针。再用进度乘这个差值。转到一半是 350° + 10° = 360°，显示成 0°。'
        ],
        math: 'Δ = wrap(目标角 − 起始角)\nθ(t) = 起始角 + tΔ，0 ≤ t ≤ 1'
      }
    ],
    derivation: [
      {
        title: '把一个圆剪开，选定唯一的区间',
        body: [
          '先把角差 d 加 180°，让希望保留的区间从 [−180°, 180°) 平移到 [0°, 360°)。减去尽可能多的整圈，再平移回来。下取整使这个过程对任意负角也成立。',
          '本实验的起始角和目标角都在 0 到 359 度。额外加一圈就能让求余前的数为正，所以代码可以合并成加 540。若传入未归一化的多圈累计角，改用下式。'
        ],
        math: 'Δ = d − 360⌊(d + 180) / 360⌋\nd = −340° → Δ = −340° − 360° × (−1) = 20°'
      },
      {
        title: '从弧长推出每帧的角速度',
        body: ['单位圆中 90° 对应 π/2 弧度。若炮管每秒只允许转 60°，一帧 1/30 秒就最多转 2°。对有符号最短角差做双向限幅，转过 20° 需要 10 帧。实验为了比较路径，给两根箭头相同的总时长。'],
        math: 'θrad = θdeg × π/180\nstep = clamp(Δ, −ωΔt, ωΔt)'
      }
    ],
    transfer: [
      { title: '处理朝向资源的零点', body: ['若角色原画朝上，而逻辑角从右侧开始量，渲染时应减去原画的 90° 偏置。镜像、父节点旋转和屏幕坐标翻转都要先统一，不能在每个技能里各补一次。'] },
      { title: '半圈处的选择', body: ['正好相反时两侧一样短。这里固定选 −180°。追踪带噪声的目标时，可在接近半圈处保留上次转向，避免左右抖动。'] }
    ],
    snippet: `function turnTo(from: number, to: number, step: number) {
  const diff = to - from;
  const turns = Math.floor((diff + 180) / 360);
  const delta = diff - turns * 360;
  return from + Math.min(step, Math.max(-step, delta));
}`,
    task: {
      goal: '让炮口从大于 300° 的位置逆时针跨过零度，恰好转 60°，目标角小于 60°。',
      hint: '先让起始值离零度还差 30°，再把剩下的 30° 留给目标角。',
      reference: { from: 330, to: 30 },
      check(s, r) { return s.from > 300 && s.to < 60 && r.delta === 60; },
      feedback(s, r) {
        if (s.from <= 300 || s.to >= 60) return '先让两个方向落到零度两边的指定范围内。';
        return '目前要逆时针转 ' + r.delta + '°。把零点前、后的两个小角加起来试试。';
      },
      success: '角度数字减少 300°，朝向实际只需要增加 60°。'
    },
    quiz: {
      question: '箭头从正上方转到正左方，按本课约定，最短角差是多少？',
      choices: [
        ['−90°', '从 90° 减去 90° 会指向正右方。检查 y 轴是否向上。'],
        ['+270°', '从 90° 加上 270° 会朝正右方。先画出两个朝向，再看旋转方向。'],
        ['+90°', '从 90° 逆时针转到 180°，角差为正 90°。']
      ], answer: 2
    },
    repair: {
      title: '修好跨过零度时的转身',
      prompt: 'from 和 to 都是 [0, 360) 内的度数。返回 [−180, 180) 内的最短有符号角差，恰好相反时取 −180。',
      inputError(v) {
        if (v.from < 0 || v.from >= 360 || v.to < 0 || v.to >= 360) return '两个朝向都应在 [0, 360) 度内。';
      },
      starter: 'to - from',
      solution: '(to - from + 540) % 360 - 180',
      hint: '先向右平移 180°，为避免负余数再多加一圈。求余后减去 180°。',
      cases: [['短弧', {from: 20, to: 75}, 55], ['跨零', {from: 350, to: 10}, 20], ['反向', {from: 4, to: 350}, -14], ['半圈', {from: 10, to: 190}, -180], ['相同', {from: 7, to: 7}, 0]]
    },
    formula: 'u(θ) = (cos θ, sin θ)，θ = atan2(y, x)',
    bridge: '只想判断敌人有没有进入视野，能否连角度都不用求？'
  });


  function fieldOfView(s) {
    const diff = turnDelta(s.face, s.angle);
    const projection = Math.cos(diff * rad);
    const cutoff = Math.cos(s.fov / 2 * rad);
    const close = s.range <= s.radius;
    const front = projection >= cutoff - 1e-12;
    const coincident = s.range === 0;
    const hit = coincident || (close && front);
    let verdict = '距离和方向都通过，技能命中。';
    if (coincident) verdict = '目标与施法者重合，没有可归一化的方向。本实验把圆心计入技能范围。';
    else if (!close && !front) verdict = '距离过远，朝向也超出了半角。只加半径仍然无法命中。';
    else if (!close) verdict = '方位正确，但还差 ' + f(s.range - s.radius) + ' 米才能够到。';
    else if (!front) verdict = '目标在圆内，但偏离中心线 ' + f(Math.abs(diff)) + '°，超过允许的 ' + f(s.fov / 2) + '°。';
    let calculation = 'd² = ' + f(s.range ** 2) + '，R² = ' + f(s.radius ** 2);
    if (coincident) calculation += '\nd = 0，单独处理';
    else calculation += '\nf · û = ' + f(projection, 4) + '，cos(' + f(s.fov / 2) + '°) = ' + f(cutoff, 4);
    return {
      projection, cutoff, close, front, hit, diff,
      stats: [['目标距离', f(s.range) + ' m'], ['方向点积', coincident ? '未定义' : f(projection, 3)], ['判定结果', hit ? '命中' : '未命中']],
      calculation, verdict
    };
  }

  function drawFan(p, s, r) {
    const c = [360, 228];
    const scale = 23;
    const size = s.radius * scale;
    const startAngle = s.face - s.fov / 2;
    const target = anglePoint(c, s.range * scale, s.angle);
    p.grid(c, 46);
    p.circle(c, size, '#15294349', '#bdd8ed62', 1.5);
    const points = [c];
    for (let i = 0; i <= 100; i++) points.push(anglePoint(c, size, startAngle + s.fov * i / 100));
    p.poly(points, '#48edbd3b', mint, 2.4);
    p.arrow(c, anglePoint(c, size * 0.92, s.face), mint, 3.5);
    arc(p, c, 43, s.face, r.diff, gold, 3);
    const color = r.hit ? mint : red;
    p.line(c, target, gold, 2.5, [6, 6]);
    p.label([21, 27], '距离 ' + (r.close ? '✓' : '×'), r.close ? mint : red, 'left');
    let angle = '方向 ✓';
    if (s.range === 0) angle = '方向跳过';
    else if (!r.front) angle = '方向 ×';
    const directionPass = r.front || s.range === 0;
    p.label([21, 66], angle, directionPass ? mint : red, 'left');
    p.label([700, 419], r.hit ? '命中' : '未命中', color, 'right');
    ring(p, c, mint, 25);
    p.sprite('hero', c, 1.05, Math.cos(s.face * rad) < 0);
    if (s.range === 0) {
      p.label([c[0], c[1] + 41], '目标重合', gold);
      return;
    }
    ring(p, target, color, 24);
    p.sprite('slime', target, 1);
  }

  registerLesson({
    id: 3, name: '点积与扇形判定', concept: 'Dot product · Field of view · FOV',
    title: '敌人明明在射程内，为什么没命中？',
    intro: '把一道扇形斩拆成两个独立判断。怪物要离你足够近，还要落在刀锋扫到的方向里。能不能直接用向量完成这两步？',
    scene: 'forest',
    controls: [
      ['face', '角色朝向', 0, 359, 1, 350, '°'],
      ['fov', '扇形全角', 10, 300, 2, 60, '°'],
      ['radius', '技能半径', 1, 8, 0.5, 6, 'm'],
      ['angle', '怪物方位', 0, 359, 1, 35, '°'],
      ['range', '怪物距离', 0, 8, 0.5, 5, 'm']
    ],
    presets: [
      ['跨零命中', { face: 350, angle: 10, range: 5, radius: 6, fov: 60 }],
      ['恰在边界', { face: 0, angle: 30, range: 6, radius: 6, fov: 60 }],
      ['同一位置', { range: 0 }]
    ],
    instruction: '拖动史莱姆。每格 2 米，扇形边线和圆弧都算命中。',
    predict: '角色朝向 350°，怪物在 35°，全角 60°。只增加技能半径能打到它吗？',
    trials: [['8 米 · 全角 60°', { radius: 8, fov: 60 }], ['8 米 · 全角 90°', { radius: 8, fov: 90 }]],
    observe(r) {
      return '偏差 ' + MathLab.format(r.diff) + '° · ' + r.stats[2][1];
    },
    explain: '方向偏差为 45°，但左右各只有 30°。把半径调到 8 米也没用。保持其他默认值，把全角增到 90°，它就会刚好落在边线上。',
    drag(s, x, y) {
      const dx = x - 360;
      const dy = 228 - y;
      const length = Math.hypot(dx, dy);
      if (length < 5.75) return { range: 0 };
      return { angle: Math.round(bearing(dx, dy)) % 360, range: length / 23 };
    },
    compute: fieldOfView, draw: drawFan,
    lecture: [
      {
        title: '先把“近”和“正对”分开',
        body: ['设施法者在 A，怪物中心在 B。用 d = B − A 得到位移。圆形射程只问长度是否超过半径 R。长度和半径都非负，比较平方也能得到相同的真假结果。', '扇形还需要第二份信息。想象一束手电筒，把怪物的位置向中心线做垂直投影。沿中心线投下的有符号长度越大，通常越靠前。但远处的怪物即使很偏，也可能有很长的投影。怎样只保留方向的影响？'],
        math: 'd · d = dx² + dy² ≤ R²'
      },
      {
        title: '为什么要把分量相乘再相加？',
        body: ['面向单位向量 f。水平走 dx，沿 f 的贡献为 dx · fx。竖直走 dy，贡献为 dy · fy。把两部分相加，就得到了沿 f 前进的净长度。这个运算叫**点积**。当 f 是单位向量时，结果就是有符号投影长度。', '再除以目标距离，就是位移方向 û 与 f 的夹角余弦。此时相同方向的近敌和远敌会得到相同分数。正前方得 1，正侧方得 0，正后方得 −1。'],
        math: 'f · d = fx dx + fy dy\nf · û = (f · d) / ‖d‖ = cos θ'
      },
      {
        title: '为什么阈值要用全角的一半？',
        body: ['策划填写的 60° 是从扇形左边界量到右边界。中心线到任一侧只有 30°。从 0° 到 180°，余弦随着角度增加而减小，所以夹角小于等于 30° 等价于点积大于等于 cos 30°。', '把朝向拨到 350°，怪物拨到 10°。两个单位向量本来就只隔 20°，点积自然跨过零度。我们直接比较两个数，不需要反求夹角，也就不需要单独拼接跨零区间。']
      }
    ],
    derivation: [
      {
        title: '用两种方法算同一条弦',
        body: ['把单位方向 f 和 û 的起点对齐，端点间距离的平方可以由坐标差直接展开。三角形另外两条边都是 1，再用余弦定理算一次。两式相等，就得到了点积和夹角的关系。'],
        math: '‖f − û‖² = ‖f‖² + ‖û‖² − 2(f · û)\n          = 1 + 1 − 2 cos θ\n所以 f · û = cos θ'
      },
      {
        title: '算一只跨越零度的怪物',
        body: ['半径 6 米，目标距离 5 米，25 ≤ 36。两根箭头在竖直方向符号相反，水平分量相同。用下式手算，点击“跨零命中”对照现场。', '如果熟悉特征脸方法，把中心化图像投影到一个单位主成分时，求系数也用点积。这里只投到一条面向轴，而且会先把位移归一化。距离信息仍要留给射程判断。'],
        math: 'f = (cos 10°, −sin 10°)\nû = (cos 10°, sin 10°)\nf · û ≈ 0.9397 ≥ cos 30° ≈ 0.8660'
      }
    ],
    transfer: [
      { title: '把判定放进技能循环', body: ['朝向和全角不变时，每个技能只需准备一次单位面向与半角余弦。先用平方距离排除远处目标，再求归一化方向。项目也可以直接判断角度区间，两种写法在约定一致时描述同一个扇形。'] },
      { title: '边界是游戏规则的一部分', body: ['这里按目标中心点判定，包含圆心、圆弧和边线。算式中的小容差处理单位方向的舍入误差。若怪物有碰撞半径，中心在外面也可能擦边，需检查与边线段和圆弧的相交。盲目把点积两边平方还会抹掉前后的符号。'] }
    ],
    snippet: `function inSector(dx: number, dy: number, radius: number,
                  fx: number, fy: number, halfCos: number) {
  const d2 = dx * dx + dy * dy;
  if (d2 > radius * radius) return false;
  if (d2 === 0) return true;

  // fx、fy 表示同一坐标系的单位面向。
  const score = (fx * dx + fy * dy) / Math.sqrt(d2);
  return score >= halfCos - 1e-12;
}`,
    task: {
      goal: '设朝向为 350°、全角 60°、半径 6 米。把怪物放到圆弧和逆时针一侧边线的交点，验证边界也会命中。',
      hint: '逆时针方向是加法。朝向加半角后，减去一整圈。',
      reference: { face: 350, fov: 60, radius: 6, angle: 20, range: 6 },
      check(s, r) { return s.face === 350 && s.fov === 60 && s.radius === 6 && s.range === 6 && r.diff === 30 && r.hit; },
      feedback(s, r) {
        if (s.face !== 350 || s.fov !== 60 || s.radius !== 6) return '先把朝向、全角和半径恢复成题设值。';
        if (s.range !== 6) return '圆弧上的怪物和角色距离正好等于半径。';
        return '当前有符号偏角是 ' + r.diff + '°，逆时针一侧边线需要 +30°。';
      },
      success: '两个条件都恰好取等。将怪物方位再增加 1°，便只剩距离合格。'
    },
    quiz: {
      question: '怪物沿着同一条射线从 3 米移到 7 米，角色面向不变，半径 6 米。哪一项一定成立？',
      choices: [
        ['单位方向的点积不变，但距离检测失败', '距离是独立条件。归一化消去正比例缩放，方向保持不变。'],
        ['单位方向的点积会变成原来的 7/3', '原始位移会按比例变化，但除以各自的长度后得到相同的单位方向。'],
        ['只要点积为正就能命中', '点积为正只说明在前方半平面。还要检查半角余弦和半径。']
      ], answer: 0
    },
    repair: {
      title: '修复受距离影响的视野函数',
      prompt: 'fx、fy 是单位面向，dx、dy 是非零目标位移。请返回两者夹角的余弦。目标距离不应改变结果。',
      inputError(v) {
        const length = Math.hypot(v.fx, v.fy);
        if (Math.abs(length - 1) > 1e-6) return '先将朝向归一化。例如 fx = 0.6，fy = 0.8。';
        if (v.dx === 0 && v.dy === 0) return '目标重合时没有方向，夹角的余弦未定义。';
      },
      starter: 'fx * dx + fy * dy',
      solution: '(fx * dx + fy * dy) / Math.hypot(dx, dy)',
      hint: '分子已经是投影长度，分母应当是什么？',
      cases: [['正前', {fx: 1, fy: 0, dx: 6, dy: 0}, 1], ['垂直', {fx: 0, fy: 1, dx: 3, dy: 0}, 0], ['斜向', {fx: 1, fy: 0, dx: 3, dy: 4}, 0.6], ['后方', {fx: 0.6, fy: 0.8, dx: -3, dy: -4}, -1]]
    },
    formula: 'f · û ≥ cos(α/2)，‖d‖² ≤ R²',
    bridge: '左右两侧可能得到完全相同的点积。怎样知道敌人在哪一侧？'
  });

  registerLesson({
    id: 4, name: '叉积与左右判定', concept: 'Cross product · Determinant · Orientation',
    title: '守卫应该向左转，还是向右转？',
    intro: '敌人从守卫身前横穿。左右对称的位置与朝向夹角相同，点积也相同。我们需要一个会随左右交换而变号的量。',
    scene: 'grid',
    controls: [
      ['angle', '守卫朝向', 0, 359, 1, 30, '°'],
      ['x', '目标位置 x', -5, 5, 0.25, 3, 'm'],
      ['y', '目标位置 y', -3, 3, 0.25, -1, 'm']
    ],
    presets: [['左前方', {angle: 0, x: 3, y: 2}], ['右前方', {angle: 0, x: 3, y: -2}], ['正后方', {angle: 0, x: -3, y: 0}]],
    instruction: '拖动金色点。绿色为面向，垂直虚线量出有符号侧距。',
    predict: '对比“左前方”和“右前方”。哪些数值相同，哪个量会变号？',
    trials: [['左前方', { angle: 0, x: 3, y: 2 }], ['右前方', { angle: 0, x: 3, y: -2 }]],
    observe(r) {
      return '前 ' + r.dot + ' m · 侧 ' + r.cross + ' m';
    },
    explain: '两点的前向投影都是 3 米，离原点都为 √13 米。左向单位轴上的投影从 +2 米变为 −2 米，恰好是平面叉积的符号变化。',
    drag(s, x, y) {
      return {x: (x - 360) / 57, y: (224 - y) / 57};
    },
    compute(s) {
      const fx = Math.cos(s.angle * rad);
      const fy = Math.sin(s.angle * rad);
      const dot = fx * s.x + fy * s.y;
      const cross = fx * s.y - fy * s.x;
      const same = Math.hypot(s.x, s.y) === 0;
      let side = '共线';
      if (same) side = '重合';
      else if (cross > 1e-9) side = '左侧';
      else if (cross < -1e-9) side = '右侧';
      let verdict = '侧距为正，向左转到目标。';
      if (same) verdict = '没有方向可追踪，保持当前朝向。';
      else if (side === '共线') verdict = dot < 0 ? '目标恰在背后。两个转向都要半圈，可延续上次转向。' : '目标就在正前方，无需转动。';
      else if (side === '右侧') verdict = '侧距为负，向右转到目标。';
      return {
        fx, fy, cross, dot, side, verdict,
        stats: [['前向投影', f(dot) + ' m'], ['有符号侧距', f(cross) + ' m'], ['相对位置', side]],
        calculation: 'f = (' + f(fx, 3) + ', ' + f(fy, 3) + ')\nfx · y − fy · x ≈ ' + f(cross, 4) + ' m'
      };
    },
    draw(p, s, r) {
      const a = [360, 224];
      const b = [360 + s.x * 57, 224 - s.y * 57];
      const end = anglePoint(a, 170, s.angle);
      const foot = anglePoint(a, r.dot * 57, s.angle);
      const left = anglePoint(a, 97, s.angle + 90);
      const shade = r.cross < 0 ? red : lilac;
      p.grid(a, 57);
      p.line(anglePoint(a, -450, s.angle), anglePoint(a, 450, s.angle), '#bce5fd78', 2, [6, 6]);
      p.poly([a, foot, b], shade + '24');
      p.arrow(a, end, mint, 5);
      p.arrow(a, left, lilac, 3);
      p.arrow(a, b, gold, 3);
      p.line(foot, b, shade, 3, [6, 5]);
      p.circle(foot, 6, shade, '#0c1621');
      p.circle(a, 8, white, '#092d49');
      p.handle(b, gold);
      p.label([23, 25], '向左的单位轴', lilac, 'left');
      p.label([696, 421], r.side + '  ' + f(r.cross) + ' m', shade, 'right');
    },
    lecture: [
      {
        title: '先造一根指向左边的轴',
        body: ['面向单位向量是 f = (a, b)。希望找到一个单位向量，始终指向角色左手边。把 f 逆时针转 90° 就行。正右方 (1, 0) 变成 (0, 1)，正上方 (0, 1) 变成 (−1, 0)，一般的 (a, b) 就变成 (−b, a)。', '这两根单位轴互相垂直。把怪物相对位移 d 投到前向轴，能知道它在前面多远。投到左向轴，正号代表左边，负号代表右边。'],
        math: 'left = (−b, a)\nleft · d = −bx + ay = ay − bx'
      },
      {
        title: '为什么这又叫叉积？',
        body: ['把二维向量补上 z = 0，放进右手三维空间。**叉积**会生成一根同时垂直于两个输入的向量。面对 x 向右、y 向上的平面，结果只可能沿 z 轴，其 z 分量正是 ay − bx。二维程序常仅返回这一个有符号数。', '它也等于两根箭头围出的平行四边形的有向面积。底边取 f，垂直的高就是刚才求出的侧距。若 f 长度为 1，面积数值恰好等于侧距。换成任意长度的向量做底，需要再除以底边长。']
      },
      {
        title: '零不能告诉你目标在前还是在后',
        body: ['把怪物放到前向直线上，投到左轴的数为零。移到身后同一直线上，仍然为零。此时用上一课的前向点积区分前后。若怪物在原点，连方向都没有，应单独处理。', '游戏中的地图绕序、路径拐弯、三角形内外判定都在问同一件事，点落在有向边的哪一侧。屏幕向下的 y 轴会翻转符号，必须先约定坐标方向。']
      }
    ],
    derivation: [
      { title: '由垂直性构造左轴', body: ['左轴与前向的点积为零，长度平方为一。满足这两个条件的方向有两个，用正右方向左转得到正上方来选定符号。'], math: 'f · left = a(−b) + ba = 0\n‖left‖² = b² + a² = 1' },
      { title: '把坐标变成有符号角', body: ['默认面向 30°，目标 (3, −1)。前向分量约为 2.098 米，侧距约为 −2.366 米。把这两个分量作为局部坐标送入 atan2，就能求出从守卫视角看到的转角。', '左右轴互相垂直，所以还可以由两个投影复原原始位移。这就是下一课把局部位置变回世界位置的起点。'], math: 'front = 3 × √3/2 − 1/2 ≈ 2.098\nside = −√3/2 − 3/2 ≈ −2.366\nθ = atan2(side, front) ≈ −48.435°\nd = front · f + side · left' }
    ],
    transfer: [
      { title: '在地图上判断一次拐弯', body: ['对路径 A → B → C，以 B − A 和 C − B 为两条边。若只取左右符号，可以省掉归一化。若需要以米为单位的容差，则要按边长换算，避免长边和短边的误差范围不同。'] },
      { title: '绕序与精度', body: ['近共线时两个乘积很接近，相减会损失有效数字。下面用容差定义玩法上的“看作共线”，只适用于这种游戏判断。严格几何拓扑应使用稳健的朝向谓词。'] }
    ],
    snippet: `function sideOfEdge(ax: number, ay: number,
                    bx: number, by: number, tolerance: number) {
  const length = Math.hypot(ax, ay);
  if (length === 0) return "无方向";
  const side = (ax * by - ay * bx) / length;
  if (Math.abs(side) <= tolerance) return "共线";
  return side > 0 ? "左" : "右";
}`,
    task: {
      goal: '让守卫面向正上方，目标落在左后方，左侧距离恰好 2 米。',
      hint: '面向 90° 时，左手指向世界的负 x 轴。后方的 y 为负。',
      reference: {angle: 90, x: -2, y: -1},
      check(s, r) { return s.angle === 90 && Math.abs(r.cross - 2) < 1e-6 && r.dot < -1e-6; },
      feedback(s, r) {
        if (s.angle !== 90) return '守卫应朝正上方，也就是 90°。';
        if (r.dot >= -1e-6) return '前向投影要小于零，才在守卫背后。';
        return '当前侧距 ' + f(r.cross) + ' 米，需要 +2 米。';
      },
      success: '侧距为正、前向为负。两次投影就给出了目标在守卫坐标系里的位置。'
    },
    quiz: {
      question: '从 A(0, 0) 走到 B(3, 0)，再走到 C(4, 2)。AB 和 BC 的二维叉积是多少？',
      choices: [
        ['−6', '交换两条向量的顺序才会得到 −6。面向右时，C 落在左侧。'],
        ['+6', 'AB = (3, 0)，BC = (1, 2)。叉积 3 × 2 − 0 × 1 = 6。'],
        ['+2', '2 是到 AB 的侧距。AB 的长度为 3，叉积还需要乘底边长。']
      ], answer: 1
    },
    repair: {
      title: '把点积修成有向面积',
      prompt: '输入两个二维向量 (ax, ay)、(bx, by)。在 x 向右、y 向上的坐标系中，第二根箭头在第一根左侧时返回正的平行四边形面积，右侧为负，共线为零。',
      starter: 'ax * bx + ay * by',
      solution: 'ax * by - ay * bx',
      hint: '将第一根向量逆时针旋转 90°，与第二根做点积。',
      cases: [['左转', {ax: 3, ay: 0, bx: 1, by: 2}, 6], ['右转', {ax: 0, ay: 2, bx: 3, by: 1}, -6], ['共线', {ax: 3, ay: 4, bx: -6, by: -8}, 0], ['斜向', {ax: -2, ay: 3, bx: 2, by: -1}, -4]]
    },
    formula: 'cross₂(a, b) = ax by − ay bx',
    bridge: '把前向和侧向排成两列，就能批量处理父节点上的挂点。'
  });
})();
