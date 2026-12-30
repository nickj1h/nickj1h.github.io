'use strict';

/** 解码随课附带的 WebAssembly。课程没有网络请求，也没有学生代码编译入口。 */
function makeRunner(bytes) {
  const raw = atob(bytes);
  const data = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
  let events = [];
  function observe(step,a,b,c,d) {
    events.push({step, values:[a,b,c,d]});
  }
  function unused() {
    throw new Error('样例意外请求了文件操作，本次运行中止。');
  }
  const image = new WebAssembly.Module(data);
  const vm = new WebAssembly.Instance(image, {
    env: {observe},
    wasi_snapshot_preview1: {fd_close:unused, fd_write:unused, fd_seek:unused}
  });
  // 所有实验共用一个实例。全局构造与分配器初始化只应在创建实例时运行一次。
  vm.exports.__wasm_call_ctors();

  return (id, variant, x, y) => {
    if (!Number.isInteger(variant) || variant < 0 || variant > 2) throw Error('未知的实现选项');
    events = [];
    vm.exports.run(id * 3 + variant, x, y);
    if (events.length === 0) throw Error('请检查参数是否在实验范围内。');
    return events;
  };
}

function runSuite(unit, id, variant, execute) {
  return unit.tests.map(test => {
    const events = execute(id, variant, test[0], test[1]);
    const actual = events[events.length-1].values;
    const expected = test.slice(2);
    const mismatches = [];
    for (let i=0; i<4; i++) {
      if (expected[i] !== null && actual[i] !== expected[i]) mismatches.push(i);
    }
    return { input: test.slice(0,2), expected, actual, mismatches, pass:mismatches.length===0 };
  });
}

if (typeof module !== 'undefined') module.exports = {makeRunner,runSuite};
