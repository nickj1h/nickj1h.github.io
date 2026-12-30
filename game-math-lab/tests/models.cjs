'use strict';

// 运行 node tests/models.cjs。只加载课程使用的同一份纯计算代码。
const assert = require('node:assert/strict');
const lab = require('./load-lessons.cjs');
const lessons = lab.catalog;
const summary = { lessons: 0, observations: 0, cases: 0, parameterChecks: 0, tasks: 0, presets: 0, trials: 0 };
const approximately = (x, y, eps = 1e-7) => assert.ok(Math.abs(x - y) <= eps, x + ' ≠ ' + y);

function sample(lesson, values) {
  const input = lab.defaults(lesson);
  for (const [key, val] of Object.entries(values)) {
    const spec = lesson.controls.find(row => row[0] === key);
    assert.ok(spec, lesson.id + ' unknown parameter ' + key);
    approximately(lab.snap(val, spec[2], spec[3], spec[4]), val);
    input[key] = val;
  }
  const out = lesson.compute(Object.freeze(input));
  assert.equal(out.stats.length, 3);
  assert.doesNotMatch(JSON.stringify([out.stats, out.verdict, out.calculation]), /NaN|undefined|Infinity|\[object Object\]/);
  if (out.benchmark && out.valid) {
    assert.equal(out.benchmark.all(), out.benchmark.grid());
    assert.equal(out.benchmark.all(), out.expected.size);
  }
  summary.observations++;
  return out;
}

assert.equal(lessons.size, 24);
for (let id = 1; id <= lessons.size; id++) {
  const lesson = lessons.get(id);
  assert.ok(lesson, '缺少课程 ' + id);
  const params = lab.defaults(lesson);
  const start = sample(lesson, params);
  assert.equal(lesson.task.check(params, start), false, '默认状态已通过 ' + id);
  const answer = { ...params, ...lesson.task.reference };
  const result = sample(lesson, answer);
  assert.equal(lesson.task.check(answer, result), true, '参考参数未通过 ' + id);
  summary.tasks++;
  const quiz = lesson.quiz;
  assert.ok(quiz.choices[quiz.answer]);
  const feedback = new Set();
  for (const [label, why] of quiz.choices) {
    assert.ok(label && why);
    feedback.add(why);
  }
  assert.equal(feedback.size, quiz.choices.length);
  assert.ok(lesson.drag || lesson.play);
  assert.ok(lesson.lecture.length >= 3 && lesson.derivation.length >= 2);
  for (const [, values] of lesson.presets) {
    sample(lesson, values);
    summary.presets++;
  }
  assert.equal(lesson.trials.length, 2);
  const trialValues = [];
  for (const [name, changes] of lesson.trials) {
    const measured = lesson.observe(sample(lesson, changes));
    assert.ok(name && measured);
    assert.doesNotMatch(measured, /undefined|NaN|Infinity|\[object Object\]/);
    trialValues.push({ ...params, ...changes });
    summary.trials++;
  }
  assert.notDeepEqual(trialValues[0], trialValues[1]);
  const spec = lesson.controls;
  for (const [key, , lo, hi, step, initial] of spec) {
    assert.ok(step > 0 && hi > lo);
    approximately(lab.snap(initial, lo, hi, step), initial);
    const a = sample(lesson, { [key]: lo });
    const b = sample(lesson, { [key]: hi });
    const sameNumbers = JSON.stringify(a.stats) === JSON.stringify(b.stats);
    if (sameNumbers && a.calculation === b.calculation && a.verdict === b.verdict) {
      const mid = lab.snap((lo + hi) / 2, lo, hi, step);
      const c = sample(lesson, { [key]: mid });
      if (JSON.stringify(c.stats) === JSON.stringify(a.stats) && c.verdict === a.verdict) {
        console.log('请核对只影响图形的控制项', id, key);
      }
    }
    summary.parameterChecks++;
  }
  for (let mask = 0; mask < (1 << spec.length); mask++) {
    const edge = {};
    for (let i = 0; i < spec.length; i++) {
      const [key, , lo, hi] = spec[i];
      edge[key] = mask & (1 << i) ? hi : lo;
    }
    sample(lesson, edge);
  }
  const repair = lesson.repair;
  const failures = lab.formula.test(repair, repair.starter).filter(v => !v.pass);
  assert.ok(failures.length > 0, '错误算式没有失败样例 ' + id);
  for (const item of lab.formula.test(repair, repair.solution)) {
    assert.ok(item.pass, '未通过 ' + id + ' ' + item.name);
    const single = lab.formula.probe(repair, repair.solution, item.args);
    assert.ok(single.pass);
    approximately(single.expected, item.expected, single.tolerance);
    summary.cases++;
  }
  assert.throws(() => lab.formula.probe(repair, repair.solution, {}), /有限数值/);
  if (lesson.audit) {
    assert.equal(lesson.audit(repair.solution).pass, true);
    assert.equal(lesson.audit(repair.starter).pass, false);
  }
  summary.lessons++;
}

