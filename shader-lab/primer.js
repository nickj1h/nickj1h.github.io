'use strict';

const byId = id => document.getElementById(id);
const canvas = byId('demo');
const ctx = canvas.getContext('2d');
const size = canvas.width;
const frame = ctx.createImageData(size, size);
const steps = Array.from(document.querySelectorAll('#steps a'));
const sourceSize = 1024;
const islands = [];
const checks = [];
const questions = [
  {
    title: '图片里已经有颜色，为什么还要三角形？',
    lab: '四个顶点 · 两个三角形',
    hint: '拖动带编号的顶点，再点一下图内任意位置。白色探针会告诉你这个位置落在哪个三角形里。',
    ask: '同一张 PNG 在屏幕上向右平移，什么发生了变化？',
    options: ['PNG 文件里的颜色', '顶点的屏幕位置', '原图纹素总数'],
    answer: 1,
    why: '图标可以复用原来的纹理和 UV。平移改变的是四个角在屏幕上的位置。'
  },
  {
    title: '一个屏幕位置，怎样找到原图中的颜色？',
    lab: '取色探针 · 点击或拖动',
    hint: '点一下小岛上的月亮，再切换不同的 UV 映射。用方向键也可以移动探针。',
    ask: '如果所有片元都用 UV = (0.5, 0.5) 取色，会看到什么？',
    options: ['整张小岛', '小岛缩小一半', '一整块相同的颜色'],
    answer: 2,
    why: '每个位置都查询同一个取样点。切换「固定中心」就能看到结果。'
  },
  {
    title: '片元和像素是一回事吗？',
    lab: '放大观察 · 16 × 16 屏幕',
    hint: '点选格子，对比内外两处的片元数量。再把前景 α 调到 0，试试关闭「叠加前景」。',
    ask: '背景铺满 16 × 16，前景覆盖 8 × 8。这个模拟生成多少个片元？',
    options: ['320 个', '256 个', '64 个'],
    answer: 0,
    why: '两层贡献相加得到 256 + 64 = 320。最终图像仍然只有 256 个像素。'
  },
  {
    title: '除了片元着色器，还有谁在工作？',
    lab: '正弦波 · 观察外轮廓',
    hint: '先拖动「横向分段」滑杆，再切换「改片元 UV」。盯住图像的上边缘，看哪一步移动了它。',
    ask: '希望旗子边缘向原矩形外鼓起，应该怎么做？',
    options: ['只改取样颜色', '增加分段并移动顶点', '增大纹理尺寸'],
    answer: 1,
    why: '增加分段让波峰和波谷有了可移动的顶点。移动这些顶点，覆盖范围才会跟着改变。'
  },
  {
    title: '1024 × 1024 的图缩到 100 × 100，要算多少次？',
    lab: '缩小实验 · 放大输出以便观察',
    hint: '把输出边长从 100 慢慢调到 105，比较最近邻与 Mipmap。画布把结果铺开显示，实际输出尺寸看下方读数。',
    ask: '把显示边长从 100 改到 200，覆盖的像素总数变成几倍？',
    options: ['2 倍', '10.24 倍', '4 倍'],
    answer: 2,
    why: '横向和纵向都变成两倍，面积就是四倍。原图纹素数和几何顶点数没有变化。'
  }
];

let current = 0;
let corners;
let probe;
let wire;
let bare;
let mapping;
let overlay;
let wave;
let pattern;
let filter;
let pointer = null;
let moving = -1;
let pending = false;
const uvCorners = [[0, 0], [1, 0], [0, 1], [1, 1]];
const triangles = [[0, 1, 2], [2, 1, 3]];

/** 用同一个 Canvas 像素坐标系绘图，界面缩放时仍能准确拾取。 */
function readPointer(event) {
  const bounds = canvas.getBoundingClientRect();
  return [
    clamp((event.clientX - bounds.left) * size / bounds.width, 0, size - 1),
    clamp((event.clientY - bounds.top) * size / bounds.height, 0, size - 1)
  ];
}

function clamp(x, low, high) {
  return Math.min(high, Math.max(low, x));
}

function stats(lines) {
  byId('stats').textContent = lines.join('\n');
}

function line(a, b, color, width = 1.6) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

