'use strict';

// 进度只在本机保存。迁移到另一个文件位置或浏览器时，由学习者选择自己的 JSON。
MathLab.progressFiles = (() => {
  const { state, catalog, pad, byId, snap } = MathLab;
  const format = 'game-math-lab/v1';
  const passedKeys = ['task', 'quiz', 'repair'];

  function checkObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('进度记录的结构不完整。');
    }
  }

  function readRecord(lesson, saved) {
    checkObject(saved);
    const entry = { visited: true };
    const invalid = new Error('第 ' + pad(lesson.id) + ' 课的参数或草稿不符合当前版本。');
    for (const key of passedKeys) {
      if (saved[key] === true) entry[key] = true;
    }
    if (saved.choice !== undefined) {
      if (!Number.isInteger(saved.choice) || !lesson.quiz.choices[saved.choice]) throw invalid;
      entry.choice = saved.choice;
    }
    if (saved.draft !== undefined) {
      if (typeof saved.draft !== 'string' || saved.draft.length > 320) throw invalid;
      entry.draft = saved.draft;
    }
    if (saved.params !== undefined) {
      checkObject(saved.params);
      entry.params = {};
      for (const [key, , min, max, step] of lesson.controls) {
        const value = saved.params[key];
        if (!Number.isFinite(value) || value < min || value > max) throw invalid;
        entry.params[key] = snap(value, min, max, step);
      }
    }
    if (saved.probe !== undefined) {
      checkObject(saved.probe);
      entry.probe = {};
      for (const key of Object.keys(lesson.repair.cases[0][1])) {
        if (!Number.isFinite(saved.probe[key])) throw invalid;
        entry.probe[key] = saved.probe[key];
      }
    }
    return entry;
  }

  function readData(data) {
    checkObject(data);
    checkObject(data.records);
    if (!catalog.has(data.last)) throw new Error('找不到这份记录的最后一课。');
    const records = {};
    for (const [id, lesson] of catalog) {
      if (Object.hasOwn(data.records, id)) records[id] = readRecord(lesson, data.records[id]);
    }
    if (!records[data.last]) throw new Error('缺少最后一课的进度记录。');
    return { last: data.last, records };
  }

  function merge(local, incoming, preferFile) {
    const records = { ...local.records };
    for (const [id, saved] of Object.entries(incoming.records)) {
      const current = local.records[id] ?? {};
      let combined;
      if (preferFile) combined = { ...current, ...saved };
      else combined = { ...saved, ...current };
      // 题目后来重试失败，也保留此前通过的记录。
      for (const key of passedKeys) {
        if (current[key] || saved[key]) combined[key] = true;
      }
      records[id] = combined;
    }
    return { last: incoming.last, records };
  }

  function download() {
    const date = new Date().toISOString();
    const backup = { format, savedAt: date, data: readData(state.data) };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Math-Lab-' + date.slice(0, 10) + '.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  function preview(container, data) {
    let passed = 0;
    let fresh = 0;
    for (const [key, entry] of Object.entries(data.records)) {
      const current = state.data.records[key] ?? {};
      for (const item of passedKeys) {
        if (entry[item]) passed++;
        if (entry[item] && !current[item]) fresh++;
      }
    }
    container.innerHTML = '<p>文件里有 ' + passed + ' 项已通过，共新增 ' + fresh + ' 项。合并时保留两边的通过记录，完成后回到第 ' +
      pad(data.last) + ' 课。</p><label><input type="checkbox" id="prefer-file">同一课有两份记录时，使用文件中的参数、草稿和最近作答</label>' +
      '<div class="actions"><button class="solid" id="merge-file">确认合并</button><button id="cancel-file">取消</button></div>';
    byId('cancel-file').addEventListener('click', () => {
      container.hidden = true;
      container.replaceChildren();
      byId('import-progress').focus();
    });
    byId('merge-file').addEventListener('click', () => {
      const preferFile = byId('prefer-file').checked;
      state.data = merge(state.data, data, preferFile);
      MathLab.persist();
      byId('overlay').close();
      MathLab.nav.go(data.last);
      MathLab.toast('已合并学习进度，新增 ' + fresh + ' 项通过记录');
    });
  }

  function mount() {
    const box = byId('progress-files');
    box.innerHTML = '<div class="file-actions"><button id="export-progress">导出进度</button>' +
      '<button id="import-progress">导入进度</button><input type="file" accept=".json,application/json" hidden></div>' +
      '<p class="small-copy">进度、实验参数和草稿可用 JSON 文件在设备间转移。文件只在本机读取。</p>' +
      '<div class="file-preview" role="status" hidden></div>';
    const input = box.querySelector('input');
    const status = box.querySelector('.file-preview');
    byId('export-progress').addEventListener('click', download);
    byId('import-progress').addEventListener('click', () => {
      input.value = '';
      input.click();
    });
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      status.hidden = false;
      status.textContent = '正在检查文件…';
      try {
        if (file.size > 512 * 1024) throw new Error('文件过大，请选择本网站导出的进度文件。');
        const backup = JSON.parse(await file.text());
        if (!status.isConnected || input.files[0] !== file) return;
        if (backup?.format !== format) throw new Error('请选择 Math Lab 导出的进度文件。');
        preview(status, readData(backup.data));
      } catch (error) {
        let reason = error.message;
        if (error instanceof SyntaxError) reason = '无法解析 JSON，请检查文件。';
        status.textContent = reason + ' 当前记录保持不变。';
      }
    });
  }

  return { mount, readData, merge };
})();
