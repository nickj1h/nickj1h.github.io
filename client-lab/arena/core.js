'use strict';

const model = typeof module==='undefined' ? {referenceRun,startActors,cppFile,tsFile,imageData} : require('./bundle.js');
const columns = 'frame,kind,id,lane,before,after,source';
const criteria = ['人数与总血量','每个战位','事件顺序'];
const plans = ['A · 按实时长度迭代','B · 固定帧初人数','C · 移除后继续递增','D · 逆序处理'];
const scenes = [
  {name:'替补受击',count:3,sequence:[2,1,2],plan:0},
  {name:'漏掉邻位',count:4,sequence:[1,2],plan:2},
  {name:'结局相同',count:3,sequence:[1],plan:3}
];

function makeBattle() {
  const raw = atob(model.imageData);
  const bytes = new Uint8Array(raw.length);
  for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  let trace=[];
  function emit(frame,kind,id,lane,before,after,source) {
    trace.push([frame,kind,id,lane,before,after,source]);
  }
  const moduleImage = new WebAssembly.Module(bytes);
  const vm = new WebAssembly.Instance(moduleImage,{env:{emit}});
  return function play(strategy,n,inputs) {
    if (!Number.isInteger(strategy) || strategy<0 || strategy>3) throw Error('策略超出范围');
    if (!Number.isInteger(n) || n<1 || n>6) throw Error('位置数超出范围');
    if (inputs.length<1 || inputs.length>6) throw Error('帧数超出范围');
    for (const d of inputs) {
      if (!Number.isInteger(d) || d<1 || d>3) throw Error('伤害超出范围');
    }
    trace = [];
    const padded=inputs.concat([0,0,0,0,0,0]);
    vm.exports.simulate(strategy,n,inputs.length,padded[0],padded[1],padded[2],padded[3],padded[4],padded[5]);
    if (!trace.length) throw Error('未生成有效记录');
    return trace;
  };
}

function summary(slots) {
  let count=0,total=0;
  for (const a of slots) {
    if (a.hp>0) count++;
    total+=a.hp;
  }
  return {count,total};
}

// 用不可变的战位记录回看每次事件。后一次修改不能改变旧画面。
function snapshots(count,events) {
  const slots=model.startActors(count);
  const frames=[];
  for (const event of events) {
    const [frame,kind,id,lane,before,after,source]=event;
    if (kind===0) frames.push([]);
    if (kind===1 || kind===2) {
      const old=slots[lane-1];
      if (!old || old.hp!==before) throw Error('更新前的生命不匹配');
      if (kind===1 && old.id!==id) throw Error('受击对象不匹配');
      if (kind===2 && old.id!==source) throw Error('替补来源不匹配');
      slots[lane-1]={id,lane,hp:after};
    }
    const {count:alive,total}=summary(slots);
    if (kind===0 || kind===3) {
      if (before!==alive || after!==total) throw Error('观测与结算数字不同');
    }
    frames[frame-1].push({event,slots:slots.slice(),alive,total});
  }
  return frames;
}

function sameRow(a,b) {
  if (!a || !b) return a===b;
  return a.every((n,i)=>n===b[i]);
}

function sameUnits(a,b) {
  return a.slots.every((u,i)=>{
    const twin=b.slots[i];
    return u.id===twin.id && u.hp===twin.hp;
  });
}

