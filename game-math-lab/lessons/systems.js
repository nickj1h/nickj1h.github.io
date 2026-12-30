'use strict';

(() => {
  const mint = '#65e8c2';
  const gold = '#ffc66d';
  const blue = '#87baff';
  const red = '#ff8596';
  const violet = '#c6a3ff';
  const white = '#f2f7ff';
  const f = MathLab.format;
  const tau = Math.PI * 2;

  function randomStream(seed) {
    let x = seed;
    return () => {
      x = (Math.imul(1664525, x) + 1013904223) >>> 0;
      return x / 4294967296;
    };
  }

  function scatter(s) {
    const next = randomStream(s.seed);
    const samples = [];
    let radialCount = 0;
    let powerCount = 0;
    for (let i = 0; i < s.count; i++) {
      const angle = tau * next();
      const radius = next();
      const adjusted = radius ** s.exponent;
      if (radius <= s.ratio) radialCount++;
      if (adjusted <= s.ratio) powerCount++;
      samples.push({ x: Math.cos(angle), y: Math.sin(angle), radius, adjusted });
    }
    const area = s.ratio ** 2;
    const predicted = s.ratio ** (1 / s.exponent);
    const observed = powerCount / s.count;
    let verdict = '内圈分到的概率超过它的面积占比，点会向圆心聚集。';
    if (s.exponent === 0.5) verdict = '每一块等面积区域有相同的落点概率。有限样本与理论概率可以不同。';
    else if (s.exponent < 0.5) verdict = '内圈分到的概率小于它的面积占比，点向外缘集中。';
    return {
      samples, area, predicted, observed, radialCount, powerCount, verdict,
      stats: [['内圈面积占比', f(100 * area, 1) + '%'], ['右图理论概率', f(100 * predicted, 2) + '%'], ['右图实测频率', f(100 * observed, 2) + '%']],
      calculation: 'P(r ≤ ' + f(s.ratio) + 'R) = ' + f(s.ratio) + '^(1/' + f(s.exponent) + ') ≈ ' + f(predicted, 4) +
        '\n内圈计数  ' + powerCount + ' / ' + s.count + ' = ' + f(observed * 100, 2) + '%'
    };
  }

  function plotDisk(p, s, r, center, adjusted) {
    const color = adjusted ? mint : gold;
    const radius = 139;
    const caption = adjusted ? 'r = R · u^' + f(s.exponent) : 'r = R · u';
    const inside = adjusted ? r.powerCount : r.radialCount;
    p.label([center[0], 35], caption, color, 'center', 21);
    p.circle(center, radius, '#0a1325d9', '#708aaa', 1.5);
    p.circle(center, radius * s.ratio, color + '17', color, 1.8);
    for (const sample of r.samples) {
      const k = adjusted ? sample.adjusted : sample.radius;
      const x = center[0] + sample.x * k * radius;
      const y = center[1] - sample.y * k * radius;
      const tone = k <= s.ratio ? color : '#82a1c99c';
      p.circle([x, y], s.count > 700 ? 1.7 : 2.5, tone);
    }
    p.handle([center[0] + s.ratio * radius, center[1]], color);
    p.label([center[0], 392], '内圈 ' + inside + ' / ' + s.count + ' 点', color);
    p.line([center[0] - radius, 422], [center[0] + radius, 422], '#273b55', 8);
    p.line([center[0] - radius, 422], [center[0] - radius + radius * 2 * inside / s.count, 422], color, 8);
    const mark = center[0] - radius + 2 * radius * r.area;
    p.line([mark, 413], [mark, 431], white, 2.5);
  }

  registerLesson({
    id: 17, name: '随机与均匀采样', concept: 'Uniform disk sampling · CDF · Monte Carlo',
    title: '随机撒落金币，为什么总挤在圆心？',
    intro: '战利品应该均匀铺满圆形区域。两张图复用同一串随机数，左图直接抽半径，右图改变半径的分布。怎样才算真的均匀？',
    scene: 'grid',
    controls: [
      ['exponent', '半径指数 k', 0.25, 2, 0.05, 0.5, ''],
      ['ratio', '内圈半径比', 0.1, 0.9, 0.05, 0.5, ''],
      ['count', '样本数', 20, 1500, 20, 400, '个'],
      ['seed', '随机种子', 1, 100, 1, 37, '']
    ],
    presets: [['等半径', { exponent: 1 }], ['等面积', { exponent: 0.5 }], ['向外聚集', { exponent: 0.25 }]],
    instruction: '拖动内圈。下方条形是实测比例，白线是内圈面积占比。',
    play: 'count', duration: 4800,
    predict: '在半径一半以内，均匀分布时大约应该看到全部金币的几分之几？',
    trials: [['半径均匀', { exponent: 1 }], ['面积均匀', { exponent: 0.5 }]],
    observe(r) {
      return '理论 ' + r.stats[1][1] + ' · 实测 ' + r.stats[2][1];
    },
    explain: '半径减半，面积变成四分之一。左图的半径等概率，因而约一半金币落在四分之一面积内。右图取 k = 0.5 后，理论概率正好等于 25%。换几个种子对比偏差。',
    drag(s, x, y) {
      const cx = x < 360 ? 185 : 535;
      return { ratio: Math.hypot(x - cx, y - 218) / 139 };
    },
    compute: scatter,
    draw(p, s, r) {
      plotDisk(p, s, r, [185, 218], false);
      plotDisk(p, s, r, [535, 218], true);
    },
    lecture: [
      {
        title: '先约定“均匀”量的是什么',
        body: [
          '在地面上摆两张面积相同的毯子，一张放圆心，一张靠外缘，两张都在掉落范围内。如果重复撒很多次，它们应该平均接到同样多的金币。这是按**面积均匀**。',
          '实现时很容易想到，方向从一整圈里均匀抽，半径从 0 到 R 也均匀抽。问题在于，半径相差一米的两个圆环，靠外的那个要绕更长一圈。同样多的金币摊在更大的面积上，看起来就稀了。'
        ]
      },
      {
        title: '从面积比例反推半径',
        body: [
          '令 u 是从 [0, 1) 均匀抽到的数。如果拿它表示从圆心往外累积的面积占比，u = 0.25 就对应总面积的四分之一。小圆面积是 πr²，大圆面积是 πR²，两者相除就能从 u 反解出 r。',
          '这一步叫**逆变换采样**。先写出某个距离以内应该积累多少概率，再把概率倒过来换成距离。角度仍然用另一个独立的均匀随机数生成。'
        ],
        math: 'u = πr² / πR² = (r/R)²\nr = R√u，θ = 2πv'
      },
      {
        title: '一次样本不能证明公平',
        body: [
          '把右图的指数调到 0.5，样本数降到 20。即使公式正确，内圈也不一定恰好有 5 个点。**概率**描述生成规则，**频率**记录一次试验里实际出现的比例。',
          '固定种子，播放增长的样本数，两张图第 i 个点拿到相同的 u 和 v。改变指数时，只有半径变了。换种子再重复，能分清偶然的聚团和公式造成的系统性偏差。'
        ]
      }
    ],
    derivation: [
      { title: '一条曲线涵盖整组分布', body: ['设 r = Ruᵏ、k > 0，内圈半径为 aR。正数幂在 [0,1] 上单调递增，所以事件 r ≤ aR 等价于 u ≤ a^(1/k)。均匀变量小于一个阈值的概率就是这个阈值本身。只有 1/k = 2 时，所有内圈都满足等面积。'], math: 'P(r ≤ aR) = a^(1/k)\na = 0.5，k = 1 → 0.50\na = 0.5，k = 0.5 → 0.25' },
      { title: '从微小圆环看概率密度', body: ['半径 r 增加 dr，圆面积增量约为 2πr dr。除以总面积，得到径向概率密度 2r/R²。它随 r 正比增长，恰好抵消圆周的增长。', '若要在三维球体内部均匀生成点，体积随半径三次方增长，所以应取 r = R∛u。方向还需在球面均匀采样，直接均匀抽取纬度会堆到两极。'], math: 'F(r) = r²/R²，F′(r) = 2r/R²\n∫₀ᴿ 2r/R² dr = 1' }
    ],
    transfer: [
      { title: '让一次战斗能重播', body: ['把随机数生成器作为依赖传给掉落函数。初始种子相同、生成算法相同、调用顺序相同，才会拿到相同的序列。镜头特效可另用随机流，避免多放一次粒子改变掉落。'] },
      { title: '再加一圈安全距离', body: ['若角色脚下半径 r₀ 内不能落物品，先把 u 映射到 [r₀², R²)，再开平方。直接把小于 r₀ 的点夹到边界上，会堆出一圈金币。下面假设 0 ≤ inner < outer。'] }
    ],
    snippet: `function drop(inner: number, outer: number, random: () => number) {
  const angle = 2 * Math.PI * random();
  const inner2 = inner * inner;
  const radius = Math.sqrt(inner2 + random() * (outer * outer - inner2));
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}`,
    task: {
      goal: '让右图按面积均匀采样，把内圈的理论概率调到 36%。保持至少 500 个样本，比较理论值和频率。',
      hint: '均匀时 k = 1/2。半径比 a 满足 a² = 0.36。样本频率无需精确等于 36%。',
      reference: {exponent: 0.5, ratio: 0.6, count: 800},
      check(s, r) {
        return s.exponent === 0.5 && Math.abs(r.predicted - 0.36) < 1e-9 && s.count >= 500;
      },
      feedback(s, r) {
        if (s.exponent !== 0.5) return '先让每个半径内的概率都等于它的面积占比。';
        if (s.count < 500) return '增加样本数到 500 或以上。';
        return '右图内圈的理论概率为 ' + f(100 * r.predicted) + '%，试试平方后得到 0.36 的半径比。';
      },
      success: '概率由几何和采样算法决定。换一个种子，频率会变，理论概率仍是 36%。'
    },
    quiz: {
      question: '只想在半径 3 到 5 米的圆环内均匀落点。随机数 u = 0.5 时，对应半径是多少？',
      choices: [
        ['4 米', '这是两个半径的平均值。内环从 3 到 4 只有 7π 平方米，外环从 4 到 5 有 9π 平方米。'],
        ['√17 米', '先平均平方半径 (9 + 25)/2 = 17，再开方。内外两部分各为 8π 平方米。'],
        ['5√0.5 米', '这一步没有扣除半径 3 米的空心区域，u 很小时还可能落到圆环内侧。']
      ], answer: 1
    },
    repair: {
      title: '修复圆环掉落的密度',
      prompt: '内外半径分别为 inner、outer，0 ≤ inner < outer。u 在 [0, 1) 均匀分布，返回按面积均匀采样时的半径。',
      inputError(v) {
        if (v.inner < 0 || v.inner >= v.outer) return '内半径必须非负并且小于外半径。';
        if (v.u < 0 || v.u >= 1) return '均匀数 u 的取值范围是 [0, 1)。';
      },
      starter: 'inner + u * (outer - inner)',
      solution: 'Math.sqrt(inner ** 2 + u * (outer ** 2 - inner ** 2))',
      hint: '先插值面积。π 是共同因子，可以约掉。',
      cases: [['圆盘', {inner: 0, outer: 10, u: 0.25}, 5], ['内边缘', {inner: 2, outer: 3, u: 0}, 2], ['对半分', {inner: 3, outer: 5, u: 0.5}, Math.sqrt(17)], ['窄环', {inner: 6, outer: 7, u: 0.75}, Math.sqrt(45.75)]]
    },
    formula: '均匀圆盘 r = R√u，θ = 2πv',
    bridge: '一次掉落能被同一颗种子复现。连续许多次尝试，要等多久才触发一次效果？'
  });


  function relativePositions(s) {
    const base = 2 ** s.power;
    const ulp = 2 ** (s.power - 23);
    const offsets = [];
    let worst = 0;
    for (let frame = 0; frame <= 64; frame++) {
      const camera = base + frame / 32;
      const target = camera + s.gap;
      const early = Math.fround(Math.fround(target) - Math.fround(camera));
      const late = Math.fround(target - camera);
      const error = early - s.gap;
      worst = Math.max(worst, Math.abs(error));
      offsets.push({ camera, target, early, late, error });
    }
    const current = offsets[s.frame];
    let verdict = '这一段中，两种顺序的结果恰好相同。调大原点距离，或改变相对间距再看。';
    if (worst > 0) verdict = '这 65 帧里，先降精度的最大偏差是 ' + f(worst * s.zoom, 3) + ' 像素。两条轨迹本来应该重合。';
    return {
      base, ulp, offsets, worst, current, verdict,
      stats: [['浮点间隔', f(ulp, 6) + ' m'], ['先转单精度', f(current.early, 4) + ' m'], ['先减相机', f(current.late, 4) + ' m']],
      calculation: '相机 = ' + current.camera + ' m，角色 = ' + current.target + ' m\n' +
        Math.fround(current.target) + ' − ' + Math.fround(current.camera) + ' = ' + f(current.early, 4) + ' m\n当前屏幕误差 = ' + f(current.error * s.zoom, 3) + ' px'
    };
  }

  function showJitter(p, s, r) {
    const origin = 195;
    const expected = origin + s.gap * s.zoom;
    p.label([20, 57], '先转为 float32', gold, 'left');
    p.label([20, 140], '先减相机位置', mint, 'left');
    for (const y of [81, 164]) {
      p.line([origin, y], [688, y], '#617b9b87', 2);
      for (let i = 0; i <= 2; i++) {
        const x = origin + s.zoom * i;
        p.line([x, y], [x, y + 8], '#b5c2d9');
      }
    }
    p.line([expected, 15], [expected, 185], mint, 2, [5, 5]);
    p.sprite('hero', [origin + r.current.early * s.zoom, 81], 1.04);
    p.sprite('hero', [origin + r.current.late * s.zoom, 164], 1.04);
    p.label([674, 201], '1 m = ' + s.zoom + ' px', white, 'right', 16);
    p.label([19, 201], '屏幕偏差 · px', white, 'left', 16);
    p.line([51, 234], [51, 393], '#53708a', 2);
    const scale = 73 / Math.max(1, r.worst * s.zoom);
    const series = [];
    for (let i = 0; i < r.offsets.length; i++) {
      const x = 51 + 10 * i;
      const y = 314 - r.offsets[i].error * s.zoom * scale;
      if (i > 0) series.push([x, series[series.length - 1][1]]);
      series.push([x, y]);
    }
    p.line([51, 314], [691, 314], mint, 3);
    p.path(series, gold, 2.5);
    const pointer = 51 + 10 * s.frame;
    const dot = 314 - r.current.error * s.zoom * scale;
    p.line([pointer, 229], [pointer, 399], '#dfeaffaa', 1.5, [5, 4]);
    p.circle([pointer, dot], 6, gold, '#0b1024');
    p.label([21, 314], '0', mint);
    p.label([363, 421], '第 ' + s.frame + ' 帧   ·   偏差 ' + f(r.current.error * s.zoom, 2) + ' px', gold);
    p.label([51, 421], '0');
    p.label([683, 421], '64');
  }

  registerLesson({
    id: 21, name: '浮点数与大世界', concept: 'Floating point · ULP · Camera relative rendering',
    title: '镜头和角色一起移动，画面为何还在抖？',
    intro: '角色始终保持在相机右侧 0.25 米。把两者送到离原点几百万米的地方，比较两种做减法的顺序。播放时，虚线标出角色本来应该停留的位置。',
    scene: 'grid',
    controls: [
      ['power', '起点指数 n', 16, 24, 1, 22, ''],
      ['gap', '相对间距', 0.0625, 1, 0.0625, 0.25, 'm'],
      ['frame', '采样帧', 0, 64, 1, 10, '帧'],
      ['zoom', '每米像素', 48, 220, 4, 160, 'px']
    ],
    presets: [['近处', { power: 16, gap: 0.25, frame: 0 }], ['大世界', { power: 22, gap: 0.25, frame: 0 }], ['精度临界', {power: 21, gap: 0.25, frame: 4}]],
    play: 'frame', duration: 4500,
    instruction: '拖动下方时间轴。起点是 2ⁿ 米，角色和相机每帧右移 1/32 米。',
    predict: '在起点 2²² 米处，角色比相机靠右 0.25 米。如果先各自写进单精度缓冲，第一帧还能看出间距吗？',
    trials: [['第 0 帧', { frame: 0 }], ['第 1 帧', { frame: 1 }]],
    observe(r) {
      return '先转单精度 · 间距 ' + r.stats[1][1];
    },
    explain: '第 0 帧的间距正好落在两个可表示数的中间。按就近且平局取偶舍入，两个坐标都变成 4194304，差变成零。下一帧角色会突然跳到相机右侧 0.5 米。',
    drag(s, x, y) {
      if (y < 212) return {};
      return {frame: (x - 51) / 10};
    },
    compute: relativePositions, draw: showJitter,
    lecture: [
      {
        title: '数轴上能保存的位置是离散的',
        body: [
          '相机和角色一起右移，每帧移动同样的距离。理论上，屏幕位置只取决于两者的差。实验上排把两个世界坐标分别转为 32 位浮点数，再相减。下排先在 JavaScript 的双精度数里做差，再把小结果转为单精度。',
          '浮点数像二进制科学计数法。用指数决定数值量级，再用有限位数记录有效数字。量级越大，最后一位能分辨的距离也越大。**ULP** 在这里表示当前量级相邻两个浮点数的间距。'
        ]
      },
      {
        title: '为什么正好在大地图里暴露？',
        body: [
          '正规单精度数用 23 个显式小数位，加上最高位隐含的 1，共 24 位有效二进制数字。在 [2ⁿ, 2ⁿ⁺¹) 这个区间，最后一位对应 2ⁿ⁻²³。n = 22 时，能存的位置相隔半米。',
          '相机先跨过某个舍入边界还是角色先跨过，决定了算出的相对位置是 0 还是 0.5 米。按每米 160 像素显示，两个错误状态相差 80 像素。镜头放大会放大可见偏差，坐标精度本身没有改变。'
        ],
        math: 'ULP = 2⁽ⁿ⁻²³⁾ m\nn = 22 → ULP = 2⁻¹ m = 0.5 m'
      },
      {
        title: '把需要保留的小量先算出来',
        body: [
          '实际渲染只关心相对相机的位置。如果大坐标仍保留在更高精度的表示里，先减去相机原点，再将相对位移写入单精度缓冲，最后一位就能用来表达很小的变化。',
          '这招有一个硬前提。输入里必须还存在那 0.25 米。如果模拟阶段已经把大坐标存成相同的单精度数，随后改成双精度也找不回丢失的位。可以把坐标拆成整数区块和局部浮点偏移，从源头保留精度。'
        ]
      }
    ],
    derivation: [
      { title: '手算两个相邻帧', body: ['把共同的大整数 4194304 暂时省略。第 0 帧相机小数为 0，目标小数为 0.25。第 1 帧二者同时加上 0.03125。按间隔 0.5 舍入，只有角色的坐标发生变化。'], math: '第 0 帧   round(0.25) − round(0) = 0\n第 1 帧   round(0.28125) − round(0.03125) = 0.5\n目标差值   0.25 m × 160 px/m = 40 px' },
      { title: '用误差预算决定何时切换原点', body: ['两次独立的就近舍入各引入至多半个间隔的误差。在同一量级内，相对位置最坏误差可达一个间隔。相减两个很近的单精度数时，差值本身可精确表示，主要损失已发生在两个输入上。', '相机每米显示 128 像素，希望这一步产生的误差最多 1 像素，就要求间隔不超过 1/128 米。解得 n ≤ 16。这个结论只针对这里的单步舍入，真实管线还要预算矩阵运算和深度误差。'], math: '|δ屏幕| ≤ ULP × 每米像素\n2ⁿ⁻²³ × 128 ≤ 1 → n ≤ 16' }
    ],
    transfer: [
      { title: '模拟层和渲染层各负其责', body: ['服务器或逻辑层保留足够精度的世界坐标。绘制前，按同一个相机原点计算模型与特效的局部坐标。相机位置已经减过一次，构造视图矩阵时不要再次扣除同一份平移。'] },
      { title: '让抖动可复现', body: ['固定每帧位移，记录进入缓冲前后的数值。只换舍入位置，比较同样 65 帧的最大屏幕偏差。这里的 Math.fround 模拟单次 float32 舍入，实验没有模拟整个 GPU 管线。'] }
    ],
    snippet: `function writeRelative(world: number, camera: number,
                       buffer: Float32Array, index: number) {
  const relative = world - camera;
  buffer[index] = relative;
}`,
    task: {
      goal: '间距设为 0.25 米，每米 128 像素。找到这 65 帧中，两种做法首次出现分歧的最小起点指数。请比较相邻指数。',
      hint: '间距等于一个 ULP 时，也要检查恰好位于两个浮点数中点的帧。平局时，两个数可能向相反方向舍入。',
      reference: {power: 21, gap: 0.25, zoom: 128, frame: 4},
      check(s, r) {
        if (s.gap !== 0.25 || s.zoom !== 128 || r.worst === 0) return false;
        return relativePositions({ ...s, power: s.power - 1 }).worst === 0;
      },
      feedback(s, r) {
        if (s.gap !== 0.25 || s.zoom !== 128) return '先固定相对间距和每米像素。';
        if (r.worst === 0) return '整个窗口还没有偏差，再提升起点指数。';
        return '这里已经抖动，再退一级，观察整段误差曲线有没有变平。';
      },
      success: '2²¹ 米时 ULP 为 0.25 米。第 4 帧两个端点都落在中点，分别向偶数格舍入，相减会得到 0.5 米。'
    },
    quiz: {
      question: '两个世界坐标已经写入 Float32Array，且读出来完全相同。哪种操作可以恢复它们原来的 0.25 米间距？',
      choices: [
        ['读到双精度变量再相减', '这只会更精确地表示同一个已经舍入过的值。'],
        ['在 Shader 里先把坐标乘 100', '相同输入经过相同缩放仍然相同。放大无法逆转舍入。'],
        ['从保留高精度的原始坐标重新计算相对位置', '小量仍保留在原始数据里。先做相对变换，再降精度，才有机会保住间距。']
      ], answer: 2
    },
    repair: {
      title: '调整单精度转换的时机',
      prompt: 'x 和 camera 是双精度世界坐标。用 Math.fround 模拟一次写入 float32，返回能够保留局部细节的相对坐标。',
      starter: 'Math.fround(x) - Math.fround(camera)',
      solution: 'Math.fround(x - camera)',
      hint: '先在小括号内完成减法。Math.fround 只需要调用一次。',
      cases: [['远处', {x: 4194304.25, camera: 4194304}, 0.25], ['负方向', {x: 8388607.75, camera: 8388608}, -0.25], ['重合', {x: 42, camera: 42}, 0], ['写入舍入', {x: 300.123456, camera: 0}, Math.fround(300.123456)]]
    },
    formula: 'float32 在 [2ⁿ, 2ⁿ⁺¹) 内的间隔为 2ⁿ⁻²³',
    bridge: '相机拿到了稳定的相对位置。下一个问题是哪些物体连绘制都可以省掉。'
  });


  const mapWidth = 30;
  const mapHeight = 18;
  const field = [15, 9];
  const mapScale = 20;

  function makeWorld(count) {
    const rand = randomStream(1927);
    const points = [];
    for (let i = 0; i < count; i++) {
      points.push({ id: i, x: rand() * mapWidth, y: rand() * mapHeight });
    }
    return points;
  }

  function toScreen(x, y) {
    return [60 + mapScale * x, 404 - mapScale * y];
  }

  function buildIndex(points, cell) {
    const cols = Math.ceil(mapWidth / cell);
    const rows = Math.ceil(mapHeight / cell);
    const buckets = [];
    for (let i = 0; i < cols * rows; i++) buckets.push([]);
    for (const point of points) {
      const x = Math.floor(point.x / cell);
      const y = Math.floor(point.y / cell);
      buckets[x + cols * y].push(point);
    }
    return { cols, rows, buckets, cell };
  }

  function windowOf(index, x, y, r) {
    const { cell, cols, rows } = index;
    const left = Math.max(0, Math.floor((x - r) / cell));
    const right = Math.min(cols - 1, Math.floor((x + r) / cell));
    const bottom = Math.max(0, Math.floor((y - r) / cell));
    const top = Math.min(rows - 1, Math.floor((y + r) / cell));
    return { left, right, bottom, top, cells: (right - left + 1) * (top - bottom + 1) };
  }

  function queryWindow(index, window, visit) {
    for (let y = window.bottom; y <= window.top; y++) {
      for (let x = window.left; x <= window.right; x++) {
        const bucket = index.buckets[x + index.cols * y];
        for (const point of bucket) visit(point);
      }
    }
  }

  function membership(points, index, window, exact, baseline) {
    const candidates = new Set();
    const hits = new Set();
    const expected = new Set();
    const missed = new Set();
    const extra = new Set();
    for (const point of points) {
      if (baseline(point)) expected.add(point.id);
    }
    queryWindow(index, window, point => {
      candidates.add(point.id);
      if (exact(point)) hits.add(point.id);
    });
    for (const id of hits) {
      if (!expected.has(id)) extra.add(id);
    }
    for (const id of expected) {
      if (!hits.has(id)) missed.add(id);
    }
    const valid = extra.size === 0 && missed.size === 0;
    return { hits, expected, missed, extra, candidates, valid };
  }

  // 两条计时路径使用同一精判，且只计数，不建集合、不绘图。网格窗口仍在每次查询时计算。
  function benchPair(points, index, x, y, radius, exact) {
    function all() {
      let n = 0;
      for (const point of points) {
        if (exact(point)) n++;
      }
      return n;
    }
    function grid() {
      const window = windowOf(index, x, y, radius);
      let n = 0;
      queryWindow(index, window, point => {
        if (exact(point)) n++;
      });
      return n;
    }
    return { all, grid };
  }

  function inCircle(s, point) {
    const dx = point.x - s.cx;
    const dy = point.y - s.cy;
    return dx * dx + dy * dy <= s.radius * s.radius;
  }

  function neighbors(s) {
    const points = makeWorld(s.count);
    const index = buildIndex(points, s.cell);
    const window = windowOf(index, s.cx, s.cy, s.radius);
    const exact = point => inCircle(s, point);
    const baseline = point => Math.hypot(point.x - s.cx, point.y - s.cy) <= s.radius;
    const result = membership(points, index, window, exact, baseline);
    const tested = result.candidates.size;
    const hits = result.hits.size;
    const skipped = s.count - tested;
    const percentage = f(100 * skipped / s.count, 1);
    let verdict = '命中 ID 集合和全量扫描一致。少做 ' + skipped + ' 次精判（' + percentage + '%），还需要访问 ' + window.cells + ' 个格子。';
    if (!result.valid) verdict = '候选范围没有覆盖真实集合，请检查格边界。';
    return {
      ...result, points, index, window, verdict,
      benchmark: benchPair(points, index, s.cx, s.cy, s.radius, exact),
      stats: [['访问格数', String(window.cells)], ['候选点', tested + ' / ' + s.count], ['精确命中', String(hits)]],
      calculation: '列 ' + window.left + ' ~ ' + window.right + '，行 ' + window.bottom + ' ~ ' + window.top +
        '\n精判 ' + tested + ' 次 = 命中 ' + hits + ' + 排除 ' + (tested - hits) +
        '\n与全量扫描对照  漏判 ' + result.missed.size + '，误判 ' + result.extra.size
    };
  }

  function drawMap(p, r, highlight) {
    const { ctx } = p;
    const { cell } = r.index;
    const { left, right, bottom, top } = r.window;
    ctx.fillStyle = '#0a1421';
    ctx.fillRect(60, 44, 600, 360);
    const min = toScreen(left * cell, bottom * cell);
    const max = toScreen(Math.min(mapWidth, (right + 1) * cell), Math.min(mapHeight, (top + 1) * cell));
    ctx.fillStyle = highlight + '16';
    ctx.fillRect(min[0], max[1], max[0] - min[0], min[1] - max[1]);
    for (let x = 0; x < mapWidth; x += cell) {
      p.line(toScreen(x, 0), toScreen(x, mapHeight), '#9cbed43c', 1.2);
    }
    for (let y = 0; y < mapHeight; y += cell) {
      p.line(toScreen(0, y), toScreen(mapWidth, y), '#9cbed43c', 1.2);
    }
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#7897ad88';
    ctx.strokeRect(60, 44, 600, 360);
    ctx.strokeStyle = highlight;
    ctx.strokeRect(min[0], max[1], max[0] - min[0], min[1] - max[1]);
  }

  function showPoints(p, r, danger = false) {
    for (const point of r.points) {
      const pos = toScreen(point.x, point.y);
      if (r.extra.has(point.id) || r.missed.has(point.id)) {
        p.circle(pos, 4.3, red, '#ffe0e7', 1.1);
      } else if (r.hits.has(point.id)) {
        p.circle(pos, danger ? 3.8 : 3.1, mint);
      } else if (r.candidates.has(point.id)) {
        p.circle(pos, 2.1, gold + 'c9');
      } else {
        p.circle(pos, 1.6, '#6077949a');
      }
    }
  }

  registerLesson({
    id: 23, name: '网格与邻域查询', concept: 'Spatial partition · Uniform grid · Broad phase',
    title: '搜索附近目标，每帧都要遍历全场吗？',
    intro: '给角色找出半径内的全部目标。把地图分成网格，先找有可能命中的格子，再逐点检查。格子越小，查询就一定越快吗？',
    scene: 'grid',
    controls: [
      ['cell', '格子边长', 1, 8, 1, 6, 'm'],
      ['radius', '搜索半径', 1, 8, 0.5, 3, 'm'],
      ['count', '目标总数', 100, 2000, 100, 1000, '个'],
      ['cx', '圆心 x', 0, 30, 0.5, 15, 'm'],
      ['cy', '圆心 y', 0, 18, 0.5, 9, 'm']
    ],
    presets: [
      ['细网格', {cell: 1}],
      ['粗网格', {cell: 6}],
      ['地图边角', {cx: 0, cy: 0, cell: 2, radius: 3}]
    ],
    instruction: '拖动圆心。橙框覆盖候选格，绿点是命中，黄点还需排除。',
    predict: '初始条件下，把格子边长从 6 米降到 1 米。哪些计数会变大，哪些会变小？',
    trials: [['格宽 6 米', { cell: 6 }], ['格宽 1 米', { cell: 1 }]],
    observe(r) {
      return r.window.cells + ' 格 · 检查 ' + r.candidates.size + ' 个点';
    },
    explain: '细网格把访问格数从 4 增到 49，但待检查的点从 273 减到 82。最终仍命中同一批 51 个 ID。在代码实验里可以独立测量这台设备实际花了多久。',
    drag(s, x, y) { return {cx: (x - 60) / mapScale, cy: (404 - y) / mapScale}; },
    compute: neighbors,
    draw(p, s, r) {
      drawMap(p, r, gold);
      const c = toScreen(s.cx, s.cy);
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.rect(60, 44, 600, 360);
      p.ctx.clip();
      p.circle(c, s.radius * mapScale, '#65e8c21c', mint, 3);
      showPoints(p, r);
      p.ctx.restore();
      p.handle(c, mint);
      p.label([61, 21], '30 m × 18 m', white, 'left');
      p.label([655, 21], '格宽 ' + s.cell + ' m', gold, 'right');
      p.label([360, 427], '圆心 (' + f(s.cx, 1) + ', ' + f(s.cy, 1) + ')   ·   半径 ' + s.radius + ' m', mint);
    },
    lecture: [
      { title: '先算清一帧的预算', body: ['地图里有 1,000 个目标。一个技能找一次邻居，遍历 1,000 个点也许可行。如果每个单位每帧都找一次，最直接的循环就会接近一百万次比较。每次少算一个平方根，仍然需要访问这些对象。', '很多目标离得太远。要在看见它们的精确坐标之前就排除一大批，可以事先按位置分组。把地图切成边长 h 的正方形，每格只保存落在这里的目标编号。这就是**均匀网格**。'] },
      { title: '从圆推到一定不会漏的候选集', body: ['圆形范围里的点，横向和纵向的绝对偏移都不会超过半径。先画一个包住圆的轴对齐正方形，把左下和右上角分别换算成格号，遍历这些格子。这个阶段允许多选，通常叫**粗筛**。', '再用第 3 课的平方距离逐点检验，这一步叫**精判**。图中的黄点经过粗筛，最后仍会被排除。只要圆内每个点都能进入候选集合，精判就能恢复全量扫描的结果。'], math: '列号 i = ⌊x/h⌋，行号 j = ⌊y/h⌋\n一维下标 = j × 列数 + i' },
      { title: '格子大小在交换两种成本', body: ['格子变小时，贴着圆外接正方形的多余区域通常会缩小，但访问更多格子也有成本。格子很大时，遍历桶很便宜，却可能把绝大多数目标又带回精判。', '本实验的点集固定，改变边长会重新分桶。注意命中数量相同还不足以证明正确。漏掉一个点、错收另一个点，计数也能相等，所以这里还逐个对照目标 ID。'] }
    ],
    derivation: [
      { title: '为什么 6 米的查询宽度会访问 7 列？', body: ['初始中心 (15, 9)，半径 3，横向查询区间是闭区间 [12, 18]。每格按左闭右开分配目标，恰在 x = 18 的点属于第 18 列，可能是相切点。边长 1 时需要从 12 遍历到 18，首尾都算，共 7 列。纵向也有 7 行。'], math: 'lo = max(0, ⌊(cx − R)/h⌋)\nhi = min(列数 − 1, ⌊(cx + R)/h⌋)\n访问列数 = hi − lo + 1' },
      { title: '将空间面积换算成工作量', body: ['假设密度近似均匀，每平方米平均 ρ 个目标。离开地图边界时，候选数约为所访问格子的总面积乘密度。地图面积 540 平方米，1,000 个目标的平均密度约 1.85 个/平方米。细网格的 49 格可估计约 91 个候选，当前固定样本实际是 82。', '这个估计依赖分布，城门口的密集人群可能完全偏离它。先测实际分布，再选网格尺寸。'], math: '期望候选 ≈ ρ × 访问格数 × h²\n查询成本 ≈ 单格开销 × 格数 + 单点开销 × 候选数' }
    ],
    transfer: [
      { title: '维护索引也要花时间', body: ['下面示例用一维数组保存格子，只展示查询。地图范围是 [0, 30) × [0, 18)，目标按中心点分桶，数组全部预先建好。会移动的实体跨格后要更新索引，有体积的单位还要扩展查询范围或跨格登记并去重。'] },
      { title: '如何读本课的计时', body: ['两条路径都用同一份点集、同一个平方距离函数。计时只做查询并计数，包含查询窗口计算，不含建索引、绘图、结果集合和移动更新。实际项目要把建表、位置更新、分配、缓存与峰值一起放回完整帧测量。'] }
    ],
    snippet: `type Unit = { x: number, y: number };

function countNear(cells: Unit[][], h: number,
                   cx: number, cy: number, r: number) {
  const cols = Math.ceil(30 / h);
  const rows = Math.ceil(18 / h);
  const left = Math.max(0, Math.floor((cx - r) / h));
  const right = Math.min(cols - 1, Math.floor((cx + r) / h));
  const low = Math.max(0, Math.floor((cy - r) / h));
  const high = Math.min(rows - 1, Math.floor((cy + r) / h));
  let hits = 0;
  for (let y = low; y <= high; y++) {
    for (let x = left; x <= right; x++) {
      for (const p of cells[y * cols + x]) {
        const dx = p.x - cx;
        const dy = p.y - cy;
        if (dx * dx + dy * dy <= r * r) hits++;
      }
    }
  }
  return hits;
}`,
    task: {
      goal: '恢复初始点集和圆心，只改变格子边长。要求访问不超过 16 格，候选不超过 150 个，与全量扫描命中同一批目标。',
      hint: '1 米时格子太多，6 米时每格太挤。试试两者之间的尺寸，有不止一个解。',
      reference: {cell: 2},
      check(s, r) {
        const fixed = s.count === 1000 && s.cx === 15 && s.cy === 9 && s.radius === 3;
        return fixed && r.valid && r.window.cells <= 16 && r.candidates.size <= 150;
      },
      feedback(s, r) {
        if (s.count !== 1000 || s.cx !== 15 || s.cy !== 9 || s.radius !== 3) return '请先复位到 1,000 个点，圆心 (15, 9)，半径 3 米。';
        if (r.window.cells > 16) return '目前访问 ' + r.window.cells + ' 格，尝试增大边长。';
        return '需要对 ' + r.candidates.size + ' 个点精判，尝试缩小边长。';
      },
      success: '目标集合完全相同，而且两项工作量都满足了预算。再到代码实验里实测查询耗时。'
    },
    quiz: {
      question: '格宽 2 米，圆心 x = 10，半径 4。假设地图足够大，横向要检查哪些列？',
      choices: [
        ['3 到 6', '在 x = 14 的相切点属于第 7 列，不能把右端点排除。'],
        ['3 到 7', '左端是 6/2 = 3，右端是 14/2 = 7。查询闭区间需检查 5 列。'],
        ['6 到 14', '这是世界位置的区间，换成列号前要除以格宽并下取整。']
      ], answer: 1
    },
    repair: {
      title: '别漏掉边界上的那一格',
      prompt: 'center 是中心坐标，r 是半径，h 是正格宽。地图无限，不裁切。返回闭区间 [center − r, center + r] 覆盖的列数。',
      inputError(v) {
        if (v.h <= 0) return '格宽 h 必须为正。';
        if (v.r < 0) return '查询半径不能为负。';
      },
      starter: 'Math.ceil(2 * r / h)',
      solution: 'Math.floor((center + r) / h) - Math.floor((center - r) / h) + 1',
      hint: '先分别计算两端的桶号。即使半径为零也会访问一个桶。',
      cases: [['恰好压线', {center: 10, r: 4, h: 2}, 5], ['单点', {center: 1, r: 0, h: 3}, 1], ['负坐标', {center: -1, r: 2, h: 3}, 2], ['小区间', {center: 1.2, r: 0.3, h: 2}, 1], ['跨界', {center: 2, r: 0.25, h: 2}, 2]]
    },
    formula: '候选列数 = ⌊(x + R)/h⌋ − ⌊(x − R)/h⌋ + 1（未裁切）',
    bridge: '把网格、扇形、遮挡和性能验证组合起来，审查一次真实的技能判定。'
  });


  // 综合实验额外插入圆心、前后、相切和挡墙端点。随机点很难恰好覆盖这些分支。
  function arena() {
    const points = makeWorld(800);
    const special = [[0, 0], [6, 0], [-6, 0], [1, 1], [2, 1], [2, -1], [3, 3], [-4, 0], [0, -6]];
    for (const [dx, dy] of special) {
      points.push({ id: points.length, x: field[0] + dx, y: field[1] + dy });
    }
    return points;
  }

  function referenceSector(s, point) {
    const dx = point.x - field[0];
    const dy = point.y - field[1];
    const distance = Math.hypot(dx, dy);
    if (distance === 0) return true;
    if (distance > s.radius) return false;
    const degrees = Math.atan2(dy, dx) * 360 / tau;
    const angle = (degrees - s.face + 540) % 360 - 180;
    if (Math.abs(angle) > s.opening / 2 + 1e-9) return false;
    // 射线段到竖墙 x = 2 时的相对高度。墙和端点均阻挡。
    if (dx < 2) return true;
    const t = 2 / dx;
    return Math.abs(dy * t) > 1;
  }

  function sectorRule(s, expression) {
    const a = s.face * tau / 360;
    const fx = Math.cos(a);
    const fy = Math.sin(a);
    const limit = Math.cos(s.opening * tau / 720);
    const radius2 = s.radius ** 2;
    return point => {
      const dx = point.x - field[0];
      const dy = point.y - field[1];
      const d2 = dx * dx + dy * dy;
      if (d2 === 0) return true;
      if (d2 > radius2) return false;
      const dot = fx * dx + fy * dy;
      if (expression) {
        const margin = MathLab.formula.evaluate(expression, { dot, d2, limit });
        if (!Number.isFinite(margin)) throw new Error('有目标的判定余量不是有限数，请检查开方和除法。');
        if (margin < -1e-10) return false;
      } else if (s.signed === 1) {
        if (dot < limit * Math.sqrt(d2) - 1e-10) return false;
      } else if (dot * dot < limit * limit * d2 - 1e-10) {
        return false;
      }
      return dx < 2 || 2 * Math.abs(dy) > dx;
    };
  }

  function verifySector(expression) {
    const points = arena();
    const cases = [
      {face: 0, opening: 90, radius: 6}, {face: 350, opening: 60, radius: 5},
      {face: 180, opening: 120, radius: 7}, {face: 90, opening: 160, radius: 8}
    ];
    let probes = 0;
    let hits = 0;
    for (const setup of cases) {
      const accepts = sectorRule(setup, expression);
      for (const point of points) {
        const actual = accepts(point);
        const expected = referenceSector(setup, point);
        if (actual !== expected) {
          return {pass: false, message: '方位 ' + setup.face + '° 时，目标 ' + point.id + ' 的结果与参考实现不符。检查点积符号与判定边界。'};
        }
        probes++;
        if (actual) hits++;
      }
    }
    return {pass: true, message: '你的算式已接入扇形精判。4 组朝向共核对 ' + probes + ' 个目标，' + hits + ' 次命中，逐项结果均与角度法一致。'};
  }

  function battle(s) {
    const points = arena();
    const index = buildIndex(points, s.cell);
    const window = windowOf(index, ...field, s.radius);
    const exact = sectorRule(s);
    const result = membership(points, index, window, exact, point => referenceSector(s, point));
    const ratio = result.candidates.size / points.length;
    let verdict = '命中集合完全一致。候选占全场 ' + f(ratio * 100, 1) + '%，再测本机耗时，检查网格开销是否值得。';
    if (!result.valid) {
      const wrong = [...result.extra, ...result.missed][0];
      const point = points[wrong];
      const dx = point.x - field[0];
      const dy = point.y - field[1];
      const dot = dx * Math.cos(s.face * tau / 360) + dy * Math.sin(s.face * tau / 360);
      verdict = '首个不一致目标 #' + wrong + ' 相对位置 (' + f(dx) + ', ' + f(dy) + ')。原始点积 ' + f(dot, 3) + '，平方后丢失了前后信息。';
    }
    const calculation = '全场 ' + points.length + ' → 候选 ' + result.candidates.size + ' → 命中 ' + result.hits.size +
      '\n参考命中 ' + result.expected.size + '，误判 ' + result.extra.size + '，漏判 ' + result.missed.size +
      '\n访问 ' + window.cells + ' 格，' + (s.signed ? '有符号比较' : '两边直接平方');
    return {
      ...result, points, window, index, ratio, calculation, verdict,
      benchmark: benchPair(points, index, ...field, s.radius, exact),
      stats: [['候选占比', f(ratio * 100, 1) + '%'], ['实际命中', result.hits.size + ' 个'], ['错误目标', (result.missed.size + result.extra.size) + ' 个']]
    };
  }

  function drawBattle(p, s, r) {
    drawMap(p, r, blue);
    const center = toScreen(...field);
    const size = s.radius * mapScale;
    function at(degrees, length) {
      const a = degrees * tau / 360;
      return [center[0] + length * Math.cos(a), center[1] - length * Math.sin(a)];
    }
    const wedge = [center];
    const reverse = [center];
    for (let i = 0; i <= 80; i++) {
      const degrees = s.face - s.opening / 2 + s.opening * i / 80;
      wedge.push(at(degrees, size));
      reverse.push(at(degrees + 180, size));
    }
    if (s.signed === 0) p.poly(reverse, '#ef57632b', '#ff8596af', 2);
    p.poly(wedge, '#49f4ba2a', mint, 2.7);
    p.poly([[400, 204], [660, 74], [660, 374], [400, 244]], '#05091374');
    showPoints(p, r, true);
    p.line([400, 204], [400, 244], '#090f20', 11);
    p.line([400, 204], [400, 244], white, 6);
    p.arrow(center, at(s.face, size - 5), mint, 3);
    p.circle(center, 7, '#f5fbff', '#0a1720');
    p.label([57, 21], '绿色 · 命中', mint, 'left');
    p.label([360, 21], '白墙 · 遮挡', white);
    p.label([661, 21], '红色 · 错误', red, 'right');
    p.label([360, 427], '朝向 ' + s.face + '°   ·   半角 ' + s.opening / 2 + '°   ·   射程 ' + s.radius + ' m', blue);
  }

  registerLesson({
    id: 24, name: '综合实战 · 扇形斩', concept: 'Capstone · Broad phase · Regression testing · Profiling',
    title: '一次看似更快的扇形斩，能上线吗？',
    intro: '一段生成的优化代码把角度判断改成了平方比较。现场有 809 个目标和一堵墙。你要找出它打错了谁，修正公式，再用证据判断优化是否值得保留。',
    scene: 'grid',
    controls: [
      ['signed', '保留点积符号', 0, 1, 1, 0, ''],
      ['face', '技能朝向', 0, 359, 1, 0, '°'],
      ['opening', '扇形全角', 10, 160, 2, 90, '°'],
      ['radius', '技能半径', 2, 8, 0.5, 6, 'm'],
      ['cell', '格子边长', 1, 8, 1, 6, 'm']
    ],
    presets: [['错误版', {signed: 0}], ['保留符号', {signed: 1}], ['跨零朝向', {face: 350, opening: 60}]],
    play: 'face', duration: 7600,
    instruction: '拖动技能朝向。开关 0 为直接平方，1 为保留符号。蓝框是粗筛范围。',
    predict: '只看前方的怪物，好像没有区别。看正后方 4 米处的目标，平方比较会得到什么？',
    trials: [['直接平方', { signed: 0 }], ['保留符号', { signed: 1 }]],
    observe(r) {
      return '误判 ' + r.extra.size + ' · 漏判 ' + r.missed.size;
    },
    explain: '初始朝向正右，背后目标的点积为 −4，平方后变成 16。右边的阈值平方为 8，错误版本会判定通过。红色扇形正好复刻了一个背向技能区。切换到保留符号，看红点是否消失。',
    drag(s, x, y) {
      if (Math.hypot(x - 360, 224 - y) < 4) return {};
      const angle = Math.round(Math.atan2(224 - y, x - 360) * 360 / tau);
      return {face: (angle + 360) % 360};
    },
    compute: battle, draw: drawBattle,
    lecture: [
      { title: '先写下可核对的命中规则', body: ['施法者在白点，朝向单位向量 f。目标按中心点计算，半径边缘和扇形边缘都算命中，玩家脚下的目标也命中。白墙在施法者右侧 2 米，竖直覆盖相对高度 [−1, 1]。从玩家到目标的线段只要接触墙或端点就会被挡住。', '保留一份容易读懂的**参考实现**。它遍历全场，用真实距离和 atan2 的最短角差判断，再算线段与墙的交点。它与候选算法独立计算方向，能发现两边共享同一种错误的风险。'] },
      { title: '一个代数变形如何改变游戏规则', body: ['令 d 是到目标的位移，c 是半角余弦。本课全角小于 180°，所以 c 为正。原本要检查 f·d ≥ c‖d‖。若直接把两边平方，−4 与 +4 的区别消失了。敌人明明在背后，仍可能被选中。', '这里有两条可行路线。直接计算有符号余量，或者在确认阈值非负后先排除负点积，再平方。代码练习使用第一条，方便在调试器里读取离边界还有多远。'], math: 'm = f · d − c√(d · d)\nm ≥ 0 时通过方向检查' },
      { title: '再把遮挡和性能放回来', body: ['若 dx < 2，目标还没越过墙所在的直线。否则到达墙时走过了线段的 2/dx，高度为 2dy/dx。把绝对值与 1 比较就能判断遮挡。由于此时 dx 为正，可以同乘 dx 保持不等号方向。', '网格只决定要检查哪些候选，不能改变最终命中的 ID。先看红点与集合差异，再看候选数，最后测同一台设备上的查询时间。初始版本即使足够快，也不能解释为何背后怪物受伤。'] }
    ],
    derivation: [
      { title: '用最小反例定位错误', body: ['面向 (1, 0)，半角 45°，半径 6。背后点 (−4, 0) 通过距离测试且不受右侧墙阻挡。只剩方向判定有差异，所以这个单点就能锁定错误。'], math: 'd² = 16 ≤ 36\n原式  −4 ≥ 4cos45° ≈ 2.828   ×\n平方  16 ≥ 16cos²45° = 8   ✓' },
      { title: '为什么只测最终数量会漏掉错误？', body: ['若期望目标是 {1, 2, 4}，实际得到 {1, 3, 4}，数量都是三，但 2 号漏判、3 号误判。用两个集合差分别枚举漏判和误判，任一非空都说明结果发生变化。', '场景固定了 800 个普通目标和 9 个特殊位置。纠错通过后，你写的表达式还会进入四个方位的场景回归，包含零位移、压线、跨零、墙端点和背后目标。测试通过只证明覆盖过的输入，不能替代对不等式的推导。'], math: '漏判 = 参考集合 ∖ 实际集合\n误判 = 实际集合 ∖ 参考集合' }
    ],
    transfer: [
      { title: '给优化结论写清适用范围', body: ['实验比较同一份精判下的全量扫描与网格查询。建表、目标移动、渲染、结果 ID 存储与垃圾回收都可能改变项目中的取舍。这个局部计时不能直接换算成整帧 FPS 提升。', '若每帧只有一次查询，网格更新也许不划算。若许多技能共用一个索引，就可以把维护成本分摊到多个查询。先确定正确，再选择设备、场景和帧时间指标。'] },
      { title: '把 AI 给出的代码当作待验证的假设', body: ['下面的输入统一使用相对坐标，朝向已归一化，cosHalf 由外层预计算。容差仅用于当前米制场景。换成更大数量级、三维高度或任意朝向的墙，要重新验证误差与遮挡条件。'] }
    ],
    snippet: `function hit(dx: number, dy: number, fx: number, fy: number,
             radius: number, cosHalf: number) {
  const d2 = dx * dx + dy * dy;
  if (d2 === 0) return true;
  if (d2 > radius * radius) return false;

  const margin = fx * dx + fy * dy - cosHalf * Math.sqrt(d2);
  if (margin < -1e-10) return false;

  // 墙在 x = 2，包含两端点。
  if (dx < 2) return true;
  return 2 * Math.abs(dy) > dx;
}`,
    task: {
      goal: '保持初始朝向、开角和半径，修掉背后误判。让候选占全场不超过 45%，访问格数不超过 50，命中 ID 与参考版完全一致。',
      hint: '打开保留符号，再调节格宽。候选占比与访问格数一起看。进代码实验还要用算式通过另外四组场景。',
      reference: {signed: 1, cell: 2},
      check(s, r) {
        const sameScene = s.face === 0 && s.radius === 6 && s.opening === 90;
        return sameScene && r.valid && r.ratio <= 0.45 && r.window.cells <= 50;
      },
      feedback(s, r) {
        if (s.face !== 0 || s.opening !== 90 || s.radius !== 6) return '先复位。固定朝向 0°、全角 90°、半径 6 米，才能比较同一个技能。';
        if (!r.valid) return '还有 ' + r.extra.size + ' 个误判。先处理前后方向，再衡量性能。';
        if (r.window.cells > 50) return '访问了 ' + r.window.cells + ' 格。增大格宽来降低格子数量。';
        return '结果已一致。当前访问 ' + r.window.cells + ' 格，候选占 ' + f(r.ratio * 100) + '%，试试更细的网格。';
      },
      success: '几何结果和计算量都符合约束。到代码实验测一轮查询耗时，判断这台设备上是否还值得维护网格。'
    },
    quiz: {
      question: '优化版在笔记本上的一次查询更快，且命中数相同。上线前最有价值的下一步是什么？',
      choices: [
        ['候选少了一半，就把帧时间收益写成 50%', '候选数只覆盖一部分工作。索引维护、绘制和其他业务逻辑都可能主导帧时间。'],
        ['核对目标 ID、边界和回放，再到目标设备测包含索引维护的完整帧', '先确保规则没有变化，再对真实负载下的收益负责。可固定战斗回放，比较耗时分布和长帧。'],
        ['只看前方怪物的受击特效', '遮挡、离屏怪物和互相抵消的漏判与误判都可能被画面掩盖。']
      ], answer: 1
    },
    repair: {
      title: '给方向测试恢复正负号',
      prompt: 'dot 为单位朝向与位移的点积，d2 为距离平方，limit 为半角余弦。请返回有符号余量（米），等于前向投影减去最低所需投影。非负时方向通过。',
      inputError(v) {
        if (v.d2 < 0) return '距离的平方不能为负。';
        if (Math.abs(v.limit) > 1) return '半角余弦必须在 [−1, 1] 内。';
        if (Math.abs(v.dot) > Math.sqrt(v.d2) + 1e-9) return '在单位方向上的投影长度不能超过实际距离。';
      },
      starter: 'dot * dot - limit * limit * d2',
      solution: 'dot - limit * Math.sqrt(d2)',
      hint: '角度门槛乘实际距离，再用有符号的投影长度减去它。两边都应当是米。',
      cases: [['背向', {dot: -4, d2: 16, limit: 0.5}, -6], ['正前', {dot: 6, d2: 36, limit: 0.5}, 3], ['斜侧', {dot: 3, d2: 25, limit: 0.8}, -1], ['重合', {dot: 0, d2: 0, limit: 0.6}, 0], ['边线', {dot: 4, d2: 25, limit: 0.8}, 0]]
    },
    audit: verifySector,
    formula: 'm = f · d − ‖d‖cos(α/2)，m ≥ 0 通过方向检查',
    bridge: '换一个技能，自己写出边界规则、反例和性能预算，再检查它的实现。'
  });
})();
