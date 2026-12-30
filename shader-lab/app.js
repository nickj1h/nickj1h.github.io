'use strict';

const paths = {
  menu: 'M3 6h18M3 12h18M3 18h18',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  github: 'M9 22v-3.5c-4 .8-4-2-5-2.5M15 22v-3.7c0-1-.3-1.8-.8-2.3 3.2-.4 6.6-1.5 6.6-7a5.4 5.4 0 0 0-1.5-3.7c.2-.7.5-2-.2-3.4 0 0-1.2-.3-3.9 1.4a14 14 0 0 0-6.4 0C6 1.6 5 2 5 2c-.7 1.5-.5 2.8-.3 3.5A5.3 5.3 0 0 0 3.2 9c0 5.5 3.4 6.6 6.6 7-.5.4-.8 1.2-.8 2.5',
  left: 'M20 12H4m7-7-7 7 7 7',
  right: 'M4 12h16m-7-7 7 7-7 7',
  x:'M6 6l12 12M6 18 18 6',
  code:'M7 6l-6 6 6 6m10-12 6 6-6 6M14 4l-4 16',
  function:'M17 4c-2-3-5-1-5.7 2L8 18c-.6 2.5-2.4 3.6-4.5 2M6 10h10m-2 4 6 6m-6 0 6-6',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  play:'M6 3v18l14-9z', pause:'M7 5v14m10-14v14',
  check:'M4 12l5 5L20 6', ok:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7.5 12l3 3 6-6',
  reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  cross:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  sliders:'M3 7h4m6 0h8M3 17h9m6 0h3M13 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0m5 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0m-5 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0m-5 0h.01',
  bulb:'M9 17c0-3-4-3.5-4-8a7 7 0 0 1 14 0c0 4.5-4 5-4 8zM10 21h4',
  upload:'M3 15v5h18v-5M12 16V3M7 8l5-5 5 5',
  compare:'M12 2v20M9 5H3v14h6M15 5h6v14h-6m0-11 3 3-3 3'
};

function icon(id) {
  return '<svg width="17" height="17" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[id] + '"/></svg>';
}

const el = id => document.getElementById(id);
for (const item of document.querySelectorAll('[data-icon]')) item.insertAdjacentHTML('afterbegin', icon(item.dataset.icon));
const workshops = lightingLabs.concat(spaceLabs, performanceLabs);
const courses = lessons.concat(advancedLessons, workshops);
const key = 'shader-lab.learning.v1';
const code = el('code');
const flatCanvas = el('output');
const meshCanvas = el('mesh');
let output = flatCanvas;
const img = el('image');
const example = img.getAttribute('src');
const flatViewer = createPreview(flatCanvas);
let meshViewer;
let viewer = flatViewer;
const pad = n => String(n).padStart(2, '0');
const limit = x => Math.min(1, Math.max(0, x));
let records = {};
let lesson, index, values, lastGood, tab = 'shader';
let time = 0, animated = false, paused = false, comparing = false;
let lastTick = 0, frame = 0, messageTimer, activeURL;
let cursor = [0.5, 0.5];
let valid = false;
let demoIndex = 0;
let workshop = false;
let demoValues = {};
let benchmarkRun = 0;
let onPath = false;
try {
  records = JSON.parse(localStorage.getItem(key)) || {};
} catch {
  el('saveState').textContent = '本次会话练习';
}

/** 仅保存本地进度、参数和代码。 */
function save() {
  const entry = records[index];
  entry.code = code.value;
  entry.values = values;
  entry.lastGood = lastGood;
  try {
    localStorage.setItem(key, JSON.stringify(records));
  } catch {
    el('saveState').textContent = '本次会话练习';
  }
}

function notify(text) {
  const box = el('toast');
  box.textContent = text;
  box.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { box.hidden = true; }, 2300);
}

