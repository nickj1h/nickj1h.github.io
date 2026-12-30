'use strict';

/** 将坐标、单位法线、颜色、材质编号交错写入，平面保留硬边，球面共享法线方向。 */
function workshopGeometry(scene) {
  const data = [];
  const tau = 2 * Math.PI;

  function vertex(p, n, color, material) {
    const r = (color >> 16) / 255;
    const g = ((color >> 8) & 255) / 255;
    const b = (color & 255) / 255;
    data.push(p[0], p[1], p[2], n[0], n[1], n[2], r, g, b, material);
  }

  function face(p, q, r, color, material = 0) {
    const a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const b = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const nx = a[1] * b[2] - a[2] * b[1];
    const ny = a[2] * b[0] - a[0] * b[2];
    const nz = a[0] * b[1] - a[1] * b[0];
    const length = Math.hypot(nx, ny, nz);
    if (length < 1e-8) return;
    const n = [nx / length, ny / length, nz / length];
    vertex(p, n, color, material);
    vertex(q, n, color, material);
    vertex(r, n, color, material);
  }

  /** 从俯视的 +z 轴起，逆时针连接一对截面。 */
  function ring(x, y, z, radius, count, phase = 0) {
    const points = [];
    for (let i = 0; i < count; i++) {
      const a = tau * i / count + phase;
      points.push([x + radius * Math.sin(a), y, z + radius * Math.cos(a)]);
    }
    return points;
  }

  function join(lower, upper, color, material = 0) {
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length;
      face(lower[i], lower[j], upper[i], color, material);
      face(upper[i], lower[j], upper[j], color, material);
    }
  }

  /** 用圆台、圆柱或圆锥搭积木。针尖等退化三角形在 face 内跳过。 */
  function stack(x, y, z, r0, r1, height, sides, color, material = 0) {
    const bottom = ring(x, y, z, r0, sides);
    const top = ring(x, y + height, z, r1, sides);
    join(bottom, top, color, material);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      if (r1 > 0) face([x, y + height, z], top[i], top[j], color, material);
      if (r0 > 0) face([x, y, z], bottom[j], bottom[i], color, material);
    }
  }

  function pine(x, z, h) {
    stack(x, -0.249, z, h * 0.24, h * 0.24, 0.002, 9, 0x4d8265);
    stack(x, -0.26, z, 0.044, 0.032, h * 0.48, 6, 0x683747);
    stack(x, -0.26 + h * 0.13, z, h * 0.31, 0, h * 0.46, 7, 0x134b57);
    stack(x, -0.26 + h * 0.32, z, h * 0.26, 0, h * 0.45, 7, 0x16716f);
    stack(x, -0.26 + h * 0.53, z, h * 0.20, 0, h * 0.47, 7, 0x3f9f86);
  }

  function island() {
    const cliff = ring(0, -0.38, 0, 1.3, 17);
    const base = ring(0, -0.98, 0, 0.92, 17, 0.17);
    const peak = ring(0.09, -1.46, 0.14, 0.12, 17);
    for (let i = 0; i < cliff.length; i++) {
      cliff[i][1] -= 0.065 * (1 + Math.cos(i * 4));
      base[i][1] += 0.14 * Math.sin(i * 13);
      base[i][0] += 0.16 * Math.cos(i * 8);
    }
    join(peak, base, 0x514264);
    join(base, cliff, 0x785575);
    join(cliff, ring(0, -0.25, 0, 1.25, 17), 0x71ae7b);
    stack(0, -0.29, 0, 1.24, 1.25, 0.04, 17, 0x8ac586);
    pine(-0.94, -0.18, 1.01);
    pine(-0.67, 0.47, 0.64);
    pine(-0.75, -0.69, 0.65);
    pine(0.75, -0.52, 0.92);
    pine(0.93, 0.20, 0.69);
    pine(0.54, 0.70, 0.39);
    pine(0.01, -0.93, 0.59);
    for (let i = 0; i < 6; i++) {
      stack(0.07 * Math.sin(i * 0.92), -0.25, 0.45 + 0.14 * i, 0.082, 0.077, 0.018, 7, 0xf4c588);
    }
    for (let i = 0; i < 27; i++) {
      const radius = 0.64 + 0.52 * Math.sin(i * 7) ** 2;
      const x = Math.sin(2.4 * i) * radius;
      const z = Math.cos(2.4 * i) * radius;
      const color = i % 3 === 0 ? 0xff9363 : 0xffefa8;
      stack(x, -0.25, z, 0.028, 0.016, 0.048, 5, color);
    }

    // 灯塔的腰线、发光室、栏杆和铜色塔尖。
    const blue = 0x2a3860;
    const red = 0xea5546;
    const white = 0xffeaca;
    const gold = 0xffb348;
    stack(0, -0.249, 0, 0.52, 0.52, 0.002, 12, 0x56785b);
    stack(0, -0.25, 0, 0.45, 0.43, 0.11, 12, blue);
    stack(0, -0.14, 0, 0.37, 0.33, 0.25, 12, white);
    stack(0, 0.11, 0, 0.33, 0.29, 0.23, 12, red);
    stack(0, 0.34, 0, 0.29, 0.25, 0.23, 12, white);
    stack(0, 0.57, 0, 0.25, 0.21, 0.23, 12, red);
    stack(0, 0.80, 0, 0.22, 0.39, 0.12, 12, blue);
    stack(0, 0.92, 0, 0.39, 0.39, 0.04, 12, gold);
    stack(0, 0.96, 0, 0.23, 0.23, 0.30, 8, 0xffd968, 1);
    stack(0, 1.26, 0, 0.31, 0.31, 0.052, 12, blue);
    stack(0, 1.312, 0, 0.34, 0.055, 0.22, 12, red);
    stack(0, 1.532, 0, 0.044, 0.011, 0.16, 8, gold);
    for (const post of ring(0, 0.96, 0, 0.227, 8)) {
      stack(post[0], post[1], post[2], 0.017, 0.017, 0.30, 5, blue);
    }
    for (const post of ring(0, 0.96, 0, 0.364, 12)) {
      stack(post[0], post[1], post[2], 0.011, 0.011, 0.13, 5, blue);
    }
    join(ring(0, 1.07, 0, 0.37, 12), ring(0, 1.094, 0, 0.37, 12), blue);
    for (const post of ring(0, 0.38, 0, 0.25, 6)) {
      stack(post[0], post[1], post[2], 0.055, 0.05, 0.14, 6, blue);
    }
    stack(0, -0.14, 0.325, 0.087, 0.077, 0.21, 7, blue);
    stack(0, 0.07, 0.325, 0.087, 0.071, 0.035, 7, gold);

    // 小块伴生浮岩沿岛的周围分布，提供近远不同的参照物。
    for (const location of [[-1.42, -0.71, 0.59], [1.52, -0.42, -0.28], [0.88, -0.94, 1.18], [-0.26, -1.26, -1.30]]) {
      const [x, y, z] = location;
      stack(x, y - 0.24, z, 0, 0.13, 0.24, 5, 0x775580);
      stack(x, y, z, 0.13, 0.11, 0.04, 5, 0x8bc887);
    }
  }

  /** 两盏等宽的灯沿相机前后方向分别偏移 1.5，水平方向没有透视缩短。 */
  function lantern(x, depthOffset) {
    const len = Math.hypot(1, 0.32);
    const y = (1.00 + 0.32 * depthOffset) / len;
    const z = (depthOffset - 0.32 * 1.00) / len;
    stack(x, y - 0.14, z, 0.105, 0.17, 0.14, 8, 0xfa6139);
    stack(x, y, z, 0.17, 0.105, 0.14, 8, 0xff8a34);
    stack(x, y - 0.026, z, 0.172, 0.172, 0.052, 8, 0xffda69, 1);
    stack(x, y + 0.14, z, 0.105, 0.08, 0.043, 8, 0x442344);
    stack(x, y - 0.18, z, 0.08, 0.105, 0.04, 8, 0x442344);
    stack(x, y - 0.27, z, 0.028, 0.013, 0.09, 6, 0xfbc44e);
  }

  function sphere() {
    const rows = 56;
    const columns = 84;
    function point(i, j) {
      const latitude = (j / rows - 0.5) * Math.PI;
      const a = tau * i / columns;
      const r = Math.cos(latitude);
      const p = [r * Math.sin(a), Math.sin(latitude), r * Math.cos(a)];
      vertex(p, p, 0x269da6, 2);
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        point(i, j);
        point(i + 1, j);
        point(i, j + 1);
        point(i, j + 1);
        point(i + 1, j);
        point(i + 1, j + 1);
      }
    }
    stack(0, -1.34, 0, 0.92, 0.92, 0.14, 56, 0x292841);
    stack(0, -1.20, 0, 0.92, 0.88, 0.043, 56, 0xe88a3c);
    stack(0, -1.157, 0, 0.88, 0.68, 0.10, 56, 0x5d5272);
    stack(0, -1.057, 0, 0.65, 0.58, 0.09, 56, 0x353551);
    stack(0, -0.967, 0, 0.58, 0.57, 0.03, 56, 0xfcb957);
  }

  if (scene === 'globe') {
    sphere();
  } else {
    island();
    if (scene === 'lanterns') {
      lantern(-1.12, 1.5);
      lantern(1.12, -1.5);
    }
  }
  return new Float32Array(data);
}

