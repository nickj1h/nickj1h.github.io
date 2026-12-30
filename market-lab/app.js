'use strict';

const $ = id => document.getElementById(id);
const shapes = {
  book: '<path d="M5 4a2 2 0 0 1 2-2h13v20H7a3 3 0 0 1-3-3V5zm-1 15a3 3 0 0 1 3-3h13M9 7h6m-6 4h3"/>',
  open: '<path d="M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15"/>',
  compass: '<circle cx="12" cy="12" r="9.5"/><path d="m16.5 7.5-3 6-6 3 3-6z"/>',
  formula: '<path d="M17 5c-5-5-6 1-7 7s-2 11-6 7m2-9h9m0 4 6 6m0-6-6 6"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  moon: '<path d="M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 .5C5.65.5.5 5.66.5 12.03a11.53 11.53 0 0 0 7.87 10.94c.58.1.79-.25.79-.55v-2.15c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.69 1.25 3.35.95.11-.74.4-1.25.74-1.54-2.56-.3-5.25-1.29-5.25-5.72 0-1.26.45-2.28 1.19-3.09-.12-.3-.52-1.48.11-3.08 0 0 .97-.31 3.17 1.18a11.16 11.16 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.6.23 2.78.11 3.08.74.81 1.19 1.83 1.19 3.09 0 4.44-2.7 5.42-5.26 5.71.41.36.78 1.06.78 2.14v3.17c0 .31.21.66.79.55A11.53 11.53 0 0 0 23.5 12C23.5 5.66 18.35.5 12 .5Z"/>',
  reset: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  quiz: '<rect x="5" y="4" width="15" height="18" rx="2"/><rect x="9" y="2" width="7" height="4" rx="1" fill="var(--paper)"/><path d="m9 14 2 2 5-5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  bulb: '<path d="M9 18h6m-5 3h4m-5-6c0-2-4-3-4-7a7 7 0 1 1 14 0c0 4-4 5-4 7z"/>',
  save: '<path d="M7 19H5a4 4 0 1 1 0-8 7 7 0 0 1 13.8-1.5A5 5 0 0 1 19 19h-2m-9-4 3 3 5-6"/>',
  home: '<path d="m3 10 9-8 9 8v11h-6v-7H9v7H3z"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  minus: '<path d="M5 12h14"/>',
  pie: '<path d="M10 3a9 9 0 1 0 11 11H10zM14 2v8h8a9 9 0 0 0-8-8Z"/>',
  swap: '<path d="M3 7h17l-4-4M21 17H4l4 4"/>',
  levels: '<path d="M3 5h12m-12 5h18M3 15h8M3 20h14"/>',
  candles: '<rect x="4" y="5" width="5" height="10"/><rect x="15" y="9" width="5" height="10"/><path d="M6.5 2v3m0 10v5m11-16v5m0 10v3"/>',
  split: '<path d="M3 12h6c5 0 4-7 8-7h4m-4-3 4 3-4 3M9 12c5 0 4 7 8 7h4m-4-3 4 3-4 3"/>',
  report: '<path d="M5 2h10l5 5v15H5zM9 10h4m-4 4h7m-7 4h7"/>',
  ratio: '<path d="M4 20 20 4"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/>',
  wallet: '<path d="M4 6h16v15H4a2 2 0 0 1-2-2V6l15-4v4m4 5h-6v5h6z"/>',
  bars: '<path d="M4 20V10m8 10V3m8 17v-6" stroke-width="4"/>',
  line: '<path d="M2 19 9 9l4 5 9-11m-7 0h7v7"/>',
  shield: '<path d="M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6zM8 12l3 3 5-6"/>',
  arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  external: '<path d="M13 4h7v7m0-7L9 15m0-9H4v14h14v-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'
};

function icon(name) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + shapes[name] + '</svg>';
}

for (const element of document.querySelectorAll('[data-icon]')) {
  element.insertAdjacentHTML('afterbegin', icon(element.dataset.icon));
}