function label(str, x, y, fg = '#eef1ff', align = 'center') {
  ctx.font = 'bold 16px Consolas, monospace';
  ctx.fillStyle = fg;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function mark(x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#060914cc';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'white';
  ctx.stroke();
  ctx.fillStyle = 'white';
  ctx.fillRect(x - 1, y - 1, 2, 2);
}

/** 这里以左下角为 UV 原点，图像数组的第 0 行在顶部。 */
function texel(u, v) {
  const col = clamp(Math.floor(u * sourceSize), 0, sourceSize - 1);
  const row = clamp(Math.floor((1 - v) * sourceSize), 0, sourceSize - 1);
  return 4 * (row * sourceSize + col);
}

function copyColor(dst, pos, source, offset) {
  dst[pos] = source[offset];
  dst[pos + 1] = source[offset + 1];
  dst[pos + 2] = source[offset + 2];
  dst[pos + 3] = 255;
}

/** 在三角形的局部基底中解出点 P 的两个系数，第三个由权重和补足。 */
function drawGeometry() {
  const dst = frame.data;
  const src = islands[0].data;
  dst.fill(0);
  const px = Math.floor(probe[0]);
  const py = Math.floor(probe[1]);
  let result = ['探针在图形外 · 这里没有小岛的片元', '点击图形内部，查看 UV 与三角形编号。'];
  for (let t = 0; t < 2; t++) {
    const [a, b, c] = triangles[t];
    const [ax, ay] = corners[a];
    const [bx, by] = corners[b];
    const [cx, cy] = corners[c];
    const det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const startX = Math.floor(Math.min(ax, bx, cx));
    const startY = Math.floor(Math.min(ay, by, cy));
    const endX = Math.ceil(Math.max(ax, bx, cx));
    const endY = Math.ceil(Math.max(ay, by, cy));
    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        const dx = x + 0.5 - ax;
        const dy = y + 0.5 - ay;
        const beta = (dx * (cy - ay) - dy * (cx - ax)) / det;
        const gamma = ((bx - ax) * dy - (by - ay) * dx) / det;
        const alpha = 1 - beta - gamma;
        if (Math.min(alpha, beta, gamma) < -1e-8) continue;
        const out = (y * size + x) * 4;
        if (dst[out + 3]) continue;
        const u = alpha * uvCorners[a][0] + beta * uvCorners[b][0] + gamma * uvCorners[c][0];
        const v = alpha * uvCorners[a][1] + beta * uvCorners[b][1] + gamma * uvCorners[c][1];
        if (bare) {
          dst[out] = t === 0 ? 62 : 58;
          dst[out + 1] = t === 0 ? 128 : 45;
          dst[out + 2] = t === 0 ? 123 : 103;
          dst[out + 3] = 255;
        } else {
          copyColor(dst, out, src, texel(u, v));
        }
        if (x === px && y === py) {
          result = [
            '三角形 ' + 'AB'[t] + ' (' + triangles[t].join(' → ') + ')　UV (' + u.toFixed(2) + ', ' + v.toFixed(2) + ')',
            '重心坐标 α β γ　' + [alpha, beta, gamma].map(n => n.toFixed(3)).join('  '),
            '探针位置 (' + px + ', ' + py + ')　画布原点在左上'
          ];
        }
      }
    }
  }
  ctx.putImageData(frame, 0, 0);
  if (wire) {
    for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0], [2, 1]]) {
      line(corners[a], corners[b], '#13152599', 4);
      line(corners[a], corners[b], '#c2ffed', 1.6);
    }
    triangles.forEach(([a, b, c], i) => {
      const x = (corners[a][0] + corners[b][0] + corners[c][0]) / 3;
      const y = (corners[a][1] + corners[b][1] + corners[c][1]) / 3;
      ctx.fillStyle = '#111423d9';
      ctx.fillRect(x - 14, y - 14, 28, 28);
      label('AB'[i], x, y);
    });
  }
  corners.forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, 2 * Math.PI);
    ctx.fillStyle = i === moving ? '#8be9c8' : '#d2bfff';
    ctx.fill();
    ctx.strokeStyle = '#121020';
    ctx.lineWidth = 2;
    ctx.stroke();
    label(String(i), x, y, '#14101e');
  });
  mark(px, py);
  stats(result);
}