function navigation() {
  let completed = 0;
  let links = '<h3>课前图解</h3><a href="primer.html"><span class="thumb t1"></span><b>00</b>从图片到像素</a>';
  let bars = '';
  for (let i = 0; i < courses.length; i++) {
    if (i === 0) links += '<h3>基础实验</h3>';
    if (i === 5) links += '<h3>线性代数与视觉</h3>';
    if (i === 8) links += '<h3>光照与材质</h3>';
    if (i === 12) links += '<h3>三维渲染管线</h3>';
    if (i === 16) links += '<h3>性能与交付</h3>';
    const done = records[i]?.done;
    if (done) completed++;
    const current = !onPath && i === index ? ' aria-current="page"' : '';
    const mark = done ? '<span class="sr">已完成</span>' + icon('check') : '';
    const thumb = '<span class="thumb t' + (i + 1) + '"></span>';
    links += '<a href="#' + (i + 1) + '"' + current + '>' + thumb + '<b>' + pad(i + 1) + '</b>' + courses[i].title + mark + '</a>';
    bars += done ? '<i class="finished"></i>' : '<i></i>';
  }
  el('chapters').innerHTML = links;
  el('progress').innerHTML = bars;
  el('count').textContent = completed + ' / ' + courses.length;
  const understood = courses.filter((course, i) => records[i]?.understood).length;
  el('quizCount').textContent = understood + ' / ' + courses.length;
  const reviewed = courses.filter((course, i) => records[i]?.reviewed).length;
  el('reviewCount').textContent = reviewed + ' / ' + workshops.length;
  el('done').hidden = !records[index]?.done;
  return completed;
}

/** 用普通文本区接收输入，底层着色副本只做显示。 */
function highlight() {
  const source = code.value;
  const paint = el('paint');
  const tokens = /\/\/[^\n]*|\b(?:float|vec[234]|int|bool|if|else|return|const|void|mat[234])\b|\bu_\w+|\b\w+(?=\s*\()|\b\d+(?:\.\d*)?/g;
  const buffer = document.createDocumentFragment();
  let start = 0;
  for (const match of source.matchAll(tokens)) {
    buffer.append(source.slice(start, match.index));
    const span = document.createElement('span');
    const word = match[0];
    span.textContent = word;
    if (word.startsWith('//')) span.className = 'comment';
    else if (word.startsWith('u_')) span.className = 'uniform';
    else if (/^\d/.test(word)) span.className = 'num';
    else if (/^(float|vec[234]|int|bool|if|else|return|const|void|mat[234])$/.test(word)) span.className = 'type';
    else span.className = 'func';
    buffer.append(span);
    start = match.index + word.length;
  }
  buffer.append(source.slice(start) + '\n');
  paint.replaceChildren(buffer);
  const lines = document.createElement('span');
  lines.textContent = source.split('\n').map((line, n) => n + 1).join('\n');
  el('lines').replaceChildren(lines);
  syncScroll();
}

function syncScroll() {
  el('paint').scrollTop = code.scrollTop;
  el('paint').scrollLeft = code.scrollLeft;
  el('lines').scrollTop = code.scrollTop;
}

function status(message, good) {
  el('status').classList.toggle('bad', !good);
  el('status').innerHTML = good ? icon('ok') : '';
  el('status').append(message);
}

function playback() {
  const button = el('play');
  button.hidden = !animated;
  button.innerHTML = icon(paused ? 'play' : 'pause');
  button.title = paused ? '继续动画' : '暂停动画';
  button.setAttribute('aria-label', button.title);
  cancelAnimationFrame(frame);
  lastTick = 0;
  if (animated && !paused && !comparing) frame = requestAnimationFrame(tick);
}

function tick(now) {
  if (lastTick) time += (now - lastTick) / 1000;
  lastTick = now;
  viewer.draw(values, time);
  if (tab === 'math' && index === 4) liveMath();
  frame = requestAnimationFrame(tick);
}

function render() {
  if (!viewer) return;
  const defaults = workshop && tab === 'lecture';
  viewer.draw(defaults ? demoValues : values, time);
  const px = viewer.read(cursor[0], cursor[1], comparing);
  const prefix = lesson?.stage ? '屏幕 ' : 'UV ';
  el('uv').textContent = prefix + cursor[0].toFixed(2) + ', ' + cursor[1].toFixed(2);
  if (px) {
    const hex = '#' + [px[0], px[1], px[2]].map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
    el('hex').textContent = hex;
    el('sample').style.background = hex;
  }
  if (tab === 'math') liveMath();
}

function compare(on) {
  comparing = on;
  el('compare').setAttribute('aria-pressed', String(on));
  output.hidden = on || !viewer;
  img.style.visibility = output.hidden ? 'visible' : 'hidden';
  el('badge').hidden = !on;
  playback();
  render();
}

function run() {
  cancelBenchmark();
  if (!viewer) {
    status('WebGL 不可用', false);
    el('errors').hidden = false;
    el('errors').textContent = '当前只显示原图。请开启硬件加速或换用支持 WebGL 的浏览器。';
    return;
  }
  try {
    animated = viewer.build(code.value, lesson.controls, lesson);
    valid = true;
    lastGood = code.value;
    paused = false;
    time = 0;
    el('errors').hidden = true;
    status('编译通过', true);
    compare(false);
  } catch (err) {
    valid = false;
    status('编译失败，保留上次画面', false);
    el('errors').textContent = err.message;
    el('errors').hidden = false;
  }
  save();
}

function format(control, value) {
  if (control.step === 1) return String(value);
  const decimal = String(control.step).split('.')[1];
  return value.toFixed(decimal ? decimal.length : 0);
}

/** 输入框和滑块共享相同的范围、精度及着色器变量。 */
function setValue(control, number) {
  cancelBenchmark();
  const name = control.uniform;
  const slider = el(name);
  slider.value = String(number);
  const v = slider.valueAsNumber;
  values[name] = v;
  slider.style.setProperty('--fill', (v - control.min) / (control.max - control.min) * 100 + '%');
  el('n-' + name).value = format(control, v);
  el('feedback').textContent = '';
}

function refreshValues() {
  if (comparing) compare(false);
  else render();
  save();
}

function setupControls() {
  el('controls').replaceChildren();
  for (const field of lesson.controls) {
    const row = document.createElement('div');
    row.className = 'control';
    const name = field.uniform;
    row.innerHTML = '<label for="' + name + '">' + field.label + '<small>' + name + '</small></label>';
    for (const type of ['range', 'number']) {
      const input = document.createElement('input');
      input.type = type;
      input.id = type === 'range' ? name : 'n-' + name;
      input.setAttribute('aria-label', field.label + (type === 'range' ? '滑杆' : '数值'));
      input.min = field.min;
      input.max = field.max;
      input.step = field.step;
      input.addEventListener(type === 'range' ? 'input' : 'change', () => {
        const value = input.valueAsNumber;
        setValue(field, Number.isFinite(value) ? value : values[name]);
        refreshValues();
      });
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') input.blur();
      });
      row.append(input);
    }
    el('controls').append(row);
    setValue(field, values[name] ?? field.value);
  }
}