const tabs = ['explain', 'math', 'quiz'];
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const narrow = matchMedia('(max-width: 970px)');
const storageKey = 'market-lab.v1';
const pad = value => String(value).padStart(2, '0');
const lastIndex = lessons.length - 1;
const questionCount = lessons.reduce((sum, lesson) => sum + lesson.quiz.length, 0);

function controlsFor(model, values) {
  if (model.tenorControl && values[0] === 1) {
    return [model.controls[0], model.tenorControl];
  }
  return model.controls;
}

function unit(i) {
  return units[Math.floor(i / 4)];
}

function initialProgress() {
  return models.map(model => ({
    values: model.controls.map(c => c.initial),
    completed: false,
    answers: [-1, -1]
  }));
}

function offline() {
  $('storage').textContent = '进度仅在本页有效';
}

function loadProgress() {
  const clean = initialProgress();
  let raw;
  try {
    raw = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    offline();
    return clean;
  }
  if (!Array.isArray(raw)) return clean;
  for (let i = 0; i < clean.length; i++) {
    const saved = raw[i];
    if (!saved) continue;
    const state = clean[i];
    state.completed = saved.completed === true;
    for (let j = 0; j < state.answers.length; j++) {
      const a = saved.answers?.[j];
      if (Number.isInteger(a) && a >= 0 && a < 3) state.answers[j] = a;
    }
    const controls = controlsFor(models[i], saved.values ?? []);
    controls.forEach((control, j) => {
      state.values[j] = control.initial;
      const value = saved.values?.[j];
      if (!Number.isInteger(value) || value < control.min || value > control.max) return;
      if ((value - control.min) % control.step === 0) state.values[j] = value;
    });
  }
  return clean;
}

const progress = loadProgress();
let index = 0;
let activeTab = 'explain';
let currentResult;

function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    offline();
  }
}

function updateTheme() {
  const root = document.documentElement;
  if (!root.dataset.theme) root.dataset.theme = systemDark.matches ? 'dark' : 'light';
  const dark = root.dataset.theme === 'dark';
  const label = dark ? '切换浅色模式' : '切换深色模式';
  $('theme').innerHTML = icon(dark ? 'sun' : 'moon');
  $('theme').title = label;
  $('theme').setAttribute('aria-label', label);
}

$('theme').onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  updateTheme();
  try {
    localStorage.setItem('market-theme', root.dataset.theme);
  } catch {}
};

function correctCount(i) {
  const choices = progress[i].answers;
  let score = 0;
  for (let q = 0; q < choices.length; q++) {
    if (choices[q] === lessons[i].quiz[q][1]) score++;
  }
  return score;
}

function mastered(i) {
  return progress[i].completed && correctCount(i) === lessons[i].quiz.length;
}

function progressSummary() {
  let done = 0;
  let labs = 0;
  let correct = 0;
  for (let i = 0; i < lessons.length; i++) {
    if (mastered(i)) done++;
    if (progress[i].completed) labs++;
    correct += correctCount(i);
  }
  return { done, labs, correct };
}

function renderNav() {
  const { done } = progressSummary();
  $('score').innerHTML = '<b>' + done + '</b> / ' + lessons.length;
  $('record').setAttribute('aria-label', '查看学习记录，已完成 ' + done + ' 课，共 ' + lessons.length + ' 课');
  let list = '';
  let meter = '';
  lessons.forEach((lesson, i) => {
    const current = i === index ? ' aria-current="page"' : '';
    let status = '';
    let label = '未完成';
    if (mastered(i)) {
      status = 'finished';
      label = '已完成';
    } else if (progress[i].completed || correctCount(i) > 0) {
      status = 'part';
      label = '学习中';
    }
    if (i % 4 === 0) list += '<h2>' + unit(i) + '</h2>';
    list += `<a href="#${i + 1}"${current}><span class="serial">${pad(i + 1)}</span>${lesson.name}<span class="flex-space"></span><span class="mark ${status}" aria-label="${label}">${status === 'finished' ? icon('check') : ''}</span></a>`;
    meter += '<i class="' + status + '"></i>';
  });
  const top = $('chapters').scrollTop;
  $('chapters').innerHTML = list;
  $('chapters').scrollTop = top;
  let currentRoute = null;
  for (const link of $('routes').children) {
    link.removeAttribute('aria-current');
    if (Number(link.hash.slice(1)) <= index + 1) currentRoute = link;
  }
  currentRoute.setAttribute('aria-current', 'step');
  $('meter').innerHTML = meter;
  $('passed').hidden = !progress[index].completed;
}

