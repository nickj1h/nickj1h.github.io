'use strict';

// 只依赖 Node 内置模块。固定测试之外，枚举实验允许的所有整数输入。
const assert = require('node:assert/strict');
const {programs,listing,standalone} = require('./programs.js');
const lessons = require('./lessons.js');
const {rules,isCorrect,scanPairs,findRoundingCases} = require('./rules.js');
const {makeRunner,runSuite} = require('./runner.js');
const {repairSource,parseChecks} = require('./workshop.js');
const bytes = require('./runtime.js');
const run = makeRunner(bytes);
const passing = [1,2,2,1,1,2,1,1,1];
let cases = 0, pairs = 0, observations = 0;
assert.equal(programs.length,9);
assert.equal(Object.keys(lessons).length,programs.length);

for (const [i,p] of programs.entries()) {
  const info = lessons[p.id];
  const rule = rules[p.id];
  assert.ok(rule && info);
  for (const q of [info.predict,info.audit]) {
    assert.equal(q[1].length,3);
    assert.ok(Number.isInteger(q[2]) && q[2]>=0 && q[2]<3);
    for (const [label,feedback] of q[1]) assert.ok(label && feedback);
  }
  for (const test of p.tests) assert.deepEqual(rule.expect(test[0],test[1]),test.slice(2),p.id);
  const [inputA,inputB] = p.inputs;
  assert.ok(repairSource(p).includes(listing(p,0).built));
  assert.throws(()=>parseChecks(p,'CHECK,wrong,1,2,3,4,5,6,7'));
  assert.throws(()=>parseChecks(p,''));
  const combinations = (inputA[2]-inputA[1]+1)*(inputB[2]-inputB[1]+1);
  const correctCounts = [];
  for (const [v,label] of p.options.entries()) {
    const source = listing(p,v);
    const cpp = standalone(p,v,[inputA[3],inputB[3]]);
    assert.ok(cpp.includes(source.built) && !cpp.includes('// @'));
    const fixed = runSuite(p,i,v,run);
    const output = fixed.map((r,j)=>['CHECK',p.id,j+1].concat(r.input,r.actual).join(',')).join('\n');
    const parsed = parseChecks(p,output);
    assert.deepEqual(parsed.map(r=>r.errors),fixed.map(r=>r.mismatches));
    assert.throws(()=>parseChecks(p,output+'\n'+output));
    const expectedToPass = v===passing[i];
    assert.equal(fixed.every(r=>r.pass),expectedToPass,p.id+' '+label);
    let failures=0;
    for (let x=inputA[1];x<=inputA[2];x++) {
      for (let y=inputB[1];y<=inputB[2];y++) {
        const trace = run(i,v,x,y);
        const values = trace[trace.length-1].values;
        const good = isCorrect(rule.expect(x,y),values);
        if (!good) {
          failures++;
          if (expectedToPass) assert.fail(p.id+' '+label+' failed at '+[x,y]+' with '+values);
        }
        assert.equal(trace[0].step,0);
        for (const row of trace) {
          assert.ok(source.probes[row.step]>0 && p.events[row.step]);
          assert.equal(row.values.length,4);
          if (p.id==='vector') assert.ok(row.values[1]>=row.values[0]);
          observations++;
        }
      }
    }
    assert.equal(failures===0,expectedToPass);
    correctCounts.push(combinations-failures);
  }
  for (const [a,b] of [[0,1],[1,2],[0,2]]) {
    const s = scanPairs(p,i,a,b,run);
    assert.equal(s.total,combinations);
    assert.equal(s.onlyA+s.both,correctCounts[a]);
    assert.equal(s.onlyB+s.both,correctCounts[b]);
    assert.equal(Boolean(s.witness),s.onlyA+s.onlyB>0);
    assert.equal(Boolean(s.wrong),s.neither>0);
  }
  cases+=p.tests.length;
  pairs+=combinations;
  console.log(p.id+' · 输入 '+combinations+' · 通过数 A/B/C '+correctCounts.join('/'));
}
const misses = findRoundingCases(programs[0]);
assert.equal(misses.length,13);
assert.deepEqual([misses[0].hp,misses[0].width,misses[0].actual,misses[0].target],[29,50,14,15]);
assert.equal(cases,50);
console.log('完成 '+cases+' 组预设输入、'+pairs+' 组允许输入 × 3 实现，核对 '+observations+' 次观测。');