/** WebGL 1 管线。两套静态模型共用同一个上下文，顶点、深度和片元都由 GPU 执行。 */
function createMeshPreview(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, depth: true, antialias: true });
  if (!gl) return null;

  const layouts = new Map();
  const precision = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif'
  ].join('\n');
  let active;
  let activeSources;
  let locations;
  let model;

  function compile(kind, source, lines) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    const log = gl.getShaderInfoLog(shader) || '着色器编译失败';
    gl.deleteShader(shader);
    const message = log.replace(/ERROR:\s*0:(\d+):/g, (match, line) => '第 ' + Math.max(1, Number(line) - lines) + ' 行 · ');
    throw new Error(message);
  }

  function link(vertex, fragment, lines = 0) {
    const vs = compile(gl.VERTEX_SHADER, vertex, lines);
    let fs;
    try {
      fs = compile(gl.FRAGMENT_SHADER, fragment, lines);
      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.bindAttribLocation(program, 0, 'a_point');
      gl.bindAttribLocation(program, 1, 'a_normal');
      gl.bindAttribLocation(program, 2, 'a_color');
      gl.bindAttribLocation(program, 3, 'a_material');
      gl.linkProgram(program);
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
      const log = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(log || '着色器链接失败');
    } finally {
      gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
    }
  }

  function upload(data) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  }

  const skyVertices = upload(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const sky = link(
    `attribute vec2 a_point;
     varying mediump vec2 uv;
     void main() {
       uv = a_point * 0.5 + 0.5;
       gl_Position = vec4(a_point, 0.0, 1.0);
     }`,
    precision + `
     varying mediump vec2 uv;
     uniform float u_studio;
     void main() {
       vec3 pink = vec3(0.96, 0.53, 0.53);
       vec3 dusk = vec3(0.41, 0.31, 0.68);
       vec3 night = vec3(0.07, 0.08, 0.27);
       vec3 c = mix(dusk, night, smoothstep(0.36, 1.04, uv.y));
       c = mix(c, pink, 1.0 - smoothstep(0.1, 0.56, uv.y));
       vec2 grid = uv * 18.0;
       vec2 cell = floor(grid);
       float seed = fract(sin(dot(cell, vec2(11.17, 31.47))) * 89.0);
       vec2 p = fract(grid) - vec2(0.18 + seed * 0.64, 0.24 + fract(seed * 19.0) * 0.5);
       float star = 1.0 - smoothstep(0.002, 0.035, length(p));
       c += star * step(0.65, seed) * smoothstep(0.2, 0.64, uv.y) * 0.67;
       float m = distance(uv, vec2(0.85, 0.84));
       c += vec3(0.42, 0.22, 0.12) * exp(-11.0 * m);
       c = mix(vec3(1.0, 0.90, 0.72), c, smoothstep(0.073, 0.076, m));
       vec3 studio = mix(vec3(0.055, 0.055, 0.14), vec3(0.29, 0.20, 0.42),
                         exp(-3.4 * distance(uv, vec2(0.54, 0.36))));
       studio += vec3(0.24, 0.10, 0.18) * exp(-9.0 * abs(uv.y - 0.29));
       gl_FragColor = vec4(mix(c, studio, u_studio), 1.0);
     }`
  );
  const studioLocation = gl.getUniformLocation(sky, 'u_studio');

  /** 仅将本课需要实现的函数交给编辑器，其他阶段保持固定。 */
  function build(code, controls, lab) {
    let scene = 'island';
    const header = [precision, `
varying mediump vec3 v_normal;
varying mediump vec3 v_color;
varying mediump vec3 v_light;
varying mediump vec3 v_view;
varying mediump float v_material;`];
    for (const input of controls) header.push('uniform float ' + input.uniform + ';');
    const prefix = header.join('\n') + '\n';
    const source = code.replace(/\/\/[^\n\r]*/g, '').replace(/\/\*[\s\S]*?\*\//g, s => s.replace(/[^\n]/g, ' '));
    let vertex = prefix;
    let fragment = prefix;
    if (lab.stage === 'vertex') vertex += source + '\n';
    else fragment += source + '\n';

    let angle = 'u_yaw';
    let radius = '5.7';
    let field = '43.0';
    let eye = '0.0';
    let light = '-46.0';
    let motion = 'R * a_point';
    let normal = 'R * a_normal';
    let perspective = 'vec4(view.xy * focal, (-16.0 * view.z - 56.0) / 12.0, -view.z)';
    if (lab.id === 13) {
      motion = 'worldPoint(a_point, R, vec3(u_shift, 0.0, 0.0))';
    } else if (lab.id === 14) {
      scene = 'lanterns';
      angle = '0.0';
      radius = 'u_distance';
      field = 'u_fov';
      perspective = 'project(view, focal, 2.0, 14.0)';
    } else if (lab.id === 15) {
      scene = 'globe';
      radius = '4.55';
      motion = 'R * (a_point * scale)';
      normal = 'worldNormal(a_normal, R, scale)';
    } else if (lab.id === 16) {
      scene = 'globe';
      radius = '4.55';
      angle = '0.0';
      eye = 'u_eye';
      light = 'u_light';
    }
    const scale = lab.id === 15 ? 'vec3(u_width, u_height, 1.0)' : 'vec3(1.0)';
    vertex += `
attribute vec3 a_point;
attribute vec3 a_normal;
attribute vec3 a_color;
attribute float a_material;

void main() {
    float t = radians(${angle});
    float c = cos(t);
    float s = sin(t);
    mat3 R = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
    vec3 scale = ${scale};
    vec3 world = ${motion};

    float a = radians(${eye});
    vec3 right = vec3(cos(a), 0.0, -sin(a));
    vec3 back = normalize(vec3(sin(a), 0.32, cos(a)));
    vec3 up = cross(back, right);
    vec3 rel = world - ${radius} * back;
    vec3 view = vec3(dot(rel, right), dot(rel, up), dot(rel, back));
    float focal = 1.0 / tan(radians(${field}) * 0.5);
    gl_Position = ${perspective};

    float sun = radians(${light});
    v_light = normalize(vec3(sin(sun), 0.8, cos(sun)));
    v_view = -rel;
    v_color = a_color;
    v_normal = ${normal};
    v_material = a_material;
}`;
    const gloss = lab.id === 16 ? 'u_roughness' : '0.38';
    const density = lab.id === 16 ? 'distribution(N, L, V, rough)' : '0.6 * pow(max(dot(N, H), 0.0), 32.0)';
    fragment += `
float smith(float cosine, float alpha2) {
    return 2.0 * cosine / (cosine + sqrt(alpha2 + (1.0 - alpha2) * cosine * cosine));
}
void main() {
    vec3 N = normalize(v_normal);
    vec3 V = normalize(v_view);
    vec3 L = normalize(v_light);
    vec3 H = normalize(L + V);
    vec3 base = pow(v_color, vec3(2.2));
    float nl = max(0.0, dot(N, L));
    float nv = max(0.001, dot(N, V));
    vec3 c = base * (vec3(0.22, 0.26, 0.53) + 0.20 * N.y);
    c += base * vec3(1.74, 1.28, 0.92) * nl;
    c += base * vec3(0.90, 0.29, 0.22) * max(dot(N, vec3(0.9, 0.2, -0.5)), 0.0);
    if (v_material > 1.5) {
        float rough = ${gloss};
        float alpha2 = rough * rough * rough * rough;
        float D = ${density};
        float G = smith(nv, alpha2) * smith(nl, alpha2);
        float F = 0.06 + 0.94 * pow(1.0 - clamp(dot(V, H), 0.0, 1.0), 5.0);
        float specular = D * G * F / max(4.0 * nv * nl, 0.0001);
        c += vec3(7.8, 6.2, 4.6) * nl * specular;
        c += vec3(0.18, 0.5, 0.88) * pow(1.0 - clamp(nv, 0.0, 1.0), 3.0);
        c += vec3(0.69, 0.25, 0.16) * smoothstep(0.69, 1.0, dot(N, normalize(vec3(0.92, 0.1, -0.42))));
    } else if (v_material > 0.5) {
        c = vec3(6.0, 2.1, 0.32);
    }
    gl_FragColor = vec4(pow(1.0 - exp(-c), vec3(1.0 / 2.2)), 1.0);
}`;

    const next = link(vertex, fragment, prefix.split('\n').length - 1);
    if (!layouts.has(scene)) {
      const data = workshopGeometry(scene);
      layouts.set(scene, { buffer: upload(data), count: data.length / 10, globe: scene === 'globe' });
    }
    model = layouts.get(scene);
    if (active) gl.deleteProgram(active);
    active = next;
    activeSources = { vertex, fragment };
    locations = {};
    for (const input of controls) locations[input.uniform] = gl.getUniformLocation(active, input.uniform);
    return false;
  }

  function draw(values, time, size = canvas.width) {
    if (!active) return;
    gl.viewport(0, 0, size, size);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sky);
    gl.uniform1f(studioLocation, model.globe ? 1 : 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyVertices);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(active);
    gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, model.buffer);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, i === 3 ? 1 : 3, gl.FLOAT, false, 40, i * 12);
    }
    for (const key of Object.keys(locations)) gl.uniform1f(locations[key], values[key]);
    gl.drawArrays(gl.TRIANGLES, 0, model.count);
  }

  function read(u, v) {
    const x = Math.max(0, Math.min(canvas.width - 1, Math.floor(u * canvas.width)));
    const y = Math.max(0, Math.min(canvas.height - 1, Math.floor(v * canvas.height)));
    const color = new Uint8Array(4);
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, color);
    return color;
  }

  /** 验收与预览走同一条路径，读回尺寸由上层限制在画布范围内。 */
  function capture(values, size) {
    draw(values, 0, size);
    const pixels = new Uint8Array(4 * size * size);
    gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) {
      throw new Error('无法读回三维场景的测试画面。');
    }
    return pixels;
  }

  /** 编译失败时仍返回当前画面实际使用的完整程序。 */
  function sources() {
    return activeSources;
  }

  return { build, draw, read, capture, sources };
}