function renderControls() {
  let html = '';
  controlsFor(models[index], progress[index].values).forEach((c, i) => {
    if (c.items) {
      html += '<div class="options" role="group" aria-label="' + c.label + '"><span>' + c.label + '</span><div>';
      c.items.forEach((name, j) => {
        html += `<button data-param="${i}" data-choice="${j}">${name}</button>`;
      });
      html += '</div></div>';
      return;
    }
    html += `<div class="slider">
      <div class="row">
        <label for="r${i}">${c.label}</label>
        <div class="adjust">
          <button aria-label="减少${c.label}" data-param="${i}" data-step="-1">${icon('minus')}</button>
          <output for="r${i}" id="v${i}"></output>
          <button aria-label="增加${c.label}" data-param="${i}" data-step="1">${icon('plus')}</button>
        </div>
      </div>
      <input id="r${i}" type="range" data-param="${i}" min="${c.min}" max="${c.max}" step="${c.step}">
      <div class="extremes"><span>${c.format(c.min)}</span><span>${c.format(c.max)}</span></div>
    </div>`;
  });
  $('controls').innerHTML = html;
}

function calculate(keepDetails = true) {
  const values = progress[index].values;
  const open = keepDetails && $('after').querySelector('details[open]');
  controlsFor(models[index], values).forEach((c, i) => {
    const val = values[i];
    if (c.items) {
      for (const btn of $('controls').querySelectorAll('[data-param="' + i + '"]')) {
        btn.setAttribute('aria-pressed', Number(btn.dataset.choice) === val);
      }
      return;
    }
    const range = $('r' + i);
    range.value = val;
    range.setAttribute('aria-valuetext', c.format(val));
    range.style.setProperty('--filled', (val - c.min) / (c.max - c.min) * 100 + '%');
    $('v' + i).textContent = c.format(val);
    const [minus, plus] = range.parentElement.querySelectorAll('button');
    minus.disabled = val === c.min;
    plus.disabled = val === c.max;
  });
  currentResult = models[index].view(values);
  if ($('live-calculation')) $('live-calculation').textContent = currentResult.feedback;
  $('before').innerHTML = currentResult.before;
  $('after').innerHTML = currentResult.after || '';
  const details = $('after').querySelector('details');
  if (open && details) details.open = true;
  $('response').replaceChildren();
  $('response').className = '';
}

function setParameter(i, newValue) {
  const values = progress[index].values;
  const model = models[index];
  const c = controlsFor(model, values)[i];
  const changed = values[i] !== newValue;
  values[i] = Math.max(c.min, Math.min(c.max, newValue));
  if (model.tenorControl && i === 0 && changed) {
    values[1] = controlsFor(model, values)[1].initial;
    renderControls();
    $('controls').querySelector('[data-choice="' + values[0] + '"]').focus({ preventScroll: true });
  }
  calculate();
  saveProgress();
}

document.querySelector('.lab').addEventListener('click', event => {
  let target = event.target.closest('[data-set]');
  const row = event.target.closest('.chain tbody tr');
  if (row) target = row.querySelector('.pick-strike');
  if (!target) return;
  const {set, to} = target.dataset;
  const container = target.closest('.tablebox');
  const horizontal = container?.scrollLeft;
  setParameter(Number(set), Number(to));
  const selector = '[data-set="' + set + '"][data-to="' + to + '"]';
  const updated = document.querySelector('.lab ' + selector);
  if (updated && target.tagName === 'BUTTON') {
    updated.focus({preventScroll: true});
    if (container) updated.closest('.tablebox').scrollLeft = horizontal;
  }
});