// 推导面板从原图读数，展示教材公式在所选纹素上的计算。
function liveMath() {
  const line = el('live');
  if (!line) return;
  if (workshop) {
    line.textContent = lesson.measure(values, cursor[0], cursor[1], output.width);
    return;
  }
  if (!viewer) return;
  if (code.value !== lesson.code) {
    line.textContent = '推导按本课初始代码计算。恢复代码后可查看联动数值。';
    return;
  }
  const u = cursor[0], v = cursor[1];
  const rgba = viewer.read(u, v, true);
  if (!rgba) return;
  const f = n => n.toFixed(3);
  const rgb = [rgba[0] / 255, rgba[1] / 255, rgba[2] / 255];
  const p = values;
  const y = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  const colors = c => '(' + c.map(f).join(', ') + ')';
  let text = '';
  switch (index) {
    case 0:
      text = 'g = ' + f(p.u_gain) + '  →  RGB = ' + colors(rgb.map(c => limit(c * p.u_gain)));
      break;
    case 1:
      text = 'D 的对角线  ' + colors([p.u_red, p.u_green, p.u_blue]);
      break;
    case 2:
      text = 'q = ' + colors([u, v, 0]) + '  ·  t = ' + f(p.u_mix);
      break;
    case 3: {
      const d = Math.hypot(u - p.u_x, v - p.u_y);
      const t = limit(d / p.u_radius);
      text = 'd = ' + f(d) + '   ·   w = ' + f(1 - t * t * (3 - 2 * t));
      break;
    }
    case 4:
      text = 'f = ' + f(1 / p.u_period) + ' Hz   ·   x(t) = ' + f(0.5 + p.u_range * Math.sin(2 * Math.PI * time / p.u_period));
      break;
    case 5:
      text = 'wᵀc = ' + f(y) + '  ·  RGB = ' + colors(rgb.map(c => c + (y - c) * p.u_gray));
      break;
    case 6: {
      const g = viewer.neighborhood(u, v, p.u_step);
      const gx = (g[2] - g[0] + 2 * (g[5] - g[3]) + g[8] - g[6]) / 8;
      const gy = (g[0] - g[6] + 2 * (g[1] - g[7]) + g[2] - g[8]) / 8;
      text = '指针附近的灰度值，步距 ' + p.u_step + ' 纹素\n';
      for (let i = 0; i < 9; i += 3) text += '[ ' + g.slice(i, i + 3).map(f).join('  ') + ' ]\n';
      text += 'Gx = ' + f(gx) + '   Gy = ' + f(gy) + '   E = ' + f(p.u_gain * Math.hypot(gx, gy));
      break;
    }
    case 7: {
      const a = p.u_angle * Math.PI / 180;
      const len = Math.hypot(1, 0.65);
      const light = [Math.cos(a) / len, Math.sin(a) / len, 0.65 / len];
      const g = viewer.neighborhood(u, v, 1);
      const nx = -p.u_strength * (g[5] - g[3]) / 2;
      const ny = -p.u_strength * (g[1] - g[7]) / 2;
      const length = Math.hypot(nx, ny, 1);
      const normal = [nx / length, ny / length, 1 / length];
      const dot = normal[0] * light[0] + normal[1] * light[1] + normal[2] * light[2];
      text = '指针处的纹素中心\nN = ' + colors(normal) + '\nL = ' + colors(light);
      text += '\nN · L = ' + f(dot) + '   k = ' + f(p.u_ambient + Math.max(0, dot));
      break;
    }
  }
  line.textContent = text;
}

