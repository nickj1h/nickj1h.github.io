'use strict';

/** 项目要求独立于网页答题记录。每个阶段都能在同一个个人练习关卡继续迭代。 */
const milestones = [
  {
    name:'把一张图变成可调试的材质', range:[1, 8], start:1,
    deliver:'在个人 Cocos 工程做一扇会亮的窗。靠近时暖灯亮起，离开时平滑熄灭。加上原图、UV、灰度、梯度、法线五种调试视图，同一输入录制两遍。',
    peers:[['frame','帧时间'],['clock','固定步长'],['command','输入缓冲']],
    ask:'把移动速度翻倍后，为什么灯会提前或延后熄灭？让 AI 给出两个可以用一次回放区分的假设。你自己规定如何判定。',
    checks:['提供可运行场景和输入回放，在 30 与 60 FPS 下解释相同时间点的差别。','手算一个采样点，再核对调试视图。能说明贴图、UV、光照分别对结果做了什么。']
  },
  {
    name:'让灯塔在夜里可信地发光', range:[9,12], start:9,
    deliver:'把窗灯扩展为旋转的灯塔。区分底色、法线和自发光。加入遮挡物和能反射暖光的墙面，保留关闭间接项的开关。切出场景时打断一次异步载入。',
    peers:[['async','异步回调'],['pool','对象池'],['handle','C++ 句柄']],
    ask:'模型声称“同名节点仍在就能回填法线”。连续重进关卡、让旧请求最后返回，检查资源归属和释放次序。',
    checks:['提交法线旋转、半光白块、遮挡前后、红墙反射四组可复现对照。','记录连进连退时每份资源的持有者，证明过期回调不会污染新场景。']
  },
  {
    name:'从二维练习进入三维关卡', range:[13,16], start:13,
    deliver:'在 C++ 或 Unreal 个人工程搭建灰盒岛屿。角色走上坡道，镜头绕塔，灯具跟随挂点。让同一物体同时出现在近景和远景，对照两个粗糙度与一次非均匀缩放。',
    peers:[['aim','方向与选敌'],['sweep','连续碰撞'],['stride','动画相位']],
    ask:'让 AI 标注每个向量的坐标系和单位，自己用非均匀缩放检查法线与切线是否仍垂直。要求能从抓帧数据还原一个顶点的去向。',
    checks:['提交模型到裁剪空间的推导，标出深度测试、材质输入和最终像素。','用近远镜头、斜坡、急转与停步回放，解释一次穿透、滑步或高光异常的最早分歧。']
  },
  {
    name:'为每一项优化提交代价账单', range:[17,19], start:17,
    deliver:'用相同相机路径比较纹理过滤、两轮卷积和分块点灯。配套 C++ 程序提供稀疏与重叠两种负载。修改一种内存布局或遍历顺序，给出你预期看到变化的指标。',
    peers:[['cache','缓存行'],['draw','合批'],['jobs','任务图']],
    ask:'拿一项 AI 建议，先写下什么数据会让你放弃它。至少保留一次失败优化，解释它为何在另一种负载下变慢。',
    checks:['基线与候选共用固定输入。记录分辨率、设备、构建、热状态、运行顺序、误差与原始样本。','在目标设备上分开读 CPU、GPU 与内存数据，解释瓶颈，用密集场景验证回退条件。']
  },
  {
    name:'完成一次可交接的版本发布', range:[20,20], start:20,
    deliver:'交付“灯塔巡夜”这段 60–90 秒可玩的关卡。走出室内、穿过灯群、触发互动、切换资源区再返回。保留固定种子、相机轨迹与开关。用两个本地进程或录制快照加入一名远端角色，注入一次延迟或乱序。',
    peers:[['predict','预测校正'],['snapshot','快照'],['replay','回放'],['stream','流送'],['tests','变异测试'],['ship','上线验收']],
    ask:'把 AI 生成的方案当作待审合并请求。独立提供最小反例、验收预算和回滚步骤。让另一位开发者按说明复现并记录一次追问和修订。',
    checks:['提交可运行构建、60–90 秒回放、网络扰动日志和一次跨区流送的峰值，指出第一个分歧。','提交视觉基线、帧捕获、低配路径和回退验证。由他人独立复现一次，写清未覆盖的机型和风险。']
  }
];

