'use strict';

// 只编译本地课程中内置的参考实现。学习者输入的算式始终由 js/formula.js 解释。
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const lab = require('./load-lessons.cjs');
const compilerPath = require.resolve('typescript', {
  paths: [__dirname, path.join(__dirname, '..', '..', 'client')]
});
const ts = require(compilerPath);

function compileExamples() {
  const options = {
    strict: true,
    types: [],
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2021,
    module: ts.ModuleKind.CommonJS
  };
  const host = ts.createCompilerHost(options);
  const normal = file => host.getCanonicalFileName(path.resolve(file));
  const sources = new Map();
  for (const [id, lesson] of lab.catalog) {
    const file = path.join(__dirname, 'lesson-' + id + '.ts');
    sources.set(normal(file), 'export {};\n' + lesson.snippet);
  }
  const readDefault = host.getSourceFile.bind(host);
  host.getSourceFile = (file, ...args) => {
    const source = sources.get(normal(file));
    if (source) return ts.createSourceFile(file, source, options.target, true);
    return readDefault(file, ...args);
  };
  const program = ts.createProgram([...sources.keys()], options, host);
  const issues = ts.getPreEmitDiagnostics(program);
  if (issues.length) throw new Error(ts.formatDiagnostics(issues, host));
  const examples = {};
  program.emit(undefined, (file, source) => {
    const match = /^lesson-(\d+)\.js$/.exec(path.basename(file));
    if (!match) return;
    const context = vm.createContext({ exports: {} });
    vm.runInContext(source, context, { filename: file });
    examples[Number(match[1])] = context;
  });
  assert.equal(Object.keys(examples).length, lab.catalog.size);
  return examples;
}

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' ≠ ' + expected);
}

function point(x, y) {
  return { x, y };
}

function checkPoint(actual, x, y) {
  near(actual.x, x);
  near(actual.y, y);
}

const lesson = compileExamples();
const zero = point(0, 0);
checkPoint(lesson[1].stepTo(zero, point(4, 3), 2, 1), 1.6, 1.2);
checkPoint(lesson[1].stepTo(zero, point(0.03, 0), 2, 0.1), 0.03, 0);
checkPoint(lesson[1].stepTo(zero, zero, 0, 0), 0, 0);
near(lesson[2].turnTo(350, 10, 10), 360);
near(lesson[2].turnTo(10, 350, 5), 5);
near(lesson[2].turnTo(0, 180, 90), -90);

const half = Math.cos(Math.PI / 6);
for (let angle = 0; angle < 360; angle++) {
  const rad = angle * Math.PI / 180;
  const inView = lesson[3].inSector(Math.cos(rad), Math.sin(rad), 2, 1, 0, half);
  assert.equal(inView, angle <= 30 || angle >= 330);
}
assert.equal(lesson[3].inSector(0, 0, 1, 1, 0, half), true);
assert.equal(lesson[4].sideOfEdge(0, 1, 1, 0, 0.001), '右');
assert.equal(lesson[4].sideOfEdge(0, 1, -1, 0, 0.001), '左');
assert.equal(lesson[4].sideOfEdge(0, 0, 1, 0, 0.001), '无方向');

checkPoint(lesson[5].mountWorld(point(2, 1), point(2, 1), 90, 1), 1, 3);
const projected = lesson[6].projectCoin(1, 4, 90, 300);
near(projected.centerX, 187.5);
near(projected.diameter, 37.5);
assert.equal(lesson[6].projectCoin(1, 0, 90, 300), null);
const q0 = [0, 0, 0, 1];
const q1 = [0, 0.5, 0, -Math.sqrt(3) / 2];
const q = lesson[7].shortestSlerp(q0, q1, 0.5);
near(q[1], -Math.sin(Math.PI / 12));
near(Math.hypot(...q), 1);
near(lesson[7].shortestSlerp(q0, [0, 0, 0, -1], 0.5)[3], 1);
const uv = lesson[8].surfaceUV([0.25, 0.25, 0.5], [1, 1, 4]);
near(uv.u, 0.4);
near(uv.v, 0.2);

