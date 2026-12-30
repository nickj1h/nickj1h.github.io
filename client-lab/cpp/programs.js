'use strict';

// 课程的 C++17 源码与探针共用一份模板。网页只显示实际选中的分支。
// 每个 // @n(...) 在构建时变为一次真实的观测调用，n 指向本课的事件解释。
const programs = [
  {
    id:'ratio', title:'数值与整除', file:'health_bar',
    inputs:[['当前生命',0,100,37],['血条宽度',20,320,160]],
    fields:['生命值','最大生命','比例 × 1000','填充像素'],
    options:['直接做除法','先转分子再除','先除再整体转换'],
    events:[
      ['确定输入','生命上限固定为 100，输入在 0 和 100 之间。还没有求出比例。'],
      ['计算比例','检查除号两边的操作数类型。第三列是比例的千分数，便于用整数记录小数。'],
      ['记录千分比','上限是 100，所以原始比例的千分数一定应当是整数。先把它还原为整数，再换算像素。'],
      ['换算像素','非负整数除以 1000 前加上 500，恰好半个像素就能进一。这里的中间量最多为 320500。']
    ],
    tests:[[37,160,37,100,370,59],[0,240,0,100,0,0],[100,75,100,100,1000,75],[1,200,1,100,10,2],[50,61,50,100,500,31],[81,125,81,100,810,101],[29,50,29,100,290,15]],
    source(v) {
      const ratio = ['hp / limit', 'static_cast<double>(hp) / limit', 'static_cast<double>(hp / limit)'][v];
      return `void demo(int hp, int width) {
    const int limit = 100; // @0(hp, limit, -1, -1)
    const double fraction = ${ratio}; // @1(hp, limit, int(fraction * 1000 + 0.5), -1)
    const int milli = int(fraction * 1000 + 0.5); // @2(hp, limit, milli, -1)
    const int pixels = (milli * width + 500) / 1000; // @3(hp, limit, milli, pixels)
}`;
    }
  },
  {
    id:'ref', title:'拷贝与引用', file:'hit_points',
    inputs:[['初始生命',1,100,80],['受伤数值',0,120,25]],
    fields:['角色生命','局部生命','是否同一对象','伤害'],
    options:['auto 接收','auto& 直接扣减','auto& 并限制下界'],
    events:[
      ['创建角色','hero 是本次受击的权威对象。'],
      ['取得别名','alias 与 hero 指向同一对象。&alias == &hero 为真时第三列显示 1。'],
      ['初始化局部变量','本行决定 target 是副本还是别名。相同的初值不能说明它们是同一对象。'],
      ['执行扣血','对比角色与局部生命，再尝试一个伤害大于当前生命的输入。']
    ],
    tests:[[80,25,55,55,1,25],[1,4,0,0,1,4],[25,25,0,0,1,25],[40,0,40,40,1,0],[100,120,0,0,1,120]],
    source(v) {
      const binding = v===0 ? 'auto' : 'auto&';
      const loss = v===1 ? 'target.hp -= damage;' : 'target.hp = std::max(0, target.hp - damage);';
      return `struct Actor { int hp; };

void demo(int hp, int damage) {
    Actor hero{hp}; // @0(hero.hp, -1, -1, damage)
    Actor& alias = hero; // @1(hero.hp, alias.hp, &alias == &hero, damage)
    ${binding} target = alias; // @2(hero.hp, target.hp, &target == &hero, damage)
    ${loss} // @3(hero.hp, target.hp, &target == &hero, damage)
}`;
    }
  },
  {
    id:'ptr', title:'指针与空目标', file:'healing',
    inputs:[['选择目标',0,2,0,['未选中','已倒下','存活']],['治疗量',1,80,20]],
    fields:['选中了队友','施法者生命','队友生命','触发次数'],
    options:['无目标则给自己','只检查指针','检查目标且存活'],
    events:[
      ['取得可选目标','0 代表未选中，1 代表选中倒下的队友，2 代表选中存活的队友。未选中时场上仍有一个队友。'],
      ['选择实际收件人','selected 是玩家的选择，recipient 是这段代码最终考虑治疗的对象。注意是否偷偷换了目标。'],
      ['执行治疗','这里只能在指针指向有效对象的分支中访问成员，治疗后生命上限为 100。'],
      ['检查副作用','同时检查施法者、队友和触发次数。被跳过的分支不会产生治疗事件。']
    ],
    tests:[[0,20,0,60,45,0],[1,15,1,60,0,0],[2,17,1,60,62,1],[2,70,1,60,100,1],[0,75,0,60,45,0],[1,80,1,60,0,0]],
    source(v) {
      const choose = v===0 ? 'selected ? selected : &caster' : 'selected';
      const guard = v===1 ? 'recipient' : 'recipient && recipient->hp > 0';
      return `struct Actor { int hp; };

void demo(int state, int heal) {
    Actor caster{60};
    Actor ally{state == 1 ? 0 : 45};
    int calls = 0;
    Actor* selected = state == 0 ? nullptr : &ally; // @0(selected != nullptr, caster.hp, ally.hp, calls)
    Actor* recipient = ${choose}; // @1(selected != nullptr, caster.hp, ally.hp, calls)
    if (${guard}) {
        recipient->hp = std::min(100, recipient->hp + heal);
        ++calls; // @2(selected != nullptr, caster.hp, ally.hp, calls)
    }
    // 统计真实的治疗次数 // @3(selected != nullptr, caster.hp, ally.hp, calls)
}`;
    }
  },
  {
    id:'vector', title:'元素与预留容量', file:'spawn_list',
    inputs:[['新单位数量',0,6,3],['起始编号',10,90,40]],
    fields:['已有元素','容量','首个编号','末尾编号'],
    options:['resize 后追加','reserve 后追加','花括号构造后追加'],
    events:[
      ['完成准备','size 表示已经构造的元素数。capacity 表示当前容量，具体增长策略取决于实现。空容器的首尾显示为横线。'],
      ['追加单位','每次 push_back 都在已有序列的末尾构造一个元素。观察第一次追加前是否已存在额外成员。'],
      ['提交列表','验证最终数量与首尾编号。容量只需足够，验收不会假设某种扩容倍数。']
    ],
    tests:[[3,40,3,null,40,42],[0,50,0,null,-1,-1],[1,11,1,null,11,11],[6,90,6,null,90,95],[2,10,2,null,10,11]],
    source(v) {
      const prepare = ['std::vector<int> ids;\n    ids.resize(count);','std::vector<int> ids;\n    ids.reserve(count);','std::vector<int> ids{count};'][v];
      return `void demo(int count, int first) {
    ${prepare} // @0(int(ids.size()), int(ids.capacity()), ids.empty() ? -1 : ids.front(), ids.empty() ? -1 : ids.back())
    for (int i = 0; i < count; ++i) {
        ids.push_back(first + i); // @1(int(ids.size()), int(ids.capacity()), ids.front(), ids.back())
    }
    // 交给生成系统 // @2(int(ids.size()), int(ids.capacity()), ids.empty() ? -1 : ids.front(), ids.empty() ? -1 : ids.back())
}`;
    }
  },

  {
    id:'scope', title:'作用域与 RAII', file:'upload_ticket',
    inputs:[['退出路径',0,2,1,['成功','数据无效','取消']],['已有占用',0,5,2]],
    fields:['当前占用','申请次数','归还次数','提交次数'],
    options:['只在末尾归还','让对象自动归还','只补无效数据分支'],
    events:[
      ['进入加载函数','初始占用属于其他任务。本次调用只负责自己取得的那一份。'],
      ['取得一个名额','占用和本次申请各增加一。这里模拟有限的上传名额。'],
      ['数据检查失败','函数要提前返回。观察返回调用者前有没有其他工作发生。'],
      ['处理取消','取消属于另一条出口。只修复无效数据那条路径还不够。'],
      ['提交本次上传','只有成功路径才会增加提交次数。'],
      ['归还一个名额','计数恢复。自动管理方案中，这一行只在 Ticket 的析构函数中执行。'],
      ['返回调用者','对照原始占用。每次取得一个名额就必须归还一个，成功与否只影响提交。']
    ],
    tests:[[1,2,2,1,1,0],[0,0,0,1,1,1],[2,5,5,1,1,0],[0,3,3,1,1,1],[2,0,0,1,1,0],[1,4,4,1,1,0]],
    source(v) {
      const token = v===1 ? `struct Ticket {
    Pool& pool;
    explicit Ticket(Pool& p) : pool(p) {
        acquire(pool);
    }
    ~Ticket() { giveBack(pool); }
    Ticket(const Ticket&) = delete;
    Ticket& operator=(const Ticket&) = delete;
};

` : '';
      const take = v===1 ? 'Ticket ticket(pool);' : 'acquire(pool);';
      const onError = v===2 ? '\n        giveBack(pool);' : '';
      const onDone = v===1 ? '' : '\n    giveBack(pool);';
      return `struct Pool {
    int busy;
    int issued = 0, closed = 0, sent = 0;
};

void acquire(Pool& p) {
    ++p.busy;
    ++p.issued; // @1(p.busy, p.issued, p.closed, p.sent)
}

void giveBack(Pool& p) {
    --p.busy;
    ++p.closed; // @5(p.busy, p.issued, p.closed, p.sent)
}

${token}void upload(Pool& pool, int reason) {
    ${take}
    if (reason == 1) { // @2(pool.busy, pool.issued, pool.closed, pool.sent)${onError}
        return;
    }
    if (reason == 2) { // @3(pool.busy, pool.issued, pool.closed, pool.sent)
        return;
    }
    ++pool.sent; // @4(pool.busy, pool.issued, pool.closed, pool.sent)${onDone}
}

void demo(int reason, int initial) {
    Pool pool{initial}; // @0(pool.busy, pool.issued, pool.closed, pool.sent)
    upload(pool, reason); // @6(pool.busy, pool.issued, pool.closed, pool.sent)
}`;
    }
  },
  {
    id:'move', title:'移动与唯一所有权', file:'inventory',
    inputs:[['道具充能',0,12,3],['每次回复',1,15,10]],
    fields:['宝箱持有','背包持有','原道具进包','可回复总量'],
    options:['只做移动转换','重新构造一个副本','移动赋值给背包'],
    events:[
      ['记录原道具身份','original 只借用地址作比较。道具由宝箱里的 unique_ptr 持有。'],
      ['执行交接操作','看哪一方仍持有对象。std::move 表达可被移动，真正的转移由接收者的移动操作完成。'],
      ['背包查询','分别核对所有权、对象身份和可用效果。只看回复量会漏掉复制出第二个道具的错误。']
    ],
    tests:[[3,10,0,1,1,30],[0,15,0,1,1,0],[1,1,0,1,1,1],[12,15,0,1,1,180],[7,3,0,1,1,21]],
    source(v) {
      const transfer = ['(void)std::move(chest);','bag = std::make_unique<Item>(*chest);','bag = std::move(chest);'][v];
      return `struct Item { int charges; };

void demo(int charges, int heal) {
    auto chest = std::make_unique<Item>(Item{charges});
    std::unique_ptr<Item> bag;
    const Item* original = chest.get(); // @0(bool(chest), bool(bag), bag.get() == original, -1)
    ${transfer} // @1(bool(chest), bool(bag), bag.get() == original, -1)
    const int total = bag ? bag->charges * heal : 0; // @2(bool(chest), bool(bag), bag.get() == original, total)
}`;
    }
  },
  {
    id:'capture', title:'延迟回调与捕获', file:'late_icon',
    inputs:[['发起时版本',1,6,3],['期间换绑次数',0,3,1]],
    fields:['请求记录','当前版本','图标编号','写入次数'],
    options:['全按引用捕获','请求值与实时版本','两个版本都按值捕获'],
    events:[
      ['记录请求','本次请求使用发起时的版本。图标 ID 等于 100 加这个版本。'],
      ['回调读取环境','这里显示 lambda 内部真正看到的两个值。与外部变量当前值对比。'],
      ['回调提交结果','只有两个版本相同时，才会进入这个分支。相同的值也可能来自错误的捕获时机。'],
      ['模拟换绑','回调尚未启动，外部当前版本已经更新。这里仍在同一个函数作用域内。'],
      ['复用请求变量','外部变量改作记录最新请求。旧闭包是否保留原来那一份？'],
      ['回调结束','旧请求必须放弃写入。此处前两列回到外部作用域，检查最后两列的副作用。']
    ],
    tests:[[3,1,4,4,0,0],[1,0,1,1,101,1],[6,3,9,9,0,0],[4,0,4,4,104,1],[5,2,7,7,0,0]],
    source(v) {
      const capture = ['[&]', '[requested, &version, &icon, &writes]', '[requested, version, &icon, &writes]'][v];
      return `void demo(int first, int changes) {
    int version = first;
    int icon = 0, writes = 0;
    int requested = version; // @0(requested, version, icon, writes)
    auto finish = ${capture}() { // @1(requested, version, icon, writes)
        if (requested == version) {
            icon = 100 + requested;
            ++writes; // @2(requested, version, icon, writes)
        }
    };

    version += changes; // @3(requested, version, icon, writes)
    requested = version; // @4(requested, version, icon, writes)
    finish(); // @5(requested, version, icon, writes)
}`;
    }
  },
  {
    id:'virtual', title:'虚函数与对象切片', file:'shield_rule',
    inputs:[['原始伤害',0,110,45],['护甲减免',0,60,12]],
    fields:['原始伤害','护甲值','实际扣血','剩余生命'],
    options:['基类按值接收','基类按引用接收','显式调用基类'],
    events:[
      ['构造护甲规则','调用者持有具体的 Armor 对象。初始生命为 100。'],
      ['进入基础规则','此分支没有采用护甲的减免算法。沿调用路径检查传参方式和函数名。'],
      ['进入护甲规则','执行派生类覆盖的行为。减免后的伤害不能为负。'],
      ['更新角色生命','只依据返回的扣血量更新一次。即使伤害超过生命也应保留真实的计算结果。']
    ],
    tests:[[45,12,45,12,33,67],[20,60,20,60,0,100],[25,0,25,0,25,75],[110,5,110,5,105,0],[0,8,0,8,0,100]],
    source(v) {
      const param = v===0 ? 'Rule rule' : 'const Rule& rule';
      const fn = v===2 ? 'rule.Rule::loss(raw)' : 'rule.loss(raw)';
      return `struct Rule {
    virtual ~Rule() = default;
    virtual int loss(int raw) const {
        const int value = raw; // @1(raw, -1, value, 100)
        return value;
    }
};

struct Armor final : Rule {
    int block;
    explicit Armor(int v) : block(v) {}
    int loss(int raw) const override {
        const int value = std::max(0, raw - block); // @2(raw, block, value, 100)
        return value;
    }
};

int apply(${param}, int raw) {
    return ${fn};
}

void demo(int raw, int block) {
    Armor armor(block); // @0(raw, block, -1, 100)
    const int damage = apply(armor, raw);
    const int hp = std::max(0, 100 - damage); // @3(raw, block, damage, hp)
}`;
    }
  },

  {
    id:'wave', title:'一帧内的新增与移除', file:'frame_members',
    inputs:[['帧初单位',1,6,3],['范围伤害',1,3,2]],
    fields:['已结算数','新生单位','容器成员','生命总和'],
    options:['按实时长度迭代','固定帧初名单','移除后继续递增'],
    events:[
      ['记下帧初状态','单位的初始生命依次是 1、2、3，重复排列。帧初成员各受一次伤害，这一帧生成的替补不应受击。'],
      ['处理当前成员','本次访问只修改这个单位。注意同一帧是否还处理到了替补，或者漏掉了移位的成员。'],
      ['生成替补','死亡的原始单位生成一个生命为 4 的替补。此处容器可能扩容，不能继续借用此前的元素地址。'],
      ['移除并压缩','当前下标之后的成员都向前移动一格。让下标再次递增，会跳过原本紧邻的单位。'],
      ['帧末清理','移除死亡单位。比较结算次数、替补数与生命总和，单独看最终成员数不足以判断。']
    ],
    tests:[[3,2,3,2,3,9],[1,1,1,1,1,4],[2,3,2,2,2,8],[4,1,4,2,4,11],[6,3,6,6,6,24],[5,2,5,4,5,17]],
    source(v) {
      const bound = v===1 ? 'start' : 'units.size()';
      const remove = v===2 ? `
            units.erase(units.begin() + i); // @3(done, born, int(units.size()), sumHp(units))` : '';
      return `struct Unit { int hp; bool original; };

int sumHp(const std::vector<Unit>& list) {
    int total = 0;
    for (const auto& u : list) total += u.hp;
    return total;
}

void demo(int count, int damage) {
    std::vector<Unit> units;
    for (int i = 0; i < count; ++i) {
        units.push_back({1 + i % 3, true});
    }
    int done = 0, born = 0;
    const auto start = units.size(); // @0(done, born, int(start), sumHp(units))
    for (std::size_t i = 0; i < ${bound}; ++i) {
        units[i].hp = std::max(0, units[i].hp - damage);
        ++done; // @1(done, born, int(units.size()), sumHp(units))
        if (units[i].original && units[i].hp == 0) {
            units.push_back({4, false});
            ++born; // @2(done, born, int(units.size()), sumHp(units))${remove}
        }
    }
    const auto dead = [](const Unit& u) { return u.hp == 0; };
    units.erase(std::remove_if(units.begin(), units.end(), dead),
                units.end()); // @4(done, born, int(units.size()), sumHp(units))
}`;
    }
  }
];

