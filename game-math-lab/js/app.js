'use strict';

MathLab.nav = (() => {
  const { catalog, groups, tabNames, byId, icon, safe, pad, state, persist, points, record } = MathLab;
  const overlay = byId('overlay');
  const chapters = byId('chapters');
  const tabs = byId('tabs');
  const phone = window.matchMedia('(max-width: 1080px)');
  const narrow = window.matchMedia('(max-width: 850px)');
  const groupIcons = ['compass', 'box', 'chart', 'target', 'dice', 'layers'];
  const menu = byId('menu');

  function prepareButtons() {
    for (const button of document.querySelectorAll('[data-icon]')) {
      button.insertAdjacentHTML('afterbegin', icon(button.dataset.icon));
    }
  }

  function sidebar() {
    const openings = [];
    for (let group = 0; group < groups.length; group++) {
      const first = group * 4 + 1;
      if (!catalog.has(first)) continue;
      let list = '';
      for (let id = first; id < first + 4; id++) {
        if (!catalog.has(id)) continue;
        const lesson = catalog.get(id);
        list += '<a id="nav-' + id + '" href="#' + id + '"><span class="chapter-id">' + pad(id) +
          '</span><span class="chapter-name">' + safe(lesson.name) + '</span><span class="chapter-status"></span></a>';
      }
      openings.push('<section class="group group-' + group + '"><button aria-expanded="true" class="group-header" aria-controls="group-' +
        group + '">' + icon(groupIcons[group], 16) + groups[group] + icon('down', 14) +
        '</button><div id="group-' + group + '" class="links">' + list + '</div></section>');
    }
    chapters.innerHTML = openings.join('');
    chapters.addEventListener('click', (event) => {
      const toggle = event.target.closest('.group-header');
      if (toggle) {
        const panel = byId(toggle.getAttribute('aria-controls'));
        panel.hidden = !panel.hidden;
        toggle.setAttribute('aria-expanded', String(!panel.hidden));
        return;
      }
      const link = event.target.closest('a');
      if (link) {
        event.preventDefault();
        setMenu(false);
        go(Number(link.hash.slice(1)));
      }
    });
  }

  function progress() {
    let earned = 0;
    let mastered = 0;
    for (const [id, lesson] of catalog) {
      const link = byId('nav-' + id);
      const score = points(id);
      const status = link.querySelector('.chapter-status');
      earned += score;
      if (score === 3) mastered++;
      status.className = 'chapter-status step-' + score;
      status.innerHTML = score === 3 ? icon('check', 13) : '';
      link.setAttribute('aria-label', '第 ' + id + ' 课 ' + lesson.name + '，已通过 ' + score + ' 项');
      link.title = lesson.name + ' · 已通过 ' + score + '/3 项';
      if (id === state.lesson.id) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    byId('score').innerHTML = '<b>' + mastered + '</b> / ' + catalog.size + ' 课';
    byId('progress').style.width = 100 * earned / (3 * catalog.size) + '%';
    const track = byId('progress-track');
    track.setAttribute('aria-valuemax', catalog.size * 3);
    track.setAttribute('aria-valuenow', earned);
    track.title = '共通过 ' + earned + ' / ' + catalog.size * 3 + ' 项练习';
    const checked = record();
    byId('tab-code').classList.toggle('finished', !!checked.repair);
    byId('tab-test').classList.toggle('finished', !!checked.task && !!checked.quiz);
  }

  function setMenu(open) {
    if (open && !phone.matches) return;
    document.body.classList.toggle('show-rail', open);
    menu.setAttribute('aria-expanded', String(open));
    byId('veil').hidden = !open;
    byId('rail').inert = !open && phone.matches;
    byId('main').inert = open;
    if (open) {
      const current = byId('nav-' + state.lesson.id);
      current.focus({ preventScroll: true });
      revealCurrent();
    }
  }

  function revealCurrent() {
    const current = byId('nav-' + state.lesson.id);
    const links = current.parentElement;
    links.hidden = false;
    links.previousElementSibling.setAttribute('aria-expanded', 'true');
    const item = current.getBoundingClientRect();
    const viewport = chapters.getBoundingClientRect();
    if (item.top < viewport.top + 8 || item.bottom > viewport.bottom - 8) {
      chapters.scrollTop += item.top - viewport.top - viewport.height * 0.38;
    }
  }

  function switchTab(tab) {
    if (!tabNames.includes(tab)) tab = 'read';
    const url = '#' + state.lesson.id + (tab === 'read' ? '' : '/' + tab);
    history.replaceState(null, '', url);
    MathLab.reading.open(tab);
    const button = byId('tab-' + tab);
    button.focus({ preventScroll: true });
    const reader = articleTop();
    const top = document.querySelector('.topbar').offsetHeight;
    if (narrow.matches || reader < top || reader > window.innerHeight * 0.6) {
      window.scrollTo(0, Math.max(0, window.scrollY + reader - top - 14));
    }
  }

  function articleTop() {
    return tabs.parentElement.getBoundingClientRect().top;
  }

  function go(id, tab = 'read') {
    if (!catalog.has(id)) return;
    const hash = '#' + id + (tab === 'read' ? '' : '/' + tab);
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  function route() {
    if (byId('large').open) byId('large').close();
    if (overlay.open) overlay.close();
    setMenu(false);
    MathLab.lab.pause();
    const pieces = location.hash.slice(1).split('/');
    let id = Number(pieces[0]);
    if (!id) id = state.data.last;
    if (!catalog.has(id)) id = 1;
    const tab = tabNames.includes(pieces[1]) ? pieces[1] : 'read';
    if (!location.hash || !catalog.has(Number(pieces[0]))) history.replaceState(null, '', '#' + id);
    const lesson = catalog.get(id);
    state.lesson = lesson;
    state.data.last = id;
    record().visited = true;
    persist();
    document.title = pad(id) + ' ' + lesson.name + ' · Math Lab 游戏客户端数学';
    byId('eyebrow').textContent = 'LESSON ' + pad(id);
    byId('topic').textContent = lesson.name;
    byId('lesson-title').textContent = lesson.title;
    byId('intro').textContent = lesson.intro;
    byId('prev').disabled = id === 1;
    byId('next').querySelector('span').textContent = id === catalog.size ? '学习报告' : '下一课';
    byId('bridge').textContent = lesson.bridge;
    const action = byId('continue');
    if (id === catalog.size) action.innerHTML = '查看学习报告' + icon('right');
    else action.innerHTML = '下一课 · ' + safe(catalog.get(id + 1).name) + icon('right');
    MathLab.lab.open();
    MathLab.reading.open(tab);
    progress();
    revealCurrent();
    window.scrollTo(0, 0);
    if (tab !== 'read' && narrow.matches) {
      window.scrollTo(0, articleTop() - document.querySelector('.topbar').offsetHeight - 14);
    }
  }

  function dialog(title, content) {
    MathLab.lab.pause();
    setMenu(false);
    byId('modal-title').textContent = title;
    byId('modal-content').innerHTML = content;
    overlay.showModal();
    byId('modal-content').scrollTop = 0;
  }

  function finder(mode) {
    const formulas = mode === 'formula';
    const title = formulas ? '公式速查' : '搜索课程';
    const placeholder = '输入关键词，如 点积、碰撞、Slerp';
    const search = '<div class="find-field">' + icon('search') + '<input id="query" type="search" autocomplete="off" aria-label="' +
      title + '" placeholder="' + placeholder + '"></div>';
    dialog(title, search + '<div class="findings" id="findings"></div>');
    const query = byId('query');
    function filter() {
      const needle = query.value.toLowerCase().trim();
      const queryId = Number(needle);
      const byNumber = /^\d+$/.test(needle) && catalog.has(queryId);
      const links = [];
      for (const [id, lesson] of catalog) {
        if (byNumber && id !== queryId) continue;
        let target = 'read';
        if (needle && !byNumber) {
          target = findTab(lesson, needle);
          if (!target) continue;
        }
        if (formulas) target = 'math';
        const caption = formulas ? lesson.formula : lesson.title;
        links.push('<button data-lesson="' + id + '" data-view="' + target + '"><span class="index">' + pad(id) +
          '</span><span><strong>' + safe(lesson.name) + '</strong><small>' + safe(caption) + '</small></span>' + icon('right', 16) + '</button>');
      }
      const results = byId('findings');
      if (!links.length) results.innerHTML = '<p class="muted">没有匹配的课。试试同义词或课号。</p>';
      else results.innerHTML = links.join('');
    }
    filter();
    query.addEventListener('input', filter);
    query.addEventListener('keydown', event => {
      const first = byId('findings').querySelector('button');
      if (!first) return;
      if (event.key === 'Enter') first.click();
      if (event.key === 'ArrowDown') first.focus();
    });
    query.focus();
  }

  function findTab(lesson, needle) {
    function contains(items) {
      return items.join(' ').toLowerCase().includes(needle);
    }
    function inSections(sections) {
      for (const section of sections) {
        if (contains([section.title, ...section.body, section.math])) return true;
      }
      return false;
    }
    const group = groups[Math.floor((lesson.id - 1) / 4)];
    const heading = [group, lesson.name, lesson.title, lesson.concept, lesson.intro, lesson.predict, lesson.explain];
    if (contains(heading) || inSections(lesson.lecture)) return 'read';
    if (contains([lesson.formula]) || inSections(lesson.derivation)) return 'math';
    const code = [lesson.snippet, lesson.repair.title, lesson.repair.prompt];
    if (contains(code) || inSections(lesson.transfer)) return 'code';
    if (contains([lesson.task.goal, lesson.quiz.question])) return 'test';
    return null;
  }

  function routes() {
    const paths = [
      ['从高度图算出受光强度', [[1, '归一化'], [3, '点积'], [4, '叉积'], [15, '表面法线'], [16, '采样']]],
      ['把角色和特效画进镜头', [[5, '局部坐标'], [6, '投影'], [7, '姿态'], [8, '纹理'], [22, '剔除']]],
      ['稳定镜头与远端角色的运动', [[9, '曲线'], [10, '跟随'], [12, '阻尼'], [20, '预测'], [21, '精度']]],
      ['排查转向、弹道和穿透', [[2, '转向'], [11, '积分'], [13, '最近点'], [14, '连续碰撞']]],
      ['复查随机事件和寻路结果', [[17, '分布'], [18, '条件概率'], [19, '最短路']]],
      ['验证一次技能判定优化', [[3, '扇形'], [13, '投影'], [23, '空间分区'], [24, '综合实战']]]
    ];
    let html = '<details class="fold paths"><summary>' + icon('route', 17) + '按游戏问题选课' + icon('down', 16) + '</summary>';
    for (const [problem, steps] of paths) {
      html += '<div><h4>' + problem + '</h4><div class="steps">';
      for (const [id, topic] of steps) {
        const label = pad(id) + ' ' + topic;
        html += '<button data-lesson="' + id + '" title="' + safe(catalog.get(id).title) + '">' + label + '</button>';
      }
      html += '</div></div>';
    }
    return html + '</details>';
  }

  function guide() {
    dialog('学习指南', '<div class="guide-copy"><div class="guide-header"><h3>一课，三种检验</h3>' +
      '<button class="text-button" id="my-report">查看学习报告' + icon('right', 16) + '</button></div>' +
      routes() +
      '<p>先读讲义中的「先想一想」，预测结果。依次点两组条件，实验会切换到对应场景，两个按钮下会留下读数供对照。再展开解释，到推导页用一组数字手算。</p>' +
      '<ol><li><strong>代码实验</strong> 先运行初始算式，找出失败的输入。展开「自己构造一组输入」，改动样例，比较参考值和你的结果。修正算式，再用全部样例验证。下方有 TypeScript 实现。</li>' +
      '<li><strong>动手挑战</strong> 在练习页读目标，回到实验调节参数，点击“检查实验”。允许符合条件的不同解。</li>' +
      '<li><strong>概念自测</strong> 尝试解释一个新场景。每个选项都有反馈，可以随时重试。</li></ol>' +
      '<h3>操作与进度</h3><p>用鼠标或触摸拖动图中目标，也可以直接输入数值、用方向键微调滑杆。播放时再次点击可暂停，复位只重设当前实验的参数。按 <kbd>/</kbd> 搜索，按 <kbd>Esc</kbd> 退出弹窗。</p>' +
      '<p>目录圆环记录每课首次通过的项目，三项齐全记为完成。上方进度条按所有项目计算，课数按完成的整课计算。正常情况下进度会自动保存在当前浏览器。换设备、移动离线文件或清理站点数据前，可在学习报告中导出进度。</p></div>');
    byId('my-report').addEventListener('click', () => {
      overlay.close();
      report();
    });
  }

  function report() {
    const content = [];
    let complete = 0;
    let earned = 0;
    for (const [id, lesson] of catalog) {
      const rec = state.data.records[id] ?? {};
      const missing = [];
      if (!rec.repair) missing.push('代码纠错');
      if (!rec.task) missing.push('动手挑战');
      if (!rec.quiz) missing.push('概念自测');
      if (!missing.length) complete++;
      earned += points(id);
      let tab = 'read';
      if (rec.visited) tab = rec.repair ? 'test' : 'code';
      const label = missing.length ? '待完成 · ' + missing.join('、') : '全部通过';
      content.push('<button data-lesson="' + id + '" data-view="' + tab + '"><span class="index">' +
        pad(id) + '</span><span><strong>' + safe(lesson.name) + '</strong><small>' + label + '</small></span>' + icon('right', 16) + '</button>');
    }
    dialog('学习报告', '<p class="report-top">已完成 <b>' + complete + ' / ' + catalog.size + '</b> 课，已通过 <b>' +
      earned + ' / ' + (3 * catalog.size) + '</b> 项练习</p><div id="progress-files"></div><div class="findings">' + content.join('') + '</div>');
    MathLab.progressFiles.mount();
  }

  function next() {
    const id = state.lesson.id;
    if (id === catalog.size) report();
    else go(id + 1);
  }

  function bind() {
    document.querySelector('.skip').addEventListener('click', event => {
      event.preventDefault();
      window.scrollTo(0, 0);
      byId('lesson-title').focus({ preventScroll: true });
    });
    const jump = byId('mobile-jump');
    function syncJump() {
      if (!narrow.matches) return;
      const onText = articleTop() < window.innerHeight * 0.42;
      let name = '读讲义';
      if (state.tab !== 'read') name = '看' + byId('tab-' + state.tab).textContent;
      if (state.tab === 'code') name = '看代码';
      if (onText) name = '看实验';
      if (jump.textContent !== name) jump.textContent = name;
    }
    window.addEventListener('scroll', syncJump, { passive: true });
    window.addEventListener('resize', syncJump);
    jump.addEventListener('click', () => {
      if (articleTop() < window.innerHeight * 0.42) {
        byId('lab-home').scrollIntoView({ block: 'start' });
        return;
      }
      switchTab(state.tab);
    });
    byId('prev').addEventListener('click', () => go(state.lesson.id - 1));
    byId('next').addEventListener('click', next);
    byId('continue').addEventListener('click', next);
    byId('formulas').addEventListener('click', () => finder('formula'));
    byId('search').addEventListener('click', () => finder('lessons'));
    byId('guide').addEventListener('click', guide);
    byId('close').addEventListener('click', () => overlay.close());
    menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
    byId('veil').addEventListener('click', () => setMenu(false));
    phone.addEventListener('change', () => setMenu(false));
    overlay.addEventListener('click', event => {
      const link = event.target.closest('[data-lesson]');
      if (link) {
        overlay.close();
        go(Number(link.dataset.lesson), link.dataset.view);
      } else if (event.target === overlay) {
        overlay.close();
      }
    });
    tabs.addEventListener('click', event => {
      const item = event.target.closest('[data-tab]');
      if (item) switchTab(item.dataset.tab);
    });
    tabs.addEventListener('keydown', event => {
      let index = tabNames.indexOf(state.tab);
      if (event.key === 'ArrowRight') index++;
      else if (event.key === 'ArrowLeft') index--;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = tabNames.length - 1;
      else return;
      event.preventDefault();
      switchTab(tabNames[(index + tabNames.length) % tabNames.length]);
    });
    document.addEventListener('keydown', event => {
      if (overlay.open || byId('large').open) return;
      if (event.key === 'Escape' && document.body.classList.contains('show-rail')) {
        setMenu(false);
        menu.focus();
      }
      if (event.target.matches('textarea, input, [contenteditable]')) return;
      if (event.key === '/' && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        finder('lessons');
      }
    });
    window.addEventListener('hashchange', route);
  }

  function start() {
    const lessons = Array.from(catalog.values());
    lessons.sort((a, b) => a.id - b.id);
    catalog.clear();
    for (const lesson of lessons) catalog.set(lesson.id, lesson);
    prepareButtons();
    MathLab.restore();
    sidebar();
    bind();
    route();
  }
  return { start, go, progress, switchTab, report };
})();

MathLab.nav.start();
