# 综合实战 · 战斗回放

[打开双端回放](https://nickj1h.github.io/client-lab/arena/) · [回到 C++ 第 9 课](https://nickj1h.github.io/client-lab/cpp/#wave) · [回到工程第 15 课](https://nickj1h.github.io/client-lab/#replay)

## 先把业务规则写到纸上

一帧对应一条伤害输入。场上有 1 至 6 个固定战位，帧零时单位的生命按 1、2、3 循环。每帧开头存活的单位各受击一次，按 ID 从小到大结算。死亡时在原战位立刻生成有 4 点生命的替补，分配一个新的全局递增 ID。替补从下一帧开始参战。

在这些约束下，每次伤害最多为 3，新生单位不会在同一帧再死一次，最多为每个战位多留一份待清理的记录。C++ 样例因此只预留 12 格。若放宽伤害范围、允许连锁攻击或额外召唤，必须重新分析这个上界，避免把固定容量直接照搬进工程。

## 三组实验

1. [替补受击](https://nickj1h.github.io/client-lab/arena/#3-2-0-2)选三个战位、第一帧伤害为 2。先预测 #4 什么时候第一次受到攻击。逐步回放，标记第一处偏差。点 #4 追踪这个战位，再比较帧末的总生命。
2. [漏掉邻位](https://nickj1h.github.io/client-lab/arena/#4-12-2-2)先写出移除 #1 后的数组和新下标。预测谁将被跳过。留意 ID、显示位置和临时数组下标是三个不同的量。
3. [结局相同](https://nickj1h.github.io/client-lab/arena/#3-1-3-2)用三种验收标准检查同一局。再把伤害改成 2，观察两名替补的编号发生了什么变化。如果 UI、掉落和战报分别消费这些数据，哪个系统关心顺序？

每个链接的片段记录战位数、每帧伤害、C++ 策略和验收标准。播放速度不参与结算。选择“检验 234 场战斗”可以遍历所有 1 到 3 帧的输入。按钮提供的是方便在课堂上重跑的小集合，`node verify.cjs` 可检查完整的 1 到 6 帧范围。

## 两种实现，三种验收

- `reference.ts` 读取帧初名单，写入新数组，再按 ID 排序。`model.cpp` 在原数组操作，提供四种策略。参考端是教学规格的一个实现，仍应手算小样本验证它。
- 前两种验收都在每个帧末进行。先检查人数与生命总和，再检查每个战位的 ID 和生命。第三种验收比较每条事件，包括帧号、类型、对象、位置、变化前后值与来源。
- 对齐逻辑在 `core.js`。逐帧按事件发生顺序配对，单独对齐帧末。某一侧多出的记录会留下空位。“第一次不同”提供排查起点，后续的错位可能来自同一根因。
- 回放展示基于这些事件重建的状态。真实引擎里还要验证两端的配置、随机源、资源时序和逻辑时间。课程不模拟网络协议、真实 GPU 负载或完整引擎状态。

## 本地修复

在“本地修复”中下载文件，网页已把当前输入写入两个程序。保留打印格式，先复现偏差，再修改循环边界和移除策略。粘贴本次 C++ 的完整输出，逐行对比。工具只读取数值，不执行粘贴内容。导出的对照 CSV 包含中文解释，格式与本地程序的七列原始日志不同。复核时请使用原始日志。

输入都来自独立教学样例。浏览器直接执行由 TypeScript 生成的参考代码和 C++17 编译的 WebAssembly，无需服务器。离线使用时请保留整个 `client-lab` 目录。

## 更新代码

前端无 npm 运行依赖。修改两份模型后，用包含 TypeScript、Clang、wasm-ld 和 Node.js 的环境，在本目录重新生成 `bundle.js`。课程仓库只提交该文件和源代码。中间的 `arena.wasm` 与 `arena-ref.js` 无需发布。

```sh
tsc --strict --lib ES2020 --target ES2020 --outFile arena-ref.js reference.ts
clang++ --target=wasm32-unknown-unknown -DLAB_WEB -std=c++17 -O2 -fno-exceptions -fno-rtti -nostdlib -ffreestanding -mbulk-memory -Wall -Wextra -Werror model.cpp -Wl,--no-entry,--strip-all,--export=simulate,--allow-undefined -o arena.wasm
node build.cjs arena-ref.js arena.wasm
node verify.cjs
```

构建脚本只接受导入 `env.emit` 的回放模块。验证脚本还会调用相邻 `cpp` 目录的第 9 课样例，在三种共有策略、六个战位数、三个伤害值下核对受击次数、新生单位数、帧末人数和总生命。
