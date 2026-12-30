'use strict';

/** 第 17 课使用同一张地砖，分别以基础层和完整缩略图链采样。 */
function makeFloor(gl, mip) {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (n * y + x) * 4;
      const u = x % 32;
      const v = y % 32;
      const diamond = Math.abs(u - 15.5) + Math.abs(v - 15.5);
      let color = [32, 44, 77];
      if ((Math.floor(x / 16) + Math.floor(y / 16)) % 2 === 0) color = [149, 196, 206];
      if (u < 2 || v < 2) color = [20, 25, 46];
      if (diamond < 5 || diamond === 12) color = [244, 181, 107];
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = 255;
    }
  }
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  const filter = mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}

/** 一张离屏纹理在两次绘制之间传递横向滤波结果或每个分块的灯光掩码。 */
function createPassTarget(gl) {
  const fbo = gl.createFramebuffer();
  const texture = gl.createTexture();
  let width = 0;
  function begin(size, filter) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (width !== size) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      width = size;
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      throw new Error('本机未能创建离屏缓冲。');
    }
    gl.viewport(0, 0, size, size);
  }
  function read() {
    const rgba = new Uint8Array(width * width * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.readPixels(0, 0, width, width, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return rgba;
  }
  return { begin, texture, read };
}

/** 任意上传图都不影响判题，测试固定使用带渐变、棋盘、斜边和脉冲的样本。 */
function makeFixture(gl) {
  const n = 128;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (n * y + x) * 4;
      data[i] = x * 2;
      data[i + 1] = y * 2;
      data[i + 2] = x > y ? 32 : 218;
      if (x > 40 && y < 86 && (Math.floor(x / 7) + Math.floor(y / 5)) % 2 === 0) {
        data[i] = 222;
        data[i + 1] = 178;
        data[i + 2] = 104;
      }
      if (x % 17 === 1 && y % 19 === 1) data.fill(255, i, i + 3);
      data[i + 3] = 255;
    }
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  return texture;
}