/** 同一个屏幕探针依次查询不同的源坐标。 */
function drawUV() {
  const dst = frame.data;
  const src = islands[0].data;
  const min = 36;
  const side = size - 2 * min;
  const px = clamp(Math.floor(probe[0]), min, min + side - 1);
  const py = clamp(Math.floor(probe[1]), min, min + side - 1);
  dst.fill(0);
  for (let y = min; y < min + side; y++) {
    for (let x = min; x < min + side; x++) {
      const s = (x - min + 0.5) / side;
      const t = 1 - (y - min + 0.5) / side;
      let u = s;
      let v = t;
      if (mapping === 'mirror') u = 1 - s;
      if (mapping === 'zoom') {
        u = s * 0.5;
        v = t * 0.5;
      }
      if (mapping === 'center') {
        u = 0.5;
        v = 0.5;
      }
      const out = 4 * (y * size + x);
      const offset = texel(u, v);
      if (mapping === 'ramp') {
        dst[out] = u * 255;
        dst[out + 1] = v * 255;
        dst[out + 2] = 0;
        dst[out + 3] = 255;
      } else {
        copyColor(dst, out, src, offset);
      }
      if (x === px && y === py) {
        const col = offset / 4 % sourceSize;
        const row = Math.floor(offset / 4 / sourceSize);
        let sourceInfo = '源图第 ' + col + ' 列，第 ' + row + ' 行（从 0 开始）';
        if (mapping === 'ramp') sourceInfo = '直接输出 (u, v, 0)，跳过纹理查询';
        stats([
          '插值 UV (' + s.toFixed(2) + ', ' + t.toFixed(2) + ') → (' + u.toFixed(2) + ', ' + v.toFixed(2) + ')',
          sourceInfo,
          '输出 RGB (' + dst.slice(out, out + 3).join(', ') + ')　R 的二进制 ' + dst[out].toString(2).padStart(8, '0')
        ]);
      }
    }
  }
  ctx.putImageData(frame, 0, 0);
  label('(0,1)', min, 18);
  label('(1,1)', size - min, 18);
  label('(0,0)', min, size - 18);
  label('(1,0)', size - min, size - 18);
  label('U →', size / 2, size - 18, '#f894a7');
  label('V ↑', 18, size / 2, '#88e0bd');
  line([min, py], [size - min, py], '#ffffff88', 1);
  line([px, min], [px, size - min], '#ffffff88', 1);
  mark(px, py);
}

/** 逐个像素中心判断覆盖，用不透明背景和直通 Alpha 做颜色混合。 */
function drawFragments() {
  const bg = [64, 106, 176];
  const fg = [255, 152, 61];
  const alpha = Number(byId('alpha').value) / 100;
  const blended = bg.map((n, i) => Math.round(alpha * fg[i] + (1 - alpha) * n));
  const unit = 28;
  const pad = 16;
  const col = clamp(Math.floor((probe[0] - pad) / unit), 0, 15);
  const row = clamp(Math.floor((probe[1] - pad) / unit), 0, 15);
  let count = 0;
  let selected;
  let covered;
  for (let j = 0; j < 16; j++) {
    for (let i = 0; i < 16; i++) {
      const top = overlay && i >= 4 && i < 12 && j >= 4 && j < 12;
      const color = top ? blended : bg;
      count += top ? 2 : 1;
      const x = pad + unit * i;
      const y = pad + unit * j;
      ctx.fillStyle = 'rgb(' + color.join(',') + ')';
      ctx.fillRect(x, y, unit - 1, unit - 1);
      ctx.fillStyle = '#ffffff5c';
      ctx.fillRect(x + 12, y + 12, 3, 3);
      if (i === col && j === row) {
        selected = color;
        covered = top;
      }
    }
  }
  const x = pad + col * unit;
  const y = pad + row * unit;
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, unit - 1, unit - 1);
  ctx.fillStyle = '#10121ac9';
  ctx.fillRect(x + 2, y + 2, unit - 5, unit - 5);
  label(covered ? '2' : '1', x + 13, y + 14);
  stats([
    '256 个像素　' + count + ' 个片元　选中格子 ' + (covered ? '2' : '1') + ' 个片元',
    '背景 (' + bg.join(',') + ')' + (covered ? ' + 前景 (' + fg.join(',') + ')' : ''),
    '格子 (' + col + ', ' + row + ')　输出 RGB (' + selected.join(', ') + ')'
  ]);
}

