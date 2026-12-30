'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const text = file => fs.readFileSync(path.join(root, file), 'utf8');

function inlineScript(file) {
  const source = text(file);
  if (/<\/script/i.test(source)) throw new Error('脚本含有提前闭合标签 ' + file);
  return '<script>\n' + source.trim() + '\n</script>';
}

// 普通内联脚本不等待 defer。将它们按入口的原始顺序放到 body 末尾。
const scripts = [];
let page = text('index.html').replace(/^[ \t]*<script defer src="([^"]+)"><\/script>\r?\n/gm, (_, file) => {
  scripts.push(inlineScript(file));
  return '';
});
page = page.replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + text('style.css') + '\n</style>');
page = page.replace('</body>', () => scripts.join('\n') + '\n</body>');
if (!scripts.length || /<script[^>]*\ssrc=|<link rel="stylesheet"/.test(page)) {
  throw new Error('还有外部依赖。');
}
const output = path.join(root, 'Game-Math-Lab.html');
fs.writeFileSync(output, page, 'utf8');
console.log('离线版', output, fs.statSync(output).size, 'bytes');
