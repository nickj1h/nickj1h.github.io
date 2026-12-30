'use strict';

// 只识别无副作用的数学表达式。没有 JS 执行入口，也不会把输入发往外部。
const expressionMath = Object.freeze({
  abs: [1, Math.abs], sqrt: [1, Math.sqrt], floor: [1, Math.floor], ceil: [1, Math.ceil],
  min: [2, Math.min], max: [2, Math.max], clamp: [3, (x, lo, hi) => Math.max(lo, Math.min(x, hi))]
});
const priorities = { '||': 1, '&&': 2, '==': 3, '!=': 3, '===': 3, '!==': 3,
  '<': 4, '<=': 4, '>': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 };

function finiteNumber(x) {
  if (!Number.isFinite(x)) throw new Error('这里需要有限数字，请检查除数、根号和数值类型。');
  return x;
}

function truth(x) {
  if (typeof x !== 'boolean') throw new Error('逻辑运算需要布尔值。试试写出明确的比较条件。');
  return x;
}

function combine(op, a, right, env) {
  if (op === '&&') {
    if (!truth(a)) return false;
    return truth(right(env));
  }
  if (op === '||') {
    if (truth(a)) return true;
    return truth(right(env));
  }
  const b = right(env);
  if (op === '==' || op === '===') return a === b;
  if (op === '!=' || op === '!==') return a !== b;
  finiteNumber(a);
  finiteNumber(b);
  switch (op) {
    case '+': return finiteNumber(a + b);
    case '-': return finiteNumber(a - b);
    case '*': return finiteNumber(a * b);
    case '/': return finiteNumber(a / b);
    case '%': return finiteNumber(a % b);
    case '<': return a < b;
    case '>': return a > b;
    case '<=': return a <= b;
    case '>=': return a >= b;
    default: throw new Error('运算符暂不支持。');
  }
}

function compileExpression(source, variables) {
  const body = source.trim().replace(/^return\s+/,'').replace(/;\s*$/, '');
  if (!body) throw new Error('在编辑区填入一个返回值表达式。');
  if (body.length > 400) throw new Error('请将表达式控制在 400 个字符以内。');
  const tokens = [];
  const lexer = /\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[a-zA-Z_]\w*|===|!==|==|!=|<=|>=|&&|\|\||[-+*/%<>()!,]/y;
  let at = 0;
  while (at < body.length) {
    lexer.lastIndex = at;
    const token = lexer.exec(body);
    if (!token) throw new Error('第 ' + (at + 1) + ' 个字符无法识别，请使用半角运算符、变量和内置函数。');
    if (token[0].trim()) tokens.push(token[0]);
    at = lexer.lastIndex;
  }
  let index = 0;
  function need(token) {
    if (tokens[index] !== token) throw new Error('这里需要 ' + token + '，请检查括号或参数个数。');
    index++;
  }
  function value() {
    const tok = tokens[index++];
    if (!tok) throw new Error('表达式还缺一个数字、变量或右侧条件。');
    if (tok === '(') {
      const inside = parse(1);
      need(')');
      return inside;
    }
    if (tok === '+' || tok === '-' || tok === '!') {
      const operand = value();
      if (tok === '!') return env => !truth(operand(env));
      if (tok === '-') return env => -finiteNumber(operand(env));
      return env => finiteNumber(operand(env));
    }
    if (/^[0-9.]/.test(tok)) {
      const numeric = finiteNumber(Number(tok));
      return () => numeric;
    }
    if (tok === 'true') return () => true;
    if (tok === 'false') return () => false;
    if (variables.includes(tok)) return env => env[tok];
    if (Object.hasOwn(expressionMath, tok)) {
      const [arity, operation] = expressionMath[tok];
      need('(');
      const args = [];
      for (let i = 0; i < arity; i++) {
        if (i) need(',');
        args.push(parse(1));
      }
      need(')');
      return env => {
        const params = args.map(arg => finiteNumber(arg(env)));
        return finiteNumber(operation.apply(null, params));
      };
    }
    throw new Error('无法识别「' + tok + '」。本题变量有 ' + variables.join('、') + '。');
  }
  function parse(minPriority) {
    let left = value();
    while (Object.hasOwn(priorities, tokens[index]) && priorities[tokens[index]] >= minPriority) {
      const op = tokens[index++];
      const operand = left;
      const right = parse(priorities[op] + 1);
      left = env => combine(op, operand(env), right, env);
    }
    return left;
  }
  const evaluate = parse(1);
  if (index !== tokens.length) throw new Error('多余的「' + tokens[index] + '」，请检查运算符。');
  return evaluate;
}

function evaluateAnswers(problem, source) {
  const names = Object.keys(problem.vars);
  const evaluate = compileExpression(source, names);
  return problem.cases.map(row => {
    const env = {};
    for (let i = 0; i < names.length; i++) env[names[i]] = row[i];
    const expected = row[names.length];
    let actual;
    try {
      actual = evaluate(env);
    } catch (error) {
      return { env, actual: error.message, expected, pass: false };
    }
    let pass = actual === expected;
    if (typeof actual === 'number' && typeof expected === 'number') {
      pass = Math.abs(actual - expected) <= 1e-6;
    }
    return { env, actual, expected, pass };
  });
}