/** 顶点位移只在分段端点求值，片元偏移在每个输出位置求值。 */
function drawWave() {
  const segments = Number(byId('segments').value);
  const src = islands[0].data;
  const dst = frame.data;
  const width = 404;
  const height = 280;
  const offset = u => -64 * Math.sin(2 * Math.PI * u);
  const top = u => wave === 'vertex' ? 100 + offset(u) : 100;
  dst.fill(0);
  for (let i = 0; i < width; i++) {
    const u = (i + 0.5) / width;
    const segment = Math.floor(u * segments);
    const fraction = u * segments - segment;
    const start = top(segment / segments);
    const end = top((segment + 1) / segments);
    const y0 = start + (end - start) * fraction;
    for (let j = 0; j < height; j++) {
      const y = Math.round(y0) + j;
      let v = 1 - (y + 0.5 - y0) / height;
      if (wave === 'fragment') v += offset(u) / height;
      copyColor(dst, 4 * (y * size + 38 + i), src, texel(u, v));
    }
  }
  ctx.putImageData(frame, 0, 0);
  if (wire) {
    for (let i = 0; i <= segments; i++) {
      const x = 38 + width * i / segments;
      const y = top(i / segments);
      line([x, y], [x, y + height], '#b2ffe8aa', 1);
      if (i < segments) {
        const x2 = 38 + width * (i + 1) / segments;
        const y2 = top((i + 1) / segments);
        line([x, y], [x2, y2 + height], '#fff7', 1);
        line([x, y], [x2, y2], '#befbe2', 2);
        line([x, y + height], [x2, y2 + height], '#befbe2', 2);
      }
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 3, y - 3, 6, 6);
      ctx.fillRect(x - 3, y + height - 3, 6, 6);
    }
  }
  stats([
    (segments + 1) * 2 + ' 个顶点　' + segments * 2 + ' 个三角形',
    wave === 'vertex' ? '顶点阶段移动轮廓，段内沿直线插值。' : '片元阶段逐点偏移 UV，矩形轮廓固定。',
    wave === 'vertex' ? '试试 1 段、2 段和 12 段的区别。' : '超出 [0, 1] 的 UV 使用最近的边缘颜色。'
  ]);
}

/** 用细棋盘作为易于观察混叠的高频信号。 */
function checkerboard() {
  const image = ctx.createImageData(sourceSize, sourceSize);
  for (let y = 0; y < sourceSize; y++) {
    for (let x = 0; x < sourceSize; x++) {
      const k = 4 * (y * sourceSize + x);
      const bright = ((x >> 2) + (y >> 2)) % 2;
      image.data[k] = bright ? 202 : 36;
      image.data[k + 1] = bright ? 249 : 31;
      image.data[k + 2] = bright ? 243 : 71;
      image.data[k + 3] = 255;
    }
  }
  return image;
}

/** 每层使用前一层四个纹素的均值，按实验所需生成并复用。 */
function buildLevels(levels, last) {
  while (levels.length <= last) {
    const prev = levels[levels.length - 1];
    const w = prev.width / 2;
    const next = ctx.createImageData(w, w);
    const row = prev.width * 4;
    const src = prev.data;
    for (let y = 0; y < w; y++) {
      for (let x = 0; x < w; x++) {
        for (let c = 0; c < 4; c++) {
          const k = 2 * y * row + x * 8 + c;
          next.data[4 * (y * w + x) + c] = (src[k] + src[k + 4] + src[k + row] + src[k + row + 4]) * 0.25;
        }
      }
    }
    levels.push(next);
  }
}

