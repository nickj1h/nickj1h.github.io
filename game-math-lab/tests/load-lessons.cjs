'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const context = vm.createContext({});
const assets = [...shell.matchAll(/<script defer src="([^"]+)"><\/script>/g)];
for (const [, file] of assets) {
  if (file === 'js/core.js' || file === 'js/formula.js' || file.startsWith('lessons/')) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    vm.runInContext(source, context, { filename: file });
  }
}
const lab = vm.runInContext('MathLab', context);
module.exports = lab;
