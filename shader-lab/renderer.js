'use strict';

/** 只绘制一个铺满视口的矩形，所有课程都共用同一张纹理。 */
function createPreview(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const source = document.createElement('canvas');
  const ctx = source.getContext('2d', { willReadFrequently: true });
  const vertex = compile(gl.VERTEX_SHADER,
    'attribute vec2 position; varying vec2 v_uv; void main() { v_uv=0.5+0.5*position; gl_Position=vec4(position,0.,1.); }');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let program = null;
  let locations = {};
  let ready = false;

  /** 注释保持行数，错误行号与编辑器一一对应。 */
  function compile(kind, text, skip = 0) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader) || '无法编译，请检查代码。';
      gl.deleteShader(shader);
      throw new Error(info.replace(/ERROR:\s*0:(\d+):/g, (match, n) => '第 ' + Math.max(1, Number(n) - skip) + ' 行 · '));
    }
    return shader;
  }

  /** 编译及链接都成功后才替换上一帧使用的程序。 */
  function build(code, controls) {
    const header = [
      '#ifdef GL_FRAGMENT_PRECISION_HIGH',
      'precision highp float;',
      '#else',
      'precision mediump float;',
      '#endif',
      'varying vec2 v_uv;',
      'uniform sampler2D u_image;',
      'uniform float u_time;',
      'uniform vec2 u_texel;'
    ];
    for (const field of controls) header.push('uniform float ' + field.uniform + ';');
    const clean = code.replace(/\/\/[^\r\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, part => part.replace(/[^\n]/g, ' '));
    const fragment = compile(gl.FRAGMENT_SHADER, header.join('\n') + '\n' + clean + '\nvoid main(){gl_FragColor = shade(v_uv);}', header.length);
    const next = gl.createProgram();
    gl.attachShader(next, vertex);
    gl.attachShader(next, fragment);
    gl.bindAttribLocation(next, 0, 'position');
    gl.linkProgram(next);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(next, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(next);
      gl.deleteProgram(next);
      throw new Error(info);
    }
    if (program) gl.deleteProgram(program);
    program = next;
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'u_image'), 0);
    locations = {};
    for (const field of controls) locations[field.uniform] = gl.getUniformLocation(program, field.uniform);
    locations.u_time = gl.getUniformLocation(program, 'u_time');
    locations.u_texel = gl.getUniformLocation(program, 'u_texel');
    return locations.u_time !== null;
  }

  /** 本地图片等比缩小，方形视口从中心裁出正方形。 */
  function upload(img) {
    const size = Math.min(img.naturalWidth, img.naturalHeight);
    if (!size) throw new Error('无法读取图片尺寸。');
    const n = Math.min(1024, size);
    source.width = n;
    source.height = n;
    const x = (img.naturalWidth - size) / 2;
    const y = (img.naturalHeight - size) / 2;
    ctx.drawImage(img, x, y, size, size, 0, 0, n, n);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    ready = true;
  }

  function draw(values, time) {
    if (!program || !ready) return;
    gl.uniform1f(locations.u_time, time);
    gl.uniform2f(locations.u_texel, 1 / source.width, 1 / source.height);
    for (const key of Object.keys(values)) gl.uniform1f(locations[key], values[key]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** 鼠标移动时读取单个像素，避免在动画的每一帧同步读取 GPU。 */
  function read(u, v, original) {
    if (!ready) return null;
    const size = original ? source.width : canvas.width;
    const x = Math.min(size - 1, Math.floor(u * size));
    const y = Math.min(size - 1, Math.floor(v * size));
    if (original) return ctx.getImageData(x, size - 1 - y, 1, 1).data;
    const rgba = new Uint8Array(4);
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    return rgba;
  }
  /** 从原图读取纹素中心的灰度值，边缘坐标夹取到最近一行或一列。 */
  function neighborhood(u, v, step) {
    const size = source.width;
    const x = Math.min(size - 1, Math.floor(u * size));
    const y = Math.min(size - 1, Math.floor(v * size));
    const samples = [];
    for (let j = step; j >= -step; j -= step) {
      for (let i = -step; i <= step; i += step) {
        const col = Math.max(0, Math.min(size - 1, x + i));
        const row = Math.max(0, Math.min(size - 1, y + j));
        const pixel = ctx.getImageData(col, size - row - 1, 1, 1).data;
        samples.push((0.299 * pixel[0] + 0.587 * pixel[1] + 0.114 * pixel[2]) / 255);
      }
    }
    return samples;
  }
  return { build, upload, draw, read, neighborhood };
}