function reading() {
  const t = workshop ? lesson.theory : theory[index];
  el('math').innerHTML = '<h3>' + t.title + '</h3><pre></pre><div class="live" id="live"></div><p>' + t.body + '</p><p><strong>联系 CV</strong>' + t.link + '</p><p><strong>再试一下</strong>' + t.experiment + '</p>';
  el('math').querySelector('pre').textContent = t.formula;
  const notes = el('notes');
  notes.replaceChildren();
  if (workshop) {
    fieldNotes(notes);
    return;
  }
  for (const item of lesson.concepts) {
    const term = document.createElement('code');
    term.textContent = item.term;
    const para = document.createElement('p');
    para.textContent = item.text;
    notes.append(term, para);
  }
  const heading = document.createElement('h3');
  heading.id = 'cocos';
  heading.textContent = '迁移到 Cocos Creator 3.8';
  const body = document.createElement('p');
  body.textContent = lesson.cocos;
  const map = document.createElement('pre');
  map.textContent = 'shade(uv)        → frag() 内使用 uv0\nu_image          → cc_spriteTexture\ntexture2D        → texture\nu_time           → cc_time.x';
  const detail = document.createElement('p');
  detail.textContent = '网页预先声明了 uniform。迁移时把自定义滑杆参数放进 Effect 的 properties 和 uniform 块，保留 Sprite 顶点色与透明度处理。注意本实验的 v 轴向上，Cocos 中需核对图片朝向。';
  notes.append(heading, body, map, detail);
}

/** 讲义只接受正文、术语和行内代码，保留 GLSL 符号原样。 */
function paragraph(text) {
  const p = document.createElement('p');
  for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)) {
    if (part.startsWith('**') || part.startsWith('`')) {
      const bold = part.startsWith('**');
      const tag = document.createElement(bold ? 'strong' : 'code');
      const n = bold ? 2 : 1;
      tag.textContent = part.slice(n, -n);
      p.append(tag);
    } else {
      p.append(part);
    }
  }
  return p;
}

function makeLecture() {
  const chapter = workshop ? lesson : lectures[index];
  const article = el('lecture');
  article.replaceChildren();
  if (index === 0) {
    const primer = makeText('a', '先看第 00 课 · 画图片为什么需要三角形？ →', 'routeLink');
    primer.style.marginTop = '16px';
    primer.href = 'primer.html';
    article.append(primer);
  }
  for (const section of chapter.sections) {
    const block = document.createElement('section');
    const h = document.createElement('h2');
    h.textContent = section.title;
    block.append(h);
    for (const text of section.paragraphs) block.append(paragraph(text));
    if (section.figure) {
      const diagram = el(section.figure);
      block.append(diagram.content.cloneNode(true));
    }
    if (section.formula) {
      const formula = document.createElement('pre');
      formula.textContent = section.formula;
      block.append(formula);
    }
    article.append(block);
  }
  makeChoices(chapter.prediction, 'options', 'reason', 'understood');
  el('quizTitle').textContent = chapter.prediction.question;
  el('bridge').textContent = chapter.bridge;
  const pair = workshop ? lesson.demo : comparisons[index];
  el('modeA').textContent = 'A　' + pair[0].label;
  el('modeB').textContent = 'B　' + pair[1].label;
}