$('controls').oninput = event => {
  const input = event.target;
  if (input.type === 'range') setParameter(Number(input.dataset.param), input.valueAsNumber);
};

$('controls').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  const i = Number(button.dataset.param);
  if (button.hasAttribute('data-choice')) {
    setParameter(i, Number(button.dataset.choice));
    return;
  }
  const control = controlsFor(models[index], progress[index].values)[i];
  const amount = Number(button.dataset.step) * control.step;
  setParameter(i, progress[index].values[i] + amount);
};

$('reset').onclick = () => {
  progress[index].values = models[index].controls.map(c => c.initial);
  renderControls();
  calculate();
  saveProgress();
};

function showTip(open) {
  $('tip').hidden = !open;
  $('hint').innerHTML = icon('bulb') + (open ? '收起提示' : '查看提示');
  $('hint').setAttribute('aria-expanded', open);
}
$('hint').onclick = () => showTip($('tip').hidden);

$('check').onclick = () => {
  const state = progress[index];
  const result = currentResult;
  $('response').className = result.pass ? 'good' : 'again';
  let text = '再试一次。' + result.feedback;
  if (!result.pass && index === 2 && state.values[0] > 2001 && state.values[1] === 300) {
    text += '已全部成交，再试试能否降低限价。';
  }
  if (!result.pass && index === 3 && state.values[2] === 0) text += '再看先探底的路径。';
  if (result.pass) {
    state.completed = true;
    text = '答对了！' + result.feedback;
    if (mastered(index)) text += ' 本课已完成。';
    saveProgress();
    renderNav();
    updateFooter();
  } else if (state.completed) {
    text += ' 已获得的练习记录会保留。';
  }
  $('response').textContent = text;
};

function formatted(text) {
  if (text.startsWith('=')) return '<div class="equation">' + text.slice(1) + '</div>';
  return '<p>' + text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') + '</p>';
}

function renderMaterial(lesson, type) {
  const groups = type === 'math' ? lesson.math : lesson.lecture;
  let html = '';
  if (type === 'math') {
    html = '<div class="live"><b>当前实验结果</b><p id="live-calculation">' + currentResult.feedback + '</p></div>';
  }
  for (const [heading, ...parts] of groups) {
    html += '<section><h3>' + heading + '</h3>';
    for (const part of parts) html += formatted(part);
    html += '</section>';
  }
  if (type === 'explain') {
    html += '<div class="callout">' + icon('bulb') + '<p>' + lesson.takeaway + '</p></div>';
  }
  return html + '<details><summary>参考资料</summary>' + sourceLinks(lesson) + '</details>';
}

function sourceLinks(lesson) {
  let html = '';
  for (const ref of lesson.sources) {
    const [name, url] = references[ref];
    html += '<a target="_blank" rel="noopener noreferrer" href="' + url + '">' + name + icon('external') + '</a>';
  }
  return html;
}

$('kicker').onclick = event => {
  if (!event.target.closest('button')) return;
  const lesson = lessons[index];
  const intro = '<p>课程数据为静态历史切片。修改实验参数后得到的是在所选假设下的计算结果。</p>';
  showDialog('第 ' + pad(index+1) + ' 课 · 数据与资料', intro + downloadMenu(index + 1) + '<div class="sources">' + sourceLinks(lesson) + '</div>');
  for (const button of $('modal-body').querySelectorAll('[data-csv]')) {
    button.onclick = () => downloadCsv(button.dataset.csv);
  }
};

function renderQuestions() {
  const lesson = lessons[index];
  let html = '';
  lesson.quiz.forEach(([question, answer, ...options], q) => {
    const selected = progress[index].answers[q];
    html += '<section class="question"><div class="mini">问题 ' + (q + 1) + ' / 2</div><h3>' + question + '</h3>';
    options.forEach(([option], j) => {
      let status = '';
      if (selected === j) status = j === answer ? 'correct' : 'wrong';
      html += `<button class="choice ${status}" data-question="${q}" data-option="${j}" aria-pressed="${selected === j}"><span>${'ABC'[j]}</span>${option}</button>`;
    });
    if (selected !== -1) {
      const right = selected === answer;
      const label = right ? '答对了。' : '再想一想。';
      html += '<p class="' + (right ? 'good' : 'again') + '">' + label + options[selected][1] + '</p>';
    }
    html += '</section>';
  });
  if (correctCount(index) === lesson.quiz.length) {
    html += '<div class="callout">' + icon('compass') + '<p>' + lesson.bridge + '</p></div>';
  }
  return html;
}