const includes = '#include <algorithm>\n#include <cstddef>\n#include <cstdio>\n#include <memory>\n#include <utility>\n#include <vector>\n';

/** 标记的是执行后可以观察到状态的语句。分支入口标记在进入该分支时记录。 */
function listing(unit, variant) {
  const lines = [];
  const probes = [];
  const built = [];
  for (const line of unit.source(variant).split('\n')) {
    const match = line.match(/^(.*?) \/\/ @(\d+)\((.*)\)$/);
    if (!match) {
      lines.push(line);
      built.push(line);
      continue;
    }
    const code = match[1];
    const tag = Number(match[2]);
    if (!unit.events[tag] || probes[tag]) throw Error(unit.id + ' 观测点错误 ' + tag);
    lines.push(code);
    probes[tag] = lines.length;
    built.push(code);
    let indent = code.match(/^\s*/)[0];
    if (code.endsWith('{')) indent += '    ';
    built.push(indent + 'observe(' + tag + ', ' + match[3] + ');');
  }
  return {lines, probes, built:built.join('\n')};
}

/** 独立文件只包含当前实现。本地编译后打印与网页同一时刻的变量值。 */
function standalone(unit, variant, input) {
  const note = '// ' + unit.title + ' · ' + unit.options[variant] + '\n// 观察点, ' + unit.fields.join(', ') + '\n';
  const watch = `void observe(int step, int a, int b, int c, int d) {
    std::printf("%d,%d,%d,%d,%d\\n", step, a, b, c, d);
}`;
  return note + includes + '\n' + watch + '\n\n' + listing(unit,variant).built +
    '\n\nint main() {\n    demo(' + input[0] + ', ' + input[1] + ');\n    return 0;\n}\n';
}

if (typeof module !== 'undefined') module.exports = { programs, includes, listing, standalone };