/** 在单个 Mip 层内做双线性插值，这里的归一化坐标从左上角开始。 */
function sampleLevel(image, u, t, channel) {
  const w = image.width;
  const x = clamp(u * w - 0.5, 0, w - 1);
  const y = clamp(t * w - 0.5, 0, w - 1);
  const i = Math.floor(x);
  const j = Math.floor(y);
  const a = 4 * (w * j + i) + channel;
  const b = 4 * (w * j + Math.min(w - 1, i + 1)) + channel;
  const row = j < w - 1 ? w * 4 : 0;
  const p = image.data;
  const first = p[a] + (p[b] - p[a]) * (x - i);
  const second = p[a + row] + (p[b + row] - p[a + row]) * (x - i);
  return first + (second - first) * (y - j);
}

const output = document.createElement('canvas');
const outputContext = output.getContext('2d');

function drawSampling() {
  const side = Number(byId('resolution').value);
  const ratio = sourceSize / side;
  const lod = Math.log2(ratio);
  const low = Math.floor(lod);
  const high = Math.ceil(lod);
  if (!checks.length) checks.push(checkerboard());
  const levels = pattern === 'checks' ? checks : islands;
  if (filter === 'mipmap') buildLevels(levels, high);
  output.width = side;
  output.height = side;
  const pixels = outputContext.createImageData(side, side);
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const u = (i + 0.5) / side;
      const t = (j + 0.5) / side;
      const k = 4 * (j * side + i);
      if (filter === 'point') {
        copyColor(pixels.data, k, levels[0].data, texel(u, 1 - t));
      } else {
        for (let c = 0; c < 3; c++) {
          const a = sampleLevel(levels[low], u, t, c);
          const b = sampleLevel(levels[high], u, t, c);
          pixels.data[k + c] = a + (b - a) * (lod - low);
        }
        pixels.data[k + 3] = 255;
      }
    }
  }
  outputContext.putImageData(pixels, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(output, 32, 32, 416, 416);
  label(side + ' × ' + side, 240, 16);
  label(filter === 'point' ? 'NEAREST' : 'MIPMAP · LOD ' + lod.toFixed(2), 240, 465, '#88e0bd');
  stats([
    side + ' × ' + side + ' → ' + (side * side).toLocaleString('en-US') + ' 个输出像素',
    '每像素约覆盖 ' + ratio.toFixed(2) + ' × ' + ratio.toFixed(2) + ' 个纹素的范围',
    '面积约 ' + (ratio * ratio).toFixed(2) + '　估计 LOD ' + lod.toFixed(2)
  ]);
}

function render() {
  pending = false;
  if (!islands.length) return;
  ctx.clearRect(0, 0, size, size);
  const draw = [drawGeometry, drawUV, drawFragments, drawWave, drawSampling];
  draw[current]();
}

function redraw() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(render);
}

function refreshControls() {
  const active = {uv: mapping, pattern, filter, wave};
  for (const key of Object.keys(active)) {
    for (const button of document.querySelectorAll('[data-' + key + ']')) {
      button.setAttribute('aria-pressed', String(button.dataset[key] === active[key]));
    }
  }
  for (const button of document.querySelectorAll('[data-wire]')) {
    button.setAttribute('aria-pressed', String(wire));
  }
  byId('hideImage').setAttribute('aria-pressed', String(bare));
  byId('over').setAttribute('aria-pressed', String(overlay));
  byId('alpha').disabled = !overlay;
  for (const input of document.querySelectorAll('.tools input')) {
    const fraction = (input.value - input.min) / (input.max - input.min);
    input.style.setProperty('--fill', (fraction * 100) + '%');
    let unit = '';
    if (input.id === 'alpha') unit = '%';
    input.nextElementSibling.textContent = input.value + unit;
  }
  redraw();
}

function reset() {
  corners = [[44, 436], [436, 436], [44, 44], [436, 44]];
  probe = [215, 191];
  moving = -1;
  pointer = null;
  wire = true;
  bare = false;
  mapping = 'image';
  overlay = true;
  wave = 'vertex';
  pattern = 'checks';
  filter = 'point';
  for (const input of document.querySelectorAll('.tools input')) input.value = input.defaultValue;
  refreshControls();
}

function updatePointer(event) {
  const [x, y] = readPointer(event);
  if (moving >= 0) {
    // 限制各角可移动的范围，保持两片三角形方向一致且面积非零。
    const left = moving % 2 === 0;
    const top = moving >= 2;
    corners[moving] = [clamp(x, left ? 20 : 315, left ? 165 : 460), clamp(y, top ? 20 : 315, top ? 165 : 460)];
  } else {
    probe = [x, y];
  }
  redraw();
}

