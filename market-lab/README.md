# Market Lab · 股票市场交互课

[进入课程](https://nickj1h.github.io/market-lab/) · [八日行情回放](https://nickj1h.github.io/market-lab/#replay)

一叶咖啡想开第二家店。你出资买下一部分股份，拥有什么权利？这笔钱会到公司账上吗？课程从这家虚构企业出发，把 12 个问题做成可操作的实验。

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

前两课使用 100 股的简化公司。后续各课分别假设企业扩张后的独立场景，金额以人民币计。撮合课只计算给定卖盘上的即时成交。回放按已知收盘价调整持股，忽略费用、滑点和分红，按日末总资产计算回撤。行情与消息均为虚构，不用于预测价格，不构成投资建议。

## 本地使用

直接用现代浏览器打开本目录的 `index.html` 即可，无需安装依赖或构建。也可用静态服务器预览。网页不请求行情接口，不需要交易账号。进度、主题和回放决策保存在浏览器本地，不同设备或不同站点之间不会同步。

课程和资料索引在 `lessons.js`，模型及任务判定在 `models.js`，对照案例在 `compare.js`，行情与账户计算在 `replay.js`，页面与导航逻辑在 `app.js`。
