'use strict';

(() => {
  const mint = '#65e8c2';
  const blue = '#87baff';
  const gold = '#ffc66d';
  const red = '#ff8596';
  const lilac = '#c6a3ff';
  const white = '#f2f7ff';

  // 保持同一组小误差，三个预设间只改变离群点或转向后的运动。
  const noise = [0.1, -0.2, 0.1, 0, 0.1, -0.2, 0.1];
  const nextT = 0.7;

  function fmt(value, places = 3) {
    return String(Number(value.toFixed(places)));
  }

  function actualPosition(index, after) {
    if (index <= 4) return 1.5 + 0.5 * index;
    return 3.5 + (index - 4) * after / 10;
  }

  function measure(s) {
    const samples = [];
    for (let i = 0; i < noise.length; i++) {
      let x = actualPosition(i, s.after) + noise[i];
      if (i === 6) x += s.fault;
      samples.push({ t: i / 10, x });
    }
    return samples;
  }

  // 输入仅含选中的历史观测值。用于复盘的真实轨迹不参与拟合。
  function fit(samples) {
    let sumT = 0;
    let sumX = 0;
    for (const point of samples) {
      sumT += point.t;
      sumX += point.x;
    }
    const meanT = sumT / samples.length;
    const meanX = sumX / samples.length;
    let timeSq = 0;
    let cross = 0;
    for (const point of samples) {
      const dt = point.t - meanT;
      timeSq += dt * dt;
      cross += dt * (point.x - meanX);
    }
    // 本实验至少有两个不同时间戳，因此 timeSq 严格为正。
    const speed = cross / timeSq;
    const intercept = meanX - speed * meanT;
    const predicted = meanX + speed * (nextT - meanT);
    let loss = 0;
    for (const point of samples) {
      const residual = point.x - (intercept + speed * point.t);
      loss += residual * residual;
    }
    const rmse = Math.sqrt(loss / samples.length);
    return { meanT, meanX, timeSq, cross, speed, intercept, predicted, rmse };
  }

  function experiment(s) {
    const samples = measure(s);
    const first = samples.length - s.count;
    const model = fit(samples.slice(first));
    const actual = actualPosition(7, s.after);
    const error = Math.abs(model.predicted - actual);
    const speedError = Math.abs(model.speed - s.after);
    let reason = '蓝点到直线的竖直距离衡量过去的拟合偏差，末端两种标记的间距衡量下一次预测偏差。';
    if (s.count === 2) {
      reason = '两点必定能连成直线，历史残差为零。测量误差也跟着进入斜率，下一步的误差仍可能很大。';
    } else if (s.fault === 0 && s.count === 3) {
      reason = '最近三包覆盖了从 400 ms 起的匀速运动。这组小误差恰好互相抵消，速度估计和下一步预测都准确。';
    } else if (s.after < 0 && s.count > 3 && s.fault === 0) {
      reason = '角色已向左走，窗口里仍有向右走的历史。匀速模型只能拟合折中的速度，缩短窗口试试。';
    } else if (s.after === 5 && s.count === 7 && s.fault === 0) {
      reason = '七个测量值有起伏，但这组误差在线性趋势上相互抵消。模型正确预测了 5 m 的落点。';
    } else if (Math.abs(s.fault) >= 0.4) {
      reason = '末包离时间均值较远，额外偏差会同时拉动斜率和截距。保持其他条件不动，把末包偏差调回零再比较。';
    }
    return {
      ...model, samples, first, actual, error, speedError,
      stats: [
        ['估计速度', fmt(model.speed, 2) + ' m/s'],
        ['历史均方根误差', fmt(model.rmse) + ' m'],
        ['下次预测误差', fmt(error) + ' m']
      ],
      calculation: 'v = ' + fmt(model.cross, 4) + ' / ' + fmt(model.timeSq, 4) + ' ≈ ' + fmt(model.speed, 4) + ' m/s' +
        '\nb = ' + fmt(model.meanX, 4) + ' − (' + fmt(model.speed, 4) + ') × ' + fmt(model.meanT) + ' ≈ ' + fmt(model.intercept, 4) + ' m' +
        '\nx̂(0.7) ≈ ' + fmt(model.intercept, 4) + ' + 0.7 × (' + fmt(model.speed, 4) + ') ≈ ' + fmt(model.predicted, 4) + ' m',
      verdict: reason
    };
  }

  function timeX(i) {
    return 78 + 80 * i;
  }

  function positionY(position) {
    return 286 - 30 * position;
  }

  function chartGrid(p, first) {
    p.label([24, 24], '● 位置样本', blue, 'left', 17);
    p.label([269, 24], '━ 匀速拟合', mint, 'center', 17);
    p.label([446, 24], '◇ 下一包预测', lilac, 'center', 17);
    p.label([694, 24], '● 真实位置', gold, 'right', 17);
    const start = timeX(first) - 18;
    const now = timeX(6);
    p.poly([[start, 51], [now, 51], [now, 286], [start, 286]], mint + '0d');
    p.poly([[now, 51], [662, 51], [662, 286], [now, 286]], lilac + '12');
    for (let i = 0; i <= 7; i++) {
      const x = timeX(i);
      p.line([x, 51], [x, 286], blue + '3b', 1.2);
      p.label([x, 306], i * 100 + ' ms', white, 'center', 15);
    }
    for (let m = 0; m <= 7; m++) {
      const y = positionY(m);
      p.line([61, y], [662, y], blue + '39', 1);
      if (m % 2 === 0) p.label([49, y], m + ' m', white, 'right', 16);
    }
    p.line([start, 50], [start, 286], mint + '91', 1.6, [4, 5]);
    p.line([now, 50], [now, 286], blue + '9e', 1.8, [5, 5]);
  }

  function comparePositions(p, r) {
    // 下方把时间固定在第 700 毫秒，改用同一把水平米尺比较两个位置。
    const ghost = 166 + 68 * r.predicted;
    const actual = 166 + 68 * r.actual;
    p.line([24, 330], [696, 330], blue + '51', 1.5);
    for (const y of [365, 421]) {
      p.line([166, y], [684, y], '#23374d', 6);
      for (let i = 0; i <= 7; i++) {
        const x = 166 + 68 * i;
        p.line([x, y - 5], [x, y + 5], blue + '87', 1.5);
      }
    }
    p.line([ghost, 365], [ghost, 383], lilac, 2);
    p.line([actual, 383], [actual, 421], gold, 1.5, [4, 5]);
    if (r.error > 1e-8) {
      p.line([ghost, 383], [actual, 383], red, 2);
      p.line([ghost, 379], [ghost, 387], red, 2);
      p.line([actual, 379], [actual, 387], red, 2);
    }
    p.circle([ghost, 365], 6, lilac, '#101828', 1.5);
    p.poly([[ghost, 335], [ghost + 12, 348], [ghost, 361], [ghost - 12, 348]], '#613ea8', lilac, 2);
    p.poly([[ghost, 337], [ghost + 4, 347], [ghost, 357], [ghost - 4, 347]], '#ecdbff');
    p.sprite('hero', [actual, 421], 0.76, r.actual < 3.5);
    p.label([22, 357], '预测  ' + fmt(r.predicted) + ' m', lilac, 'left', 17);
    p.label([22, 412], '实际  ' + fmt(r.actual) + ' m', gold, 'left', 17);
  }

  function draw(p, s, r) {
    chartGrid(p, r.first);
    const fitted = i => [timeX(i), positionY(r.intercept + r.speed * i / 10)];
    const truth = [timeX(7), positionY(r.actual)];
    const prediction = [timeX(7), positionY(r.predicted)];
    p.path([
      [timeX(0), positionY(1.5)], [timeX(4), positionY(3.5)], truth
    ], gold + 'b3', 2, [6, 5]);
    p.line(fitted(r.first), fitted(6), mint, 3);
    p.line(fitted(6), prediction, lilac, 3, [7, 5]);
    for (let i = 0; i < r.samples.length; i++) {
      const point = [timeX(i), positionY(r.samples[i].x)];
      if (i < r.first) {
        p.circle(point, 5, '#142235', '#71869f', 1.8);
        continue;
      }
      const linePoint = fitted(i);
      p.line(linePoint, point, red, 3);
      p.line([linePoint[0] - 5, linePoint[1]], [linePoint[0] + 5, linePoint[1]], mint, 2);
      if (i === 6) {
        p.handle(point, blue);
      } else {
        p.circle(point, 6, blue, '#10233a', 2);
      }
    }
    const [x, y] = prediction;
    p.poly([[x, y - 11], [x + 11, y], [x, y + 11], [x - 11, y]], lilac + '26', lilac, 2.5);
    p.circle(truth, 6, gold, '#2b241e', 2);
    comparePositions(p, r);
  }

  registerLesson({
    id: 20,
    name: '最小二乘与位置预测',
    title: '下一包还没到，远处的角色会走到哪？',
    intro: '队友沿路线移动，客户端每 100 ms 收到一次位置。已有七次测量，误差有正有负。能否从最近几包估计速度，预测 700 ms 时角色在路上的位置？',
    concept: 'Least squares · linear regression · extrapolation · residual · orthogonal projection',
    scene: 'grid',
    controls: [
      ['count', '最近样本数', 2, 7, 1, 7, '包'],
      ['fault', '末包额外偏差', -1, 1, 0.05, 0.7, 'm'],
      ['after', '400 ms 后速度', -5, 5, 0.5, 5, 'm/s']
    ],
    presets: [
      ['平稳前行', { count: 7, fault: 0, after: 5 }],
      ['末包偏高', { count: 7, fault: 0.7, after: 5 }],
      ['急转回头', { count: 7, fault: 0, after: -5 }]
    ],
    instruction: '上下拖蓝圈改变末包，点早期样本或播放来调整拟合窗口。',
    predict: '切到「急转回头」，只保留最后两包。直线穿过了两个样本，预测也一定准确吗？',
    trials: [['最后两包', { count: 2, fault: 0, after: -5 }], ['最后三包', { count: 3, fault: 0, after: -5 }]],
    observe(r) {
      return '预测 ' + MathLab.format(r.predicted) + ' m · 误差 ' + MathLab.format(r.error) + ' m';
    },
    explain: '500 ms 和 600 ms 两包分别报 2.8 m、2.6 m。连线速度为 −2 m/s，预测 2.4 m。实际速度为 −5 m/s，下一刻只到 2 m。加入 400 ms 的样本反而能消掉这次偏差。',
    play: 'count',
    duration: 5500,
    drag(s, x, y) {
      if (x < timeX(5.5)) {
        const first = Math.round((x - timeX(0)) / 80);
        return { count: 7 - first };
      }
      const desired = (286 - y) / 30;
      const base = actualPosition(6, s.after) + noise[6];
      return { fault: desired - base };
    },
    compute: experiment,
    draw,
    lecture: [
      {
        title: '一条路线，还缺少时间信息',
        body: [
          '寻路系统知道队友可以从哪条路走过来。网络同步还要回答另一个问题，画面更新到这一刻时，他走到哪里了？把一段直路当成数轴，向右为正。起点坐标是 1.5 米，初速度为每秒 5 米，第 400 毫秒后允许改变速度。',
          '蓝点是客户端拿到的带时间戳的位置，灰点是当前窗口舍弃的旧包。金色轨迹由模拟器保留，专门用来核对答案。模型看不到未来，只能用截至 600 毫秒的蓝点向外推一步。这种超出已知区间的估计叫**外推**。'
        ]
      },
      {
        title: '怎样给一条候选直线打分？',
        body: [
          '短时间内先假设速度 v 恒定，位置就能写成 x̂(t) = b + vt。b 表示这条线延伸到零时刻的位置。每个测量值与直线在同一时刻的差叫**残差**。时间戳已知，关心的是沿路差了多少米，所以图中量竖直距离。',
          '直接把残差相加会让正负错误抵消。取绝对值可以解决这个问题。选择平方还有两点好处，偏差翻倍时惩罚变成四倍，且代价是一条光滑的二次曲线，可以精确求出最低点。让残差平方和最小的方法就叫**最小二乘**。'
        ]
      },
      {
        title: '让历史数据和未来一包分开打分',
        body: [
          '把残差的平方求平均再开根，得到**均方根误差**，单位重新变成米。它描述过去各包离直线有多远。下方两条横尺则把时间固定在 700 毫秒，比较紫色预测点与角色的真实位置。',
          '选择「急转回头」再播放，窗口会从两包扩大到七包。两点连线完整保留了测量抖动。窗口扩大后，转向前的运动又会把速度拉向右边。加多少包合适，取决于测量误差和运动变化的快慢。'
        ]
      }
    ],
    derivation: [
      {
        title: '先让直线穿过样本中心',
        body: [
          '把时刻和位置的均值记为 t̄ 和 x̄。固定速度后，平移整条线只会改变平均残差。把各项拆成离均值的偏移和平均残差，两者的交叉项之和为零。因此截距应当使平均残差恰好为零。'
        ],
        math: 'uᵢ = tᵢ − t̄，yᵢ = xᵢ − x̄\nΣrᵢ² = Σ(yᵢ − vuᵢ)² + n(x̄ − b − vt̄)²\nb = x̄ − vt̄'
      },
      {
        title: '速度为什么等于两组和的比值？',
        body: [
          '现在只剩 v。把平方展开，对 v 求导，令导数为零。只要至少两个时刻不同，二次项系数就为正，得到的驻点一定是唯一最小值。分子单位为秒乘米，分母为秒的平方，结果正好是米每秒。'
        ],
        math: 'S(v) = Σyᵢ² − 2vΣuᵢyᵢ + v²Σuᵢ²\nS′(v) = −2Σuᵢyᵢ + 2vΣuᵢ² = 0\nv = Σuᵢyᵢ / Σuᵢ²'
      },
      {
        title: '最后一包多报 70 厘米，会传到下一包多少？',
        body: [
          '平稳前行时，七个位置依次为 1.6、1.8、2.6、3、3.6、3.8、4.6 米，拟合速度为 5 米每秒。末包再多报 0.7 米，均值上移 0.1 米。末包时间偏移为 0.3 秒，分子增加 0.21，速度增加 0.75 米每秒。',
          '预测时刻比平均时刻晚 0.4 秒。均值变化贡献 0.1 米，速度变化贡献 0.3 米，合起来正好多报 0.4 米。一个偏离群体的观测叫**离群点**。它越靠近时间窗口的两端，对斜率的影响通常越大。'
        ],
        math: 'Σuᵢ² = 2(0.3² + 0.2² + 0.1²) = 0.28\nv = (1.4 + 0.21) / 0.28 = 5.75 m/s\nx̂(0.7) = 3.1 + 5.75 × (0.7 − 0.3) = 5.4 m'
      }
    ],
    transfer: [
      {
        title: '它和计算机视觉里的特征脸投影有什么联系？',
        body: [
          '把 n 个位置排成一个向量。常数向量与中心化时间向量互相垂直，它们张成一个二维子空间，容纳所有匀速轨迹。拟合就是把观测向量正交投影到这里，剩下的残差与两个方向都垂直。',
          '特征脸也把高维观察投影到少数方向上。那里用训练图像学出方向，这里由匀速假设直接指定方向。投影发生在样本组成的空间里，因此时间图上的残差仍要竖着量。'
        ],
        math: 'Σrᵢ = 0，Σ(tᵢ − t̄)rᵢ = 0'
      },
      {
        title: '接入网络同步时先核对时钟',
        body: [
          '按服务器采样时间排序并去重，别把网络到达间隔误当成运动时间。样本过少或时间完全相同时无法估速，可以保留最后位置。下面用两遍扫描完成拟合，耗时随窗口长度线性增长。',
          '代码把第一个时间戳当作临时原点。假如三包都标着 0.1 秒，直接求均值可能得到 0.10000000000000002，让本该为零的分母出现微小正数。先减同一个时间戳，三次差值就都精确为零。',
          '短时丢包可以限制外推时长。遇到传送或明确转向，应按运动事件重建窗口。上线前用未参与拟合的下一包回放评估，单独统计急停、转向和异常包的误差。'
        ]
      }
    ],
    snippet: `type Sample = { t: number, x: number }

// t 和 nextT 均用秒，x 用米。只传入已选定的历史窗口。
function predict(samples: Sample[], nextT: number) {
  if (samples.length < 2) return null
  const origin = samples[0].t
  let sumOffset = 0
  let sumX = 0
  for (const point of samples) {
    sumOffset += point.t - origin
    sumX += point.x
  }
  const meanOffset = sumOffset / samples.length
  const meanX = sumX / samples.length
  let timeSq = 0
  let cross = 0
  for (const point of samples) {
    const dt = (point.t - origin) - meanOffset
    timeSq += dt * dt
    cross += dt * (point.x - meanX)
  }
  if (timeSq === 0) return null
  const speed = cross / timeSq
  const intercept = meanX - speed * (origin + meanOffset)
  const predicted = meanX + speed * ((nextT - origin) - meanOffset)
  return { speed, intercept, predicted }
}`,
    bridge: '把整段路线平移到离原点一千万米的地方，理论上的速度应当不变。为什么换成单精度存坐标，小步移动却可能消失？',
    task: {
      goal: '让角色在 400 ms 后以至少 3 m/s 向左走，末包额外偏差设为零。要求预测位置误差不超过 0.05 m，估计速度与转向后速度相差不超过 0.25 m/s。',
      hint: '从「急转回头」开始。两包容易受抖动影响，太多包又把转向前的运动算进来。试着让窗口起点恰好落在转向时刻。',
      reference: { count: 3, fault: 0, after: -5 },
      check(s, r) {
        if (s.after > -3 || s.fault !== 0) return false;
        return r.error <= 0.05 && r.speedError <= 0.25;
      },
      feedback(s, r) {
        if (s.after > -3) return '向左为负。把 400 ms 后的速度调到 −3 m/s 或更小。';
        if (s.fault !== 0) return '先将末包额外偏差归零，保留每一包原有的小测量误差。';
        if (s.count === 2) return '两点拟合的残差为零，但估计速度偏了 ' + fmt(r.speedError) + ' m/s。多纳入一个点。';
        return '当前窗口仍包含转向前的点，预测偏了 ' + fmt(r.error) + ' m。让拟合起点更晚一些。';
      },
      success: '你保留了转向后的趋势，又让三次小误差互相抵消。换一组噪声，三包未必仍然最合适。'
    },
    quiz: {
      question: '一包样本的时间恰好等于窗口的平均时刻。只把它的位置上调 1 米，重新拟合，结果会怎样？',
      choices: [
        ['直线向上平移，速度不变', '这包的中心化时间为零，对斜率分子没有贡献。全体位置均值增加 1/n 米，整条线随之上移。'],
        ['斜率增大，截距不变', '增大斜率需要改变时间与位置的共同变化。这个样本在时间中心，既不偏早也不偏晚。'],
        ['斜率和截距都不变', '它不改变斜率，却仍然参与位置均值。最小二乘直线必须穿过移动后的样本中心。']
      ],
      answer: 0
    },
    repair: {
      title: '修复时间原点移动后的位置偏差',
      prompt: 'tBar、xBar 是时间和位置均值，sTX 是中心化时间与中心化位置的乘积之和，sTT 是中心化时间平方和且大于零。返回 nextT 时刻的预测位置。',
      inputError(v) {
        if (v.sTT <= 0) return '时间离差平方和必须大于 0。时间戳都一样时，无法从这组样本估计速度。';
      },
      starter: 'xBar + (sTX / sTT) * nextT',
      solution: 'xBar + (sTX / sTT) * (nextT - tBar)',
      hint: '已知直线经过 (tBar, xBar)。从这个点走到 nextT，真正经过了几秒？',
      cases: [
        ['末包偏高', { tBar: 0.3, xBar: 3.1, sTX: 1.61, sTT: 0.28, nextT: 0.7 }, 5.4],
        ['回头行走', { tBar: 0.5, xBar: 3, sTX: -0.1, sTT: 0.02, nextT: 0.7 }, 2],
        ['整体平移时间轴', { tBar: 100.3, xBar: 3.1, sTX: 1.61, sTT: 0.28, nextT: 100.7 }, 5.4],
        ['在均值处取样', { tBar: 4, xBar: 9, sTX: 3, sTT: 2, nextT: 4 }, 9],
        ['静止目标', { tBar: 2, xBar: -1, sTX: 0, sTT: 0.8, nextT: 2.5 }, -1]
      ]
    },
    formula: 'v = Σ(tᵢ − t̄)(xᵢ − x̄) / Σ(tᵢ − t̄)²，x̂(t) = x̄ + v(t − t̄)'
  });
})();