// 每一帧分别对齐开始、业务事件、帧末。缺少的事件保留空格，不让后续整帧错位。
function align(count,leftTrace,rightTrace) {
  const leftFrames=snapshots(count,leftTrace);
  const rightFrames=snapshots(count,rightTrace);
  const first=[-1,-1,-1];
  const timeline=[];
  const ends=[];
  for (const [i,a] of leftFrames.entries()) {
    const b=rightFrames[i];
    const length=Math.max(a.length,b.length);
    for (let k=0; k<length; k++) {
      const end=k===length-1;
      const x=end ? a[a.length-1] : a[Math.min(k,a.length-2)];
      const y=end ? b[b.length-1] : b[Math.min(k,b.length-2)];
      const left=!end && k>=a.length-1 ? null : x.event;
      const right=!end && k>=b.length-1 ? null : y.event;
      const matching=[
        x.alive===y.alive && x.total===y.total,
        sameUnits(x,y),
        sameRow(left,right)
      ];
      for (let j=0;j<3;j++) {
        if (j!==2 && !end) continue;
        if (first[j]===-1 && !matching[j]) first[j]=timeline.length;
      }
      const item={frame:i+1,k,x,y,left,right,end,matching};
      if (end) ends.push(timeline.length);
      timeline.push(item);
    }
  }
  return {timeline,first,ends,leftTrace,rightTrace};
}

function recordBattle(run,n,inputs,plan) {
  return align(n,model.referenceRun(n,inputs),run(plan,n,inputs));
}

function shortRuns(run,plan) {
  const stats=[0,0,0];
  const examples=[null,null,null];
  let count=0;
  for (let length=1;length<=3;length++) {
    for (let n=1;n<=6;n++) {
      for (let key=0;key<3**length;key++) {
        const inputs=[];
        let remaining=key;
        for (let t=0;t<length;t++) {
          inputs.unshift(1+remaining%3);
          remaining=Math.floor(remaining/3);
        }
        const test=recordBattle(run,n,inputs,plan);
        count++;
        for (let k=0;k<3;k++) {
          if (test.first[k]<0) stats[k]++;
          else if (!examples[k]) examples[k]={count:n,sequence:inputs,plan};
        }
      }
    }
  }
  return {stats,examples,count};
}

function describe(row) {
  if (!row) return '本帧没有对应事件';
  const [frame,kind,id,lane,old,hp,from]=row;
  if (kind===0) return '第 '+frame+' 帧开始，范围伤害 '+from;
  if (kind===1) return '战位 '+lane+' · #'+id+' 受击，'+old+' → '+hp;
  if (kind===2) return '战位 '+lane+' · #'+from+' 阵亡，#'+id+' 替补';
  return '帧末 · '+old+' 个单位，总生命 '+hp;
}

function cppDownload(plan,count,sequence) {
  const args=[plan,count,sequence.length].concat(sequence);
  while (args.length<9) args.push(0);
  return model.cppFile.replace('simulate(0, 3, 3, 2, 1, 2, 0, 0, 0);','simulate('+args.join(', ')+');');
}

function tsDownload(count,sequence) {
  return model.tsFile+'\nconsole.log("'+columns+'");\nfor (const row of referenceRun('+count+', '+JSON.stringify(sequence)+')) console.log(row.join(","));\n';
}

function csvText(trace) {
  return columns+'\n'+trace.map(row=>row.join(',')).join('\n')+'\n';
}

function checkLog(text,expected) {
  if (text.length>14000) throw Error('请只复制一次完整回放。');
  const lines=text.trim().split(/\r\n?|\n/);
  if (lines.shift()!==columns) throw Error('请连同首行列名一起粘贴。');
  if (lines.length<1 || lines.length>120) throw Error('回放的行数不在练习范围内。');
  const rows=[];
  for (const line of lines) {
    const values=line.split(',');
    if (values.length!==7 || values.some(n=>!/^\d{1,6}$/.test(n))) throw Error('第 '+(rows.length+2)+' 行需要 7 个非负整数。');
    const row=values.map(Number);
    if (row[1]>3 || row[0]<1 || row[0]>6) throw Error('第 '+(rows.length+2)+' 行的事件类型或帧号超出范围。');
    rows.push(row);
  }
  const length=Math.max(expected.length,rows.length);
  for (let k=0;k<length;k++) {
    if (!sameRow(expected[k],rows[k])) return {k,expected:expected[k],actual:rows[k]};
  }
  return null;
}

if (typeof module!=='undefined') module.exports={model,criteria,scenes,makeBattle,recordBattle,shortRuns,cppDownload,tsDownload,csvText,checkLog,describe};