canvas.addEventListener('pointerdown', event => {
  if (current > 2 || pointer !== null) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  if (current === 0) {
    const [x, y] = readPointer(event);
    moving = corners.findIndex(p => Math.hypot(p[0] - x, p[1] - y) <= 30);
  }
  updatePointer(event);
});
canvas.addEventListener('pointermove', event => {
  if (pointer === event.pointerId) updatePointer(event);
});
canvas.addEventListener('lostpointercapture', event => {
  if (pointer !== event.pointerId) return;
  pointer = null;
  moving = -1;
  redraw();
});
canvas.addEventListener('keydown', event => {
  const keys = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
  const delta = keys[event.key];
  if (!delta || current > 2) return;
  event.preventDefault();
  const jump = current === 2 ? 28 : 5;
  const edge = [0, 36, 16][current];
  probe = probe.map((value, i) => clamp(value + delta[i] * jump, edge, size - 1 - edge));
  redraw();
});

for (const input of document.querySelectorAll('.tools input')) input.addEventListener('input', refreshControls);
for (const button of document.querySelectorAll('.tools button')) {
  button.addEventListener('click', () => {
    const data = button.dataset;
    if (data.wire !== undefined) wire = !wire;
    if (data.uv) mapping = data.uv;
    if (data.wave) wave = data.wave;
    if (data.pattern) pattern = data.pattern;
    if (data.filter) filter = data.filter;
    if (button.id === 'hideImage') bare = !bare;
    if (button.id === 'over') overlay = !overlay;
    if (button.id === 'preset') corners[3] = [318, 155];
    refreshControls();
  });
}
byId('reset').addEventListener('click', reset);

function showLesson() {
  current = Math.max(0, steps.findIndex(step => step.hash === location.hash));
  const item = questions[current];
  const page = steps[current].hash.slice(1);
  for (const step of steps) step.removeAttribute('aria-current');
  steps[current].setAttribute('aria-current', 'step');
  for (const section of document.querySelectorAll('[data-page]')) section.hidden = section.dataset.page !== page;
  canvas.dataset.mode = page;
  canvas.tabIndex = current > 2 ? -1 : 0;
  document.title = '00 · ' + item.title + ' — Shader Lab';
  byId('title').textContent = item.title;
  byId('hint').textContent = item.hint;
  byId('labTitle').textContent = item.lab;
  byId('question').textContent = item.ask;
  const choices = byId('choices');
  choices.replaceChildren();
  byId('feedback').textContent = '';
  item.options.forEach((option, i) => {
    const button = document.createElement('button');
    button.textContent = option;
    button.addEventListener('click', () => {
      for (const other of choices.children) other.className = '';
      const correct = i === item.answer;
      button.className = correct ? 'right' : 'wrong';
      byId('feedback').textContent = (correct ? '答对了！' : '再想一想。') + item.why;
    });
    choices.append(button);
  });
  const prev = byId('previous');
  prev.hidden = current === 0;
  if (current > 0) {
    prev.href = steps[current - 1].hash;
    prev.textContent = '← 上一节';
  }
  const next = byId('next');
  if (current < steps.length - 1) {
    next.href = steps[current + 1].hash;
    next.textContent = steps[current + 1].lastChild.textContent + ' →';
  } else {
    next.href = './#1';
    next.textContent = '写第一个 Shader →';
  }
  reset();
}

window.addEventListener('hashchange', () => {
  showLesson();
  byId('title').focus({preventScroll: true});
  window.scrollTo(0, 0);
});
showLesson();
const image = new Image();
image.onload = () => {
  const source = document.createElement('canvas');
  source.width = sourceSize;
  source.height = sourceSize;
  const context = source.getContext('2d');
  context.drawImage(image, 0, 0, sourceSize, sourceSize);
  islands.push(context.getImageData(0, 0, sourceSize, sourceSize));
  byId('loading').hidden = true;
  redraw();
};
image.onerror = () => {
  byId('loading').textContent = '小岛贴图加载失败，请刷新页面重试。';
};
image.src = 'island.svg';