function updateFooter() {
  let label = '去自测';
  if (activeTab === 'quiz' || correctCount(index) === 2) {
    label = index === lastIndex ? '查看学习记录' : '下一课';
    if (!progress[index].completed) label = '去做动手练习';
  }
  $('toQuiz').innerHTML = label + icon('arrow');
}

function setTab(id) {
  activeTab = id;
  for (const name of tabs) {
    $(name).setAttribute('aria-selected', name === id);
    $(name).tabIndex = name === id ? 0 : -1;
  }
  const lesson = lessons[index];
  $('reading').setAttribute('aria-labelledby', id);
  $('reading').innerHTML = id === 'quiz' ? renderQuestions() : renderMaterial(lesson, id);
  updateFooter();
}

function focusSection(element) {
  element.scrollIntoView({block: 'start'});
}

$('reading').onclick = e => {
  const btn = e.target.closest('button[data-question]');
  if (!btn) return;
  const q = Number(btn.dataset.question);
  const selected = Number(btn.dataset.option);
  progress[index].answers[q] = selected;
  saveProgress();
  setTab('quiz');
  renderNav();
  const updated = $('reading').querySelector(`[data-question="${q}"][data-option="${selected}"]`);
  updated.focus({preventScroll: true});
  const feedback = updated.parentElement.querySelector('p');
  if (feedback) {
    feedback.setAttribute('role', 'status');
    feedback.scrollIntoView({block: 'nearest'});
  }
};

for (const name of tabs) {
  $(name).onclick = () => setTab(name);
  $(name).onkeydown = e => {
    let n = tabs.indexOf(name);
    if (e.key === 'ArrowLeft') n--;
    else if (e.key === 'ArrowRight') n++;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    else return;
    e.preventDefault();
    const next = tabs[(n + tabs.length) % tabs.length];
    setTab(next);
    $(next).focus();
  };
}

function navigate(i) {
  const hash = '#' + (i + 1);
  if (location.hash !== hash) {
    location.hash = hash;
  } else {
    renderLesson();
  }
}

function forward() {
  if (index < lastIndex) navigate(index + 1);
  else showRecord();
}

$('toQuiz').onclick = () => {
  if (activeTab !== 'quiz' && correctCount(index) < 2) {
    setTab('quiz');
    focusSection($('tabs'));
    $('quiz').focus({preventScroll: true});
  } else if (!progress[index].completed) {
    focusSection($('task'));
    $('check').focus({preventScroll: true});
  } else {
    forward();
  }
};

$('prev').onclick = () => {
  if (index > 0) navigate(index - 1);
};
$('next').onclick = forward;

function drawer(show) {
  const mobile = narrow.matches;
  const visible = show && mobile;
  document.body.classList.toggle('drawer', visible);
  $('shade').hidden = !visible;
  $('side').inert = mobile && !visible;
  $('menu').setAttribute('aria-expanded', visible);
  document.querySelector('main').inert = visible;
  if (visible) $('chapters').querySelector('[aria-current]').focus();
}

$('menu').onclick = () => drawer($('shade').hidden);
$('shade').onclick = () => drawer(false);
function followNavLink(event) {
  const link = event.target.closest('a');
  if (!link) return;
  drawer(false);
  if (link.hash === location.hash) renderLesson();
}
$('chapters').onclick = followNavLink;
$('routes').onclick = followNavLink;
narrow.addEventListener('change', () => drawer(false));