checkPoint(lesson[9].coinAt(zero, point(1, 0), point(10, 0), 1), 3, 0);
for (const fps of [30, 60, 120]) {
  let x = 0;
  for (let frame = 0; frame < fps / 2; frame++) x = lesson[10].follow(x, 10, 1 / fps, 0.25);
  near(x, 7.5);
}
const body = { x: 0, y: 0, vx: 6, vy: 10 };
for (let step = 0; step < 4; step++) lesson[11].advance(body, 0.25, 10);
checkPoint(body, 6, 5);
near(body.vy, 0);
const spring = lesson[12].criticalStep(0, 0, 4, 5, 0.65);
const first = lesson[12].criticalStep(0, 0, 4, 5, 0.3);
const second = lesson[12].criticalStep(first.x, first.v, 4, 5, 0.35);
near(second.x, spring.x);
near(second.v, spring.v);
near(spring.x, 4 - 17 * Math.exp(-3.25));

const b = point(4, 0);
for (const [p, radius, expected] of [[point(2, 1), 1, true], [point(6, 1), 2, false]]) {
  assert.equal(lesson[13].touchesWall(p, radius, zero, b), expected);
  assert.equal(lesson[13].touchesWall(p, radius, b, zero), expected);
}
assert.equal(lesson[13].touchesWall(point(1, 0), 1, zero, zero), true);
near(lesson[14].firstContact(-10, 1.8, 1, 0, 3, 20), 7.6);
near(lesson[14].firstContact(-10, 3, 1, 0, 3, 20), 10);
assert.equal(lesson[14].firstContact(-10, 3.1, 1, 0, 3, 20), null);
near(lesson[15].shade(1.5, 0, 1, 1, 1, 1, [0.8, 0, 0.6]), 0.9648);
near(lesson[15].shade(1.5, 0, 1, 1, 1, 1, [-0.8, 0, 0.6]), 0.12);
near(lesson[16].inspectWheel(9, 12).apparentHz, -3);
assert.ok(lesson[16].inspectWheel(9, 18).ambiguous);

checkPoint(lesson[17].drop(0, 10, () => 0.25), 0, 5);
near(lesson[18].expectedHits(0.25, 4), 1 + 0.75 + 0.75 ** 2 + 0.75 ** 3);
assert.equal(lesson[18].waitForShield(0.25, 4, () => 0.6), 4);
assert.equal(lesson[18].waitForShield(0.25, 4, () => 0), 1);
const graph = [[{ to: 1, cost: 5 }, { to: 2, cost: 1 }], [], [{ to: 1, cost: 1 }]];
const route = lesson[19].shortestPath(0, 1, i => graph[i], i => [2, 0, 1][i]);
assert.equal(route.cost, 2);
assert.deepEqual([...route.path], [0, 2, 1]);
assert.equal(lesson[19].shortestPath(1, 0, i => graph[i], () => 0), null);
for (const offset of [0, 1000000000]) {
  const prediction = lesson[20].predict([{ t: offset, x: 2 }, { t: offset + 1, x: 7 }], offset + 2);
  near(prediction.speed, 5);
  near(prediction.predicted, 12);
}
assert.equal(lesson[20].predict([{t: 1, x: 2}, {t: 1, x: 3}], 2), null);

const buffer = new Float32Array(1);
lesson[21].writeRelative(4194304.25, 4194304, buffer, 0);
near(buffer[0], 0.25);
const plane = { nx: 4, ny: 0, nz: 3, b: 0, length: 5 };
const ball = { x: -4.5, y: 0, z: 5, radius: 0.6 };
assert.equal(lesson[22].outsideFrustum(ball, [plane]), false);
assert.equal(lesson[22].outsideFrustum({ ...ball, radius: 0.5 }, [plane]), true);
const grid = lab.catalog.get(23);
const battle = lab.catalog.get(24);
let targets = 0;
for (let cell = 1; cell <= 8; cell++) {
  const query = grid.compute({ ...lab.defaults(grid), cell });
  assert.equal(lesson[23].countNear(query.index.buckets, cell, 15, 9, 3), 51);
  const face = cell * 45 - 10;
  const angle = face * Math.PI / 180;
  const check = battle.compute({ ...lab.defaults(battle), signed: 1, face, cell });
  for (const target of check.points) {
    const hit = lesson[24].hit(target.x - 15, target.y - 9, Math.cos(angle), Math.sin(angle), 6, Math.SQRT1_2);
    assert.equal(hit, check.expected.has(target.id), '第24课目标 #' + target.id);
    targets++;
  }
}
console.log('已通过 TypeScript', ts.version, '严格类型检查，实际运行了', lab.catalog.size, '段示例。第24课与角度法核对了', targets, '次判定。');
