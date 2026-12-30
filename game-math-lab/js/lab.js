'use strict';

MathLab.lab = (() => {
  const { state, byId, icon, safe, defaults, snap, record, persist } = MathLab;
  const canvas = byId('world');
  const paint = MathLab.paint(canvas);
  const controls = new Map();
  let activePointer = null;
  let frame = 0;
  let lastSave = 0;

  function updateControls() {
    for (const [key, { slider, number }] of controls) {
      const value = state.params[key];
      slider.value = value;
      if (document.activeElement !== number) number.value = value;
      const ratio = (value - Number(slider.min)) / (Number(slider.max) - Number(slider.min));
      slider.style.setProperty('--pos', (ratio * 100) + '%');
    }
  }

  function draw() {
    const { lesson, params } = state;
    const result = lesson.compute(params);
    state.result = result;
    updateControls();
    MathLab.reading.syncTrial();
    paint.render(lesson, params, result);
    for (let i = 0; i < result.stats.length; i++) {
      const [label, value] = result.stats[i];
      byId('label-' + i).textContent = label;
      byId('value-' + i).textContent = value;
    }
    byId('calculation').textContent = result.calculation;
    byId('verdict').textContent = result.verdict;
    byId('performance-panel').hidden = !result.benchmark;
    if (result.benchmark) {
      byId('measure').disabled = !result.valid;
      byId('timing').textContent = result.valid ? '' : '先让命中集合与参考结果一致，再比较耗时。';
    }
    const check = byId('current-check');
    if (check) check.textContent = result.verdict;
    const receipt = byId('task-feedback');
    if (receipt) receipt.hidden = true;
    const inline = byId('inline-feedback');
    if (inline) inline.hidden = true;
    if (lesson.play) byId('play').disabled = result.playDuration === 0;
  }

  function saveControls() {
    record().params = { ...state.params };
    persist();
  }

  function timeBatch(query, loops, expected) {
    let sum = 0;
    const start = performance.now();
    for (let i = 0; i < loops; i++) sum += query();
    const elapsed = performance.now() - start;
    if (sum !== expected * loops) throw new Error('本轮结果有变化，无法比较。');
    return elapsed;
  }

  function medianCost(samples, loops) {
    samples.sort((a, b) => a - b);
    return samples[Math.floor(samples.length / 2)] * 1000 / loops;
  }

  /** 固定同一份输入，逐轮交换顺序。耗时用每批总时长估计，避免对单次操作硬读计时器。 */
  function measure() {
    pause();
    const { result } = state;
    if (!result.valid || !result.benchmark) return;
    const output = byId('timing');
    const button = byId('measure');
    button.disabled = true;
    output.textContent = '正在预热和交替测量…';
    requestAnimationFrame(() => {
      if (state.result !== result) return;
      try {
        const { all, grid } = result.benchmark;
        const expected = result.hits.size;
        timeBatch(all, 64, expected);
        timeBatch(grid, 64, expected);
        const full = [];
        const indexed = [];
        let loops = 128;
        while (loops < 65536) {
          const slow = timeBatch(all, loops, expected);
          const fast = timeBatch(grid, loops, expected);
          if (Math.max(slow, fast) >= 3) break;
          loops *= 2;
        }
        for (let i = 0; i < 7; i++) {
          if (i % 2 === 0) {
            full.push(timeBatch(all, loops, expected));
            indexed.push(timeBatch(grid, loops, expected));
          } else {
            indexed.push(timeBatch(grid, loops, expected));
            full.push(timeBatch(all, loops, expected));
          }
        }
        const a = medianCost(full, loops);
        const b = medianCost(indexed, loops);
        if (a <= 0 || b <= 0) {
          output.textContent = '当前浏览器的计时分辨率不足。保留工作量对照，不推算提速比例。';
        } else {
          output.textContent = '本机全量 ' + a.toFixed(3) + ' μs/次，网格 ' + b.toFixed(3) + ' μs/次。每轮各查 ' + loops + ' 次，结果均为 ' + expected + ' 个。';
        }
      } catch (error) {
        output.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });
  }

  function setPlayLabel(playing) {
    const button = byId('play');
    if (playing) {
      button.innerHTML = icon('pause', 14) + '暂停';
    } else {
      button.innerHTML = icon('play', 14) + '播放';
    }
    button.setAttribute('aria-pressed', String(playing));
  }

  function pause() {
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
    setPlayLabel(false);
    saveControls();
  }

  function play() {
    if (frame) {
      pause();
      return;
    }
    const { lesson, params } = state;
    const key = lesson.play;
    if (!key) return;
    const { min, max, step } = controls.get(key);
    let start = params[key];
    if (start >= max) start = min;
    const duration = state.result.playDuration ?? lesson.duration ?? 3500;
    if (duration <= 0) return;
    panel.scrollTop = 0;
    const origin = performance.now();
    function tick(now) {
      const elapsed = Math.max(0, now - origin);
      const progress = start + (max - min) * (elapsed / duration);
      const value = snap(progress, min, max, step);
      if (value !== params[key]) {
        params[key] = value;
        draw();
      }
      if (progress >= max) {
        pause();
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    setPlayLabel(true);
    frame = requestAnimationFrame(tick);
  }

  function apply(values, save = true) {
    pause();
    for (const [key, v] of Object.entries(values)) {
      const ctrl = controls.get(key);
      if (!ctrl || !Number.isFinite(v)) continue;
      state.params[key] = snap(v, ctrl.min, ctrl.max, ctrl.step);
    }
    draw();
    if (save) saveControls();
  }

  function controlRow(item) {
    const [key, label, min, max, step, , unit] = item;
    const row = document.createElement('div');
    row.className = 'control';
    row.innerHTML = '<label for="slider-' + key + '">' + safe(label) + '</label>' +
      '<input id="slider-' + key + '" type="range">' +
      '<span class="number-wrap"><input type="number" inputmode="decimal" aria-label="' + safe(label + ' 数值') + '"><span>' + safe(unit) + '</span></span>';
    const slider = row.querySelector('[type="range"]');
    const number = row.querySelector('[type="number"]');
    for (const input of [slider, number]) {
      input.min = min;
      input.max = max;
      input.step = step;
    }
    controls.set(key, { slider, number, min, max, step });
    slider.addEventListener('input', () => apply({ [key]: slider.valueAsNumber }, false));
    slider.addEventListener('change', saveControls);
    number.addEventListener('input', () => {
      const value = number.valueAsNumber;
      if (!Number.isFinite(value) || value < min || value > max) return;
      apply({ [key]: value }, false);
    });
    number.addEventListener('change', () => {
      apply({ [key]: number.valueAsNumber });
      number.value = state.params[key];
    });
    number.addEventListener('blur', () => {
      number.value = state.params[key];
    });
    number.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') number.blur();
    });
    return row;
  }

  function open() {
    pause();
    const { lesson } = state;
    const saved = record().params;
    state.params = defaults(lesson);
    controls.clear();
    const container = byId('controls');
    container.replaceChildren();
    for (const item of lesson.controls) container.append(controlRow(item));
    setPlayLabel(false);
    byId('play').hidden = !lesson.play;
    byId('play').nextElementSibling.hidden = !lesson.play;
    canvas.setAttribute('aria-label', lesson.name + '。' + lesson.instruction);
    canvas.classList.toggle('draggable', !!lesson.drag);
    byId('instruction').textContent = lesson.instruction;
    const tip = byId('instruction').parentElement;
    const tipIcon = lesson.drag ? 'pointer' : 'activity';
    tip.querySelector('svg').outerHTML = icon(tipIcon, 16);
    const stats = byId('stats');
    stats.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      stats.insertAdjacentHTML('beforeend', '<div><span id="label-' + i + '"></span><strong id="value-' + i + '"></strong></div>');
    }
    const presets = byId('presets');
    presets.innerHTML = '<span>对照</span>';
    for (const [name, params] of lesson.presets) {
      const button = document.createElement('button');
      button.textContent = name;
      button.addEventListener('click', () => apply(params));
      presets.append(button);
    }
    apply(saved ?? {}, false);
    panel.scrollTop = 0;
    updateSwitch();
  }

  function drag(event) {
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) * 720 / box.width;
    const y = (event.clientY - box.top) * 448 / box.height;
    const values = state.lesson.drag(state.params, x, y);
    apply(values, false);
    if (performance.now() - lastSave > 400) {
      saveControls();
      lastSave = performance.now();
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!state.lesson.drag || !event.isPrimary || event.button !== 0) return;
    activePointer = event.pointerId;
    canvas.setPointerCapture(activePointer);
    drag(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId === activePointer) drag(event);
  });
  canvas.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId !== activePointer) return;
    activePointer = null;
    saveControls();
  });

  const large = byId('large');
  const expand = byId('expand');
  const lab = byId('lab');
  const panel = byId('lab-body');

  function finishZoom() {
    byId('lab-home').append(lab);
    expand.innerHTML = icon('expand');
    expand.title = '放大实验';
    expand.setAttribute('aria-label', '放大实验');
    expand.focus({ preventScroll: true });
  }

  expand.addEventListener('click', () => {
    if (large.open) {
      large.close();
      return;
    }
    large.append(lab);
    expand.innerHTML = icon('shrink');
    expand.title = '收起实验';
    expand.setAttribute('aria-label', '收起实验');
    large.showModal();
    large.scrollTop = 0;
    expand.focus({ preventScroll: true });
  });
  large.addEventListener('close', finishZoom);
  large.addEventListener('click', event => {
    if (event.target === large) large.close();
  });
  byId('reset').addEventListener('click', () => {
    apply(defaults(state.lesson));
    MathLab.toast('当前实验已复位');
  });
  byId('play').addEventListener('click', play);
  byId('measure').addEventListener('click', measure);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('pagehide', () => {
    if (state.lesson) saveControls();
  });
  // 笔记本上保留图示供右侧长文对照。计算明细可独立滚动，也可用键盘直达。
  const switchView = byId('lab-switch');
  const switchLabel = switchView.querySelector('span');
  function updateSwitch() {
    const overflow = panel.scrollHeight - panel.clientHeight;
    lab.classList.toggle('scrollable', overflow > 1);
    const label = panel.scrollTop > overflow / 2 ? '看图示' : '看计算';
    if (switchLabel.textContent !== label) switchLabel.textContent = label;
  }
  switchView.addEventListener('click', () => {
    const bounds = lab.getBoundingClientRect();
    const header = document.querySelector('.topbar');
    if (bounds.bottom > window.innerHeight || bounds.top < header.offsetHeight) {
      lab.scrollIntoView({ block: 'start' });
    }
    const overflow = panel.scrollHeight - panel.clientHeight;
    if (panel.scrollTop > overflow / 2) panel.scrollTop = 0;
    else panel.scrollTop = overflow;
    updateSwitch();
  });
  panel.addEventListener('scroll', updateSwitch, { passive: true });
  const sizeObserver = new ResizeObserver(updateSwitch);
  sizeObserver.observe(lab);
  sizeObserver.observe(byId('live'));
  sizeObserver.observe(byId('controls'));
  sizeObserver.observe(byId('stage'));

  return { open, apply, play, pause, draw };
})();
