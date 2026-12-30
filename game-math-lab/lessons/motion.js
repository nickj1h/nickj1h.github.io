(() => {
  "use strict";

  const mint = "#65e8c2";
  const amber = "#ffc66d";
  const blue = "#87baff";
  const red = "#ff8596";
  const lilac = "#c6a3ff";
  const white = "#f2f7ff";
  const guide = "#f2f7ff40";
  const epsilon = 1e-9;

  function fixed(value, digits = 2) {
    if (Math.abs(value) < 0.5 * Math.pow(10, -digits)) {
      return (0).toFixed(digits);
    }
    return value.toFixed(digits);
  }

  function blend(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  // 09 · 保留两层插值的中间点，让构造线与真实轨迹使用同一份数据。
  const start = [0, 0];
  const end = [10, 0];
  const flightDuration = 2;
  const segments = 200;

  function arcPosition(control, t) {
    const d = blend(start, control, t);
    const e = blend(control, end, t);
    return { d, e, point: blend(d, e, t) };
  }

  function arcComparison(control, t) {
    const curve = [start];
    const lengths = [0];
    let total = 0;
    for (let i = 1; i <= segments; i++) {
      const previous = curve[i - 1];
      const next = arcPosition(control, i / segments).point;
      total += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
      curve.push(next);
      lengths.push(total);
    }

    // 弧长表单调递增。端点的下标也要留在最后一段内。
    const index = Math.min(Math.floor(t * segments), segments - 1);
    const localT = t * segments - index;
    const travelled = lengths[index] + (lengths[index + 1] - lengths[index]) * localT;
    const wanted = total * t;
    let right = 1;
    while (right < segments && lengths[right] < wanted) {
      right++;
    }
    const left = right - 1;
    const fraction = (wanted - lengths[left]) / (lengths[right] - lengths[left]);
    const steady = blend(curve[left], curve[right], fraction);
    return { curve, steady, total, travelled, progress: travelled / total };
  }

  function arcScreen([x, y]) {
    return [100 + 52 * x, 350 - 52 * y];
  }

  registerLesson({
    id: 9,
    name: "贝塞尔与弧长",
    title: "为什么金币沿曲线飞行时忽快忽慢？",
    intro: "金币从 A 飞向 10 米外的宝箱 C，两秒抵达。你可以拉动 B 改变弧线。若计时器匀速推进，金币每秒经过的路程也相同吗？",
    concept: "Bézier Bezier de Casteljau lerp arc length 弧长参数化 线性插值",
    scene: "sky",
    controls: [
      ["cx", "控制点横坐标", 1, 9, 0.1, 2, "m"],
      ["cy", "控制点高度", 0, 5, 0.1, 5, "m"],
      ["time", "经过时间", 0, 2, 0.01, 0.8, "s"]
    ],
    presets: [
      ["弯道半程", { cx: 2, cy: 5, time: 1 }],
      ["直线也变速", { cx: 1, cy: 0, time: 1 }],
      ["匀速直线", { cx: 5, cy: 0, time: 1 }]
    ],
    instruction: "拖动蓝色控制点 B，再播放，对比金币和绿环的位置。",
    predict: "选「直线也变速」。飞满 1 秒，金币会和匀速绿环同时到达 5 米处吗？",
    trials: [['B 在 1 米', { cx: 1, cy: 0, time: 1 }], ['B 在 5 米', { cx: 5, cy: 0, time: 1 }]],
    observe(r) {
      return '金币 ' + MathLab.format(r.point[0]) + ' m · 绿环 ' + MathLab.format(r.steady[0]) + ' m';
    },
    explain: "不会。A、B、C 的横坐标分别为 0、1、10。对两段各取中点，得到 0.5 和 5.5，再取中点得到 3。金币走了 3 米，绿环走了 5 米。把 B 移至 5 米，两者才全程重合。",
    play: "time",
    duration: 4400,
    drag(s, x, y) {
      return { cx: (x - 100) / 52, cy: (350 - y) / 52 };
    },
    compute(s) {
      const t = s.time / flightDuration;
      const control = [s.cx, s.cy];
      const { d, e, point } = arcPosition(control, t);
      const arc = arcComparison(control, t);
      const speed = 2 * Math.hypot(e[0] - d[0], e[1] - d[1]) / flightDuration;
      const gap = 100 * (arc.progress - t);
      let verdict;
      if (s.cy === 0 && s.cx === 5) {
        verdict = "两段方向相同、长度相等，速度恒为 5 m/s。两种走法全程重合。";
      } else if (t === 0 || t === 1) {
        verdict = "两种走法共用起点和终点。把时间移到中间，再比较各自已经走过的路程。";
      } else if (Math.abs(gap) < 0.05) {
        verdict = "此刻两者几乎重合。换到四分之一处再测一次，单个时刻重合无法证明全程匀速。";
      } else {
        const direction = gap > 0 ? "领先" : "落后";
        verdict = `金币的路程进度比计时进度${direction} ${fixed(Math.abs(gap), 1)} 个百分点。橙色线段 DE 越长，这一刻的金币越快。`;
      }
      return {
        t, control, d, e, point, speed, ...arc,
        stats: [
          ["金币位置", `(${fixed(point[0])}, ${fixed(point[1])}) m`],
          ["瞬时速率", `${fixed(speed)} m/s`],
          ["路程进度", `${fixed(100 * arc.progress)}%`]
        ],
        calculation: `t = ${fixed(s.time)} / 2 = ${fixed(t, 3)}\nD = (${fixed(d[0])}, ${fixed(d[1])})，E = (${fixed(e[0])}, ${fixed(e[1])})\n已走 ${fixed(arc.travelled, 3)} / 全长 ${fixed(arc.total, 3)} m ≈ ${fixed(100 * arc.progress)}%`,
        verdict
      };
    },
    draw(p, s, r) {
      const a = arcScreen(start);
      const b = arcScreen(r.control);
      const c = arcScreen(end);
      const d = arcScreen(r.d);
      const e = arcScreen(r.e);
      const coin = arcScreen(r.point);
      const ring = arcScreen(r.steady);
      p.grid(a, 52);
      p.label([22, 24], "● 金币 · 等参数", amber, "left");
      p.label([698, 24], "◎ 绿环 · 等路程", mint, "right");
      p.arrow(a, [644, 350], white, 1.5);
      p.arrow(a, [100, 70], white, 1.5);
      p.label([76, 71], "y", white);
      p.label([641, 294], "x", white);
      p.sprite("hero", [50, 351], 1.05);
      p.sprite("chest", [678, 351], 1.06);
      p.path([a, b, c], blue, 2, [8, 6]);
      p.path(r.curve.map(arcScreen), mint, 3);
      p.line(d, e, amber, 3, [7, 4]);
      p.circle(a, 5, white);
      p.circle(c, 5, white);
      p.circle(d, 6, amber, white, 1.5);
      p.circle(e, 6, amber, white, 1.5);
      p.handle(b, blue);
      p.label([b[0], b[1] - 30], `B (${fixed(s.cx, 1)}, ${fixed(s.cy, 1)})`, blue, "center", 17);
      p.circle(ring, 18, "#65e8c21a", mint, 3);
      p.circle(coin, 11, amber, white, 2);
      p.sprite("coin", [coin[0], coin[1] + 10], 0.62);
      p.label([100, 390], "A (0, 0)", white);
      p.label([620, 390], "C (10, 0)", white);
      p.label([360, 390], "左橙点 D · 右橙点 E", amber, "center", 17);
      p.label([360, 422], "每格 1 m · 右为 +x，上为 +y", white, "center", 16);
    },
    lecture: [
      {
        title: "从两个位置中间取一点",
        body: [
          "策划想让金币先腾空，再准确飞进宝箱。起点和终点已经定好，还希望只拖一个手柄就能调整飞行姿态。上一课把三角形顶点的属性按权重混合，这里先把同样的想法用在一条边上。",
          "设 A、B 是位置，单位为米。B−A 告诉你从 A 到 B 要走多少。把这段位移乘以无量纲的比例 t，再加回 A，就得到**线性插值**。t 从 0 走到 1 时，结果从 A 走到 B。程序里常把这个操作叫 `lerp`。"
        ],
        math: "L(A,B,t) = A + t(B−A) = (1−t)A + tB"
      },
      {
        title: "让整条线段也动起来",
        body: [
          "现在放入第三点 C。在 AB 上取 D，在 BC 上取 E，两个点都用同一比例 t。再沿着正在移动的 DE 取同样的比例，得到金币 P。起步时 D 就在 A，收尾时 E 就在 C，中间的方向则逐渐从 AB 转向 BC。",
          "这种逐层插值的构造叫 **de Casteljau 算法**。做两层就得到二次贝塞尔曲线。展开后 B 的权重是 2t(1−t)，最大只有 1/2。B 能拉弯路径，但一般不会被金币经过。三个权重非负且和为 1，所以金币始终在三点围成的区域内。"
        ],
        math: "D = L(A,B,t)，E = L(B,C,t)\nP = L(D,E,t) = (1−t)²A + 2t(1−t)B + t²C"
      },
      {
        title: "把计时和路程拆开",
        body: [
          "用秒表读数 τ 除以总时长 T，得到参数 t。等长的时间步让 t 增加相同的量。实际走了多远还取决于曲线随 t 变化得多快。沿曲线累计的距离叫**弧长**，用起终点的直线距离代替它会漏掉弯道。",
          "绿环把曲线切成 200 段，逐段累加长度。时间过了四成，就在累计表里找总长度的四成落在哪一段，再在段内插值。绿环在这条折线上匀速，折线越贴合原曲线，参照就越准确。",
          "例如要走到 4.6 米，查表发现相邻两点的累计距离为 4.4 米和 4.9 米。剩下的 0.2 米占这小段的 0.2 / 0.5，即四成。只需沿这小段插值四成，就能把想要的路程换回位置。这一步把「给参数求距离」倒过来，变成了「给距离找位置」。"
        ]
      }
    ],
    derivation: [
      {
        title: "一秒时，金币到底在哪",
        body: [
          "选「弯道半程」，A=(0,0)，B=(2,5)，C=(10,0)。总时长 2 秒，飞了 1 秒，三次插值都取中点。此时高度达到 2.5 米，累计只走了约 4.61 米，全长约 11.65 米。计时走了一半，路程约为 39.5%。"
        ],
        math: "t = 1 / 2 = 0.5\nD = (1, 2.5)，E = (6, 2.5)\nP = (D+E) / 2 = (3.5, 2.5) m"
      },
      {
        title: "从橙色线段读出瞬时速度",
        body: [
          "对 P 的三个权重分别求导，合并同类项，得到每单位参数的位移变化率恰好是 2(E−D)。再乘上每秒参数增长量 1/T，才得到米每秒。刚才的 DE 长 5 米，故瞬时速率是 5 m/s，和已经走过的平均速率 4.61 m/s 不同。",
          "把 t 换成 0，DE 就是 AB。换成 1，DE 就是 BC。于是还没播放就能检查出发和收尾各朝哪个方向。如果美术希望金币落进宝箱时更陡，可以把 B 移到 C 的上方附近。"
        ],
        math: "dP/dt = 2[(1−t)(B−A) + t(C−B)] = 2(E−D)\nv = dP/dτ = 2(E−D) / T"
      }
    ],
    transfer: [
      {
        title: "把同一条路径交给不同系统",
        body: [
          "金币特效在创建时记录 A、B、C 和正的总时长。每帧把经过的秒数除以总时长并限制在 [0,1]，一次求出世界位置。若把移动中的金币当作新起点反复计算，就会改变曲线。",
          "巡逻单位需要匀速时，建路时预存累计弧长，运行中按目标距离二分查表。控制点变化后重建。高曲率处加密采样，并用每帧位移除以帧间隔检查误差。所有点重合时直接返回起点，跳过零长度段，避免除零。"
        ]
      }
    ],
    snippet: `type Point2 = { x: number; y: number }

function lerp(a: Point2, b: Point2, t: number): Point2 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t
  }
}

function coinAt(a: Point2, b: Point2, c: Point2, seconds: number) {
  const t = Math.min(1, Math.max(0, seconds / 2))
  const d = lerp(a, b, t)
  const e = lerp(b, c, t)
  return lerp(d, e, t)
}`,
    bridge: "金币的终点预先已知。若要让镜头追着随时转向的玩家，又该给每一帧的插值分配多大权重？",
    task: {
      goal: "在 1.00 s 时让金币经过 (4.00, 2.00) m 附近。横纵误差各不超过 0.10 m，且已走路程占全长的比例不超过 42%。",
      hint: "半程时 A、B、C 的权重依次为 1/4、1/2、1/4。先扣掉起终点的贡献，再反求 B。最后核对路程进度。",
      reference: { cx: 2.9, cy: 4, time: 1 },
      check(s, r) {
        const inWindow = Math.abs(r.point[0] - 4) <= 0.10 + epsilon
          && Math.abs(r.point[1] - 2) <= 0.10 + epsilon;
        return Math.abs(s.time - 1) < epsilon && inWindow && r.progress <= 0.42 + epsilon;
      },
      feedback(s, r) {
        if (Math.abs(s.time - 1) >= epsilon) {
          return "先把经过时间放到 1.00 s，再调节 B。";
        }
        if (Math.abs(r.point[0] - 4) > 0.10 + epsilon || Math.abs(r.point[1] - 2) > 0.10 + epsilon) {
          return `当前金币在 (${fixed(r.point[0])}, ${fixed(r.point[1])}) m。B 每移动 0.10 m，半程点沿同一方向移动 0.05 m。`;
        }
        return `位置合格，路程占比 ${fixed(100 * r.progress, 2)}% 仍高于 42%。尝试略微左移控制点。`;
      },
      success: "金币按时经过指定窗口，绿环已经走得更远。你同时验证了位置约束和路程进度。"
    },
    quiz: {
      question: "B 在 (5, 4) 时，金币与绿环在第 1 秒重合。这能证明金币全程匀速吗？",
      choices: [
        ["能，半程走了总长度的一半", "左右对称的两段弧长相等，所以半程重合。再看四分之一处，两个标记就分开了。"],
        ["不能，对称只保证两半等长", "正确。起步速率为 √41 ≈ 6.40 m/s，半程速率为 5 m/s。两个时刻就足以否定恒速。"],
        ["不能，因为最高点的速率一定为零", "最高点只有竖直分量为零。此时 DE 水平且长 5 米，水平速度仍有 5 m/s。"]
      ],
      answer: 1
    },
    repair: {
      title: "让控制点真正参与飞行",
      prompt: "a、b、c 依次是 A、B、C 的横坐标，t∈[0,1]。返回二次贝塞尔曲线的横坐标。目前金币把 B 忽略了。",
      inputError(v) {
        if (v.t < 0 || v.t > 1) return '曲线起点到终点对应 t 从 0 到 1。';
      },
      starter: "a * (1 - t) + c * t",
      solution: "a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t ** 2",
      hint: "分别求出 AB、BC 上比例为 t 的点，再对这两个结果插值。展开后检查三个权重之和。",
      cases: [
        ["弯道半程", { a: 0, b: 2, c: 10, t: 0.5 }, 3.5],
        ["起点", { a: -4, b: 8, c: 12, t: 0 }, -4],
        ["终点", { a: 3, b: 7, c: -6, t: 1 }, -6],
        ["非零起点", { a: 4, b: 0, c: 8, t: 0.25 }, 2.75],
        ["方向反转", { a: 8, b: -2, c: 0, t: 0.75 }, -0.25]
      ]
    },
    formula: "P(t) = (1−t)²A + 2t(1−t)B + t²C"
  });

  // 跟随与弹簧实验共享同一组图轴。横轴按秒，纵轴按米。
  function timeline(p, seconds, meters, caption) {
    const project = (t, value) => [88 + 548 * t / seconds, 384 - 200 * value / meters];
    p.label([24, 154], caption, white, "left", 17);
    for (let index = 0; index <= 4; index++) {
      const t = seconds * index / 4;
      const amount = meters * index / 4;
      p.line(project(t, 0), project(t, meters), guide, 1);
      p.line(project(0, amount), project(seconds, amount), guide, 1);
      p.label([project(t, 0)[0], 416], String(t), white, "center", 17);
      p.label([68, project(0, amount)[1]], String(amount), white, "right", 16);
    }
    p.arrow(project(0, 0), [660, 384], white, 1.5);
    p.arrow(project(0, 0), [88, 168], white, 1.5);
    p.label([696, 416], "秒", white, "right", 17);
    return project;
  }

  function camera(p, x, y, color) {
    p.poly([[x - 15, y - 10], [x + 8, y - 10], [x + 8, y + 10], [x - 15, y + 10]], color, white, 1);
    p.poly([[x + 9, y - 4], [x + 19, y - 10], [x + 19, y + 10], [x + 9, y + 4]], color, white, 1);
    p.circle([x - 3, y], 5, "#101d32", white);
  }

  // 10 · 把两种跟随都对齐到最近一次已完成的整帧，再比较误差。
  function perFrameError(frame) {
    return 10 * Math.pow(0.9, frame);
  }

  function halfLifeError(time, half) {
    return 10 * Math.pow(0.5, time / half);
  }

  function distanceText(distance) {
    if (distance > 0 && distance < 0.001) {
      return "<0.001 m";
    }
    return `${fixed(distance, 3)} m`;
  }

  registerLesson({
    id: 10,
    name: "跟随与半衰期",
    title: "怎样让镜头在不同帧率下跟得一样快？",
    intro: "玩家瞬移到右侧 10 米处并停下。镜头原本每帧追上剩余距离的 10%。换到高刷设备后，镜头像被突然拽了过去。能把跟随手感直接标成秒吗？",
    concept: "exponential smoothing half-life frame rate delta time 指数平滑 半衰期 帧率无关",
    scene: "grid",
    controls: [
      ["fps", "刷新帧率", 15, 120, 15, 30, "帧/s"],
      ["half", "误差半衰期", 0.05, 1, 0.01, 0.45, "s"],
      ["time", "经过时间", 0, 2, 0.01, 0.5, "s"]
    ],
    presets: [
      ["每秒 30 帧", { fps: 30, half: 0.25, time: 0.5 }],
      ["每秒 120 帧", { fps: 120, half: 0.25, time: 0.5 }],
      ["慢速跟随", { fps: 30, half: 0.75, time: 0.5 }]
    ],
    instruction: "切换 30 帧和 120 帧，比较同一时刻两台镜头的误差。",
    predict: "半衰期为 0.25 s，经过 0.50 s。哪台镜头在每秒 30 帧和 120 帧时会到达同一位置？",
    trials: [['每秒 30 帧', { fps: 30, half: 0.25 }], ['每秒 120 帧', { fps: 120, half: 0.25 }]],
    observe(r) {
      return '剩余量 · 橙 ' + MathLab.format(r.frameError, 3) + ' / 绿 ' + MathLab.format(r.halfError) + ' m';
    },
    explain: "绿镜头在两次实验中都走了 7.5 米。两次减半后还剩 2.5 米。橙镜头分别更新了 15 和 60 次，误差从约 2.059 米变为 0.018 米。两组预设都恰好落在整帧上。",
    play: "time",
    duration: 5000,
    compute(s) {
      const frame = Math.floor(s.time * s.fps + epsilon);
      const sample = frame / s.fps;
      const frameError = perFrameError(frame);
      const halfError = halfLifeError(sample, s.half);
      const weight = 1 - Math.pow(0.5, 1 / (s.fps * s.half));
      let verdict = `绿镜头每帧消除 ${fixed(100 * weight, 2)}% 的误差。提高帧率时，单帧权重会自动减小，同样长的时间仍消除同样比例。`;
      if (frame === 0) {
        verdict = "第一帧尚未更新，两台镜头都在原点。下图纵轴是距目标的误差，误差越小，镜头越靠右。";
      } else if (s.time - sample > epsilon) {
        verdict = `只比较已经完成的 ${frame} 帧，采样时刻为 ${fixed(sample, 4)} s。未满一帧的部分尚未更新。比较帧率时可选 1.00 s 对齐。`;
      }
      return {
        frame, sample, frameError, halfError, weight,
        stats: [
          ["已更新", `${frame} 帧`],
          ["按帧剩余", distanceText(frameError)],
          ["按秒剩余", distanceText(halfError)]
        ],
        calculation: `采样时刻 = ${frame} / ${s.fps} ≈ ${fixed(sample, 4)} s\n橙色误差 = 10 × 0.9^${frame} ≈ ${fixed(frameError, 5)} m\n绿色误差 = 10 × 0.5^(${frame}/${s.fps}/${fixed(s.half)}) ≈ ${fixed(halfError, 5)} m`,
        verdict
      };
    },
    draw(p, s, r) {
      p.label([22, 24], "橙色 · 每帧追 10%", amber, "left");
      p.label([698, 24], `绿色 · 每 ${fixed(s.half)} s 减半`, mint, "right");
      p.line([636, 50], [636, 140], white, 2, [4, 4]);
      p.sprite("hero", [679, 128], 0.95, true);
      p.label([22, 93], "0 m", white, "left", 16);
      p.label([636, 153], "目标 10 m", white, "center", 16);
      for (const [y, error, color] of [[68, r.frameError, amber], [118, r.halfError, mint]]) {
        const x = 88 + 548 * (1 - error / 10);
        p.line([88, y], [636, y], guide, 5);
        p.line([88, y], [x, y], color, 3);
        camera(p, x, y, color);
      }

      const project = timeline(p, 2, 10, "误差 / m");
      const staircase = [project(0, 10)];
      for (let i = 1; i <= s.fps * 2; i++) {
        staircase.push(project(i / s.fps, perFrameError(i - 1)));
        staircase.push(project(i / s.fps, perFrameError(i)));
      }
      const continuous = [];
      for (let i = 0; i <= 240; i++) {
        const t = i / 120;
        continuous.push(project(t, halfLifeError(t, s.half)));
      }
      p.path(staircase, amber, 2.5);
      p.path(continuous, mint, 3);
      p.line(project(r.sample, 0), project(r.sample, 10), white, 1.5, [5, 4]);
      p.circle(project(r.sample, r.frameError), 9, "#ffc66d33", amber, 3);
      p.circle(project(r.sample, r.halfError), 5, mint, white, 1);
    },
    lecture: [
      {
        title: "先量还差多少",
        body: [
          "上一课沿整条预设路径给出位置。跟随镜头每次都只知道当前坐标 x 和玩家坐标 g，玩家下一帧就可能调头。如果希望距离远时追得快、快到时自然放慢，最直接的做法就是每次消除一部分剩余距离。",
          "定义带符号的**误差** e=g−x，单位为米。每帧向目标移动 αe，α 是 0 到 1 之间的比例。玩家静止时，下一帧还差 (1−α)e。把注意力放在误差上，反复插值就变成了反复乘同一个数。"
        ],
        math: "x₁ = x₀ + α(g−x₀)\ne₁ = (1−α)e₀，eₙ = (1−α)ⁿ e₀"
      },
      {
        title: "让策划指定误差多久减半",
        body: [
          "每帧追 10%，意味着每次保留 90%。一秒更新 120 次，乘法次数是 30 帧时的四倍。要让两台设备一致，先把需求改写成时间尺度。**半衰期** h 是误差缩小到一半所需的秒数，h 必须大于零。",
          "用 q(Δt) 表示间隔 Δt 秒后保留的比例。固定目标下，先走 a 秒再走 b 秒应该和一次走完 a+b 秒相同。两次保留比例相乘，所以半个半衰期应保留 √0.5，四分之一则再开一次平方。把这种关系连续延伸就得到指数函数。"
        ],
        math: "q(a+b) = q(a)q(b)，q(h) = 1/2\nq(Δt) = 2^(−Δt/h)"
      },
      {
        title: "保留比例和追赶比例相加为一",
        body: [
          "把新误差写成 q 乘旧误差，再换回位置，就得到每帧插值的权重 α=1−q。相隔的时间越短，权重越小。Δt=0 时镜头不动，间隔很长时几乎追上目标，权重始终不超过 1。",
          "实验上方两台镜头走在相同长度的轨道上。下方橙色台阶表示每帧结算一次的固定权重，绿色曲线给出任意时刻的理论误差。白色竖线停在最后一个完整帧，两枚标记都取这一刻，因而能读出帧边界造成的差别。",
          "一个常见近似是令 α 等于常数乘帧间隔。假设常数为每秒 5，间隔 0.02 秒时得到 0.1，表现很自然。若遇到 0.4 秒的卡顿，权重变成 2，镜头会从目标的一侧冲到另一侧。即使把权重截到 1，分两帧与合成一帧的结果也可能不同。"
        ],
        math: "x₁ = g − q(g−x₀) = x₀ + (1−q)(g−x₀)"
      }
    ],
    derivation: [
      {
        title: "把半秒拆成 15 帧和 60 帧",
        body: [
          "取初始误差 10 米、半衰期 0.25 秒。30 帧设备单帧时间为 1/30 秒，代入得到每帧追约 8.83%。120 帧设备每帧只追约 2.28%。把对应的剩余比例乘完，两者都刚好减半两次。"
        ],
        math: "30 帧/s · 10 × (2^(−1/7.5))¹⁵ = 2.5 m\n120 帧/s · 10 × (2^(−1/30))⁶⁰ = 2.5 m\n固定 10% · 10 × 0.9¹⁵ ≈ 2.059 m，10 × 0.9⁶⁰ ≈ 0.018 m"
      },
      {
        title: "把旧设备喜欢的手感迁过来",
        body: [
          "美术已经调好了 60 帧下每帧 10% 的镜头。要保留这种体验，就令 1/60 秒后的剩余比例为 0.9。两边取以 2 为底的对数，指数就能移到前面，得到半衰期约 0.10965 秒。输入框取 0.11 秒即可接近原手感。"
        ],
        math: "2^(−1/(60h)) = 0.9\nh = −1 / (60 log₂ 0.9) ≈ 0.10965 s"
      }
    ],
    transfer: [
      {
        title: "在玩家移动后更新镜头",
        body: [
          "每帧先取得玩家更新后的世界位置，再在镜头更新阶段读本帧真实间隔。引擎若给毫秒，要先除以 1000。横纵轴共用一个权重，只计算一次指数。极短时间步下用 `Math.expm1(z)` 直接求 eᶻ−1，可以减少两个接近 1 的数相减造成的精度损失。",
          "推导要求每个比较区间内目标固定。移动目标在不同帧率下会被采到不同位置，仍可能有跟随差异。排查时先固定目标核对误差，再用同一段位置回放检查采样时序。切场景时若要求立即就位，可以直接把镜头放在目标上。"
        ]
      }
    ],
    snippet: `// half 为正数，dt 为非负秒数
function follow(x: number, goal: number, dt: number, half: number) {
  const exponent = -Math.LN2 * dt / half
  const weight = -Math.expm1(exponent)
  return x + (goal - x) * weight
}`,
    bridge: "镜头跟随直接求出了任意时间间隔后的状态。若手里只有重力加速度，要怎样从一帧的速度变化还原整段抛物线？",
    task: {
      goal: "把时间设为 0.60 s。让绿镜头的剩余距离在 1.20–1.30 m 内，同时橙镜头的剩余距离不超过 0.25 m。两个边界均计入。",
      hint: "10 米到 1.25 米要减半三次。先按这一条件调半衰期，再观察怎样让固定权重的镜头多更新几帧。",
      reference: { fps: 60, half: 0.2, time: 0.6 },
      check(s, r) {
        const greenReady = r.halfError >= 1.2 - epsilon && r.halfError <= 1.3 + epsilon;
        return Math.abs(s.time - 0.6) < epsilon && greenReady && r.frameError <= 0.25 + epsilon;
      },
      feedback(s, r) {
        if (Math.abs(s.time - 0.6) >= epsilon) {
          return "先把时间定位在 0.60 s。这一刻所有可选帧率都刚好完成整数帧。";
        }
        if (r.halfError < 1.2 || r.halfError > 1.3) {
          const direction = r.halfError > 1.3 ? "缩短" : "延长";
          return `绿色剩余 ${distanceText(r.halfError)}。试着${direction}半衰期。`;
        }
        return `橙色剩余 ${distanceText(r.frameError)}。保持半衰期不变，提高帧率，让它在同一时段多更新几次。`;
      },
      success: "两台镜头都到了指定位置。保持 0.60 s，继续提高帧率，只有橙色结果会改变。"
    },
    quiz: {
      question: "玩家保持静止，初始误差 8 米，半衰期 0.20 秒。两帧分别历时 0.05 和 0.15 秒，最后还差多少？",
      choices: [
        ["2 米，两帧就减半两次", "每过 0.20 秒才减半一次。试试把每帧都改成 0.20 秒，那才会得到 2 米。"],
        ["0 米，两个时间比例加起来等于 1", "0.05/0.20 和 0.15/0.20 是指数里的时间比例。把它们直接当作线性进度，会错误地认为一个半衰期能追完。"],
        ["4 米，合计刚好过了一个半衰期", "正确。保留比例为 2^(−0.25) × 2^(−0.75) = 1/2。分成多少帧都不改变这个乘积。"]
      ],
      answer: 2
    },
    repair: {
      title: "修复零时间也猛跳的镜头",
      prompt: "dt 是本帧经过的秒数且非负，half 是正的半衰期。返回插值权重，即本帧应消除的误差比例，范围为 [0,1]。",
      inputError(v) {
        if (v.half <= 0) return '半衰期必须为正，不能把一帧拆成长度为零的时间段。';
        if (v.dt < 0) return '这一帧经过的时间不能为负。';
      },
      starter: "Math.pow(0.5, dt / half)",
      solution: "1 - Math.pow(0.5, dt / half)",
      hint: "先代入 dt=0。现在的结果是保留比例，镜头要用的是它的补数。",
      cases: [
        ["半个半衰期", { dt: 0.1, half: 0.2 }, 1 - Math.SQRT1_2],
        ["暂停", { dt: 0, half: 0.3 }, 0],
        ["一个半衰期", { dt: 0.25, half: 0.25 }, 0.5],
        ["过了三次", { dt: 0.6, half: 0.2 }, 0.875],
        ["高帧率", { dt: 1 / 120, half: 0.5 }, 1 - Math.pow(2, -1 / 60)]
      ]
    },
    formula: "α = 1 − 2^(−Δt / h)，x₁ = x₀ + α(g−x₀)"
  });

  // 11 · 分别使用区间开头和结尾的速度计算位移，两条数值轨迹共享重力。
  const gravity = 10;
  const verticalSpeed = 10;

  function exactHeight(t) {
    return verticalSpeed * t - gravity * t * t / 2;
  }

  function integrateFlight(vx, hz) {
    const explicit = [[0, 0]];
    const semiImplicit = [[0, 0]];
    const dt = 1 / hz;
    let vy = verticalSpeed;
    let upper = 0;
    let lower = 0;
    for (let step = 1; step <= 2 * hz; step++) {
      upper += vy * dt;
      vy -= gravity * dt;
      lower += vy * dt;
      const x = vx * step / hz;
      explicit.push([x, upper]);
      semiImplicit.push([x, lower]);
    }
    return { explicit, semiImplicit };
  }

  function flightScreen([x, y]) {
    return [72 + 31 * x, 277 - 31 * y];
  }

  registerLesson({
    id: 11,
    name: "抛射与数值积分",
    title: "重力相同，为什么两颗弹丸落点不同？",
    intro: "一颗弹丸以 10 m/s 的竖直初速度斜向上飞，重力加速度取 10 m/s²。预览线和逐帧模拟都用了同一个重力，实战弹丸却从准星上方飞过。哪一步出了偏差？",
    concept: "projectile motion integration explicit semi-implicit Euler 抛物线 微积分 显式欧拉 半隐式欧拉",
    scene: "sky",
    controls: [
      ["vx", "水平初速度", 4, 9, 0.1, 6, "m/s"],
      ["hz", "物理更新频率", 3, 60, 1, 4, "Hz"],
      ["time", "经过时间", 0, 2, 0.01, 1, "s"]
    ],
    presets: [
      ["每秒 4 步", { vx: 6, hz: 4, time: 1 }],
      ["每秒 8 步", { vx: 6, hz: 8, time: 1 }],
      ["着地时刻", { vx: 6, hz: 4, time: 2 }]
    ],
    instruction: "切换更新频率，再播放，比较三个标记离地面的高度。",
    predict: "每秒更新 4 次，飞到第 1 秒，速度刚好水平。两种欧拉算法算出的高度会相同吗？",
    trials: [['每秒 4 步', { hz: 4 }], ['每秒 8 步', { hz: 8 }]],
    observe(r) {
      return '高度 ' + r.upper + ' / ' + r.lower + ' m';
    },
    explain: "不会。前四步用旧速度求出的高度为 6.25 米，用新速度求出 3.75 米。真实高度是 5 米。两者的竖直速度都已降到零，高度却保留了先前每步积累的误差。",
    play: "time",
    duration: 5500,
    compute(s) {
      const step = Math.floor(s.time * s.hz + epsilon);
      const t = step / s.hz;
      const x = s.vx * t;
      const y = exactHeight(t);
      const { explicit, semiImplicit } = integrateFlight(s.vx, s.hz);
      const upper = explicit[step][1];
      const lower = semiImplicit[step][1];
      const error = Math.max(Math.abs(upper - y), Math.abs(lower - y));
      let verdict;
      if (step === 0) {
        verdict = "三个标记都在发射点。白色水平线是地面，图中只比较完整的物理步。";
      } else if (lower < -epsilon) {
        verdict = `红色弹丸已在地面下方。为比较误差，这里没有提前终止轨迹。当前橙、红两种算法分别偏高和偏低约 ${fixed(error, 3)} m。`;
      } else {
        verdict = `在第 ${step} 步，旧速度法高出 ${fixed(error, 3)} m，新速度法低了同样多。保持采样时刻不变，把每秒步数翻倍，误差会减半。`;
      }
      return {
        step, t, x, y, explicit, semiImplicit, upper, lower, error,
        stats: [
          ["解析高度", `${fixed(y)} m`],
          ["先移后改速", `${fixed(upper)} m`],
          ["先改速后移", `${fixed(lower)} m`]
        ],
        calculation: `t = ${step} / ${s.hz} ≈ ${fixed(t, 4)} s，x = ${fixed(s.vx, 1)}t ≈ ${fixed(x)} m\ny = 10t − 5t² ≈ ${fixed(y, 3)} m\n单侧累计偏差 = 5t / ${s.hz} ≈ ${fixed(error, 3)} m`,
        verdict
      };
    },
    draw(p, s, r) {
      p.grid(flightScreen([0, 0]), 31);
      p.label([21, 23], "绿 · 解析轨迹", mint, "left");
      p.label([360, 23], "橙 · 先移后改速", amber);
      p.label([699, 23], "红 · 先改速后移", red, "right");
      p.arrow([72, 390], [72, 51], white, 1.8);
      p.arrow([72, 277], [671, 277], white, 1.8);
      p.label([17, 69], "y / m", white, "left", 16);
      for (const y of [-3, 0, 5]) {
        p.label([54, flightScreen([0, y])[1]], String(y), white, "right", 16);
      }
      for (const x of [0, 4, 8, 12, 14, 18]) {
        const axisX = flightScreen([x, 0])[0];
        if (x > 0 && x !== 14) {
          p.line([axisX, 285], [axisX, 396], guide, 1.5, [5, 6]);
        }
        p.line([axisX, 271], [axisX, 283], white, 1.5);
        const color = x === 14 ? lilac : white;
        p.label([axisX, 418], String(x), color, "center", 16);
      }
      p.label([703, 418], "x / m", white, "right", 16);
      const target = flightScreen([14, 0]);
      p.line(target, [target[0], 396], lilac, 2, [5, 6]);
      p.sprite("target", target, 0.95);
      const actual = [];
      for (let i = 0; i <= 120; i++) {
        const t = i / 60;
        actual.push(flightScreen([s.vx * t, exactHeight(t)]));
      }
      const upperPath = r.explicit.map(flightScreen);
      const lowerPath = r.semiImplicit.map(flightScreen);
      p.poly([...upperPath, ...lowerPath.slice().reverse()], "#c6a3ff16");
      p.path(upperPath, amber, 2.5, [8, 4]);
      p.path(lowerPath, red, 2.5, [4, 4]);
      p.path(actual, mint, 3);
      if (s.hz <= 12) {
        for (let i = 1; i < upperPath.length; i++) {
          p.circle(upperPath[i], 3, amber);
          p.circle(lowerPath[i], 3, red);
        }
      }
      const upper = upperPath[r.step];
      const lower = lowerPath[r.step];
      const exact = flightScreen([r.x, r.y]);
      p.line(upper, lower, white, 1.8, [4, 3]);
      p.circle(upper, 11, "#ffc66d3d", amber, 3);
      p.circle(lower, 8, "#ff859644", red, 3);
      p.circle(exact, 5.5, mint, white, 1.5);
    },
    lecture: [
      {
        title: "从每秒变快多少，到一帧走多远",
        body: [
          "取发射点为原点，向右为 +x，向上为 +y。忽略空气阻力，把弹丸当作一个点。水平方向没有力，速度 vₓ 恒定。竖直方向受重力，速度每秒减少 10 m/s。图中的绿线表示这些假设下直接算出的连续轨迹，白线表示地面。",
          "已知的加速度告诉你速度的变化率，速度又是位置的变化率。这种瞬时变化率叫**导数**。游戏要画出弹丸，得从变化率反推某段时间内的总变化量。把无数个很短时间段里的微小变化加起来，就引出了**积分**。"
        ],
        math: "dx/dt = vₓ，dy/dt = vᵧ，dvᵧ/dt = −g"
      },
      {
        title: "速度图的面积就是位移",
        body: [
          "想象横轴为秒、纵轴为竖直速度的图。若一小段时间 Δt 内速度固定为 v，矩形的面积 vΔt 就是位移，单位是米。速度低于零时，带符号面积为负，弹丸向下移动。",
          "恒定重力让速度图成为斜直线，一步的准确面积是梯形。平均速度等于起、末速度的算术平均。把末速度 v−gΔt 代入，就得到常见的二分之一。这种从初值和时间直接算出状态的表达式叫**解析解**。"
        ],
        math: "Δy = [v + (v−gΔt)] Δt / 2\n      = vΔt − gΔt² / 2"
      },
      {
        title: "更新顺序怎样改变落点",
        body: [
          "风、推力和碰撞都可能随状态改变，很难提前写出全程的位置公式。此时可以按有限步长逐步累加，称为**数值积分**。物理更新频率 f 的单位 Hz 表示每秒更新几次，固定步长 Δt=1/f。",
          "**显式欧拉法**先按旧速度移动，再更新速度，等于拿梯形左侧的高度画矩形。**半隐式欧拉法**先更新速度，再按新速度移动，取的是右侧高度。这里速度一直下降，左端总偏高，右端总偏低，弹丸开始下落后仍然如此。"
        ],
        math: "橙 · y₁ = y₀ + v₀Δt，v₁ = v₀−gΔt\n红 · v₁ = v₀−gΔt，y₁ = y₀ + v₁Δt"
      }
    ],
    derivation: [
      {
        title: "核对第一步和最高点",
        body: [
          "每秒 4 步，单步 0.25 秒。竖直速度从 10 变成 7.5 m/s。橙色算法上升 2.5 米，红色上升 1.875 米，梯形面积恰在两者中间。每一步两侧多算或少算的都是同样大小的三角形。",
          "飞满 1 秒的四步里，速度依次经过 10、7.5、5、2.5、0。此刻竖直速度为零。将前四项或后四项各自求和后乘以步长，就能独立复核两个数值高度。"
        ],
        math: "第 1 步 · Δy = (10+7.5) × 0.25 / 2 = 2.1875 m\n第 4 步 · 解析 5 m，橙 6.25 m，红 3.75 m"
      },
      {
        title: "算出误差预算需要多少步",
        body: [
          "单步三角形的底是 Δt，高是 gΔt，面积与步长平方成正比。给定总时间 t，步长减半，单步误差变为四分之一，但步数加倍，所以累计误差只减半。这个结论比较的是相同物理时刻，且仅适用于这里的恒定加速度模型。",
          "令 y=0，得到 t=0 和 t=2 两个根。后一个是重新触地的时刻，水平落点为 2vₓ。若此时单侧偏差最多允许 0.25 米，就要有 10/f ≤ 0.25，即每秒至少 40 步。"
        ],
        math: "单步偏差 = gΔt² / 2\n累计偏差 = (t / Δt) × gΔt² / 2 = gt / (2f)"
      }
    ],
    transfer: [
      {
        title: "先让准星和实战遵守同一模型",
        body: [
          "只受恒定重力时，每步补上半个加速度项就能消除这里的离散偏差。若真实战斗还施加阻力，预览线也要复用同样的更新顺序、步长和初始速度。记录每步的位置、速度和时间，找出两条路径开始分叉的那一步。",
          "实验只展示最后一个完整物理步，并继续画出地下轨迹供比较。实际命中要在两个采样点之间检测交点。提高更新频率会增加计算次数，即使轨迹完全准确，单看帧末位置也可能让高速弹丸穿过障碍。"
        ]
      }
    ],
    snippet: `type ProjectileBody = { x: number; y: number; vx: number; vy: number }

// 坐标向上为正，g 为重力大小，dt 用秒
function advance(body: ProjectileBody, dt: number, g: number) {
  const initialVy = body.vy
  body.x += body.vx * dt
  body.y += initialVy * dt - 0.5 * g * dt * dt
  body.vy = initialVy - g * dt
}`,
    bridge: "重力在整段飞行中保持不变。若加速度随偏移和速度一起变化，又怎样让被撞开的镜头自然回到目标？",
    task: {
      goal: "在 2.00 s 触地时，解析落点距 14 m 旗标的水平误差不超过 0.10 m。两种欧拉法与解析解的高度差都不得超过 0.25 m。",
      hint: "水平速度乘以 2 秒就是落点。单侧高度偏差为 gt/(2f)，先代入 g 和 t，再求更新频率的下限。",
      reference: { vx: 7, hz: 40, time: 2 },
      check(s, r) {
        const hitFlag = Math.abs(r.x - 14) <= 0.1 + epsilon;
        return Math.abs(s.time - 2) < epsilon && hitFlag && r.error <= 0.25 + epsilon;
      },
      feedback(s, r) {
        if (Math.abs(s.time - 2) >= epsilon) {
          return "把时间移到 2.00 s，检查解析轨迹再次与地面相交的位置。";
        }
        if (Math.abs(r.x - 14) > 0.1 + epsilon) {
          return `解析落点在 ${fixed(r.x)} m。调整水平速度，频率只影响本实验中的高度偏差。`;
        }
        return `水平落点合格，单侧高度偏差仍有 ${fixed(r.error, 3)} m。增加每秒物理步数，缩小积分步长。`;
      },
      success: "解析落点已对准旗标，两种积分误差也都在预算内。现在可以权衡更新频率和每帧工作量了。"
    },
    quiz: {
      question: "在相同的第 1 秒比较，把物理更新频率从 4 Hz 提到 8 Hz，显式欧拉的累计高度偏差会怎样？",
      choices: [
        ["从 1.25 m 降到 0.625 m", "正确。每步只剩四分之一的偏差，但累计步数增加一倍。8 步后的高度应为 5.625 m。"],
        ["从 1.25 m 降到 0.3125 m", "四分之一对应单步偏差。相同的 1 秒里要多做一倍步数，再把结果乘 2。"],
        ["变成 0，因为这时竖直速度为 0", "竖直速度为零表示此刻高度不再增加。先前多走的位移仍在，切到 8 步预设核对高度。"]
      ],
      answer: 0
    },
    repair: {
      title: "补回一帧里漏算的三角形",
      prompt: "向上为正。y 是初始高度，vy 是初始竖直速度，g 是非负的重力大小，dt 是非负秒数。返回恒定重力下这一步结束时的准确高度。",
      inputError(v) {
        if (v.g < 0 || v.dt < 0) return '本题的 g 表示重力大小，g 和 dt 均不能为负。';
      },
      starter: "y + (vy - g * dt) * dt",
      solution: "y + vy * dt - 0.5 * g * dt * dt",
      hint: "当前代码拿末速度代表了整帧。恒定重力下，平均速度等于初速度与末速度之和的一半。",
      cases: [
        ["首个物理步", { y: 0, vy: 10, g: 10, dt: 0.25 }, 2.1875],
        ["时间暂停", { y: 7, vy: -3, g: 9.8, dt: 0 }, 7],
        ["从高处下落", { y: 5, vy: -2, g: 10, dt: 0.5 }, 2.75],
        ["零重力", { y: -3, vy: 4, g: 0, dt: 1.5 }, 3],
        ["跨过最高点", { y: 3, vy: 2, g: 8, dt: 1 }, 1]
      ]
    },
    formula: "y = y₀ + v₀t − gt²/2，欧拉高度偏差 = ±gtΔt/2"
  });

  // 12 · 目标固定为 4 米，初始位置和速度均为零。三种阻尼都用解析解。
  const springGoal = 4;

  function springAt(time, omega, zeta) {
    const u = omega * time;
    let remaining;
    let velocity;
    if (zeta < 1) {
      const d = Math.sqrt(1 - zeta * zeta);
      const decay = Math.exp(-zeta * u);
      const sine = Math.sin(d * u) / d;
      remaining = decay * (Math.cos(d * u) + zeta * sine);
      velocity = springGoal * omega * decay * sine;
    } else if (zeta === 1) {
      const decay = Math.exp(-u);
      remaining = (1 + u) * decay;
      velocity = springGoal * omega * u * decay;
    } else {
      const d = Math.sqrt(zeta * zeta - 1);
      const slow = zeta - d;
      const fast = zeta + d;
      const slowDecay = Math.exp(-slow * u);
      const fastDecay = Math.exp(-fast * u);
      remaining = (fast * slowDecay - slow * fastDecay) / (fast - slow);
      velocity = springGoal * omega * (slowDecay - fastDecay) / (fast - slow);
    }
    const error = springGoal * remaining;
    return { position: springGoal - error, velocity, error };
  }

  function springPeak(zeta) {
    if (zeta >= 1) {
      return 0;
    }
    return Math.exp(-Math.PI * zeta / Math.sqrt(1 - zeta * zeta));
  }

  function springKind(zeta) {
    if (zeta === 0) {
      return "无阻尼";
    }
    if (zeta < 1) {
      return "欠阻尼";
    }
    if (zeta === 1) {
      return "临界阻尼";
    }
    return "过阻尼";
  }

  function drawSpring(p, x, velocity) {
    p.line([88, 109], [636, 109], guide, 5);
    for (let meter = 0; meter <= 8; meter++) {
      const tick = 88 + meter * 68.5;
      p.line([tick, 108], [tick, 117], white, 1.5);
    }
    p.line([362, 56], [362, 131], lilac, 2, [4, 4]);
    p.label([362, 148], "目标 4 m", lilac, "center", 16);
    p.label([88, 125], "0", white, "center", 14);
    p.label([636, 125], "8 m", white, "center", 14);
    p.line([29, 74], [29, 115], blue, 5);
    const coils = [[29, 94], [40, 94]];
    for (let i = 1; i < 18; i++) {
      const y = i % 2 === 0 ? 83 : 105;
      coils.push([40 + (x - 61) * i / 18, y]);
    }
    coils.push([x - 21, 94], [x - 15, 94]);
    p.path(coils, blue, 2.5);
    camera(p, x, 94, mint);
    p.arrow([x, 60], [x + 2 * velocity, 60], mint, 3);
  }

  registerLesson({
    id: 12,
    name: "弹簧与阻尼",
    title: "怎样让镜头迅速归位又不反复晃动？",
    intro: "镜头被击退 4 米，从静止开始恢复。你想给重击留一点回弹，又要让瞄准镜迅速稳定。把镜头想成弹簧上的滑块，哪些参数决定回弹幅度和归位时间？",
    concept: "damped harmonic oscillator spring damping ratio critical damping overshoot 简谐振动 临界阻尼 超调",
    scene: "grid",
    controls: [
      ["zeta", "阻尼比 ζ", 0, 2, 0.05, 0.25, ""],
      ["omega", "固有角频率 ω", 2, 10, 0.1, 5, "rad/s"],
      ["time", "经过时间", 0, 4, 0.01, 0.65, "s"]
    ],
    presets: [
      ["欠阻尼", { zeta: 0.25, omega: 5, time: 0.65 }],
      ["临界阻尼", { zeta: 1, omega: 5, time: 0.65 }],
      ["过阻尼", { zeta: 1.7, omega: 5, time: 0.65 }]
    ],
    instruction: "固定 ω，切换三种阻尼，观察过线次数和归位速度。",
    predict: "同样从静止出发，ω=5 rad/s，把阻尼比从 1 加到 1.7，镜头会更早接近目标吗？",
    trials: [['阻尼比 1', { zeta: 1 }], ['阻尼比 1.7', { zeta: 1.7 }]],
    observe(r) {
      return '位置 ' + MathLab.format(r.position) + ' m';
    },
    explain: "不会。0.65 秒时，临界阻尼已到约 3.34 米，过阻尼仍在约 2.45 米。阻力太大会压低向目标移动的速度。把 ζ 调到 0，镜头将持续往返，无法自行停稳。",
    play: "time",
    duration: 6500,
    compute(s) {
      const current = springAt(s.time, s.omega, s.zeta);
      const critical = springAt(s.time, s.omega, 1);
      const overshoot = springPeak(s.zeta);
      const regime = springKind(s.zeta);
      const acceleration = s.omega * s.omega * current.error - 2 * s.zeta * s.omega * current.velocity;
      let verdict;
      if (s.zeta === 0) {
        verdict = "无阻尼时，动能和弹性势能来回转换。镜头会在 0 m 与 8 m 之间不断往返。";
      } else if (s.zeta < 1) {
        const firstPeak = Math.PI / (s.omega * Math.sqrt(1 - s.zeta * s.zeta));
        verdict = `欠阻尼会越过目标。首次峰值出现在 ${fixed(firstPeak, 3)} s，达到 ${fixed(springGoal * (1 + overshoot), 3)} m，之后摆幅逐渐缩小。`;
      } else if (s.zeta === 1) {
        verdict = "当前轨迹与临界参考线重合。在相同固有角频率和零初速下，这是不会越过目标的最快响应。";
      } else {
        verdict = `过阻尼抑制了回弹，也让镜头靠近目标更慢。相同时刻的临界阻尼镜头位于 ${fixed(critical.position, 3)} m。`;
      }
      return {
        ...current, critical, overshoot, regime, acceleration,
        stats: [
          ["位置", `${fixed(current.position, 3)} m`],
          ["速度", `${fixed(current.velocity, 3)} m/s`],
          ["全程最大超调", `${fixed(100 * overshoot, 2)}%`]
        ],
        calculation: `${regime} · ωt = ${fixed(s.omega, 1)} × ${fixed(s.time)} = ${fixed(s.omega * s.time, 3)}\n目标 − 当前位置 = ${fixed(current.error, 4)} m\na = ω²(4 − x) − 2ζωv ≈ ${fixed(acceleration, 3)} m/s²`,
        verdict
      };
    },
    draw(p, s, r) {
      p.label([22, 24], `${r.regime} · ζ = ${fixed(s.zeta)}`, mint, "left");
      p.label([698, 24], "橙色虚线 · 临界 ζ = 1", amber, "right");
      drawSpring(p, 88 + r.position * 68.5, r.velocity);
      const project = timeline(p, 4, 8, "位置 / m");
      const curve = [];
      const reference = [];
      for (let i = 0; i <= 320; i++) {
        const t = i / 80;
        curve.push(project(t, springAt(t, s.omega, s.zeta).position));
        reference.push(project(t, springAt(t, s.omega, 1).position));
      }
      p.line(project(0, 4), project(4, 4), lilac, 1.8, [5, 5]);
      p.path(curve, mint, 3.5);
      p.path(reference, amber, 2, [8, 6]);
      p.line(project(s.time, 0), project(s.time, 8), white, 1.8, [4, 5]);
      p.circle(project(s.time, r.critical.position), 8, "#ffc66d33", amber, 2.5);
      p.circle(project(s.time, r.position), 5.5, mint, white, 1.5);
    },
    lecture: [
      {
        title: "给镜头保留速度",
        body: [
          "第十课的指数跟随只记住位置。镜头一接近目标，下一步就自然缩短。若要让重击有惯性，镜头穿过目标时还得带着速度。我们给它增加状态 v，再用加速度改变 v，这就和上一课抛射的运动结构接上了。",
          "设镜头位置 x、目标 g 都用米，向右为正。把镜头理想化为质量 m 的滑块，平衡点在 g。偏得越远，拉回的力越大。设刚度为 k，弹力就是 k(g−x)。到达平衡点时弹力消失，滑块却可能因为已有速度继续向前。"
        ]
      },
      {
        title: "让阻力带走能量",
        body: [
          "加一个始终与速度反向的力 −cv，c 是非负的阻尼系数。速度越快，制动越强。这个力做功的瞬时功率为 −cv²，永远不会给系统增加能量。只要 c 大于零，每次越过目标后，滑块能跑出去的距离就比上次短。",
          "用总力除以质量得到加速度。整理后只剩两个独立参数。**固有角频率** ω 描述无阻尼时振动有多快，单位 rad/s，一圈是 2π 弧度。**阻尼比** ζ 把当前阻力与刚好消除往复摆动的临界阻力比较，没有单位。"
        ],
        math: "ma = k(g−x) − cv\nω = √(k/m)，ζ = c / (2√(km))\na = ω²(g−x) − 2ζωv"
      },
      {
        title: "分开调节回弹幅度和动作时长",
        body: [
          "图中的滑块从 x=0 静止出发，目标固定在 4 米。绿色箭头表示速度，紫线标记目标。下图把整段运动按时间铺开，橙色虚线始终取相同 ω 的临界解。**超调**是越过目标的最大距离除以初始距离，显示的是完整响应的峰值，即使峰值在播放窗口以外也会计入。",
          "ζ=0 时没有能量损失。0<ζ<1 时会回弹，称为欠阻尼。ζ=1 时临界，ζ>1 时过阻尼。以这里的初值，后两者都从下方接近目标。保持 ζ，增大 ω 会压缩整条曲线的时间尺度，第一峰的高度不变。"
        ]
      }
    ],
    derivation: [
      {
        title: "为什么分界点恰好是 1",
        body: [
          "以偏移 e=x−g 为未知量。目标不动时，e 的前两阶导数就是速度和加速度。尝试指数形式 e=A exp(λt)，因为指数每次求导只多乘一个 λ。代入并约去公共因子，得到关于 λ 的二次方程。",
          "ζ 小于 1 时根含虚部，对应正弦和余弦摆动。大于 1 时得到两个负实根，其中慢的一项会拖长尾部。等于 1 时两根重合，解的第二项需要乘以 t。这就是三个响应形状的来源。"
        ],
        math: "e″ + 2ζωe′ + ω²e = 0\nλ² + 2ζωλ + ω² = 0\nλ = ω(−ζ ± √(ζ²−1))"
      },
      {
        title: "手算临界镜头的位置与速度",
        body: [
          "临界时写成 e=(A+Bt)exp(−ωt)。代入初始位置得 A=−4，代入初速 0 得 B=ωA。选 ω=5 rad/s，0.2 秒后 ωt=1，镜头到了约 1.057 米，速度约为 7.358 m/s。把时间拨到这里，可以同时核对两项。"
        ],
        math: "x = 4 − 4(1+ωt) exp(−ωt)\nv = 4ω²t exp(−ωt)\nx(0.2) = 4−8/exp(1)，v(0.2) = 20/exp(1)"
      },
      {
        title: "从第一次停顿算回弹量",
        body: [
          "欠阻尼时令 d=√(1−ζ²)。用相同初值定出正弦和余弦的系数后，速度与 sin(dωt) 成正比。第一次到顶时角度是 π，正弦为零，余弦为 −1。此时超调只剩指数衰减项。ζ 取 0.25 时约为 44.4%，峰值约 5.78 米。"
        ],
        math: "e = −4 exp(−ζωt) [cos(dωt) + (ζ/d) sin(dωt)]\nt峰 = π / (ωd)，超调 = exp(−πζ/d)"
      }
    ],
    transfer: [
      {
        title: "接到真实镜头前先测一次突变",
        body: [
          "固定目标并保留当前速度，可以直接用临界解推进一帧。下面的实现允许任意初速，复用同一个衰减系数。若跟随目标突然移动，每帧用新的目标重算偏移，别把上帧速度清零。初速很大时，即使临界阻尼也可能越过目标。",
          "先回放一次目标瞬移，记录最大超调、指定时刻的误差和速度，再用不同帧间隔复验。若改用上一课的欧拉积分，较大的 ω 和过长的步长可能令模拟发散。此时先和解析轨迹对照，区分参数问题与积分误差。"
        ]
      }
    ],
    snippet: `// 目标在本次时间步内固定，omega > 0，dt 以秒计
function criticalStep(x: number, v: number, goal: number,
                      omega: number, dt: number) {
  const offset = x - goal
  const b = v + omega * offset
  const decay = Math.exp(-omega * dt)
  const nextX = goal + (offset + b * dt) * decay
  const nextV = (v - omega * b * dt) * decay
  return { x: nextX, v: nextV }
}`,
    bridge: "速度很快时，物体上一帧在墙前，下一帧已经到了墙后。把这两个位置连成线段，怎样判断途中是否擦到了障碍物？",
    task: {
      goal: "在 1.00 s 时，位置与 4 m 目标相差不超过 0.10 m，速度绝对值不超过 0.50 m/s，且全程最大超调不超过 5%。",
      hint: "先用阻尼比限制超调，再增大固有角频率来缩短响应时间。既要接近目标，也要检查是否仍在高速穿过。",
      reference: { zeta: 1, omega: 6, time: 1 },
      check(s, r) {
        const inPlace = Math.abs(r.error) <= 0.1 + epsilon;
        const slowEnough = Math.abs(r.velocity) <= 0.5 + epsilon;
        return Math.abs(s.time - 1) < epsilon && inPlace && slowEnough && r.overshoot <= 0.05 + epsilon;
      },
      feedback(s, r) {
        if (Math.abs(s.time - 1) >= epsilon) {
          return "先把经过时间调到 1.00 s。";
        }
        if (r.overshoot > 0.05 + epsilon) {
          return `全程超调为 ${fixed(100 * r.overshoot, 2)}%。增大阻尼比，先把第一峰的高度压下来。`;
        }
        if (Math.abs(r.error) > 0.1 + epsilon) {
          return `距目标还差 ${fixed(Math.abs(r.error), 3)} m。尝试提高 ω，或让过大的阻尼比接近 1。`;
        }
        return `位置已达标，但速度大小仍有 ${fixed(Math.abs(r.velocity), 3)} m/s。留意当前曲线的斜率。`;
      },
      success: "位置、速度和全程超调均已达标。保持这三个要求，你还可以寻找略带回弹的另一组解。"
    },
    quiz: {
      question: "目标静止，镜头正以 3 m/s 向右穿过目标，ζ 和 ω 都为正。此刻速度和加速度分别朝哪边？",
      choices: [
        ["速度与加速度都为零", "到达目标只会让弹力为零。已积累的速度不会瞬间消失，阻尼此时仍在制动。"],
        ["速度向右，加速度向左", "正确。弹力为零，只剩 −2ζωv。它会逐步降低向右的速度，随后镜头可能折返。"],
        ["速度向右，加速度也向右", "加速度决定速度接下来怎样变。阻力和速度相反，若写成同号，系统反而会被不断加速。"]
      ],
      answer: 1
    },
    repair: {
      title: "修复越晃越大的镜头",
      prompt: "x 是当前位置，goal 是固定目标，v 为带符号速度，omega 为正的固有角频率，zeta 是非负阻尼比。返回向右为正的瞬时加速度。",
      inputError(v) {
        if (v.omega <= 0 || v.zeta < 0) return '角频率 omega 应为正，阻尼比 zeta 应非负。';
      },
      starter: "omega * omega * (goal - x) + 2 * zeta * omega * v",
      solution: "omega * omega * (goal - x) - 2 * zeta * omega * v",
      hint: "令 x 等于 goal，弹力就消失了。检查剩下的加速度和非零速度相乘后是否为非正值。",
      cases: [
        ["弹力与阻力同时存在", { x: 1, goal: 4, v: 2, omega: 3, zeta: 0.5 }, 21],
        ["向右穿越", { x: 4, goal: 4, v: 3, omega: 5, zeta: 1 }, -30],
        ["向左穿越", { x: 2, goal: 2, v: -2, omega: 4, zeta: 1.5 }, 24],
        ["无阻尼", { x: 5, goal: 1, v: -7, omega: 2, zeta: 0 }, -16],
        ["静止平衡", { x: -1, goal: -1, v: 0, omega: 8, zeta: 0.3 }, 0]
      ]
    },
    formula: "a = ω²(g−x) − 2ζωv"
  });
})();