document.addEventListener('keydown', e => {
  if ($('modal').open) return;
  if (e.key === 'Escape' && !$('shade').hidden) {
    drawer(false);
    $('menu').focus();
  }
});

function renderLesson() {
  const requested = Number(location.hash.slice(1));
  index = 0;
  if (Number.isInteger(requested) && requested >= 1 && requested <= lessons.length) {
    index = requested - 1;
  }
  const lesson = lessons[index];
  document.title = lesson.title + ' · Market Lab';
  $('lesson-title').textContent = lesson.title;
  $('kicker').innerHTML = '<span>第 ' + pad(index + 1) + ' 课</span><i></i>' + unit(index);
  const advanced = index >= 12;
  document.querySelector('.workspace').classList.toggle('advanced', advanced);
  if (advanced) {
    $('kicker').insertAdjacentHTML('beforeend', '<button class="source-link">数据来源</button>');
    $('disclosure').textContent = '历史数据与教学假设，仅供学习，不构成投资建议。';
  } else {
    $('disclosure').textContent = '虚构案例与模拟数据，仅供学习，不构成投资建议。';
  }
  $('prev').disabled = index === 0;
  const nextLabel = index === lastIndex ? '学习记录' : '下一课';
  $('next').innerHTML = '<span>' + nextLabel + '</span>' + icon(index === lastIndex ? 'quiz' : 'right');
  $('next').setAttribute('aria-label', nextLabel);
  $('lab-title').innerHTML = icon(lesson.icon) + lesson.lab;
  $('scene').innerHTML = index === 0 ? '<img src="cafe.webp" width="1942" height="809" alt="阳光下的一叶咖啡店，门口趴着一只橘猫，远处是交易所">' : '';
  $('task-body').textContent = lesson.task;
  $('tip').textContent = lesson.hint;
  showTip(false);
  renderNav();
  renderControls();
  calculate(false);
  setTab('explain');
  drawer(false);
  const current = $('chapters').querySelector('[aria-current]');
  if (!narrow.matches) {
    const heading = $('chapters').querySelectorAll('h2')[Math.floor(index / 4)];
    const bounds = $('chapters').getBoundingClientRect();
    const selected = current.getBoundingClientRect();
    const outside = selected.top < bounds.top + 10 || selected.bottom > bounds.bottom - 10;
    if (outside || index % 4 === 0) heading.scrollIntoView({block: 'start'});
    current.scrollIntoView({block: 'nearest'});
  }
  window.scrollTo(0, 0);
  $('lesson-title').focus({preventScroll: true});
}

function showDialog(title, body) {
  if ($('modal').open) $('modal').close();
  $('modal').classList.remove('wide');
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = body;
  $('modal').showModal();
  $('modal-body').scrollTop = 0;
}

function showRecord() {
  drawer(false);
  const { done, labs, correct } = progressSummary();
  const complete = done === lessons.length;
  const total = lessons.length;
  let html = '<p>' + (complete ? total + ' 节动手练习和 ' + questionCount + ' 道自测全部通过。现在可以回到任意一课，换一组条件再试。' : '完成本课动手练习并答对两道自测，计为学完一课。点击任意一行可继续学习。') + '</p>';
  html += `<div class="record-summary"><b>完成 ${done} / ${total} 课</b><span>练习 ${labs} / ${total}</span><span>自测 ${correct} / ${questionCount}</span></div>`;
  for (let i = 0; i < lessons.length; i++) {
    const lab = progress[i].completed ? '练习通过' : '待练习';
    const color = mastered(i) ? 'good' : '';
    const quiz = progress[i].completed && correctCount(i) < 2;
    html += `<button class="record-row ${color}" data-go="${i}" data-quiz="${quiz}"><b>${pad(i + 1)}　${lessons[i].name}</b><span>${lab}</span><span>${correctCount(i)} / 2</span>${icon('right')}</button>`;
  }
  showDialog('学习记录', html);
}

