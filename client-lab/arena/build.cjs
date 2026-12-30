'use strict';

const fs = require('node:fs');
const path = require('node:path');
const cpp = fs.readFileSync(path.join(__dirname,'model.cpp'),'utf8').replaceAll('\r\n','\n');
const ts = fs.readFileSync(path.join(__dirname,'reference.ts'),'utf8').replaceAll('\r\n','\n');
const reference = fs.readFileSync(process.argv[2],'utf8').replaceAll('\r\n','\n');
const bytes = fs.readFileSync(process.argv[3]);
const mod = new WebAssembly.Module(bytes);
const imports = WebAssembly.Module.imports(mod);
if (imports.length!==1 || imports[0].name!=='emit' || imports[0].module!=='env') {
  throw Error('回放模块只能导入 env.emit');
}
if (!WebAssembly.Module.exports(mod).some(x=>x.name==='simulate')) throw Error('缺少 simulate');
const packed = '// 使用 build.cjs 从 reference.ts 与 model.cpp 生成。请修改源文件。\n' +
  reference + '\nconst cppFile = ' + JSON.stringify(cpp) + ';\nconst tsFile = ' + JSON.stringify(ts) +
  ';\nconst imageData = "' + bytes.toString('base64') + '";\n' +
  'if (typeof module!=="undefined") module.exports={referenceRun,startActors,cppFile,tsFile,imageData};\n';
fs.writeFileSync(path.join(__dirname,'bundle.js'),packed);
