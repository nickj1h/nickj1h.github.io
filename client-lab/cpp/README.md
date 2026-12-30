# Client Lab · 从 TypeScript 进入 C++17

[开始学习](https://nickj1h.github.io/client-lab/cpp/) · [追踪一次没有生效的扣血](https://nickj1h.github.io/client-lab/cpp/#ref/debug) · [工程主课](https://nickj1h.github.io/client-lab/)

把一条业务规则写成一组可检查的预测。比如，两段代码都显示背包能恢复 30 点生命，哪一段只是复制了道具？如果只断言回复量，两个结果都会通过。再看宝箱是否仍然持有一件物品，以及背包里是不是原来的对象，答案就明确了。

## 9 课的练习路线

| 课题 | 从什么现象出发 | 亲手检查什么 |
| --- | --- | --- |
| [01 数值与整除](https://nickj1h.github.io/client-lab/cpp/#ratio) | 第一下攻击就清空血条 | 除法操作数、比例和半像素边界 |
| [02 拷贝与引用](https://nickj1h.github.io/client-lab/cpp/#ref) | 断点里扣了血，面板仍是 80 | 对象身份、引用和生命下界 |
| [03 指针与空目标](https://nickj1h.github.io/client-lab/cpp/#ptr) | 技能误治自己或倒下的队友 | 可选目标、成员访问与副作用 |
| [04 元素与容量](https://nickj1h.github.io/client-lab/cpp/#vector) | 刷三只怪，列表里有六项 | 创建元素、预留空间和初始化列表 |
| [05 作用域与 RAII](https://nickj1h.github.io/client-lab/cpp/#scope) | 上传取消后名额被永久占用 | 提前返回和析构顺序 |
| [06 移动与所有权](https://nickj1h.github.io/client-lab/cpp/#move) | 物品的效果正确，身份却变了 | 移动转换、移动赋值与唯一所有权 |
| [07 延迟回调与捕获](https://nickj1h.github.io/client-lab/cpp/#capture) | 旧请求写进新格子 | 请求快照和回调时的实时值 |
| [08 虚函数与切片](https://nickj1h.github.io/client-lab/cpp/#virtual) | 穿了护甲仍然全额受伤 | 动态派发和按值传参 |
| [09 一帧内的新增与移除](https://nickj1h.github.io/client-lab/cpp/#wave) | 单位数量相同，生命总和不同 | 帧初参与者、容器移位与清理时机 |

推荐先做前两课。已有 C++ 经验时，可先完成第九课，再用前面的具体案例解释自己的修复。

1. 在「原理与预测」看两种语言的片段，写下预测，再看每个选项的解释。片段为便于对照省略了无关上下文，完整程序可以下载。
2. 在「单步调试」选输入和实现。行号旁的圆点可设断点。亮行通常表示对应语句执行后的状态，分支入口记录进入分支时的状态。左右方向键切换观测，空格控制回放。
3. 在「测试与评审」先跑 5 到 7 组固定输入。再选两份实现，用自己的输入区分它们。遍历功能只比较任务要求的字段，例如 vector 具体扩容倍数不参与评分。还可以练习读一条独立的编译报错。
4. 在「工程实战」下载有缺陷的 `_task.cpp`，先让测试失败，然后自己改代码。把本次终端输出粘回网页，核对第一处错误。另有当前实现和已通过实现的单次运行源码，便于在 IDE 中打断点。
5. 学习档案保存三项任务和笔记。JSON 可迁移进度，Markdown 记录上一次失败反例与通过版的差异。作业输出只在当前页面临时处理。浏览器和设备之间不自动同步，主课与本课的记录分开。

## 两个来自课件开发的故障

**29 点生命应该填多少像素？** 上限 100、宽度 50 时，精确值为 14.5。双精度下先除后乘可能得到 14.499999999999998。对 0 至 100 点生命和 20 至 320 像素宽度逐一检查，旧的舍入公式会在 30,401 组中答错 13 组。[在第一课复现](https://nickj1h.github.io/client-lab/cpp/#ratio/verify)，再用整数基准对照。这个千分数方案利用了上限为 100 的前提。

**为什么短测正常，连续运行却耗尽内存？** 测试时先保留符号重新构建，调用栈指向了分配失败。单次调用正确，长时间复用同一实例时才出错。将全局构造函数显式导出，在创建实例时只调用一次，再重复容器和所有权场景。两种构建的内存上限相同，修复版通过了连续 936,000 次调用。调试时可以把对象的生命周期、应用程序的生命周期和宿主实例的生命周期分开列出来。

## 运行边界

- 随课包含 27 份 C++17 实现，编译成 WebAssembly。浏览器只把选择和数值输入传给本机实例，按记录的观测点回看执行。回放速度与 CPU 耗时无关。自写 C++ 代码需要在本地编译。
- 调试器的代码区省略了插入的 `observe` 调用。下载文件和屏幕行号不同，按观测编号和表头对照。横线对应原始记录的 −1。第二课扣血后真实的负生命会按负数显示。
- 50 组固定测试使用事先写好的期望。`rules.js` 通过独立的 JavaScript 规则推算所有 50,334 组允许输入的结果。测试只说明这些输入与观测符合课程规则，正式项目还需检查未覆盖的状态、生命周期、并发和目标构建。
- 所有练习均为独立示例。AI 评审使用预写建议，不调用远程服务。保存笔记时请使用个人实验数据。
- 离线阅读请保留整个 `client-lab` 目录，直接打开 `cpp/index.html`。外部阅读链接需要网络。

## 数据与构建

`programs.js` 保存模板、可选实现、输入范围、观测点及固定测试。`lessons.js` 保存讲解、预测、编译诊断和实战要求。`workshop.js` 生成本地作业并解析终端输出。`runner.js` 执行 `runtime.js` 中嵌入的 WebAssembly。

在本目录运行 `node verify.cjs` 即可自检。使用 Node.js 20 验证，未使用 npm 第三方依赖。修改排版或文本不需要编译 C++。修改源码模板时需重新构建 `runtime.js`，然后再执行验证。

下面列出本版使用的 Clang 与 Emscripten sysroot 构建参数。终端需有与目标匹配的 Clang、wasm-ld、libc++、emmalloc 和 standalonewasm 库。将环境变量 `SYSROOT` 指向已准备这些库的 Emscripten `cache/sysroot` 目录。库名和路径可能随工具链而变。

```sh
node build.cjs source labs.cpp
clang++ --target=wasm32-unknown-emscripten --sysroot="$SYSROOT" \
  -std=c++17 -Wall -Wextra -Werror -O2 -fno-exceptions -fno-rtti \
  -nostdlib -nostdlib++ -I"$SYSROOT/include/c++/v1" -isystem "$SYSROOT/include/compat" \
  labs.cpp -L"$SYSROOT/lib/wasm32-emscripten" \
  -lc++-noexcept -lc++abi-noexcept -lemmalloc -lc -lcompiler_rt -lstandalonewasm-nocatch \
  -Wl,--no-entry,--strip-all,--initial-memory=2097152,-z,stack-size=262144,--export-memory,--export=run,--export=__wasm_call_ctors \
  -Wl,--allow-undefined -o labs.wasm
node build.cjs pack labs.wasm
node verify.cjs
```

打包脚本会检查导入和必需的导出。运行时只使用观测回调，未使用的文件操作会被拒绝。中间文件 `labs.cpp` 和 `labs.wasm` 无需上传。静态服务器如额外设置 CSP，需要允许本站脚本和 WebAssembly 编译。运行库说明见 [THIRD_PARTY.txt](THIRD_PARTY.txt)。
