'use strict';

// 独立核对最多 6 帧的每种输入、两份程序和旧课程首帧的观测。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {model,makeBattle,recordBattle,shortRuns,cppDownload,csvText,checkLog}=require('./core.js');
const {makeRunner}=require('../cpp/runner.js');
const bytes=require('../cpp/runtime.js');
const oldRun=makeRunner(bytes);
const run=makeBattle();
assert.equal(model.cppFile,fs.readFileSync(path.join(__dirname,'model.cpp'),'utf8').replaceAll('\r\n','\n'));
assert.equal(model.tsFile,fs.readFileSync(path.join(__dirname,'reference.ts'),'utf8').replaceAll('\r\n','\n'));
for (const input of [[],[0],[4],[1,2,3,2,2,1,1]]) {
  assert.throws(()=>run(0,2,input));
  assert.throws(()=>model.referenceRun(2,input));
}

let cross=0;
for (let plan=0;plan<3;plan++) {
  for (let n=1;n<=6;n++) {
    for (let damage=1;damage<=3;damage++) {
      const legacy=oldRun(8,plan,n,damage).at(-1).values;
      const battle=run(plan,n,[damage]);
      const hits=battle.filter(r=>r[1]===1).length;
      const fresh=battle.filter(r=>r[1]===2).length;
      const end=battle.at(-1);
      assert.deepEqual([hits,fresh,end[4],end[5]],legacy);
      cross++;
    }
  }
}

const expected=[[0,0,0],[234,234,234],[44,39,39],[234,56,39]];
for (let plan=0;plan<4;plan++) {
  const sample=shortRuns(run,plan);
  assert.equal(sample.count,234);
  assert.deepEqual(sample.stats,expected[plan]);
  console.log('方案 '+String.fromCharCode(65+plan)+' 通过 '+sample.stats.join(' / '));
  for (const [criterion,entry] of sample.examples.entries()) {
    if (!entry) continue;
    const example=recordBattle(run,entry.count,entry.sequence,entry.plan);
    assert.ok(example.first[criterion]>=0);
  }
}

let runs=0;
function testSequence(n,inputs) {
  const reference=model.referenceRun(n,inputs);
  const repaired=run(1,n,inputs);
  assert.deepEqual(repaired,reference);
  assert.equal(checkLog(csvText(repaired),reference),null);
  // 独立从每个战位的初始生命推导结果，不重用两端的数组更新逻辑。
  const lanes=Array.from({length:n},(_,i)=>1+i%3);
  for (const damage of inputs) {
    for (let i=0;i<n;i++) {
      if (lanes[i]<=damage) lanes[i]=4;
      else lanes[i]-=damage;
    }
  }
  for (let plan=0;plan<4;plan++) {
    const report=recordBattle(run,n,inputs,plan);
    const end=report.timeline.at(-1);
    assert.equal(report.ends.length,inputs.length);
    assert.equal(end.x.alive,n);
    assert.equal(end.y.alive,n);
    if (plan===1 || plan===3) assert.deepEqual(end.y.slots.map(u=>u.hp),lanes);
    if (plan===1) assert.deepEqual(report.first,[-1,-1,-1]);
    if (plan===3) assert.equal(report.first[0],-1);
    const logDiff=checkLog(csvText(report.rightTrace),reference);
    assert.equal(logDiff===null,report.first[2]===-1);
    for (const [k,position] of report.first.entries()) {
      if (position===-1) continue;
      const row=report.timeline[position];
      if (k<2) assert.ok(row.end);
      assert.equal(row.matching[k],false);
    }
    runs++;
  }
  if (inputs.length<6) {
    for (const damage of [1,2,3]) testSequence(n,inputs.concat([damage]));
  }
}
for (let n=1;n<=6;n++) {
  for (const d of [1,2,3]) testSequence(n,[d]);
}
const traces=recordBattle(run,3,[2],0);
assert.equal(traces.timeline[traces.first[2]].right[2],4);
assert.deepEqual(traces.first,[8,8,6]);
assert.deepEqual(recordBattle(run,3,[1],3).first,[-1,-1,1]);
assert.equal(cppDownload(3,6,[3,2,1]).includes('simulate(3, 6, 3, 3, 2, 1, 0, 0, 0);'),true);
assert.throws(()=>checkLog('bad',traces.leftTrace));
assert.throws(()=>checkLog(csvText(traces.leftTrace)+'<tag>',traces.leftTrace));
assert.equal(runs,26208);
assert.equal(cross,54);
console.log('首帧对照 '+cross+' 组，覆盖 '+runs+' 场 1 到 6 帧的战斗。');
