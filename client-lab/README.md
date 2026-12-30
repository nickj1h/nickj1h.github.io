# Client Lab · 游戏客户端工程课

[打开交互实验](https://nickj1h.github.io/client-lab/) · [从第一课概念精讲开始](https://nickj1h.github.io/client-lab/#frame/theory) · [双端回放与 Cocos 练习](practice/README.md)

假设有人报告“场景平均 60 FPS，但是进门时总会卡一下”。你能把这句话变成可以复现的测量，找出哪一次更新超时，修好后还证明输入和资源加载没有退化吗？

这门课把**根据可复现证据作出工程判断**放在首位。AI 可以帮忙列假设、起草代码、构造备选方案。开发者需要判断前提是否成立，写出独立的期望，找出最小反例，并决定哪些风险可以带到下一次构建。

## 第一轮建议

1. 先读[帧时间与长尾](https://nickj1h.github.io/client-lab/#frame/theory)。手算两秒内 120 帧的平均帧率，预测最慢的一帧是多少毫秒。
2. 到[实验台](https://nickj1h.github.io/client-lab/#frame)调整任务分摊与采样。先保留预测，再点验证。用对比面板解释哪一项改动有效。
3. 完成[代码练习](https://nickj1h.github.io/client-lab/#frame/code)和 [AI 评审](https://nickj1h.github.io/client-lab/#frame/review)，为反例写出期望结果。
4. 在[工程迁移](https://nickj1h.github.io/client-lab/#frame/field)下载 Cocos 采样组件。在个人练习场景跑两遍相同路线，导出一份统计和复盘。

## 从 TypeScript 进入 C++17

[9 节 C++ 调试课](https://nickj1h.github.io/client-lab/cpp/) · [案例和构建说明](cpp/README.md)

在第 5 到 6 周穿插练习，也可以提前从[角色没扣血](https://nickj1h.github.io/client-lab/cpp/#ref/debug)开始。比较两种实现，观察同一输入下对象身份和数值的变化。在测试与评审页设计一组能区分它们的输入，再下载 C++17 源码到独立练习工程。两门课的学习记录分别保存在浏览器中。

## [综合实战 · 战斗回放](https://nickj1h.github.io/client-lab/arena/)

把 C++ 第 9 课和工程第 15 课连起来。让 TypeScript 与 C++17 执行相同的输入，追踪每个单位的身份和受击记录。先用总血量判定，再看各战位的 ID 和生命，最后比较每次事件。下载当前输入对应的两份源码，修改 C++ 循环并复核输出。[实战规则与构建方法](arena/README.md)

## 六阶段路线

每阶段建议两周。每周做两次短实验，再把其中一条规则写进自己的小工程。根据实际基础调整周期。

| 阶段 | 三个实验 | 应该留下的作品证据 |
| --- | --- | --- |
| 实时循环与手感 | [帧时间](https://nickj1h.github.io/client-lab/#frame) · [固定步](https://nickj1h.github.io/client-lab/#clock) · [输入缓冲](https://nickj1h.github.io/client-lab/#command) | 同输入、不同帧率的运动回放，以及一份 A/B 帧报告 |
| 空间数学与动画 | [点积选敌](https://nickj1h.github.io/client-lab/#aim) · [连续碰撞](https://nickj1h.github.io/client-lab/#sweep) · [相位与滑步](https://nickj1h.github.io/client-lab/#stride) | 带调试绘制的移动、命中和动作原型 |
| 对象与资源寿命 | [异步回调](https://nickj1h.github.io/client-lab/#async) · [对象池](https://nickj1h.github.io/client-lab/#pool) · [C++ 句柄](https://nickj1h.github.io/client-lab/#handle) | 资源所有权图、乱序请求与复用测试 |
| CPU、GPU 与并发 | [缓存行](https://nickj1h.github.io/client-lab/#cache) · [合批](https://nickj1h.github.io/client-lab/#draw) · [任务图](https://nickj1h.github.io/client-lab/#jobs) | 同结果的布局基准、图像差分和任务时间线 |
| 网络与可复现性 | [预测](https://nickj1h.github.io/client-lab/#predict) · [快照](https://nickj1h.github.io/client-lab/#snapshot) · [确定性回放](https://nickj1h.github.io/client-lab/#replay) | 丢包乱序模拟，TypeScript 和 C++ 逐步对照 |
| 交付与取舍 | [流送](https://nickj1h.github.io/client-lab/#stream) · [变异测试](https://nickj1h.github.io/client-lab/#tests) · [上线验收](https://nickj1h.github.io/client-lab/#ship) | 一个可重跑的短场景、预算表、回归用例和回退条件 |

每课包含概念推演、两组单变量对照、一道理解题、参数实验、一行代码、AI 模拟评审以及工程迁移。概念、实验、代码、评审各计一项，共 72 项。项目笔记独立记录，完成网页训练不能替代真机验收。

## 如何用 AI 练习

- 把需求整理成一段可执行的规格，写下输入、输出、边界和最坏可接受代价。先自己预测一次。
- 让 AI 提供两个可比较的实现，要求标出各自假设。用同一输入和验收条件评估它们。
- 保留至少一个被证据推翻的猜测。把找到的失败输入加入回归集，再请另一位开发者按说明重跑。
- 模拟评审在本地使用预写样例。延伸阅读包括 [GitHub 的 AI 代码评审指南](https://docs.github.com/en/copilot/tutorials/review-ai-generated-code) 和 [DORA 的 AI 辅助开发研究](https://dora.dev/research/2025/dora-report/)。

## 使用与维护

- 纯静态网页。保留目录结构后直接用浏览器打开 `index.html`，也可将整个目录作为静态站点托管。无需安装前端依赖。
- 记录保存在当前浏览器。换设备、换域名或从离线版转到线上前，在「学习档案」导出 JSON。导入前会要求确认。Markdown 适合写复盘。
- 采样和回放工具只在当前窗口计算。请使用个人练习数据，避免把密钥、内部资料或用户数据写入笔记或分享文件。
- 代码练习由受限表达式解释器处理，支持数值、布尔和指定数学运算。没有在线编译器或远程模型调用。
- 实验用合成数据解释机制。CPU、GPU、缓存、流送及网络数字仅对应标注的模型，工程表现请使用真实引擎、目标设备和发布构建测量。
- 可在本目录运行 `node verify.cjs`，检查各课初始状态、可行配置、单变量对照、101 个固定代码用例、回放样例与学习记录。无需额外 npm 包。

## 继续进阶

课程结束后，选同一段 60 到 90 秒的可玩场景长期维护。逐步迁移到 C++ 与 Unreal，加入输入回放、镜头、动画、网络条件和流送压力。每轮只解决一项能被测量的问题，并保留改动前后的同路线记录。一份能让他人复现失败与修复的作品，比单独的演示视频更便于同行审查。