function makeChoices(question, container, reason, flag) {
  const options = el(container);
  options.replaceChildren();
  el(reason).textContent = '';
  el(reason).className = '';
  for (const [n, text] of question.options.entries()) {
    const choice = document.createElement('button');
    const letter = document.createElement('b');
    letter.textContent = 'ABC'[n];
    choice.append(letter, text);
    choice.setAttribute('aria-pressed', 'false');
    choice.onclick = () => {
      answer(question, n, options, el(reason));
      if (n === question.correct && !records[index][flag]) {
        records[index][flag] = true;
        save();
        navigation();
      }
    };
    options.append(choice);
  }
  if (records[index][flag]) answer(question, question.correct, options, el(reason));
}

/** 自测独立于原有的调参进度，选错时解释推理在哪一步出现了偏差。 */
function answer(question, n, options, feedback) {
  const ok = n === question.correct;
  feedback.className = ok ? 'correct' : 'retry';
  feedback.textContent = (ok ? '预测正确。' : '再想一步。') + question.explanations[n];
  for (const [i, button] of Array.from(options.children).entries()) {
    button.setAttribute('aria-pressed', String(i === n));
    button.className = '';
    if (i === n) button.className = feedback.className;
  }
}

/** 对照用独立片元程序，退出讲义时恢复读者上次成功运行的代码。 */
function loadProgram(source) {
  if (!viewer) return;
  animated = viewer.build(source, lesson.controls, lesson);
  paused = false;
  time = 0;
  compare(false);
}

function showDemo(n) {
  demoIndex = n;
  const item = workshop ? lesson.demo[n] : comparisons[index][n];
  el('modeA').setAttribute('aria-pressed', String(n === 0));
  el('modeB').setAttribute('aria-pressed', String(n === 1));
  el('caption').textContent = item.caption;
  if (viewer) {
    let src = item.source;
    if (workshop) src = n === 0 ? lesson.code : lesson.reference;
    loadProgram(src);
  } else {
    el('caption').textContent = '请启用浏览器的 WebGL 支持来运行实验。讲义、自测和 AI 评审仍可使用。';
  }
}

function openExperiment() {
  showTab('shader');
  document.querySelector('.workspace').scrollIntoView({block:'start'});
}
el('modeA').onclick = () => showDemo(0);
el('modeB').onclick = () => showDemo(1);
el('tryCode').onclick = openExperiment;
el('practice').onclick = openExperiment;
el('sampleCode').onclick = () => {
  if (workshop) {
    showPair();
    return;
  }
  const body = el('dialogBody');
  body.replaceChildren();
  const title = document.createElement('h2');
  title.textContent = '对照实验 · ' + lesson.title;
  body.append(title);
  for (const [i, item] of comparisons[index].entries()) {
    const heading = document.createElement('h3');
    heading.textContent = 'AB'[i] + '　' + item.label;
    const snippet = document.createElement('pre');
    snippet.textContent = item.source;
    body.append(heading, snippet, paragraph(item.caption));
  }
  el('dialog').showModal();
  el('dialog').scrollTop = 0;
};

