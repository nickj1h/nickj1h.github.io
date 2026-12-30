'use strict';

const MathLab = (() => {
  const catalog = new Map();
  const groups = ['向量与方向', '空间与投影', '时间与运动', '碰撞与渲染', '随机与决策', '精度与性能'];
  const tabNames = ['read', 'math', 'code', 'test'];
  const drawings = {
    menu: 'M4 6h16M4 12h16M4 18h16',
    book: 'M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14',
    sigma: 'M19 7V4H5l8 8-8 8h14v-3',
    search: '<circle cx="10.5" cy="10.5" r="7.2"/><path d="M16 16l5 5"/>',
    cloud: 'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13.4 1A4.6 4.6 0 0 1 19 18M8.5 15l2.7 2.7L16 12.6',
    left: 'M20 12H4m7-7-7 7 7 7',
    right: 'M4 12h16m-7-7 7 7-7 7',
    down: 'm6 9 6 6 6-6',
    close: 'M6 6l12 12M6 18 18 6',
    play: '<path fill="currentColor" d="m6 3 14 9-14 9Z"/>',
    pause: '<path stroke-width="4" d="M8 5v14m8 0V5"/>',
    pointer: 'M10 11V4a2 2 0 0 1 4 0v6l3 1 2 1a3 3 0 0 1 2 3l-1 5-2 2h-8L4 15a2 2 0 0 1 3-3l3 3v-4M6 4H3m2-2L3 4l2 2m15-2h-3m1-2 2 2-2 2',
    reset: 'M3.5 10A8.5 8.5 0 1 1 6 18M3.5 4v6h6',
    expand: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
    shrink: 'M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6',
    code: 'm7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16',
    function: 'M15 4q-5-3-6 3l-2 10q-1 6-6 3M4 10h9m1 2 7 7m0-7-7 7',
    target: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
    check: 'm4 12 5 5L20 6',
    flask: 'M8 3h8m-6 0v6l-6 10q-1 2 1.5 2h13q2.5 0 1.5-2L14 9V3M8 13q2-1 4 0t4 0',
    activity: 'M2 12h5l3-8 4 16 3-8h5',
    light: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 4h4',
    flag: 'M5 22V4q4-3 8 0 3 2 7 0v10q-4 2-7 0-4-3-8 0',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h1"/>',
    route: 'M8 6h9a4 4 0 1 1 0 8H7a3 3 0 0 0 0 6h7m1-3 3 3-3 3M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    bookmark: 'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4-7 4Z',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.5 7.5-3 6-6 3 3-6Z"/>',
    chart: 'M3 3v18h18M6 16l5-7 4 3 5-8',
    box: 'M12 2 2.5 7v10L12 22l9.5-5V7ZM2.5 7 12 12l9.5-5M12 12v10',
    layers: 'm12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
  };

  function icon(name, size = 18) {
    let drawing = drawings[name];
    if (!drawing.startsWith('<')) drawing = '<path d="' + drawing + '"/>';
    return '<svg class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + drawing + '</svg>';
  }

  function byId(name) {
    return document.getElementById(name);
  }

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function safe(value) {
    return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  }

  function rich(value) {
    return safe(value).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>').replaceAll('\n', '<br>');
  }

  function format(value, digits = 2) {
    const rounded = Number(value.toFixed(digits));
    if (rounded === 0) return '0';
    return String(rounded);
  }

  function defaults(lesson) {
    const params = {};
    for (const [key, , , , , value] of lesson.controls) params[key] = value;
    return params;
  }

  function snap(value, min, max, step) {
    const bounded = Math.min(max, Math.max(min, value));
    const count = Math.round((bounded - min) / step);
    return Math.min(max, Number((min + step * count).toFixed(8)));
  }

  const state = {
    lesson: null,
    params: {},
    result: null,
    tab: 'read',
    data: { last: 1, records: {} },
    storable: true
  };
  const storageKey = 'game-math-lab/v1';

  function markStorageUnavailable(message = '浏览器限制 · 仅本次会话保存') {
    state.storable = false;
    const badge = byId('save-state');
    badge.textContent = message;
  }

  function restore() {
    let raw;
    try {
      raw = localStorage.getItem(storageKey);
    } catch {
      markStorageUnavailable();
      return;
    }
    if (!raw) return;
    try {
      state.data = MathLab.progressFiles.readData(JSON.parse(raw));
    } catch {
      markStorageUnavailable('旧记录异常 · 仅本次会话保存');
    }
  }

  function record() {
    const key = state.lesson.id;
    if (!state.data.records[key]) state.data.records[key] = {};
    return state.data.records[key];
  }

  function persist() {
    if (!state.storable) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state.data));
    } catch {
      markStorageUnavailable();
    }
  }

  function points(id) {
    const r = state.data.records[id];
    if (!r) return 0;
    return Number(!!r.task) + Number(!!r.quiz) + Number(!!r.repair);
  }

  let toastTimer;
  function toast(message) {
    const note = byId('toast');
    note.textContent = message;
    note.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { note.hidden = true; }, 2800);
  }

  return {
    catalog, groups, tabNames, state, icon, byId, pad, safe, rich,
    format, defaults, snap, restore, record, persist, points, toast
  };
})();

function registerLesson(lesson) {
  if (MathLab.catalog.has(lesson.id)) throw new Error('重复课号 ' + lesson.id);
  MathLab.catalog.set(lesson.id, lesson);
}
