'use strict';

// 在本目录运行 node verify.cjs。只读取本课固定脚本，不会执行学生输入的 JavaScript。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const files = [
  'experiments.js', 'systems.js', 'delivery.js', 'formula.js', 'exercises.js',
  'reviews.js', 'guides.js', 'chapters.js', 'figures.js', 'journal.js', 'diagnostics.js'
];

function verify() {
  const good = {
    "frame": {
      "spread": 21,
      "logging": 1
    },
    "clock": {
      "mode": 2,
      "cap": 3,
      "remainder": 1
    },
    "command": {
      "window": 80,
      "consume": 1
    },
    "aim": {
      "heading": 37,
      "fov": 40,
      "reach": 8
    },
    "sweep": {
      "method": 1,
      "volume": 1,
      "parts": 1
    },
    "stride": {
      "rate": 1.11,
      "stride": 1.12,
      "align": 1
    },
    "async": {
      "guard": 2,
      "cancel": 1
    },
    "pool": {
      "capacity": 40,
      "reset": 2
    },
    "handle": {
      "ref": 2,
      "reuse": 1
    },
    "cache": {
      "layout": 1,
      "order": 1
    },
    "draw": {
      "atlas": 1,
      "tint": 1,
      "reorder": 0
    },
    "jobs": {
      "workers": 2,
      "source": 1,
      "fence": 1
    },
    "predict": {
      "immediate": 1,
      "reconcile": 2,
      "monotonic": 1
    },
    "snapshot": {
      "delay": 120,
      "sort": 1
    },
    "replay": {
      "random": 1,
      "tie": 1
    },
    "stream": {
      "lead": 2,
      "rate": 2,
      "back": 1
    },
    "tests": {
      "case0": 0,
      "case1": 0,
      "case2": 1,
      "case3": 0,
      "case4": 1
    },
    "ship": {
      "scale": 90,
      "split": 1,
      "rate": 1,
      "lead": 2
    }
  };
  assert.equal(experiments.length, 18);
  assert.equal(tracks.length, 6);
  assert.equal(new Set(experiments.map(e => e.id)).size, 18);
  let trials = 0;
  for (const item of experiments) {
    const id = item.id;
    assert.ok(guides[id].cocos && guides[id].cpp && guides[id].evidence, id);
    for (const ref of guides[id].refs) assert.ok(reading[ref][1].startsWith('https://'), id);
    const chapter = chapters[id];
    assert.equal(chapter.terms.length, 3);
    assert.equal(chapter.steps.length, 4);
    assert.equal(chapter.options.length, 3);
    assert.ok(chapter.options[chapter.correct][1], id);
    const [a, change] = chapter.pair;
    const b = Object.assign({}, a, change);
    assert.ok(validParams(item, a) && validParams(item, b), id);
    assert.equal(item.controls.filter(c => a[c.id] !== b[c.id]).length, 1, id);
    assert.notDeepEqual(item.run(a).metrics, item.run(b).metrics, id);
    const r = reviews[id];
    assert.ok(r.options[r.correct][1] && r.proof, id);
    for (const data of [initial(item), good[id]]) {
      assert.ok(validParams(item, data), id);
      const result = item.run(data);
      assert.equal(result.metrics.length, 3, id);
      assert.equal(result.checks.every(test => test[1]), data === good[id], id);
      const drawing = figures[id](data, result.data);
      assert.match(drawing, /<svg/, id);
      assert.doesNotMatch(drawing, /NaN|undefined|Infinity/, id);
    }
    const ex = problems[id];
    const initialRun = evaluateAnswers(ex, ex.start);
    const fixedRun = evaluateAnswers(ex, ex.solution);
    assert.ok(initialRun.some(x => !x.pass), id + ' 起始式没有触发错误');
    assert.ok(fixedRun.every(x => x.pass), id + ' 参考解与测试不符');
    trials += fixedRun.length;
  }
  assert.throws(() => compileExpression('userFunction()', []));
  assert.throws(() => compileExpression('window.location', []));
  assert.equal(compileExpression('1 + 2 * 3 == 7 && !false', [])({}), true);
  assert.equal(compileExpression('false && 1 / 0 > 4', [])({}), false);
  const reset = sanitizeRecords({});
  const roundtrip = sanitizeRecords(JSON.parse(JSON.stringify(reset)), true);
  assert.deepEqual(reset, roundtrip);
  assert.throws(() => sanitizeRecords({frame:{}}, true));
  const stats = summarize(parseTrace('15 15,15，65'));
  assert.equal(stats.p99, 65);
  assert.equal(stats.missed, 1);
  assert.throws(() => parseTrace('20 0 20 20'));
  const before = experiments[0].run(initial(experiments[0])).data;
  assert.equal(before.stats.fps, 60);
  assert.equal(before.stats.p99, 65);
  assert.equal(before.stats.missed, 4);

  for (const [random,tie,first] of [[0,0,3], [1,0,5], [0,1,3], [1,1,0]]) {
    const out = replay({random,tie});
    const asRows = list => list.map(x => [x.tick, x.target, x.damage, x.left, x.right, x.seed]);
    assert.deepEqual(asRows(out.host), goldenTrace);
    const raw = traceCsv(asRows(out.client));
    const comparison = compareTrace(parseReplay(raw));
    const tick = comparison.first ? comparison.first.i + 1 : 0;
    assert.equal(tick, first);
  }
  assert.throws(() => parseReplay('not a trace'));
  console.log('通过 ' + experiments.length + ' 个实验的初始配置、可行方案与单变量对照、' + trials + ' 个代码用例、回放对照与本机记录检查。');
}

const source = files.map(name => fs.readFileSync(path.join(__dirname,name), 'utf8')).join('\n');
vm.runInNewContext(source + '\n(' + verify.toString() + ')()', { assert, console });