function showTab(id) {
  cancelBenchmark();
  const wasReading = tab === 'lecture';
  const lecture = id === 'lecture';
  tab = id;
  document.body.classList.toggle('study', lecture);
  el('demo').hidden = !lecture;
  el('quiz').hidden = !lecture;
  el('settings').hidden = lecture;
  el('task').hidden = lecture;
  const chapter = workshop ? lesson : lectures[index];
  el('previewTitle').textContent = lecture ? '对照实验' : '实时预览';
  el('title').textContent = lecture ? chapter.question : lesson.title;
  let intro = lesson.intro;
  if (workshop) {
    intro = lesson.challenge;
    if (id === 'notes') intro = '先在工程里复现一个失败样例，再审查下方的 AI 建议。你的反例与证据会随本课一起保存在当前浏览器。';
    if (id === 'math') intro = '下面按讲义中的参考模型推算。改动参数，或把指针移到预览中的另一个位置，再同实际输出对照。';
  }
  el('intro').textContent = lecture ? chapter.lead : intro;
  updateStudioPanels();
  if (!lecture && index === 3) el('intro').textContent = '点击画面可以移动光心。' + lesson.intro;
  const topic = lecture ? lesson.title : lesson.subtitle;
  el('eyebrow').textContent = 'LESSON ' + pad(index + 1) + '   /   ' + topic;
  if (tab !== 'math') el('marker').hidden = true;
  for (const btn of document.querySelectorAll('[data-tab]')) {
    const selected = btn.dataset.tab === id;
    btn.setAttribute('aria-pressed', String(selected));
    el(btn.dataset.tab).hidden = !selected;
  }
  if (lecture) showDemo(demoIndex);
  else if (wasReading) loadProgram(lastGood);
  if (tab === 'math') liveMath();
  if (tab === 'shader') syncScroll();
}

function navigate() {
  cancelBenchmark();
  cancelAnimationFrame(frame);
  if (el('dialog').open) el('dialog').close();
  if (document.body.classList.contains('expanded')) expand(false);
  menu(false);
  onPath = location.hash === '#path';
  el('portfolio').hidden = !onPath;
  el('classroom').hidden = onPath;
  document.body.classList.toggle('onPath', onPath);
  if (onPath) {
    document.title = '学习路线与作品 · Shader Lab';
    navigation();
    showPortfolio();
    window.scrollTo(0, 0);
    return;
  }
  const requested = Number(location.hash.slice(1));
  index = 0;
  if (Number.isInteger(requested) && requested >= 1 && requested <= courses.length) index = requested - 1;
  lesson = courses[index];
  workshop = Boolean(lesson.reference);
  document.body.classList.toggle('workshop', workshop);
  tab = 'shader';
  demoValues = {};
  for (const control of lesson.controls) demoValues[control.uniform] = control.value;
  flatCanvas.hidden = true;
  meshCanvas.hidden = true;
  output = flatCanvas;
  viewer = flatViewer;
  if (lesson.stage) {
    if (meshViewer === undefined) meshViewer = createMeshPreview(meshCanvas);
    output = meshCanvas;
    viewer = meshViewer;
  }
  const usesImage = !workshop || lesson.usesImage === true;
  el('upload').hidden = !usesImage;
  el('compare').hidden = !usesImage;
  el('defaultImage').hidden = !usesImage || !activeURL;
  img.hidden = !usesImage;
  if (!records[index]) records[index] = {};
  const saved = records[index];
  values = saved.values || {};
  lastGood = saved.lastGood || lesson.code;
  cursor = [0.5, 0.5];
  document.title = lesson.title + ' · Shader Lab';
  el('question').textContent = lesson.challenge;
  el('done').textContent = workshop ? '曾通过' : '已完成';
  el('feedback').textContent = '';
  el('tip').textContent = lesson.hint;
  setHint(false);
  el('marker').hidden = true;
  el('prev').disabled = index === 0;
  const final = index === courses.length - 1;
  el('next').innerHTML = (final ? '课程回顾' : '下一课') + icon('right');
  navigation();
  const link = el('chapters').querySelector('[aria-current]');
  if (link) link.scrollIntoView({block:'nearest'});
  reading();
  makeLecture();
  setupStudio();
  setupControls();
  code.value = saved.code ?? lesson.code;
  code.scrollTop = 0;
  code.scrollLeft = 0;
  highlight();
  demoIndex = 0;
  if (viewer) {
    animated = viewer.build(lesson.code, lesson.controls, lesson);
    if (lastGood !== lesson.code && lastGood !== code.value) {
      try {
        animated = viewer.build(lastGood, lesson.controls, lesson);
      } catch {
        lastGood = lesson.code;
      }
    }
  }
  run();
  showTab('lecture');
  window.scrollTo(0, 0);
}

function setHint(open) {
  el('tip').hidden = !open;
  el('hint').innerHTML = icon('bulb') + (open ? '收起提示' : '查看提示');
  el('hint').setAttribute('aria-expanded', String(open));
}