function projectState() {
  if (!records.projects) records.projects = {};
  return records.projects;
}

function persistProjects() {
  try {
    localStorage.setItem(key, JSON.stringify(records));
  } catch {
    el('saveState').textContent = '本次会话练习';
  }
}

function roadmapCard(stage, i) {
  const steps = projectState();
  if (!steps[i]) steps[i] = { claims:[], notes:'' };
  const state = steps[i];
  const card = document.createElement('section');
  card.className = 'stageCard panel shelf';
  const title = document.createElement('div');
  title.className = 'stageTitle';
  const [first,last] = stage.range;
  const range = first === last ? pad(first) : pad(first) + '–' + pad(last);
  const link = newLink('第 ' + range + ' 课 →','#'+stage.start);
  title.append(makeText('span',pad(i+1),'stageNo'), makeText('h2',stage.name), link);
  card.append(title,makeText('p',stage.deliver));
  const row = document.createElement('div');
  row.className = 'pairLinks';
  row.append(makeText('span','配套客户端实验'));
  for (const pair of stage.peers) row.append(newLink(pair[1] + ' ↗','https://nickj1h.github.io/client-lab/#'+pair[0]));
  card.append(row,makeText('p',stage.ask,'prompt'));
  const evidence = document.createElement('details');
  const summary = document.createElement('summary');
  function count() {
    summary.textContent = '作品自评与证据　' + state.claims.filter(Boolean).length + ' / ' + stage.checks.length;
  }
  count();
  evidence.append(summary);
  for (const [k, criterion] of stage.checks.entries()) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = Boolean(state.claims[k]);
    box.onchange = () => {
      state.claims[k] = box.checked;
      count();
      persistProjects();
    };
    label.append(box,makeText('span',criterion));
    evidence.append(label);
  }
  const area = document.createElement('textarea');
  area.value = state.notes;
  area.rows = 4;
  area.maxLength = 8000;
  area.placeholder = '填写构建版本、设备、可复现步骤、测量结果、失败条件与复核意见。不要填入内部资料。';
  area.setAttribute('aria-label', stage.name+'的证据');
  area.oninput = () => {
    state.notes = area.value;
    persistProjects();
  };
  evidence.append(area);
  card.append(evidence);
  return card;
}

