'use strict';

MathLab.reading = (() => {
  const { byId, icon, rich, safe, record, state, persist, pad, toast } = MathLab;
  const article = byId('article');
  let selectedTrial = null;

  function prose(section) {
    let html = '<section class="passage"><h2>' + rich(section.title) + '</h2>';
    for (const paragraph of section.body) html += '<p>' + rich(paragraph) + '</p>';
    if (section.math) html += '<div class="math-box">' + safe(section.math) + '</div>';
    return html + '</section>';
  }

  function fold(title, body, mark = 'light') {
    return '<details class="fold"><summary>' + icon(mark, 17) + title + icon('down', 16) +
      '</summary><div class="fold-body">' + body + '</div></details>';
  }

  function nextTab(text, tab) {
    return '<button class="text-button next-tab" data-jump="' + tab + '">' + text + icon('right', 16) + '</button>';
  }

  function labelComplete(key) {
    if (!record()[key]) return '';
    return '<span class="passed">' + icon('check', 14) + ' 已通过</span>';
  }

  function complete(key) {
    const current = record();
    if (current[key]) return;
    current[key] = true;
    persist();
    MathLab.nav.progress();
    const badges = article.querySelectorAll('[data-completion="' + key + '"]');
    for (const badge of badges) badge.innerHTML = labelComplete(key);
    const count = MathLab.points(state.lesson.id);
    if (count === 3) toast('第 ' + pad(state.lesson.id) + ' 课的三项练习全部通过');
  }

  // 保留两组读数。学习者继续拖动或播放时，取消与当前场景不符的选中态。
  function syncTrial() {
    if (!selectedTrial) return;
    for (const [key, value] of Object.entries(selectedTrial.params)) {
      if (state.params[key] !== value) {
        selectedTrial.button.setAttribute('aria-pressed', 'false');
        selectedTrial = null;
        return;
      }
    }
  }

  function addTrials(lesson) {
    const row = byId('trials');
    for (const [name, changes] of lesson.trials) {
      const params = { ...MathLab.defaults(lesson), ...changes };
      const button = document.createElement('button');
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-controls', 'lab');
      button.title = '把这组条件代入实验';
      button.innerHTML = '<span>' + icon('flask', 14) + safe(name) + '</span><strong aria-live="polite"></strong>';
      button.addEventListener('click', () => {
        MathLab.lab.apply(params);
        byId('lab-body').scrollTop = 0;
        button.lastElementChild.textContent = lesson.observe(state.result);
        button.setAttribute('aria-pressed', 'true');
        selectedTrial = { params, button };
      });
      row.append(button);
    }
  }

  function showNotes(lesson) {
    let html = '';
    for (let i = 0; i < lesson.lecture.length; i++) {
      html += prose(lesson.lecture[i]);
      if (i === 0) {
        html += '<div class="prediction"><h3>' + icon('light', 17) + '先想一想</h3><p>' +
          rich(lesson.predict) + '</p><div id="trials" role="group" aria-label="切换对照实验"></div>' +
          '<details><summary>查看解释' + icon('down', 15) +
          '</summary><p>' + rich(lesson.explain) + '</p></details></div>';
      }
    }
    html += nextTab('继续看数学推导', 'math');
    article.innerHTML = html;
    addTrials(lesson);
  }

  function showMath(lesson) {
    let html = '';
    for (const section of lesson.derivation) html += prose(section);
    html += '<div class="summary"><h3>' + icon('sigma', 17) + '本课公式</h3><div class="equation">' +
      safe(lesson.formula) + '</div></div>' + nextTab('用代码验证', 'code');
    article.innerHTML = html;
  }

  function precision(value) {
    if (Number.isInteger(value)) return String(value);
    return String(Number(value.toPrecision(9)));
  }

  function probeForm(repair) {
    let html = '<form id="probe" novalidate><p>改一组输入，让上面的算式和参考算式给出不同结果。修正后再比较。这项探索不计入通关进度。</p>' +
      '<label>从样例开始<select id="probe-example"><option value="">手动输入</option>';
    for (const [index, [name]] of repair.cases.entries()) {
      html += '<option value="' + index + '">' + safe(name) + '</option>';
    }
    html += '</select></label><div class="probe-inputs">';
    for (const key of Object.keys(repair.cases[0][1])) {
      html += '<label>' + safe(key) + '<input name="' + safe(key) + '" type="number" step="any" required></label>';
    }
    html += '</div><button type="submit" class="solid">对比这组输入</button><div id="probe-output" role="status" hidden></div></form>';
    return fold('自己构造一组输入', html, 'flask');
  }

  function runProbe() {
    const output = byId('probe-output');
    const fields = byId('probe').querySelectorAll('input');
    const args = {};
    for (const field of fields) args[field.name] = field.valueAsNumber;
    output.hidden = false;
    try {
      const report = MathLab.formula.probe(state.lesson.repair, byId('expression').value, args);
      record().probe = args;
      persist();
      const heading = report.pass ? '在容差内一致' : '找到了差异';
      let difference = '你的结果没有得到有限数，请检查分母、开方或溢出。';
      if (Number.isFinite(report.actual)) {
        difference = '绝对误差 ' + precision(Math.abs(report.actual - report.expected)) + '，容差 ' + precision(report.tolerance);
      }
      output.className = report.pass ? 'feedback correct' : 'feedback retry';
      output.innerHTML = '<strong>' + heading + '</strong><div>你的值 ' + precision(report.actual) +
        '　参考值 ' + precision(report.expected) + '</div><small>' + difference + '</small>';
    } catch (error) {
      output.className = 'feedback retry';
      output.textContent = error.message;
    }
  }

  function bindProbe(repair) {
    const form = byId('probe');
    const picker = byId('probe-example');
    const output = byId('probe-output');
    const inputs = form.querySelectorAll('input');
    function load(values) {
      for (const field of inputs) field.value = values[field.name];
      output.hidden = true;
    }
    if (record().probe) {
      load(record().probe);
    } else {
      const starter = MathLab.formula.test(repair, repair.starter);
      const index = starter.findIndex(result => !result.pass);
      picker.value = String(index);
      load(repair.cases[index][1]);
    }
    picker.addEventListener('change', () => {
      if (picker.value !== '') load(repair.cases[Number(picker.value)][1]);
    });
    for (const field of inputs) {
      field.addEventListener('input', () => {
        picker.value = '';
        output.hidden = true;
      });
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      runProbe();
    });
  }

  function verifyCode() {
    const source = byId('expression').value;
    const result = byId('run-report');
    result.hidden = false;
    const repair = state.lesson.repair;
    if (byId('probe').closest('details').open) runProbe();
    let reports;
    try {
      reports = MathLab.formula.test(repair, source);
    } catch (error) {
      result.className = 'report is-error';
      result.textContent = error.message;
      return;
    }
    let passed = 0;
    let body = '';
    for (const report of reports) {
      if (report.pass) passed++;
      const tone = report.pass ? 'good' : 'bad';
      const mark = report.pass ? 'check' : 'close';
      const parts = [];
      for (const [key, value] of Object.entries(report.args)) parts.push(key + ' = ' + precision(value));
      body += '<li class="' + tone + '"><div>' + icon(mark, 16) + '<strong>' + safe(report.name) + '</strong>';
      body += '<span>得到 ' + precision(report.actual) + '</span><span>期望 ' + precision(report.expected) + '</span></div>';
      body += '<small>' + safe(parts.join('，')) + '</small></li>';
    }
    let all = passed === reports.length;
    let message = '从第一条未通过的输入开始手算，检查中间量。';
    if (all && state.lesson.audit) {
      try {
        const extra = state.lesson.audit(source);
        all = extra.pass;
        message = extra.message;
      } catch (error) {
        all = false;
        message = error.message;
      }
    }
    if (all) {
      complete('repair');
      if (!state.lesson.audit) message = '这组用例都通过了。换一组输入试着解释为什么公式仍然成立。';
    }
    result.className = 'report';
    result.innerHTML = '<strong>通过 ' + passed + ' / ' + reports.length + ' 组输入</strong><p>' +
      safe(message) + '</p><ul>' + body + '</ul>';
  }

  function setDraft(value) {
    record().draft = value;
    persist();
    byId('run-report').hidden = true;
    byId('probe-output').hidden = true;
  }

  function showCode(lesson) {
    const repair = lesson.repair;
    const args = Object.keys(repair.cases[0][1]);
    let html = '<section class="passage exercise"><div class="tiny-title">公式纠错<span data-completion="repair">' +
      labelComplete('repair') + '</span></div><h2>' + rich(repair.title) + '</h2><p>' + rich(repair.prompt) + '</p>';
    html += '<div class="editor"><div class="editor-label"><span>输入 ' + safe(args.join(', ')) +
      '</span><button id="restore" title="还原题目">' + icon('reset', 14) + '还原</button></div>';
    html += '<textarea id="expression" rows="3" spellcheck="false" autocapitalize="off" maxlength="320" aria-label="编辑返回值表达式"></textarea>';
    html += '<div class="editor-foot"><kbd>Ctrl + Enter</kbd><button class="solid" id="run">' + icon('play', 13) + '运行验证</button></div></div>';
    html += '<p class="small-copy">只改返回值算式，支持四则运算、% 、** 和常用 Math 函数。按多组数值验算。</p>' +
      '<div id="run-report" class="report" role="status" hidden></div>';
    html += probeForm(repair);
    html += fold('给我一点提示', '<p>' + rich(repair.hint) + '</p>');
    html += fold('查看参考算式', '<div class="equation">' + safe(repair.solution) + '</div>', 'code');
    if (state.result.benchmark) {
      html += '<button id="see-perf" class="text-button next-tab">查看本机查询计时' + icon('right', 16) + '</button>';
    }
    html += '</section>';
    for (const section of lesson.transfer) html += prose(section);
    html += '<section class="code-block"><div><strong>TypeScript 参考实现</strong><button id="copy">' +
      icon('copy', 15) + '复制</button></div><pre tabindex="0"><code>' + safe(lesson.snippet) + '</code></pre></section>';
    html += nextTab('检验这一课的理解', 'test');
    article.innerHTML = html;
    const editor = byId('expression');
    bindProbe(repair);
    if (state.result.benchmark) {
      byId('see-perf').addEventListener('click', () => {
        byId('performance-panel').scrollIntoView({ block: 'center' });
        byId('measure').focus({ preventScroll: true });
      });
    }
    editor.value = record().draft ?? repair.starter;
    editor.addEventListener('input', () => setDraft(editor.value));
    editor.addEventListener('keydown', event => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        verifyCode();
      }
    });
    byId('restore').addEventListener('click', () => {
      editor.value = repair.starter;
      setDraft(editor.value);
      editor.focus();
    });
    byId('run').addEventListener('click', verifyCode);
    byId('copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(lesson.snippet);
        toast('参考实现已复制');
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(article.querySelector('pre'));
        selection.removeAllRanges();
        selection.addRange(range);
        toast('已选中代码，请按 Ctrl + C 复制');
      }
    });
  }

  function verifyTask() {
    MathLab.lab.pause();
    const { lesson, result, params } = state;
    const task = lesson.task;
    const pass = task.check(params, result);
    const message = pass ? task.success : task.feedback(params, result);
    const mark = pass ? 'check' : 'light';
    const status = pass ? '完成实验' : '再试一次';
    if (pass) complete('task');
    for (const id of ['task-feedback', 'inline-feedback']) {
      const box = byId(id);
      if (!box) continue;
      box.hidden = false;
      box.className = pass ? 'feedback correct' : 'feedback retry';
      box.innerHTML = '<strong>' + icon(mark, 16) + status + '</strong><p>' + rich(message) + '</p>';
    }
  }

  function choose(index) {
    const quiz = state.lesson.quiz;
    const pass = index === quiz.answer;
    const nodes = article.querySelectorAll('.answer');
    for (let i = 0; i < nodes.length; i++) {
      const selected = i === index;
      nodes[i].classList.toggle('correct', selected && pass);
      nodes[i].classList.toggle('wrong', selected && !pass);
      nodes[i].setAttribute('aria-pressed', String(selected));
    }
    record().choice = index;
    persist();
    if (pass) complete('quiz');
    const status = pass ? '判断正确' : '再想一想';
    const feedback = byId('quiz-feedback');
    feedback.className = pass ? 'feedback correct' : 'feedback retry';
    feedback.innerHTML = '<strong>' + status + '</strong><p>' + rich(quiz.choices[index][1]) + '</p>';
    feedback.hidden = false;
  }

  function showTest(lesson) {
    const { task, quiz } = lesson;
    const solution = { ...MathLab.defaults(lesson), ...task.reference };
    const pieces = [];
    for (const [key, label, , , , , unit] of lesson.controls) {
      pieces.push(label + ' = ' + solution[key] + unit);
    }
    let html = '<section class="passage exercise"><div class="tiny-title">动手挑战<span data-completion="task">' +
      labelComplete('task') + '</span></div><h2>调出目标结果</h2><p>' + rich(task.goal) + '</p>';
    html += '<p class="current" id="current-check">' + safe(state.result.verdict) + '</p>';
    html += '<div class="actions"><button class="solid" id="check-task">' + icon('check', 16) + '检查实验</button>' +
      '<button id="go-lab">去调整参数' + icon('right', 15) + '</button></div>';
    html += '<div id="task-feedback" role="status" hidden></div>' + fold('提示', '<p>' + rich(task.hint) + '</p>') +
      fold('一组可行参数', '<p>' + safe(pieces.join('，')) + '</p>', 'activity') + '</section>';
    html += '<section class="passage exercise"><div class="tiny-title">概念自测<span data-completion="quiz">' +
      labelComplete('quiz') + '</span></div><h2>' + rich(quiz.question) + '</h2>';
    for (let i = 0; i < quiz.choices.length; i++) {
      html += '<button class="answer" aria-pressed="false"><span>' + String.fromCharCode(65 + i) + '</span>' + rich(quiz.choices[i][0]) + '</button>';
    }
    html += '<div id="quiz-feedback" role="status" hidden></div></section>';
    if (!record().repair) html += nextTab('完成本课的代码纠错', 'code');
    article.innerHTML = html;
    byId('check-task').addEventListener('click', verifyTask);
    byId('go-lab').addEventListener('click', () => {
      byId('controls').scrollIntoView({ block: 'center' });
      byId('controls').querySelector('input').focus({ preventScroll: true });
    });
    const answers = article.querySelectorAll('.answer');
    for (let i = 0; i < answers.length; i++) answers[i].addEventListener('click', () => choose(i));
    if (quiz.choices[record().choice]) choose(record().choice);
    const box = byId('lab-check');
    box.innerHTML = '<strong>动手挑战</strong><p>' + rich(task.goal) + '</p><button id="inline-check" class="solid">' +
      icon('check', 16) + '检查实验</button><div id="inline-feedback" role="status" hidden></div>';
    box.hidden = false;
    byId('inline-check').addEventListener('click', verifyTask);
  }

  function open(tab) {
    selectedTrial = null;
    state.tab = tab;
    const lesson = state.lesson;
    for (const button of byId('tabs').children) {
      const selected = button.dataset.tab === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    article.setAttribute('aria-labelledby', 'tab-' + tab);
    byId('lab-check').hidden = true;
    byId('lab-check').replaceChildren();
    switch (tab) {
      case 'read': showNotes(lesson); break;
      case 'math': showMath(lesson); break;
      case 'code': showCode(lesson); break;
      case 'test': showTest(lesson); break;
    }
  }

  article.addEventListener('click', event => {
    const jump = event.target.closest('[data-jump]');
    if (jump) MathLab.nav.switchTab(jump.dataset.jump);
  });

  return { open, syncTrial };
})();