function check() {
  const msg = el('feedback');
  msg.className = 'bad';
  if (!valid || code.value !== lastGood) {
    msg.textContent = '请先成功运行当前代码。';
    return;
  }
  if (workshop) {
    checkProgram();
    return;
  }
  for (const field of lesson.controls) {
    const goal = lesson.solution[field.uniform];
    const actual = values[field.uniform];
    if (Math.abs(goal - actual) > field.step * 0.25) {
      msg.textContent = '再把「' + field.label + '」' + (goal > actual ? '调高' : '调低') + '一点。';
      return;
    }
  }
  msg.className = '';
  records[index].done = true;
  save();
  const n = navigation();
  msg.textContent = n === courses.length ? '全部动手练习已通过。去学习路线查看项目验收。' : '参数正确！可以继续下一课了。';
}

function dialog(title, paragraphs) {
  el('dialogBody').innerHTML = '<h2>' + title + '</h2>' + paragraphs.map(s => '<p>' + s + '</p>').join('');
  el('dialog').showModal();
}

function guide() {
  dialog('第一次写 Shader', [
    '<strong>第 9–20 课 · 审查一次改动</strong><br>先猜结果，再看讲义的 A / B 对照。到代码实验修复能编译的错误，运行后点「验证画面」。用例都通过后，再到「工程实践」回答 AI 评审题，记录你在个人项目里的验证。<a href="#path">查看学习路线与作品要求</a>',
    '<strong>从一个问题出发</strong><br>先读讲义开头的问题，切换 A / B 对照画面。能用自己的话说出哪一步计算导致了差异，再试试讲义末尾的概念自测。对照实验使用独立示例，不会覆盖你写的代码。',
    '<strong>01　验证你的预测</strong><br>打开第一课的「代码实验」。如果窗户的颜色是 #C8A060，亮度从 1 降到 0.5，三个通道各减半，就得到 #645030。挑一点试算，再把指针停在相同位置取色，点「原图」对比。',
    '<strong>02　改一行代码</strong><br>在 return col; 前加上 <code>col.r = 0.0;</code>，点击「运行」或按 Ctrl / ⌘ + Enter。语法错误时保留上一次成功的画面。代码和参数可分别重置。',
    '<strong>03　把直觉连到数学</strong><br>「数学推导」解释公式，「知识点」提供 GLSL 语法与 Cocos 对照。练习只检查滑杆目标值，代码可以自由探索。',
    '<strong>04　带上自己的贴图</strong><br>点击预览上方的上传图标，图片只在本地处理，居中裁成正方形。进度与代码保存在当前浏览器，图片不会保存。'
  ]);
}

function menu(open) {
  document.body.classList.toggle('open', open);
  el('menu').setAttribute('aria-expanded', String(open));
  el('veil').hidden = !open;
}

function expand(on) {
  document.body.classList.toggle('expanded', on);
  el('expand').innerHTML = icon(on ? 'x' : 'expand');
  el('expand').title = on ? '退出放大' : '放大预览';
  el('expand').setAttribute('aria-label', el('expand').title);
  render();
}

function edited() {
  resetChecks();
  highlight();
  el('errors').hidden = true;
  status('有改动，点击运行', false);
  el('feedback').textContent = '';
  save();
}