const formula = lab.formula;
const invalidInputs = [
  [2, {from: -1}], [3, {dx: 0, dy: 0}], [3, {fy: 1}], [6, {z: 0}], [6, {fov: 180}],
  [7, {d: 2}], [8, {c: 1}], [8, {wb: -1}], [9, {t: 2}], [10, {dt: -1}], [10, {half: 0}],
  [11, {g: -10}], [12, {omega: 0}], [14, {a: 0}], [14, {b: 20}], [14, {c: 101}],
  [15, {step: 0}], [16, {fs: 0}], [17, {u: 1}], [17, {outer: 0}], [18, {k: 0.5}],
  [18, {p: 25}], [19, {x: 1.2}], [19, {minCost: 0}], [20, {sTT: 0}],
  [22, {nx: 0, nz: 0}], [22, {r: -1}], [23, {h: 0}], [23, {r: -1}],
  [24, {dot: 6}], [24, {limit: 2}], [24, {d2: -1}]
];
for (const [id, changes] of invalidInputs) {
  const repair = lessons.get(id).repair;
  const args = { ...repair.cases[0][1], ...changes };
  assert.ok(repair.inputError(args), '超出题设的输入未提示 ' + id);
  assert.throws(() => formula.probe(repair, repair.solution, args));
}
const distanceRepair = lessons.get(1).repair;
const extraCase = {dx: -5, dy: 12};
assert.equal(formula.probe(distanceRepair, distanceRepair.starter, extraCase).actual, 17);
assert.equal(formula.probe(distanceRepair, 'Math.hypot(dx,dy)', extraCase).expected, 13);
assert.equal(formula.probe(distanceRepair, 'Math.hypot(dx,dy)', extraCase).pass, true);
approximately(formula.evaluate('Math.hypot(dx, dy)', {dx: -3, dy: 4}), 5);
approximately(formula.evaluate('2 ** 3 ** 2', {}), 512);
approximately(formula.evaluate('Math.max(2, 3 * (5 - 1))', {}), 12);
approximately(formula.evaluate('Math.sin(Math.PI / 2)', {}), 1);
for (const bad of ['', 'Math.unknown(3)', 'a,b', '1;2', 'x()', 'sqrt(2)', 'a.b', '7 ^ 9', '3 +', 'Math.pow(3)', '()']) {
  assert.throws(() => formula.evaluate(bad, {a: 1, b: 2}));
}

// 用独立的不变量和手算结果核对主线示例。
const get = (id, values = {}) => sample(lessons.get(id), values);
for (let x = -2; x <= 7; x += 0.5) {
  for (let y = -1.5; y <= 3.5; y += 0.5) {
    const walked = get(1, {x, y, progress: 100});
    approximately(walked.px, x);
    approximately(walked.py, y);
    if (x !== 0 || y !== 0) approximately(walked.ux ** 2 + walked.uy ** 2, 1);
  }
}
for (let from = 0; from < 360; from += 3) {
  for (let to = 0; to < 360; to += 5) {
    const turn = get(2, {from, to, progress: 100});
    assert.ok(turn.delta >= -180 && turn.delta < 180);
    assert.equal(turn.current, to);
    const raw = Math.abs(to - from);
    assert.equal(Math.abs(turn.delta), Math.min(raw, 360 - raw));
  }
}
for (const face of [0, 90, 135, 350, 359]) {
  for (const fov of [10, 60, 180, 240, 300]) {
    for (let angle = 0; angle < 360; angle++) {
      const fan = get(3, {face, angle, fov, radius: 5, range: 5});
      const difference = Math.abs(angle - face);
      assert.equal(fan.hit, Math.min(difference, 360 - difference) <= fov / 2);
    }
  }
}
assert.ok(get(3, {range: 0, angle: 180}).hit);
assert.equal(get(4, {angle: 90, x: -2, y: 0}).side, '左侧');
assert.equal(get(4, {angle: 0, x: 1, y: 0}).side, '共线');
approximately(get(8, {depth: 4, height: 80}).v, 0.5);
approximately(get(9, {cx: 1, cy: 0, time: 1}).point[0], 3);
approximately(get(10, {time: 0.5, half: 0.25, fps: 30}).halfError, 2.5);
approximately(get(10, {time: 0.5, half: 0.25, fps: 120}).halfError, 2.5);
approximately(get(11, {time: 2, hz: 40}).error, 0.25);
assert.equal(get(16, {frequency: 9, rate: 12}).alias, -3);
approximately(get(17, {ratio: 0.5, exponent: 0.5}).predicted, 0.25);
approximately(get(17, {ratio: 0.5, exponent: 1}).predicted, 0.5);
approximately(get(18, {chance: 0, limit: 6}).expectation, 6);
approximately(get(18, {chance: 100, limit: 6}).expectation, 1);
assert.equal(get(19, {mud: 3, progress: 100}).astar.current.g, 14);
assert.equal(get(21, {power: 20}).worst, 0);
assert.equal(get(21, {power: 21, frame: 4}).current.early, 0.5);
assert.equal(get(21, {power: 22, frame: 0}).current.early, 0);
assert.equal(get(21, {power: 22, frame: 0}).current.late, 0.25);
assert.equal(get(22, {x: 7.2, z: 8.9, half: 6, radius: 1}).falsePositive, true);
for (let cell = 1; cell <= 8; cell++) {
  for (const cx of [0, 1.5, 15, 17, 25, 30]) {
    for (const cy of [0, 9, 18]) {
      for (const radius of [1, 3, 4, 8]) {
        const neighbors = get(23, {cell, cx, cy, radius});
        assert.ok(neighbors.valid);
      }
    }
  }
  for (let face = 0; face < 360; face += 15) {
    for (const opening of [10, 60, 90, 160]) {
      const sector = get(24, {cell, signed: 1, face, opening});
      assert.ok(sector.valid);
    }
  }
}
assert.equal(get(23).hits.size, 51);
assert.equal(get(23).candidates.size, 273);
assert.equal(get(23, {cell: 1}).candidates.size, 82);
assert.equal(get(24).extra.size, 40);
assert.equal(get(24, {signed: 1}).extra.size, 0);
console.log('数学模型与任务检查通过', summary);
