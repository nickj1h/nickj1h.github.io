'use strict';

function readerIntro() {
  const item = chapters[lab.id];
  return `<section class="panel introCard">
    <div><div class="miniLabel">${icon('book',16)}概念精讲　/　${item.name}</div>
    <h2>${item.entry}</h2><p>${item.lead}</p></div>
    <a class="border" href="${urlFor(lab, 'theory')}">跟着推一遍 ${icon('forward', 16)}</a>
  </section>`;
}

function pairPanel(item) {
  const [a, delta] = item.pair;
  const b = Object.assign({}, a, delta);
  const changedControl = lab.controls.find(control => a[control.id] !== b[control.id]);
  const before = lab.run(a);
  const after = lab.run(b);
  const change = changedControl.label + '　' + valueName(changedControl,a[changedControl.id]) + ' → ' + valueName(changedControl,b[changedControl.id]);
  const rest = lab.controls.filter(c => c !== changedControl).map(c => c.label + ' ' + valueName(c,a[c.id])).join('，');
  let rows = '';
  before.metrics.forEach((m,i) => {
    const n = after.metrics[i];
    rows += `<tr><th>${m[0]}</th><td>${m[1]} ${m[2]}</td><td class="revealB"><span>${n[1]} ${n[2]}</span></td></tr>`;
  });
  const conditions = [before, after].map(out => out.checks.filter(c => c[1]).length + ' / ' + out.checks.length);
  return `<section class="pair" id="counterfactual">
    <h3>${icon('compare',18)}只改一个条件，先猜结果</h3>
    <p>两组都采用${rest}。</p>
    <div class="change">${change}</div>
    <p>${item.pairReason}</p>
    <div class="scrollTable"><table id="paired" class="concealed"><thead><tr><th>指标</th><th>方案 A</th><th>方案 B</th></tr></thead>
      <tbody>${rows}<tr><th>满足条件</th><td>${conditions[0]}</td><td class="revealB"><span>${conditions[1]}</span></td></tr></tbody>
    </table></div>
    <div class="tools"><button id="reveal" class="primary" aria-expanded="false" aria-controls="paired">查看 B 的结果</button>
      <button id="tryA" class="border">用 A 做实验</button><button id="tryB" class="border">用 B 做实验</button></div>
    <p class="small">进入实验会载入相应参数，已通过的记录会保留。</p>
  </section>`;
}

function conceptQuestion(item) {
  const letters = ['A','B','C'];
  const options = item.options.map((entry,i) =>
    `<button class="option" data-concept="${i}" aria-pressed="false"><b>${letters[i]}</b><span>${entry[0]}</span></button>`
  ).join('');
  return `<section id="knowledge" class="panel prose article">
    <div class="miniLabel">${icon('inspect',16)}检验理解 · 新场景</div>
    <h2>${item.question}</h2>
    <div class="options">${options}</div>
    <div role="status" id="explanation"></div>
    <h3>把问题再推进一步</h3><p>${item.transfer}</p>
    <a class="textButton" href="${urlFor(lab,'field')}">把推理记在本课笔记里 ${icon('forward',15)}</a>
  </section>`;
}

function selectConcept(id) {
  const item = chapters[lab.id];
  const ok = id === item.correct;
  for (const button of document.querySelectorAll('[data-concept]')) {
    const selected = Number(button.dataset.concept) === id;
    button.setAttribute('aria-pressed', String(selected));
    button.classList.toggle('right', selected && ok);
  }
  let html = `<div class="notice ${ok ? 'positive' : 'warn'}"><b>${ok ? '判断正确' : '再推一步'}</b><p>${item.options[id][1]}</p></div>`;
  if (ok) {
    if (!record.reasoned) certify('reasoned', true);
    if (record.validLab) html += success('概念练习通过', 'code', '去写代码');
    else html += success('概念练习通过', 'lab', '去做实验');
  }
  $('explanation').innerHTML = html;
}

function showTheory() {
  const content = guides[lab.id];
  const item = chapters[lab.id];
  const glossary = item.terms.map(([name,text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`).join('');
  const steps = item.steps.map(step => `<li>${step}</li>`).join('');
  const pieces = [
    ['motivation','为什么引入这个概念'], ['terms', '三个关键概念'], ['math', '从定义到计算'],
    ['steps','一步步推演'], ['counterfactual','交互对照'], ['limits','工程边界'], ['knowledge','检验理解']
  ];
  const links = pieces.map(([part,title],i) => `<button data-jump="${part}"><span>${pad(i+1)}</span>${title}</button>`).join('');
  $('screen').innerHTML = `<div class="work reading">
    <div class="column">
      <article class="panel prose article">
        <div class="miniLabel">${icon('book',16)}${item.name}</div>
        <h2 id="motivation">${item.entry}</h2><p>${item.reason}</p>
        <h3 id="terms">需要先认识的三个概念</h3><dl class="glossary">${glossary}</dl>
        <h3 id="math">${content.heading}</h3>
        <p>${content.why}</p><pre class="math">${safe(content.formula)}</pre>
        <h3 id="steps">${item.walkTitle}</h3><ol class="procedure">${steps}</ol>
        <details class="example"><summary>回到本课数据，再算一次</summary><p>${content.example}</p></details>
        ${pairPanel(item)}
        <h3 id="limits">实际工程还要考虑什么？</h3><p>${item.depth}</p>
        <h3>本课模型的边界</h3><p>${content.limit}</p>
        <h3>延伸阅读</h3>${refs(content.refs)}
      </article>
      ${conceptQuestion(item)}
    </div>
    <div class="column contents">
      <section class="panel prose"><h2>${icon('journal')}本课导读</h2><nav class="jump" aria-label="本课导读">${links}</nav>
      <div class="readActions"><a class="textButton" href="#${lab.id}">${icon('tune',16)}交互实验</a><a class="textButton" href="${urlFor(lab,'code')}">${icon('code',16)}代码练习</a></div>
      </section>
      ${currentPanel()}
    </div>
  </div>`;
  for (const button of document.querySelectorAll('[data-jump]')) {
    button.onclick = () => {
      const target = $(button.dataset.jump);
      target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    };
  }
  $('reveal').onclick = () => {
    const shown = $('reveal').getAttribute('aria-expanded') === 'true';
    $('paired').classList.toggle('concealed', shown);
    $('reveal').setAttribute('aria-expanded',String(!shown));
    $('reveal').textContent = shown ? '查看 B 的结果' : '隐藏 B 的结果';
  };
  const [a, delta] = item.pair;
  $('tryA').onclick = () => {
    setRecord('p',Object.assign({},a));
    location.hash = lab.id;
  };
  $('tryB').onclick = () => {
    setRecord('p',Object.assign({},a,delta));
    location.hash = lab.id;
  };
  for (const choice of document.querySelectorAll('[data-concept]')) {
    choice.onclick = () => selectConcept(Number(choice.dataset.concept));
  }
  if (record.reasoned) selectConcept(item.correct);
}

function currentPanel() {
  const result = lab.run(record.p);
  const list = result.metrics.map(m => `<li>${m[0]}<span class="grow"></span><b>${m[1]} ${m[2]}</b></li>`).join('');
  return noteCard('当前实验', `<ul class="facts">${list}</ul><p class="small">${result.caption}</p>`,'scan');
}