code.addEventListener('scroll', syncScroll);
code.addEventListener('input', edited);
code.addEventListener('keydown', e => {
  if (e.key === 'Tab' && !e.shiftKey) {
    e.preventDefault();
    code.setRangeText('    ', code.selectionStart, code.selectionEnd, 'end');
    edited();
  }
});
document.addEventListener('keydown', e => {
  if (onPath) {
    if (e.key === 'Escape') menu(false);
    return;
  }
  if (e.key === 'Escape') {
    menu(false);
    expand(false);
  }
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && tab === 'shader' && !el('dialog').open) {
    e.preventDefault();
    run();
  }
});
el('menu').onclick = () => menu(!document.body.classList.contains('open'));
el('veil').onclick = () => menu(false);
el('chapters').onclick = () => menu(false);
el('help').onclick = guide;
el('close').onclick = () => el('dialog').close();
el('prev').onclick = () => { location.hash = String(index); };
el('next').onclick = () => {
  if (index < courses.length - 1) {
    location.hash = String(index + 2);
    return;
  }
  navigation();
  const links = courses.map((c, i) => '<a href="#' + (i + 1) + '">' + (records[i]?.done ? '✓ ' : '○ ') + pad(i + 1) + '　' + c.title + '</a>');
  const summary = '概念自测　' + el('quizCount').textContent + '　　动手练习　' + el('count').textContent;
  dialog('课程回顾', [summary, '下方的勾表示已完成动手练习。点击课名可以回到任意一课。', links.join('<br>')]);
};
el('dialogBody').onclick = e => {
  if (e.target.closest('a')) el('dialog').close();
};
for (const button of document.querySelectorAll('[data-tab]')) {
  button.onclick = () => {
    const top = document.querySelector('.workspace').getBoundingClientRect().top;
    showTab(button.dataset.tab);
    if (top < 0) document.querySelector('.workspace').scrollIntoView({block:'start'});
  };
}
el('toNotes').onclick = () => {
  showTab('notes');
  if (workshop) {
    document.querySelector('.workspace').scrollIntoView({ block:'start' });
    return;
  }
  el('notes').scrollTop = el('notes').scrollHeight;
  el('notes').scrollIntoView({ block:'center' });
};
el('hint').onclick = () => setHint(el('tip').hidden);
el('check').onclick = check;
el('play').onclick = () => {
  paused = !paused;
  playback();
  render();
};
el('compare').onclick = () => compare(!comparing);
el('expand').onclick = () => expand(!document.body.classList.contains('expanded'));
el('reset').onclick = () => {
  for (const field of lesson.controls) setValue(field, field.value);
  refreshValues();
};
el('restore').onclick = () => {
  if (code.value !== lesson.code && !window.confirm('恢复本课初始代码？当前编辑将被覆盖，滑杆值会保留。')) return;
  code.value = lesson.code;
  resetChecks();
  highlight();
  run();
};
el('run').onclick = run;
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(code.value);
    notify('代码已复制');
  } catch {
    code.select();
    notify('已选中代码，请按 Ctrl / ⌘ + C');
  }
};

function inspectPoint(e) {
  const r = el('view').getBoundingClientRect();
  cursor = [limit((e.clientX - r.left) / r.width), limit(1 - (e.clientY - r.top) / r.height)];
  if (tab === 'math') {
    el('marker').hidden = false;
    el('marker').style.left = (cursor[0] * 100) + '%';
    el('marker').style.top = ((1 - cursor[1]) * 100) + '%';
  }
  render();
}
el('view').addEventListener('pointermove', inspectPoint);
el('view').addEventListener('pointerdown', e => {
  inspectPoint(e);
  if (tab !== 'lecture' && index === 3 && !comparing) {
    setValue(lesson.controls[0], cursor[0]);
    setValue(lesson.controls[1], cursor[1]);
    refreshValues();
  }
});

el('upload').onclick = () => el('file').click();
el('file').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  const url = URL.createObjectURL(file);
  const local = new Image();
  local.src = url;
  try {
    await local.decode();
  } catch {
    URL.revokeObjectURL(url);
    notify('图片打不开，请换一张 PNG、JPEG 或 WebP。');
    return;
  }
  cancelBenchmark();
  if (activeURL) URL.revokeObjectURL(activeURL);
  activeURL = url;
  img.src = url;
  el('defaultImage').hidden = workshop && !lesson.usesImage;
};
el('defaultImage').onclick = () => {
  cancelBenchmark();
  img.src = example;
  if (activeURL) URL.revokeObjectURL(activeURL);
  activeURL = null;
  el('defaultImage').hidden = true;
};
function loaded() {
  if (!flatViewer) return;
  try {
    flatViewer.upload(img);
    if (lesson && !onPath && viewer === flatViewer) render();
  } catch (err) {
    el('errors').textContent = err.message;
    el('errors').hidden = false;
  }
}
img.addEventListener('load', loaded);
img.addEventListener('error', () => notify('示例图加载失败，请尝试载入本地图片。'));
function contextLost(e) {
  e.preventDefault();
  cancelBenchmark();
  cancelAnimationFrame(frame);
  status('图形上下文丢失，请刷新页面', false);
}
flatCanvas.addEventListener('webglcontextlost', contextLost);
meshCanvas.addEventListener('webglcontextlost', contextLost);
connectStudio();
window.addEventListener('hashchange', navigate);
if (img.complete && img.naturalWidth) loaded();
navigate();
