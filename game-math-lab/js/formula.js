'use strict';

// 只解释算术表达式，不执行输入的 JS，不读取浏览器里的其他对象。
MathLab.formula = (() => {
  const single = ['abs', 'sqrt', 'sin', 'cos', 'tan', 'acos', 'asin', 'atan', 'exp', 'log', 'log2', 'ceil', 'floor', 'round', 'trunc', 'sign', 'fround'];
  const pair = ['pow', 'atan2'];
  const many = ['min', 'max', 'hypot'];

  function tokenize(source) {
    const input = source.trim().replace(/;$/, '');
    if (!input) throw new Error('先写一个返回数值的算式。');
    if (input.length > 320) throw new Error('表达式太长，请将本题的核心运算写在 320 个字符内。');
    const parser = /\s+|(?:\d+\.?\d*|\.\d+)(?:[eE][+\-]?\d+)?|[a-zA-Z_]\w*|\*\*|[+\-*/%.,()]/y;
    let start = 0;
    const tokens = [];
    while (start < input.length) {
      parser.lastIndex = start;
      const match = parser.exec(input);
      if (!match) {
        const character = input[start];
        if (character === '^') throw new Error('乘方请写 ** 或 Math.pow(a, b)，JavaScript 中 ^ 表示按位异或。');
        throw new Error('第 ' + (start + 1) + ' 个字符 “' + character + '” 不属于算术语法。');
      }
      const value = match[0];
      if (value.trim()) tokens.push(value);
      start += value.length;
    }
    return tokens;
  }

  function evaluate(source, vars) {
    const tokens = tokenize(source);
    let index = 0;
    function take(token) {
      if (tokens[index] !== token) return false;
      index++;
      return true;
    }

    function expect(token) {
      if (!take(token)) throw new Error('请在第 ' + (index + 1) + ' 项补上 “' + token + '”。');
    }

    function mathCall() {
      expect('.');
      const method = tokens[index];
      index++;
      if (method === 'PI') return Math.PI;
      if (method === 'E') return Math.E;
      if (!single.includes(method) && !pair.includes(method) && !many.includes(method)) {
        throw new Error('这里支持常用数值函数，例如 Math.sqrt、Math.hypot 和 Math.atan2。');
      }
      expect('(');
      const args = [sum()];
      while (take(',')) args.push(sum());
      expect(')');
      if (single.includes(method) && args.length !== 1) throw new Error('Math.' + method + ' 需要 1 个参数。');
      if (pair.includes(method) && args.length !== 2) throw new Error('Math.' + method + ' 需要 2 个参数。');
      return Math[method](...args);
    }

    function atom() {
      if (take('(')) {
        const value = sum();
        expect(')');
        return value;
      }
      if (take('Math')) return mathCall();
      const token = tokens[index];
      if (!token) throw new Error('表达式还没有写完，请补上数字或变量。');
      index++;
      if (Object.hasOwn(vars, token)) return vars[token];
      if (/^(?:\d|\.\d)/.test(token)) return Number(token);
      throw new Error('无法识别 “' + token + '”。可用变量为 ' + Object.keys(vars).join('、') + '。');
    }

    function power() {
      if (take('+')) return power();
      if (take('-')) return -power();
      const value = atom();
      if (take('**')) return value ** power();
      return value;
    }

    function product() {
      let value = power();
      while (index < tokens.length) {
        const operator = tokens[index];
        if (operator !== '*' && operator !== '/' && operator !== '%') break;
        index++;
        const next = power();
        if (operator === '*') value *= next;
        else if (operator === '/') value /= next;
        else value %= next;
      }
      return value;
    }

    function sum() {
      let value = product();
      while (index < tokens.length) {
        const operator = tokens[index];
        if (operator !== '+' && operator !== '-') break;
        index++;
        const next = product();
        if (operator === '+') value += next;
        else value -= next;
      }
      return value;
    }

    const result = sum();
    if (index !== tokens.length) throw new Error('“' + tokens[index] + '” 前缺少运算符，或右括号多写了一个。');
    return result;
  }

  function compare(name, args, expected, source) {
    const actual = evaluate(source, args);
    const tolerance = Math.max(1e-7, Math.abs(expected) * 1e-9);
    const pass = Number.isFinite(actual) && Math.abs(expected - actual) <= tolerance;
    return { name, args, actual, expected, pass, tolerance };
  }

  function probe(repair, source, args) {
    for (const key of Object.keys(repair.cases[0][1])) {
      if (!Number.isFinite(args[key])) throw new Error('请给 ' + key + ' 填入一个有限数值。');
    }
    if (repair.inputError) {
      const issue = repair.inputError(args);
      if (issue) throw new Error(issue);
    }
    const expected = evaluate(repair.solution, args);
    if (!Number.isFinite(expected)) {
      throw new Error('这组数值使参考算式溢出或无定义。请检查量级与分母。');
    }
    return compare('自选输入', args, expected, source);
  }

  function test(repair, source) {
    const reports = [];
    for (const [name, args, expected] of repair.cases) {
      reports.push(compare(name, args, expected, source));
    }
    return reports;
  }

  return { evaluate, test, probe };
})();