function showPortfolio() {
  const page = el('portfolio');
  const head = document.createElement('div');
  head.className = 'pathIntro';
  head.append(makeText('div','SHADER LAB   /   CLIENT LAB','eyebrow'));
  head.append(makeText('h1','从第一束光，到一段能交付的游戏'));
  head.append(makeText('p','沿着 20 节图形学课和 18 个客户端实验，把同一段「灯塔巡夜」关卡做五遍。每轮多解决一类真实问题，也多留一份别人能复核的证据。'));
  const jump = newLink('从第 9 课进阶 →','#9');
  jump.className = 'primary';
  const actions = document.createElement('div');
  actions.className = 'benchActions';
  const saveButton = makeText('button','导出学习档案 ↓','outlined');
  saveButton.onclick = () => exportPortfolio(courses.map((c,i)=>i),true);
  actions.append(jump,saveButton,newLink('客户端工程课 ↗','https://nickj1h.github.io/client-lab/'));
  head.append(actions);
  page.replaceChildren(head);
  page.append(makeText('p','第一次学图形学可从左侧第 1 课起步。先手算一个样例，再运行程序。第 9 课起每节都有 GLSL 修复题、画面差分和 AI 评审。作品自评独立保存，网页不会根据答题数判定你的职业等级。','pathNote'));
  for (const [i,stage] of milestones.entries()) page.append(roadmapCard(stage,i));
  const end = document.createElement('section');
  end.className = 'panel shelf';
  end.append(makeText('div','FINAL REVIEW · 工程验收','eyebrow'),makeText('h2','什么样的证据能让同事放心合入？'));
  end.append(makeText('p','先写明预算。比如目标是 60 FPS，每帧间隔约 16.67 ms。任选你实际支持的设备和目标帧率，预先约定 P95、P99、内存峰值、画质误差和触发回退的条件。保留超预算帧，注明同步、加载和温控的影响。'));
  end.append(makeText('p','将可运行的构建交给同伴，自己只提供复现步骤。让对方找到开关、重跑基线、定位至少一个被拒绝的改动，再口头解释取舍。如果去掉 AI 生成的说明，你还能独立推导、调试和承担发布决定吗？'));
  end.append(makeText('p','记录保存在当前浏览器。导出文件为本地 Markdown，包含本页自评、当前代码、上次通过的实现、测试摘要与工程笔记。项目构建、抓帧和真机原始数据请自行附在作品目录。'));
  const exportAll = makeText('button','导出学习档案 ↓','primary');
  exportAll.onclick = saveButton.onclick;
  end.append(exportAll);
  page.append(end);
}

function downloadText(name,content,type) {
  const blob = new Blob([content],{type});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function exportPortfolio(indices, includeProjects = false) {
  const lines = ['# Shader Lab · 学习档案','',new Date().toISOString(),''];
  if (includeProjects) {
    lines.push('## 灯塔巡夜 · 作品自评','','自评与网页练习分开记录。实际工程结果请以构建、抓帧与测量文件为准。','');
    for (const [i,stage] of milestones.entries()) {
      const saved = projectState()[i];
      lines.push('### '+stage.name,'',stage.deliver,'');
      for (const [k,item] of stage.checks.entries()) {
        const tick = saved?.claims[k] ? 'x' : ' ';
        lines.push('- [' + tick + '] ' + item);
      }
      lines.push('',saved?.notes || '尚未记录项目证据。','');
    }
  }
  for (const i of indices) {
    const course = courses[i];
    const state = records[i] || {};
    lines.push('## '+pad(i+1)+' · '+course.title,'','[回到本课](https://nickj1h.github.io/shader-lab/#'+(i+1)+')','');
    const list = [state.understood ? '概念已通过' : '概念待自测',state.done ? '练习曾通过' : '练习未通过'];
    if (course.reference) list.push(state.reviewed ? '评审已通过' : '评审待完成');
    lines.push(list.join(' / '),'');
    if (course.field) lines.push(course.field.evidence,'',state.journal || '尚未记录工程证据。','');
    if (state.values) lines.push('参数　'+JSON.stringify(state.values),'');
    if (state.code) lines.push('当前草稿','','~~~glsl',state.code,'~~~','');
    if (state.verified && state.verified !== state.code) lines.push('上次通过的实现','','~~~glsl',state.verified,'~~~','');
    for (const result of state.tests || []) {
      lines.push('- '+result.label+'　最大通道差 '+result.peak+'　平均绝对差 '+result.mean+'　'+(result.mask || ''));
    }
    lines.push('');
    for (const run of state.runs || []) {
      lines.push('### '+run.settings,'',run.time+' / '+run.image,'','256 × 256 浏览器同步测量，包含提交和读回。每条路径 24 个样本。','');
      lines.push('全灯 '+benchSummary(run.direct),'','分块 '+benchSummary(run.tiled),'');
      if (run.source !== state.verified) lines.push('测量时的实现','','~~~glsl',run.source,'~~~','');
    }
  }
  const suffix = includeProjects ? 'portfolio' : pad(indices[0]+1);
  downloadText('shader-lab-'+suffix+'.md',lines.join('\n'),'text/markdown;charset=utf-8');
}
