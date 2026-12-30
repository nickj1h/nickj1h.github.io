(() => {
  "use strict";

  const mint = "#65e8c2";
  const amber = "#ffc66d";
  const blue = "#87baff";
  const red = "#ff8596";
  const lilac = "#c6a3ff";
  const white = "#f2f7ff";
  const guide = "#f2f7ff38";

  function box(p, x, y, width, height, fill, stroke, lineWidth = 1) {
    p.poly([[x, y], [x + width, y], [x + width, y + height], [x, y + height]], fill, stroke, lineWidth);
  }

  // 18 · 每轮保留相同的 10 个随机数。改变概率或保底击数不会挪用下一轮的序列。
  const maxHits = 10;
  const maxRounds = 1000;

  function combatRolls(seed) {
    let state = seed;
    const rolls = new Float64Array(maxHits * maxRounds);
    for (let i = 0; i < rolls.length; i++) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      rolls[i] = state / 4294967296;
    }
    return rolls;
  }

  const rolls = combatRolls(2026);

  function percent(probability) {
    if (probability > 0 && probability < 0.0001) {
      return "<0.01%";
    }
    return `${(probability * 100).toFixed(2)}%`;
  }

  function shieldDistribution(chance, limit) {
    const probability = Array(maxHits + 1).fill(0);
    const reach = Array(maxHits + 1).fill(0);
    let expectation = 0;
    let remaining = 1;
    for (let hit = 1; hit <= limit; hit++) {
      const trigger = hit === limit ? 1 : chance;
      reach[hit] = remaining;
      probability[hit] = remaining * trigger;
      expectation += remaining;
      remaining *= 1 - trigger;
    }
    return { probability, reach, expectation, forcedRate: reach[limit] };
  }

  function simulateShield(chance, limit, rounds) {
    const counts = Array(maxHits + 1).fill(0);
    let total = 0;
    let lastHit = 0;
    for (let round = 0; round < rounds; round++) {
      let wait = limit;
      for (let hit = 1; hit < limit; hit++) {
        const roll = rolls[round * maxHits + hit - 1];
        if (roll < chance) {
          wait = hit;
          break;
        }
      }
      counts[wait]++;
      total += wait;
      lastHit = wait;
    }
    return { counts, lastHit, mean: total / rounds };
  }

  function hitCenter(hit) {
    return 113 + 58 * (hit - 1);
  }

  function shield(p, x, y) {
    p.poly([[x - 16, y - 13], [x, y - 19], [x + 16, y - 13], [x + 14, y + 3],
      [x + 9, y + 12], [x, y + 18], [x - 9, y + 12], [x - 14, y + 3]], "#986322", amber, 3);
    p.poly([[x - 11, y - 9], [x, y - 13], [x, y + 11], [x - 8, y + 4]], "#ffdf8b");
    p.path([[x - 7, y], [x - 2, y + 5], [x + 8, y - 6]], white, 3);
  }

  function combatStrip(p, s, r) {
    const cause = r.lastHit === s.limit ? "保底护盾" : "随机护盾";
    p.label([360, 24], `第 ${s.rounds} 轮 · 第 ${r.lastHit} 击触发${cause}`, white);
    p.sprite("hero", [44, 98], 1);
    p.sprite("slime", [678, 94], 0.94, true);
    p.line([80, 72], [650, 72], guide, 3);
    p.line([80, 72], [hitCenter(r.lastHit), 72], amber, 2.5);
    for (let hit = 1; hit <= maxHits; hit++) {
      const x = hitCenter(hit);
      if (hit < r.lastHit) {
        p.circle([x, 72], 11, "#3c273b", red, 1.5);
        p.line([x - 4, 68], [x + 4, 76], red, 2);
        p.line([x + 4, 68], [x - 4, 76], red, 2);
      } else if (hit === r.lastHit) {
        shield(p, x, 72);
      } else {
        p.circle([x, 72], 5, "#09131f", guide, 1.5);
      }
    }
  }

  registerLesson({
    id: 18,
    name: "条件概率与期望",
    title: "护盾连续没触发，下一击会更容易出吗？",
    intro: "每次普攻命中都有机会触发护盾。若之前一直没出，第 N 击必定触发。护盾一出就清零计数。设计这项被动时，怎样同时估计平均要等多久、多少次会等到保底？",
    concept: "probability conditional independence expectation truncated geometric distribution Monte Carlo 条件概率 独立 期望 截断几何分布 随机种子",
    scene: "grid",
    controls: [
      ["chance", "单次触发率", 0, 100, 5, 25, "%"],
      ["limit", "保底击数 N", 1, maxHits, 1, 6, "击"],
      ["focus", "观察第几击", 1, maxHits, 1, 3, "击"],
      ["rounds", "模拟轮数", 1, maxRounds, 1, 12, "轮"]
    ],
    presets: [
      ["先看 12 轮", { chance: 25, limit: 4, focus: 3, rounds: 12 }],
      ["累积 1000 轮", { chance: 25, limit: 4, focus: 3, rounds: 1000 }],
      ["查看保底击", { chance: 25, limit: 4, focus: 4, rounds: 1000 }]
    ],
    instruction: "点选柱子查看条件概率，播放以增加同一批模拟的轮数。",
    predict: "普通触发率 25%，第 4 击保底。前两击都没出，第 3 击触发的机会是多少？若第 3 击仍失败呢？",
    trials: [['已到第 3 击', { limit: 4, focus: 3, rounds: 1000 }], ['已到第 4 击', { limit: 4, focus: 4, rounds: 1000 }]],
    observe(r) {
      return '触发率 ' + r.conditionalText;
    },
    explain: "前两击的结果不会改变第 3 次独立判定，机会仍是 25%。从一轮开始就恰好等到第 3 击才触发的概率只有 0.75² × 0.25 = 14.0625%。若第 3 击也失败，第 4 击按规则必出。",
    play: "rounds",
    duration: 6200,
    drag(s, x) {
      return { focus: 1 + (x - hitCenter(1)) / 58 };
    },
    compute(s) {
      const chance = s.chance / 100;
      const theory = shieldDistribution(chance, s.limit);
      const sample = simulateShield(chance, s.limit, s.rounds);
      const k = s.focus;
      let arrived = 0;
      for (let hit = k; hit <= s.limit; hit++) {
        arrived += sample.counts[hit];
      }
      const count = sample.counts[k];
      const reach = theory.reach[k];
      const first = theory.probability[k];
      let conditional = null;
      let conditionalText = "未定义";
      let sampleText = "无到达样本";
      let verdict;
      if (reach === 0) {
        verdict = `没有一轮能等到第 ${k} 击。条件事件的概率为零，无法定义这一击的条件概率。整轮恰在此击触发的概率则是 0。`;
      } else {
        conditional = first / reach;
        conditionalText = percent(conditional);
        if (arrived === 0) {
          verdict = `第 ${k} 击在理论上可达，但这批样本没有一轮等到这里。样本分母为零，暂时无法估计条件概率。`;
        } else {
          sampleText = `${count}/${arrived} = ${percent(count / arrived)}`;
          verdict = `从全部 ${s.rounds} 轮看，${count} 轮恰在第 ${k} 击触发，频率为 ${percent(count / s.rounds)}。限定在到达这一击的 ${arrived} 轮中，触发频率为 ${percent(count / arrived)}。`;
        }
      }
      return {
        ...theory, ...sample, arrived, conditional, conditionalText, sampleText,
        stats: [
          ["理论等待", `${theory.expectation.toFixed(3)} 击`],
          ["样本平均", `${sample.mean.toFixed(3)} 击`],
          ["抵达保底率", percent(theory.forcedRate)]
        ],
        calculation: `P(X ≥ ${k}) = ${percent(reach)}，P(X = ${k}) = ${percent(first)}\nP(X = ${k} | X ≥ ${k}) = ${conditionalText}\nE[X] = ∑ P(X ≥ i) ≈ ${theory.expectation.toFixed(4)} 击`,
        verdict
      };
    },
    draw(p, s, r) {
      combatStrip(p, s, r);
      p.label([24, 122], "左柱 · 理论概率", mint, "left", 17);
      p.label([360, 122], "首次触发的击数", white, "center", 17);
      p.label([696, 122], "右柱 · 模拟频率", amber, "right", 17);
      const top = 158;
      const bottom = 352;
      const height = bottom - top;
      const focusX = hitCenter(s.focus);
      box(p, focusX - 26, top - 5, 52, height + 10, "#87baff1c", blue, 1.5);
      for (let tick = 0; tick <= 4; tick++) {
        const y = bottom - height * tick / 4;
        p.line([84, y], [664, y], guide, 1);
        p.label([69, y], `${25 * tick}%`, white, "right", 16);
      }
      for (let hit = 1; hit <= maxHits; hit++) {
        const x = hitCenter(hit);
        const expected = height * r.probability[hit];
        const actual = height * r.counts[hit] / s.rounds;
        if (expected > 0) {
          box(p, x - 19, bottom - expected, 17, expected, mint);
        }
        if (actual > 0) {
          box(p, x + 2, bottom - actual, 17, actual, amber);
        }
        let tone = white;
        if (hit > s.limit) {
          tone = "#8793a6";
        } else if (hit === s.limit) {
          tone = lilac;
        }
        if (hit === s.focus) {
          tone = blue;
        }
        p.label([x, 378], String(hit), tone, "center", 17);
      }
      const cutoff = hitCenter(s.limit) + 29;
      p.line([cutoff, top - 5], [cutoff, 389], lilac, 2, [6, 5]);
      if (s.limit <= 7) {
        p.label([(cutoff + 664) / 2, 231], `第 ${s.limit} 击保底`, lilac, "center", 16);
        p.label([(cutoff + 664) / 2, 266], "之后重新计数", lilac, "center", 16);
      }
      p.label([360, 420], `第 ${s.focus} 击条件概率 ${r.conditionalText} · 实测 ${r.sampleText}`, blue, "center", 17);
    },
    lecture: [
      {
        title: "先约定一次试验何时结束",
        body: [
          "上一课从随机数生成了圆盘上的位置。这一次，随机结果决定技能何时出现。设每次命中时抽一个独立的 [0,1) 均匀随机数，小于 p 就触发。保底是另一条明确的规则，等到第 N 击时直接触发。这里忽略冷却、未命中和敌人的状态变化。",
          "从计数清零到首次触发叫一轮。用**随机变量** X 记录这一轮等了几击，取值为 1 到 N。每个取值的概率合起来叫概率分布。图中绿柱给出这种分布，橙柱是模拟频率。上方红叉和护盾只回放最新一轮。"
        ]
      },
      {
        title: "同样说第 3 击，分母可能不同",
        body: [
          "问「开打一轮，恰好第 3 击出护盾」时，分母是所有轮。问「已经连空两击，下一击能出吗」时，先排除早已触发的轮，只在到达第 3 击的轮中比较。给定事件 B 后再讨论 A，得到的就是**条件概率**。竖线右边写已知条件。",
          "普通判定相互独立，前几次的结果不改变下一次普通判定的概率。首次触发发生在哪一击却互相排斥，一轮不能既在第 1 击结束，又在第 3 击结束。保底击一旦到达必定触发，把它当成普通判定会漏掉一部分概率。"
        ],
        math: "P(A | B) = P(A ∩ B) / P(B)，要求 P(B) > 0\nP(X=k | X≥k) = P(X=k) / P(X≥k)"
      },
      {
        title: "一张分布表回答两类设计问题",
        body: [
          "若想保证关键战斗里最长只等 6 击，可以直接设置上限。若想知道平均隔多久出现一次护盾，就要把每种等待击数按出现概率加权。这种理论平均叫**期望**。它可以是小数，单轮打不出 2.7 击，但大量轮次的总击数除以总轮数可以接近它。",
          "两种机制即使期望相同，也可能有完全不同的最长等待。设计手感时同时看平均等待和到达上限的概率。把观察框移到保底列之后，分母已经为零，图中会标出条件概率未定义。"
        ],
        math: "E[X] = 1·P(X=1) + 2·P(X=2) + … + N·P(X=N)"
      }
    ],
    derivation: [
      {
        title: "把最后一列剩余的概率全部收进来",
        body: [
          "记普通判定的失败率 q=1−p。到达第 k 击，意味着前 k−1 击全部失败。独立性允许把这些概率相乘。普通击还要乘一次成功率 p，到达保底则无需再抽随机数。这是把几何分布在 N 处截断，并把剩下的等待都归到 N。",
          "选「先看 12 轮」，p=0.25，N=4。四根绿柱依次是 25%、18.75%、14.0625%、42.1875%，合计 100%。只有约 42% 的轮会到达保底，但能到达的轮在该击触发的概率是 100%。"
        ],
        math: "P(X≥k) = q^(k−1)，1 ≤ k ≤ N\nP(X=k) = q^(k−1)p，1 ≤ k < N\nP(X=N) = q^(N−1)"
      },
      {
        title: "每多等一击，就多算一次",
        body: [
          "等了 3 击的一轮，对「至少 1 击」「至少 2 击」「至少 3 击」各贡献 1。把各列到达概率相加，恰好把每轮的等待次数算全。用上一组数算，两种求和都给出 2.734375 击。",
          "这是等比数列。p 大于零时可以用求和公式。若 p=0，就一定等到第 N 击，直接求和仍成立。N=1 时第一击总会触发，普通概率再低也没有影响。"
        ],
        math: "E[X] = 1 + q + … + q^(N−1)\n     = (1−qᴺ) / p，p > 0\n     = 1 + 0.75 + 0.5625 + 0.421875 = 2.734375"
      }
    ],
    transfer: [
      {
        title: "让一段看起来反常的战斗可以复现",
        body: [
          "模拟用固定种子 2026 生成伪随机序列，每轮预留 10 个数，按轮次和击数定位。改变保底不会打乱下一轮的取数位置。用 25% 和第 4 击保底的预设，前 12 轮中有 6 轮等到第 4 击，平均 3 击。扩到同一序列的 1000 轮后，有 419 轮等到第 4 击，平均 2.712 击。",
          "短样本会波动，增加轮数也不保证每一步都更接近理论。排查客户端回放时，同时核对随机算法、种子、触发资格和消费顺序。实战若有冷却期或逐次累加的概率，就要重新计算每一击的条件概率。"
        ]
      }
    ],
    snippet: `// chance 在 [0, 1] 内，limit 是正整数。rollAt 返回 [0, 1) 内的数。
function waitForShield(chance: number, limit: number,
                       rollAt: (hit: number) => number) {
  for (let hit = 1; hit < limit; hit++) {
    const roll = rollAt(hit)
    if (roll < chance) {
      return hit
    }
  }
  return limit
}

function expectedHits(chance: number, limit: number) {
  let reach = 1
  let expected = 0
  for (let hit = 1; hit <= limit; hit++) {
    expected += reach
    reach *= 1 - chance
  }
  return expected
}`,
    bridge: "战斗随机事件需要按概率汇总不同结果。移动时若每条路的成本已经确定，怎样从许多候选路线中找出代价最低的一条？",
    task: {
      goal: "把理论平均等待调到 2.80–3.10 击，理论抵达保底率调到 10%–20%，均含端点。模拟至少 500 轮并点选保底列，核对这一击的条件概率。",
      hint: "先找一组 p 和 N，使 (1−p)^(N−1) 在要求内，再累加到达概率核对期望。橙色柱的波动不会影响理论判定。",
      reference: { chance: 30, limit: 6, focus: 6, rounds: 1000 },
      check(s, r) {
        const waitFits = r.expectation >= 2.8 - 1e-9 && r.expectation <= 3.1 + 1e-9;
        const capFits = r.forcedRate >= 0.1 - 1e-9 && r.forcedRate <= 0.2 + 1e-9;
        const inspected = s.rounds >= 500 && s.focus === s.limit;
        return waitFits && capFits && inspected;
      },
      feedback(s, r) {
        if (r.forcedRate < 0.1 || r.forcedRate > 0.2) {
          const change = r.forcedRate > 0.2 ? "提高单次触发率或延后保底" : "降低单次触发率或提前保底";
          return `目前有 ${percent(r.forcedRate)} 的轮会走到保底。试着${change}。`;
        }
        if (r.expectation < 2.8 || r.expectation > 3.1) {
          const change = r.expectation < 2.8 ? "降低" : "提高";
          return `平均等待 ${r.expectation.toFixed(3)} 击。可以${change}单次触发率，再检查抵达保底率是否仍合格。`;
        }
        if (s.rounds < 500) {
          return "两项理论指标均已达标，播放或调至至少 500 轮进行观察。";
        }
        return `选中第 ${s.limit} 击，比较抵达保底的概率和抵达后的触发概率。`;
      },
      success: "等待期望和抵达保底率都满足要求。一旦到达保底击，护盾就会触发。"
    },
    quiz: {
      question: "普通触发率为 20%，第 5 击保底。只观察已经空了两击的轮，第 3 击触发的理论概率是多少？",
      choices: [
        ["12.8%", "0.8² × 0.2 是从全部轮次出发的概率。题目筛选了已到第 3 击的轮，还要除以 0.8²。"],
        ["20%", "正确。给定两次失败后，第 3 击仍是独立的普通判定。算式为 (0.8² × 0.2) / 0.8²。"],
        ["60%", "把三次 20% 相加忽略了条件。独立判定不会积攒成功率，规则只在第 5 击强制触发。"]
      ],
      answer: 1
    },
    repair: {
      title: "修复过早显示为必出的概率条",
      prompt: "p 是单击概率，取值 0 到 1。k 是保底前可进行的普通判定次数，为非负整数。返回这 k 次独立判定中至少成功一次的概率，尚未判定时返回 0。",
      inputError(v) {
        if (v.p < 0 || v.p > 1) return '单次概率 p 应在 0 到 1 之间。例如 25% 应填 0.25。';
        if (!Number.isInteger(v.k) || v.k < 0) return '尝试次数 k 必须是非负整数。';
      },
      starter: "Math.min(1, p * k)",
      solution: "1 - (1 - p) ** k",
      hint: "至少成功一次的对立事件是每一次都失败。只需从 1 减去连续失败的概率。",
      cases: [
        ["三次普通判定", { p: 0.25, k: 3 }, 0.578125],
        ["两次各一半", { p: 0.5, k: 2 }, 0.75],
        ["没有判定", { p: 1, k: 0 }, 0],
        ["普通击必空", { p: 0, k: 7 }, 0],
        ["普通击必出", { p: 1, k: 1 }, 1],
        ["五次仍可能全空", { p: 0.2, k: 5 }, 0.67232]
      ]
    },
    formula: "E[X] = ∑ₖ₌₁ᴺ P(X≥k) = 1 + (1−p) + … + (1−p)^(N−1)"
  });

  // 19 · 格子按行优先编号。墙不可进入，泥地的成本在进入时计入。
  const terrain = [
    "..##...#...",
    ".....#.....",
    ".#.......#.",
    "...#####...",
    "....~~~....",
    "...#####...",
    ".#.......#.",
    ".....#.....",
    "..##...#..."
  ];
  const cols = terrain[0].length;
  const rows = terrain.length;
  const cellCount = cols * rows;
  const origin = 4 * cols;
  const steps = [[1, 0], [0, -1], [0, 1], [-1, 0]];

  function tile(id) {
    return terrain[Math.floor(id / cols)][id % cols];
  }

  function neighbors(id) {
    const found = [];
    for (const [dx, dy] of steps) {
      const x = id % cols + dx;
      const y = Math.floor(id / cols) + dy;
      if (x < 0 || x >= cols || y < 0 || y >= rows) {
        continue;
      }
      const next = y * cols + x;
      if (tile(next) !== "#") {
        found.push(next);
      }
    }
    return found;
  }

  function estimate(id, goal) {
    const dx = id % cols - goal % cols;
    const dy = Math.floor(id / cols) - Math.floor(goal / cols);
    return Math.abs(dx) + Math.abs(dy);
  }

  function searchGrid(goal, mud, useHeuristic) {
    const open = new Set([origin]);
    const closed = new Set();
    const costs = new Map([[origin, 0]]);
    const parents = new Map();
    const firstSeen = new Map([[origin, 0]]);
    const order = [];
    while (open.size > 0) {
      let current = -1;
      let bestF = Infinity;
      let bestH = Infinity;
      for (const id of open) {
        const h = useHeuristic ? estimate(id, goal) : 0;
        const f = costs.get(id) + h;
        const lowerScore = f < bestF;
        const nearerOnTie = f === bestF && h < bestH;
        if (lowerScore || nearerOnTie) {
          current = id;
          bestF = f;
          bestH = h;
        }
      }

      open.delete(current);
      closed.add(current);
      order.push({ id: current, g: costs.get(current), h: bestH, f: bestF });
      if (current === goal) {
        break;
      }

      for (const next of neighbors(current)) {
        if (closed.has(next)) {
          continue;
        }
        const stepCost = tile(next) === "~" ? mud : 1;
        const candidate = costs.get(current) + stepCost;
        if (costs.has(next) && candidate >= costs.get(next)) {
          continue;
        }
        costs.set(next, candidate);
        parents.set(next, current);
        if (!firstSeen.has(next)) {
          firstSeen.set(next, order.length);
        }
        open.add(next);
      }
    }
    return { goal, order, firstSeen, parents };
  }

  function replay(search, budget) {
    const count = Math.min(budget, search.order.length);
    const visited = new Set();
    for (let i = 0; i < count; i++) {
      visited.add(search.order[i].id);
    }
    const waiting = new Set();
    for (const [id, at] of search.firstSeen) {
      if (at <= count && !visited.has(id)) {
        waiting.add(id);
      }
    }
    const current = count > 0 ? search.order[count - 1] : null;
    const reached = visited.has(search.goal);
    const route = [];
    let mudSteps = 0;
    if (reached) {
      let id = search.goal;
      while (id !== origin) {
        route.push(id);
        if (tile(id) === "~") {
          mudSteps++;
        }
        id = search.parents.get(id);
      }
      route.push(origin);
      route.reverse();
    }
    return { count, current, visited, waiting, reached, route, mudSteps };
  }

  const gridTop = 87;
  const tileSize = 28;

  function gridCenter(left, id) {
    const x = left + (id % cols + 0.5) * tileSize;
    const y = gridTop + (Math.floor(id / cols) + 0.5) * tileSize;
    return [x, y];
  }

  function drawTile(p, at, id, view, goal, tint) {
    const [x, y] = at;
    const cell = tile(id);
    if (cell === "#") {
      box(p, x - 13, y - 13, 26, 26, "#101a29");
      box(p, x - 12, y - 12, 24, 21, "#47596d");
      box(p, x - 12, y - 12, 24, 4, "#798ba0");
      p.line([x - 12, y], [x + 12, y], "#1b2a41", 2);
      p.line([x + 4, y - 8], [x + 4, y], "#1b2a41", 2);
      p.line([x - 5, y], [x - 5, y + 9], "#1b2a41", 2);
      return;
    }
    let fill = "#162e39";
    if (view.visited.has(id)) {
      fill = tint;
    }
    box(p, x - 13, y - 13, 26, 26, fill);
    if (cell === "~") {
      box(p, x - 12, y - 12, 24, 24, "#614477", lilac);
      for (const dy of [-6, 5]) {
        p.path([[x - 9, y + dy], [x - 4, y + dy + 2], [x + 3, y + dy], [x + 9, y + dy + 1]], lilac, 1.6);
      }
      if (view.visited.has(id)) {
        box(p, x - 12, y - 12, 24, 24, "none", tint, 3);
      }
    }
    if (id !== origin && id !== goal && view.waiting.has(id)) {
      p.circle(at, 3, white);
    }
  }

  function drawMap(p, left, title, view, goal, color, tint) {
    const center = left + cols * tileSize / 2;
    p.label([center, 24], `${title} · 出队 ${view.count} 格`, color);
    let summary = `候选 ${view.waiting.size} 格`;
    if (view.reached) {
      summary = `总代价 ${view.current.g} · ${view.route.length - 1} 步`;
    } else if (view.current) {
      summary = `当前 g = ${view.current.g} · 候选 ${view.waiting.size} 格`;
    }
    p.label([center, 58], summary, white, "center", 16);
    box(p, left - 3, gridTop - 3, cols * tileSize + 6, rows * tileSize + 6, "#081a25", color, 1.5);
    for (let id = 0; id < cellCount; id++) {
      drawTile(p, gridCenter(left, id), id, view, goal, tint);
    }
    if (view.reached) {
      const line = view.route.map(id => gridCenter(left, id));
      p.path(line, "#10222f", 7);
      p.path(line, white, 3.5);
    } else if (view.current) {
      const at = gridCenter(left, view.current.id);
      box(p, at[0] - 12, at[1] - 12, 24, 24, "none", color, 3);
    }
    const startAt = gridCenter(left, origin);
    const flagAt = gridCenter(left, goal);
    p.sprite("hero", [startAt[0], startAt[1] + 13], 0.57);
    p.sprite("target", [flagAt[0] - 5, flagAt[1] + 13], 0.53);
    if (view.waiting.has(origin)) {
      p.circle([startAt[0] + 10, startAt[1] + 9], 3, white);
    }
    if (view.waiting.has(goal)) {
      p.circle([flagAt[0] + 8, flagAt[1] + 7], 3, white);
    }
  }

  function currentCost(title, view) {
    if (!view.current) {
      return `${title} · 起点等待出队`;
    }
    const { g, h, f } = view.current;
    return `${title} · g + h = ${g} + ${h} = ${f}`;
  }

  registerLesson({
    id: 19,
    name: "最短路与 A*",
    title: "怎样少检查一些格子，还能找到最短路？",
    intro: "勇者从左侧出发，只能上下左右走。进入普通地面花 1 点，泥地花 1 到 8 点，石墙不能穿。两种算法面对同一面旗子，谁能先确定总代价最低的路线？",
    concept: "graph shortest path Dijkstra A* A-star admissible consistent heuristic Manhattan distance 图论 最短路径 启发式 曼哈顿距离",
    scene: "forest",
    controls: [
      ["mud", "进入泥地代价", 1, 8, 1, 2, "点"],
      ["goalRow", "终点行号", 1, rows, 1, 5, "行"],
      ["progress", "搜索回放", 0, 100, 1, 100, "%"]
    ],
    presets: [
      ["直穿泥地", { mud: 2, goalRow: 5, progress: 100 }],
      ["绕开泥地", { mud: 3, goalRow: 5, progress: 100 }],
      ["观察候选格", { mud: 3, goalRow: 5, progress: 20 }]
    ],
    instruction: "上下拖动旗子改变终点，再播放，比较两侧检查的范围。",
    predict: "终点在第 5 行。把泥地单格代价从 2 提到 3，最短路还会沿着正中间的直线走吗？",
    trials: [['泥地代价 2', { mud: 2 }], ['泥地代价 3', { mud: 3 }]],
    observe(r) {
      return (r.astar.route.length - 1) + ' 步 · 代价 ' + r.stats[2][1];
    },
    explain: "直走共 10 步，其中 3 步进入泥地，总代价从 7+3×2=13 变成 7+3×3=16。绕过石墙只需 14 步普通地面。两种算法都会改走绕路，走的步数增加了。",
    play: "progress",
    duration: 7200,
    drag(s, x, y) {
      return { goalRow: 1 + Math.floor((y - gridTop) / tileSize) };
    },
    compute(s) {
      const goal = s.goalRow * cols - 1;
      const fullD = searchGrid(goal, s.mud, false);
      const fullA = searchGrid(goal, s.mud, true);
      const maxCount = Math.max(fullD.order.length, fullA.order.length);
      const budget = Math.floor(maxCount * s.progress / 100);
      const dijkstra = replay(fullD, budget);
      const astar = replay(fullA, budget);
      const complete = astar.reached && dijkstra.reached;
      const lowerBound = estimate(origin, goal);
      let bestCost = "搜索中";
      let calculation = `起点曼哈顿下界 = ${lowerBound} × 1 = ${lowerBound}\n${currentCost("Dijkstra", dijkstra)}\n${currentCost("A*", astar)}`;
      let verdict = "两侧每轮各取出一格。白点标记已经发现、仍待检查的候选格，亮色格已确定从起点到它的最小代价。";
      if (astar.reached) {
        bestCost = `${astar.current.g} 点`;
        verdict = `A* 第 ${astar.count} 次出队时取到了终点，最优代价已经确定。继续播放，看 Dijkstra 还要检查哪些格。`;
      }
      if (complete) {
        const cleanSteps = astar.route.length - 1 - astar.mudSteps;
        const saved = dijkstra.count - astar.count;
        calculation = `起点下界 = ${lowerBound} × 1 = ${lowerBound}\nA* 代价 = ${cleanSteps} × 1 + ${astar.mudSteps} × ${s.mud} = ${astar.current.g}\nDijkstra 代价 = ${dijkstra.current.g}，两者相差 ${Math.abs(astar.current.g - dijkstra.current.g)}`;
        verdict = `两条白线的总代价相同。A* 少取出 ${saved} 格，减少 ${percent(saved / dijkstra.count)}。这里统计出队次数，实际耗时还包括维护候选集合和计算估价。`;
      }
      return {
        goal, lowerBound, dijkstra, astar, complete,
        stats: [
          ["Dijkstra 出队", `${dijkstra.count} 格`],
          ["A* 出队", `${astar.count} 格`],
          ["最优代价", bestCost]
        ],
        calculation, verdict
      };
    },
    draw(p, s, r) {
      drawMap(p, 28, "Dijkstra", r.dijkstra, r.goal, amber, "#986637");
      drawMap(p, 384, "A*", r.astar, r.goal, mint, "#247763");
      for (let row = 1; row <= rows; row++) {
        const tone = row === s.goalRow ? amber : white;
        p.label([360, gridTop + (row - 0.5) * tileSize], String(row), tone, "center", 14);
      }
      p.label([23, 370], "亮格 · 已出队", white, "left", 17);
      p.label([360, 370], "白点 · 候选", white, "center", 17);
      p.label([697, 370], `紫格 · 泥地 ${s.mud} 点`, lilac, "right", 17);
      let note = currentCost("A*", r.astar);
      if (r.complete) {
        note = "白线 · 已确定的最短路，普通地面每步 1 点";
      } else if (r.astar.reached) {
        note = "A* 已确定最短路，Dijkstra 仍在搜索";
      }
      p.label([360, 416], note, blue, "center", 17);
    },
    lecture: [
      {
        title: "把一张地图翻译成图",
        body: [
          "控制角色移动时，玩家在意的可能是通行时间、体力消耗或危险程度。只要能给每一步一个固定的非负代价，就可以把它们沿途相加。本课要最小化的是总和。进入泥地比离开泥地贵，两条方向相反的边可以有不同的代价。",
          "每个可走格是一个**顶点**，允许的一步移动是一条有方向的**边**，边上记录代价。这就是寻路用的图。墙不产生边，起点无需付费。把从起点走到某格 v 的当前最低已知代价记作 g(v)，开始只有起点的 g 等于 0。"
        ]
      },
      {
        title: "Dijkstra 怎样确定一格的最小代价",
        body: [
          "把发现但尚未确认的格子放在候选集合中。每次取出 g 最小的格子 u，检查它的邻居 v。如果经过 u 会更便宜，就更新 v 的代价，并把 u 记为 v 的前驱。这一步叫**松弛**。终点出队后顺着前驱倒走，就能还原一条最短路。",
          "为什么取最小的就能确认？假设还有一条更便宜的路，沿它找第一个尚未确认的格。它的前一格已经尝试过更新它，所以它应该带着更小的候选代价。非负边保证后半程不会把成本倒扣回来。这与刚取出的格子已经最便宜矛盾。"
        ],
        math: "候选代价 = g(u) + cost(u,v)\n若候选代价 < g(v)，更新 g(v) 和前驱"
      },
      {
        title: "A* 给剩下的路估一个下界",
        body: [
          "Dijkstra 会检查许多背离目标的便宜格。若知道从 v 到终点至少还得花 h(v)，就可以用 f(v)=g(v)+h(v) 给候选排序。h 叫**启发函数**。它越能准确估计余下成本，搜索往往越集中。把 h 恒设为 0，就回到了 Dijkstra。",
          "这里每次只能改变一行或一列，横向相差多少格就至少走多少步，纵向同理。把两个绝对差相加叫**曼哈顿距离**。即使拆掉所有墙并把泥地也降到每步 1 点，仍得付出这个代价，它自然是原地图的下界。"
        ],
        math: "h(v) = (|x−x目标| + |y−y目标|) × 最小单步代价\nf(v) = g(v) + h(v)"
      }
    ],
    derivation: [
      {
        title: "先手算两轮，再看搜索分叉",
        body: [
          "第 5 行起点和终点相隔 10 列。第一轮取出起点，向右、上、下的三个候选都只花了 1 点。向右的 h 是 9，上下两个候选的 h 都是 11。A* 会先向右。Dijkstra 的三个候选同价，会按入队顺序处理。",
          "实验先按 f、再按 h、最后按发现顺序决定先后，邻居依次检查右、上、下、左。回放每轮左右各取一格，先找到路的一边停止。亮格表示已出队，包含起点和终点。相同代价可能对应多条最优路线。"
        ],
        math: "右邻 f = 1+9 = 10\n上、下邻 f = 1+11 = 12\n中路直走花 7+3c，绕开两行墙再返回花 10+2+2 = 14"
      },
      {
        title: "为什么这里可以不重新打开亮格",
        body: [
          "仅仅不高估终点距离，叫可采纳。这里还满足更强的**一致性**。从 u 到相邻格 v，曼哈顿距离最多减少 1，实际移动至少花 1 点，因此 h(u) 不超过走这一步再接 h(v) 的代价。",
          "把每条边临时改写成 c′。一致性保证它非负，沿路求和时中间格的 h 逐项抵消。相同起终点的每条路都只减去同一个常数，优劣不变。按这种新代价跑 Dijkstra，出队顺序正是按 g+h 排序，于是同样可以在终点出队时结束。"
        ],
        math: "h(u) ≤ c(u,v) + h(v)，h(终点) = 0\nc′(u,v) = c(u,v) + h(v) − h(u) ≥ 0\n从起点到 v 的新代价 = g(v) + h(v) − h(起点)"
      }
    ],
    transfer: [
      {
        title: "让寻路结果可复查",
        body: [
          "格子第一次被发现时仍可能有更便宜的走法，等终点出队再结束。若候选集合耗尽仍未找到，就报告不可达。在允许斜走、传送的地图上重新证明 h 的下界和一致性。若只保证可采纳，在发现更优路径时需要允许已出队节点重新入队。",
          "小地图用集合逐个找最小值便于检查。大图可换最小堆，加速取出最小项，代价降低时更新堆或跳过过期条目。先比较 A* 和 Dijkstra 的最终代价，再测出队数、峰值候选数和实际帧耗时。实验按同一地图重新计算搜索顺序，回放百分比只控制展示。"
        ]
      }
    ],
    snippet: `type Edge = { to: number; cost: number }

// edges 提供可走邻居和非负费用，h 一致且在终点为零
function shortestPath(start: number, goal: number,
                      edges: (id: number) => Edge[],
                      h: (id: number) => number) {
  const open = new Set([start])
  const closed = new Set<number>()
  const g = new Map([[start, 0]])
  const parent = new Map<number, number>()

  while (open.size > 0) {
    let u = -1
    let best = Infinity
    let bestH = Infinity
    for (const id of open) {
      const guess = h(id)
      const score = g.get(id)! + guess
      if (score < best || (score === best && guess < bestH)) {
        u = id
        best = score
        bestH = guess
      }
    }
    open.delete(u)
    closed.add(u)
    if (u === goal) {
      const path = [goal]
      while (u !== start) {
        u = parent.get(u)!
        path.push(u)
      }
      path.reverse()
      return { path, cost: g.get(goal)! }
    }
    for (const edge of edges(u)) {
      const v = edge.to
      if (closed.has(v)) continue
      const nextCost = g.get(u)! + edge.cost
      const oldCost = g.get(v) ?? Infinity
      if (nextCost >= oldCost) continue
      g.set(v, nextCost)
      parent.set(v, u)
      open.add(v)
    }
  }
  return null
}`,
    bridge: "固定目标的位置已知，最短路可以精确计算。如果目标正在移动，而我们只收到了带噪声的几帧位置，该把下一面旗子插在哪里？",
    task: {
      goal: "让旗子与勇者同一行。直走比最短绕路多花 2–5 点，含端点。两种算法都要找到代价 14 的无泥路线，A* 出队数不超过 Dijkstra 的三分之一。回放到结束。",
      hint: "直走有 7 个普通格和 3 个泥地格。先用 7+3c 减去 14，求出泥地单格代价 c 的范围，再检查两侧路径和出队数。",
      reference: { mud: 3, goalRow: 5, progress: 100 },
      check(s, r) {
        if (!r.complete || s.goalRow !== 5) {
          return false;
        }
        const extra = 7 + 3 * s.mud - r.astar.current.g;
        const priced = extra >= 2 && extra <= 5;
        const optimal = r.astar.current.g === 14 && r.dijkstra.current.g === 14;
        const dry = r.astar.mudSteps === 0 && r.dijkstra.mudSteps === 0;
        const saved = r.astar.count * 3 <= r.dijkstra.count;
        return priced && optimal && dry && saved;
      },
      feedback(s, r) {
        if (s.goalRow !== 5) {
          return "把旗子拖回勇者所在的第 5 行，这样直线路径恰好穿过三格泥地。";
        }
        if (!r.complete) {
          return "让两边都取出终点，再根据最终路线比较代价和出队次数。";
        }
        const straight = 7 + 3 * s.mud;
        if (straight < 16 || straight > 19) {
          return `当前直走花 ${straight} 点。要比 14 点多花 2–5 点，应把直走成本调入 16–19 点。`;
        }
        return `A* 出队 ${r.astar.count} 格，Dijkstra 出队 ${r.dijkstra.count} 格。检查前者乘 3 是否仍不超过后者。`;
      },
      success: "两个算法都选择了无泥绕路。你确认了最优代价相同，也核对了 A* 实际节省的搜索工作。"
    },
    quiz: {
      question: "四方向地图新增一条传送边，花 1 点能向目标瞬移 8 格。还能直接沿用原来的曼哈顿距离乘 1 吗？",
      choices: [
        ["可以，所有边的费用依旧非负", "非负边允许使用 Dijkstra。原启发函数却可能估计还要 8 点，传送实际只要 1 点。"],
        ["可以，只要传送终点离目标更近", "正是因为一步能接近 8 格，h 的下降值才可能大于边的成本。原先的一致性证明已经失效。"],
        ["不能保证最优，可先令 h=0 再设计下界", "正确。先用 Dijkstra 得到可靠基准，再根据传送规则建立新的下界，检查每条边上的一致性。"]
      ],
      answer: 2
    },
    repair: {
      title: "修复把距离平方当作估价的寻路器",
      prompt: "x、y 是当前格坐标，gx、gy 是目标坐标，minCost 是每步费用的正下界。只允许四方向移动，返回忽略障碍时的曼哈顿距离乘最小单步费用。",
      inputError(v) {
        const cells = [v.x, v.y, v.gx, v.gy];
        if (!cells.every(Number.isInteger)) return '四邻接网格的行、列坐标都应为整数。';
        if (v.minCost <= 0) return '本题规定每一步的代价下界为正。';
      },
      starter: "minCost * ((gx - x) ** 2 + (gy - y) ** 2)",
      solution: "minCost * (Math.abs(gx - x) + Math.abs(gy - y))",
      hint: "横向、纵向的格数都必须逐步走完。两项分别取绝对值再相加，最后乘最低单步费用。",
      cases: [
        ["横三纵四", { x: 1, y: 1, gx: 4, gy: 5, minCost: 1 }, 7],
        ["同一格", { x: 5, y: 4, gx: 5, gy: 4, minCost: 2 }, 0],
        ["反向移动", { x: 8, y: 1, gx: 3, gy: 5, minCost: 2 }, 18],
        ["同一行", { x: 0, y: 4, gx: 10, gy: 4, minCost: 1 }, 10],
        ["费用可为小数", { x: -2, y: 3, gx: 1, gy: -1, minCost: 0.5 }, 3.5]
      ]
    },
    formula: "f(v) = g(v) + h(v)，h(v) = (|Δx| + |Δy|) × 最小单步费用"
  });
})();