function dictionary(filters = '') {
  const keyword = filters.trim().toLowerCase();
  let html = '';
  for (let i = 0; i < lessons.length; i++) {
    for (const [term, meaning] of lessons[i].terms) {
      const words = (term + meaning + lessons[i].name).toLowerCase();
      if (!words.includes(keyword)) continue;
      html += `<section class="definition"><h3>${term}<button class="bare" data-go="${i}">第 ${pad(i + 1)} 课${icon('right')}</button></h3><p>${meaning}</p></section>`;
    }
  }
  $('definitions').innerHTML = html || '<p class="empty">没有找到匹配的术语，试试“市值”或“EPS”。</p>';
}

$('record').onclick = showRecord;
$('dictionary').onclick = () => {
  showDialog('术语手册', '<div class="search"><input id="filter" type="search" placeholder="搜索术语、释义或课名" aria-label="搜索术语、释义或课名"></div><div id="definitions"></div>');
  dictionary();
  $('filter').oninput = e => dictionary(e.target.value);
  $('filter').focus();
};

$('guide').onclick = () => showDialog('学习指南', `
  <p>28 节课可以按顺序学，也可以从感兴趣的问题开始。前 12 课跟着虚构的「一叶咖啡」理解股票市场，后 16 课读真实财报和历史行情。</p>
  <div class="routes-list">
    <button data-go="12">13　读贵州茅台年报，反推价格要求的增长 ${icon('right')}</button>
    <button data-go="16">17　回看日线、成交量和波动率 ${icon('right')}</button>
    <button data-go="20">21　读懂一行 Put，试算到期损益 ${icon('right')}</button>
    <button data-go="22">23　用期权报价反推隐含波动率 ${icon('right')}</button>
    <button data-go="27">28　写独立研究笔记，核验最初的判断 ${icon('right')}</button>
  </div>
  <section class="definition"><h3>先预测，再动手</h3><p>读完课题，先猜哪个量会变。拖动滑块或按加减键，每次只改一个条件。用「重置」回到本课的初始状态，已通过的练习记录会保留。</p></section>
  <section class="definition"><h3>解释你看到的差别</h3><p>「课程讲解」介绍具体场景，「公式推导」解释变量与假设。读到陌生词，可以在术语手册里搜索，或展开讲解末尾的参考资料。</p></section>
  <section class="definition"><h3>对照两个情景</h3><p>点开「对照实验」，先预测两个情景的差别，再把 A 或 B 载入当前实验。学完后可以进入「行情回放」，在八个虚构交易日里体验持仓和回撤。这两项不计入课程进度。</p></section>
  <section class="definition"><h3>用新题检验理解</h3><p>按照「动手练习」的条件调好参数，点击「检查答案」。再做两道「随堂自测」，点选后会解释原因，答错可以重试。点击学习进度查看还缺哪项。</p></section>
  <section class="definition"><h3>关于数据</h3><p>入门课与八日回放使用虚构数据。进阶课以 2025 年 4 月 3 日为研究起点，区分贵州茅台股票、沪深 300 指数和指数期权。点击「数据来源」可核对历史记录。金额以人民币计，模型假设用于练习，不提供买卖建议。进度和笔记保存在当前浏览器，清除网站数据后会丢失。</p></section>
  <button class="primary" data-record>查看学习记录 ${icon('arrow')}</button>`);

$('close').onclick = () => $('modal').close();
$('modal').onclick = e => {
  if (e.target !== $('modal')) return;
  const box = $('modal').getBoundingClientRect();
  const outside = e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
  if (outside) $('modal').close();
};

$('modal-body').onclick = e => {
  if (e.target.closest('[data-record]')) {
    showRecord();
    return;
  }
  const link = e.target.closest('[data-go]');
  if (!link) return;
  $('modal').close();
  const dest = Number(link.dataset.go);
  const quiz = link.dataset.quiz === 'true';
  if (quiz) {
    if (location.hash !== '#' + (dest + 1)) history.pushState(null, '', '#' + (dest + 1));
    renderLesson();
    setTab('quiz');
    focusSection($('tabs'));
  } else {
    navigate(dest);
  }
};

window.addEventListener('hashchange', renderLesson);
updateTheme();
renderLesson();
