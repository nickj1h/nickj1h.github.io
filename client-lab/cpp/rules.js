'use strict';

// 独立按题意计算四个期望值。只比较题目关心的输出，避免把被测实现抄成答案。
const rules = {
  ratio: {
    reason:'用生命值乘以宽度，再加上半个分母，最后整除 100。本题的输入都是小整数，运算范围足够。',
    think:'若两种写法都在两个 int 相除后才做转换，它们可能在所有输入上返回相同的错值。再加入一条根据题意算出的期望，才能判断两者对错。',
    expect(hp,width) {
      return [hp,100,hp*10,Math.floor((hp*width+50)/100)];
    }
  },
  ref: {
    reason:'有效伤害至多等于当前生命。两个名字最终都应指向同一个对象，并读出非负的剩余生命。',
    think:'给健康角色造成 1 点伤害，可以检查是否改到原件。给只剩 1 点生命的角色造成 2 点伤害，才能进一步检查下界。试试前一组通过、后一组失败的方案。',
    expect(hp,damage) {
      const left = hp - Math.min(hp,damage);
      return [left,left,1,damage];
    }
  },
  ptr: {
    reason:'未选中时，场上队友的生命保持 45。倒地状态保持 0。只有存活目标能被治疗，施法者始终是 60。',
    think:'用同一个存活目标试十种治疗量，可能认不出任何错误。先把输入按业务状态分组，再在各组内找上下界。',
    expect(state,heal) {
      if (state===0) return [0,60,45,0];
      if (state===1) return [1,60,0,0];
      return [1,60,Math.min(100,45+heal),1];
    }
  },
  vector: {
    reason:'添加 N 个单位后恰有 N 个编号。非空时首号为起始值，末号为起始值加 N 减一。容量增长策略不参与判分。',
    think:'只验证末尾编号通常发现不了前面多出的默认元素。零个单位能隔离初始化产生的副作用。再试一个单位，区分预留空间与构造对象。',
    expect(n,first) {
      if (n===0) return [0,null,-1,-1];
      return [n,null,first,first+n-1];
    }
  },
  scope: {
    reason:'上传调用申请一次、归还一次，退出时占用恢复为进来时的值。只有成功退出才提交。',
    think:'改变初始占用能抓住直接把计数清零的错误。这里还要改变退出路径，才能发现只在部分分支归还资源的实现。',
    expect(reason,initial) {
      return [initial,1,1,Number(reason===0)];
    }
  },
  move: {
    reason:'初始道具只能有一份，交接完成后原道具应由背包独占，回复总量为充能数乘以单次回复量。',
    think:'充能等于零时，仅检查总回复无法区分空背包和持有零充能道具的背包。方案会在所有输入上失败也有可能，判断依据是完整的所有权规则。',
    expect(charges,heal) {
      return [0,1,1,charges*heal];
    }
  },
  capture: {
    reason:'外部两个版本最终都已更新。期间只要换绑过一次，旧请求就不能写入图标。否则恰好写一次原请求图标。',
    think:'观察“发起请求→换绑→完成”的顺序。即使两个错误方案都往过期格子写了图标，写入的编号也可能不同。用写入次数判断能否写，用图标编号检查写了什么。',
    expect(first,changes) {
      const now = first+changes;
      if (changes>0) return [now,now,0,0];
      return [first,first,100+first,1];
    }
  },
  virtual: {
    reason:'护甲最多抵消原始伤害。扣血量记录减免后的完整值，最终生命最低为零。',
    think:'基类按值传参、显式指定基类函数都可能走到基础规则。若输入输出无法区分根因，在两份代码中找到第一次决定调用方式的位置。',
    expect(raw,block) {
      const loss = raw-Math.min(raw,block);
      return [raw,block,loss,100-Math.min(100,loss)];
    }
  },
  wave: {
    reason:'按帧初每个单位独立计算。死亡时贡献一个生命为 4 的替补，存活时贡献受伤后的生命。每个位置最终恰好对应一个成员。',
    think:'先用一个单位暴露新生单位再次受击的问题，再把相邻两个单位放到一起，检查移除一个成员时是否跳过第二个。只核对人数会漏掉两种错误。',
    expect(n,damage) {
      let born=0, total=0;
      for (let i=0; i<n; i++) {
        const hp = 1+i%3;
        if (hp<=damage) {
          born++;
          total+=4;
        } else total+=hp-damage;
      }
      return [n,born,n,total];
    }
  }
};

function lastValues(run,index,version,x,y) {
  const list = run(index,version,x,y);
  return list[list.length-1].values;
}

function isCorrect(expected,values) {
  for (const [i,n] of expected.entries()) {
    if (n!==null && values[i]!==n) return false;
  }
  return true;
}

function comparePair(p,index,a,b,x,y,run) {
  const expected = rules[p.id].expect(x,y);
  const left = lastValues(run,index,a,x,y);
  const right = lastValues(run,index,b,x,y);
  const passes = [isCorrect(expected,left),isCorrect(expected,right)];
  const changed = left.some((n,i)=>n!==right[i] && expected[i]!==null);
  return {x,y,expected,left,right,passes,changed};
}

function scanPairs(p,index,a,b,run) {
  let total = 0, both = 0, onlyA = 0, onlyB = 0, different = 0;
  let witness = null, wrong = null;
  const [first,second] = p.inputs;
  for (let x=first[1]; x<=first[2]; x++) {
    for (let y=second[1]; y<=second[2]; y++) {
      const result = comparePair(p,index,a,b,x,y,run);
      total++;
      if (result.changed) different++;
      const [goodA,goodB] = result.passes;
      if (goodA && goodB) both++;
      else if (goodA) onlyA++;
      else if (goodB) onlyB++;
      if (!witness && goodA!==goodB) witness=result;
      if (!wrong && !goodA && !goodB) wrong=result;
    }
  }
  return {total,both,onlyA,onlyB,neither:total-both-onlyA-onlyB,different,witness,wrong};
}

function rounding(hp,width) {
  const direct = hp/100*width;
  const actual = Math.floor(direct+0.5);
  const target = rules.ratio.expect(hp,width)[3];
  return {hp,width,direct,actual,target};
}

function findRoundingCases(p) {
  const found = [];
  const [first,second] = p.inputs;
  for (let x=first[1]; x<=first[2]; x++) {
    for (let y=second[1]; y<=second[2]; y++) {
      const sample = rounding(x,y);
      if (sample.actual!==sample.target) found.push(sample);
    }
  }
  return found;
}

if (typeof module!=='undefined') module.exports = {rules,lastValues,isCorrect,comparePair,scanPairs,rounding,findRoundingCases};
