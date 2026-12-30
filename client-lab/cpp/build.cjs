'use strict';

// 生成一个包含所有预设的 C++17 编译单元。浏览器只传编号和两个整数参数。
const fs = require('node:fs');
const path = require('node:path');
const { programs, includes, listing } = require('./programs.js');

function translationUnit() {
  const blocks = [includes, 'extern "C" void observe(int event, int a, int b, int c, int d);'];
  const entries = [];
  for (const [i, unit] of programs.entries()) {
    for (const [v] of unit.options.entries()) {
      const name = 'lab_' + unit.id + '_' + v;
      const source = listing(unit, v).built;
      const [x,y] = unit.inputs;
      blocks.push('namespace ' + name + ' {\n' + source + '\n}');
      entries.push(`        case ${i*3+v}:
            if (x < ${x[1]} || x > ${x[2]} || y < ${y[1]} || y > ${y[2]}) return;
            ${name}::demo(x,y);
            break;`);
    }
  }
  blocks.push('extern "C" void run(int which, int x, int y) {\n    switch (which) {\n' +
    entries.join('\n') + '\n    }\n}');
  return blocks.join('\n\n') + '\n';
}

function pack(filename) {
  const binary = fs.readFileSync(filename);
  const mod = new WebAssembly.Module(binary);
  const allowed = ['env.observe','wasi_snapshot_preview1.fd_close','wasi_snapshot_preview1.fd_write','wasi_snapshot_preview1.fd_seek'];
  for (const entry of WebAssembly.Module.imports(mod)) {
    if (!allowed.includes(entry.module + '.' + entry.name)) throw Error('存在不支持的依赖 ' + entry.name);
  }
  const symbols = WebAssembly.Module.exports(mod);
  for (const name of ['run','__wasm_call_ctors']) {
    if (!symbols.some(x => x.name===name && x.kind==='function')) throw Error('缺少导出 '+name);
  }
  const js = "// 由 programs.js 的 C++17 模板编译生成。使用说明见 README.md。\nconst wasmBytes = '" +
    binary.toString('base64') + "';\nif (typeof module !== 'undefined') module.exports = wasmBytes;\n";
  fs.writeFileSync(path.join(__dirname, 'runtime.js'), js);
}

const action = process.argv[2];
const file = process.argv[3];
if (action === 'source' && file) fs.writeFileSync(file, translationUnit());
else if (action === 'pack' && file) pack(file);
else throw Error('node build.cjs source labs.cpp 或 node build.cjs pack labs.wasm');
