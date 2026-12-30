# Market Lab · 股票市场交互课

[进入课程](https://nickj1h.github.io/market-lab/) · [八日行情回放](https://nickj1h.github.io/market-lab/#replay)

一叶咖啡想开第二家店。你出资买下一部分股份，拥有什么权利？这笔钱会到公司账上吗？前 12 课从这家虚构企业出发。后 16 课转向贵州茅台年报、A 股历史行情和沪深 300 股指期权。28 课各有一组对照实验、一个动手任务与两道自测。

## 进阶路线

| 财报与估值 | 量价与波动 | 读懂期权 | 期权与研究实战 |
| --- | --- | --- | --- |
| [13 拆解生意](https://nickj1h.github.io/market-lab/#13) | [17 均线与成交量](https://nickj1h.github.io/market-lab/#17) | [21 读懂期权链](https://nickj1h.github.io/market-lab/#21) | [25 波动率偏斜](https://nickj1h.github.io/market-lab/#25) |
| [14 现金流核查](https://nickj1h.github.io/market-lab/#14) | [18 RSI 动量](https://nickj1h.github.io/market-lab/#18) | [22 Put 到期损益](https://nickj1h.github.io/market-lab/#22) | [26 成交持仓与 PCR](https://nickj1h.github.io/market-lab/#26) |
| [15 反推市场预期](https://nickj1h.github.io/market-lab/#15) | [19 历史波动率](https://nickj1h.github.io/market-lab/#19) | [23 隐含波动率 IV](https://nickj1h.github.io/market-lab/#23) | [27 保护与基差](https://nickj1h.github.io/market-lab/#27) |
| [16 股息折现](https://nickj1h.github.io/market-lab/#16) | [20 事件复盘](https://nickj1h.github.io/market-lab/#20) | [24 希腊值与损益](https://nickj1h.github.io/market-lab/#24) | [28 独立研究报告](https://nickj1h.github.io/market-lab/#28) |

想先看懂一行 Put，可以从第 21 课点选 3850 沽。切换成交量、持仓量与 IV，再把该行带入报价计算器。第 23 课展示反推过程，第 24 课检验方向判断正确时为什么仍会亏损，第 27 课跟踪同一合约到交割。

想分析公司，可以先在第 13、14 课核对报表原文。用第 15 课从目标价格倒推 EPS，再用收入、利润率和股数正推一次。第 16 课逐年折现，第 28 课先保存原始判断，再揭晓下一年报表，或录入自选公司的假设，导出 Markdown 笔记。

## 入门路线

| 市场基础 | 读懂公司 | 组合与风险 |
| --- | --- | --- |
| [01 股票与股权](https://nickj1h.github.io/market-lab/#1) | [05 市值与拆股](https://nickj1h.github.io/market-lab/#5) | [09 指数与 ETF](https://nickj1h.github.io/market-lab/#9) |
| [02 发行与交易](https://nickj1h.github.io/market-lab/#2) | [06 利润与现金流](https://nickj1h.github.io/market-lab/#6) | [10 组合与分散](https://nickj1h.github.io/market-lab/#10) |
| [03 订单与成交](https://nickj1h.github.io/market-lab/#3) | [07 盈利与估值](https://nickj1h.github.io/market-lab/#7) | [11 复利与回撤](https://nickj1h.github.io/market-lab/#11) |
| [04 K 线与涨跌](https://nickj1h.github.io/market-lab/#4) | [08 分红与收益](https://nickj1h.github.io/market-lab/#8) | [12 综合案例](https://nickj1h.github.io/market-lab/#12) |

## 如何学习

- 每课先预测对照情景的差异，载入任一情景，改变一个条件，观察结果。
- 阅读讲解和推导，展开参考资料查看原始定义。术语手册支持中文和 EPS、PE 等关键词。
- 完成动手任务并答对本课两道题后，该课计入学习进度。
- 在回放里逐日调整模拟仓位，最后对比固定持仓的损益与回撤。可以撤回一步或从头再来。

## 模型边界

前两课使用 100 股的简化公司。第 3–12 课分别假设企业扩张后的独立场景。撮合课只计算给定卖盘上的即时成交。八日回放使用模拟消息与价格，忽略费用、滑点和分红，按日末总资产计算回撤。

进阶课的「数据来源」可打开原始材料，也可下载由本机生成的 UTF-8 CSV，在表格中核算年报指标、70 个交易日的量价、期权链、期限结构、逐档 PCR 和合约盯市。表头注明单位，空白表示未收录。案例固定在历史日期，未接实时行情。金额以人民币计，模型情景不构成投资建议。

- 以 2025 年 4 月 3 日收盘为研究时点，使用[贵州茅台 2024 年报](https://static.cninfo.com.cn/finalpage/2025-04-03/1222993920.PDF)及可比期数据。静态 PE 使用当时已披露的年度 EPS。DDM 单列待发末期股息，分配率、增长、折现率、收款时点为教学假设。后续年报只用于事后核验。
- [贵州茅台不复权日线](https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=sh600519,day,2025-01-01,2025-04-30,180,)与[沪深 300 收盘点位](https://www.csindex.com.cn/csindex-home/perf/index-perf?indexCode=000300&startDate=20250102&endDate=20250418)共 70 个交易日。历史波动率按对数收益样本标准差乘 √252。RSI 使用样本内初始均值与 Wilder 平滑。
- [中金所历史数据](http://www.cffex.com.cn/cn/lssjxz.html)取 2025 年 4 月。期权链展示 9 档，PCR 使用 IO2504 所有行权价。Black-76 使用同月 IF 收盘近似远期，连续年利率假设为 2%，期限为剩余自然日除以 365。收盘不能代表同步可成交的盘口，IV 由课程模型反推。
- IO 是指数期权。个股与指数之间存在基差风险。历史观察仓按收盘盯市，到期按[交割结算价](http://www.cffex.com.cn/cn/jystz/20250418/43361.html)计算，未计手续费、滑点与资金利息。组合只用于说明错配风险。

## 本地使用

直接用现代浏览器打开本目录的 `index.html` 即可，无需安装依赖或构建。也可用静态服务器预览。网页不请求行情接口，不需要交易账号。进度、主题、回放决策和研究笔记保存在当前浏览器，不同设备或不同站点之间不会同步。自选公司保留一份草稿。换公司或清除站点数据前，请先下载笔记。

入门课程、实验和对照案例分别在 `lessons.js`、`models.js` 和 `compare.js`。进阶内容对应 `advanced-course.js`、`advanced-labs.js` 和 `advanced-cases.js`。历史数据及来源在 `history.js`，估值与期权计算在 `finance.js`，独立工具在 `company.js` 和 `toolkit.js`。行情回放在 `replay.js`，页面与导航逻辑在 `app.js`。
