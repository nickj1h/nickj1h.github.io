// 使用 build.cjs 从 reference.ts 与 model.cpp 生成。请修改源文件。
"use strict";
/** 按位置创建帧零状态，之后的 ID 永远不复用。 */
function startActors(count) {
    const actors = [];
    for (let i = 0; i < count; i++) {
        actors.push({ id: i + 1, lane: i + 1, hp: 1 + i % 3 });
    }
    return actors;
}
/** 计算当前生命总和。 */
function sumHealth(actors) {
    let sum = 0;
    for (const actor of actors)
        sum += actor.hp;
    return sum;
}
/** 输入固定后，按每帧开始时的 ID 升序结算，下一帧才使用新的名单。 */
function referenceRun(count, inputs) {
    if (!Number.isInteger(count) || count < 1 || count > 6)
        throw Error('位置数超出范围');
    if (inputs.length < 1 || inputs.length > 6)
        throw Error('帧数超出范围');
    let actors = startActors(count);
    let nextId = count + 1;
    const events = [];
    for (let t = 0; t < inputs.length; t++) {
        const damage = inputs[t];
        const frame = t + 1;
        if (!Number.isInteger(damage) || damage < 1 || damage > 3)
            throw Error('伤害超出范围');
        events.push([frame, 0, 0, 0, actors.length, sumHealth(actors), damage]);
        const next = [];
        for (const actor of actors) {
            const hp = Math.max(0, actor.hp - damage);
            events.push([frame, 1, actor.id, actor.lane, actor.hp, hp, damage]);
            if (hp > 0) {
                next.push({ id: actor.id, lane: actor.lane, hp });
            }
            else {
                next.push({ id: nextId, lane: actor.lane, hp: 4 });
                events.push([frame, 2, nextId, actor.lane, 0, 4, actor.id]);
                nextId++;
            }
        }
        next.sort((a, b) => a.id - b.id);
        actors = next;
        events.push([frame, 3, 0, 0, actors.length, sumHealth(actors), damage]);
    }
    return events;
}

const cppFile = "// Client Lab · 战斗回放练习。一次输入等于一个逻辑帧。\n// 策略 0 是初始故障，1 是固定帧初人数，2 边走边删，3 反向处理。\n// 记录的列为 frame,kind,id,lane,before,after,source。\n// kind 1 是受击，source 为伤害。kind 2 是替补登场，source 为上一名角色的 ID。\n// kind 0 和 3 是帧开始与结束，before 和 after 分别记录人数和生命总和。\n#ifdef LAB_WEB\nextern \"C\" void emit(int frame, int kind, int id, int lane, int before, int after, int source);\n#else\n#include <cstdio>\nvoid emit(int frame, int kind, int id, int lane, int before, int after, int source) {\n    std::printf(\"%d,%d,%d,%d,%d,%d,%d\\n\", frame, kind, id, lane, before, after, source);\n}\n#endif\n\nstruct Actor {\n    int id;\n    int lane;\n    int hp;\n};\n\n// 最多 6 个位置。每个位置同一帧最多新增一个 4 点生命的替补，伤害上限为 3。\nstruct Battle {\n    Actor actors[12];\n    int size;\n    int nextId;\n};\n\nint totalHp(const Battle& battle) {\n    int total = 0;\n    for (int i = 0; i < battle.size; ++i) total += battle.actors[i].hp;\n    return total;\n}\n\nvoid eraseAt(Battle& battle, int i) {\n    for (int j = i; j + 1 < battle.size; ++j) {\n        battle.actors[j] = battle.actors[j + 1];\n    }\n    --battle.size;\n}\n\n// 观察者只接收整数，不参与修改战斗。\nvoid hit(Battle& battle, int i, int frame, int damage) {\n    Actor& actor = battle.actors[i];\n    const int before = actor.hp;\n    actor.hp -= damage;\n    if (actor.hp < 0) actor.hp = 0;\n    emit(frame, 1, actor.id, actor.lane, before, actor.hp, damage);\n    if (actor.hp == 0) {\n        Actor fresh{battle.nextId, actor.lane, 4};\n        ++battle.nextId;\n        battle.actors[battle.size] = fresh;\n        ++battle.size;\n        emit(frame, 2, fresh.id, fresh.lane, 0, fresh.hp, actor.id);\n    }\n}\n\nvoid step(Battle& battle, int strategy, int frame, int damage) {\n    const int initial = battle.size;\n    emit(frame, 0, 0, 0, initial, totalHp(battle), damage);\n\n    // 练习区。先比较循环的上界，然后观察移除成员的时机。\n    if (strategy == 3) {\n        for (int i = initial - 1; i >= 0; --i) {\n            hit(battle, i, frame, damage);\n        }\n    } else {\n        for (int i = 0; i < (strategy == 1 ? initial : battle.size); ++i) {\n            hit(battle, i, frame, damage);\n            if (strategy == 2 && battle.actors[i].hp == 0) {\n                eraseAt(battle, i);\n            }\n        }\n    }\n\n    // 帧末稳定压缩。保留幸存者和替补之间的相对顺序。\n    int kept = 0;\n    for (int i = 0; i < battle.size; ++i) {\n        if (battle.actors[i].hp > 0) {\n            battle.actors[kept] = battle.actors[i];\n            ++kept;\n        }\n    }\n    battle.size = kept;\n    emit(frame, 3, 0, 0, kept, totalHp(battle), damage);\n}\n\nextern \"C\" void simulate(int strategy, int count, int length,\n                         int d1, int d2, int d3, int d4, int d5, int d6) {\n    if (count < 1 || count > 6 || length < 1 || length > 6) return;\n    if (strategy < 0 || strategy > 3) return;\n    const int inputs[6] = {d1, d2, d3, d4, d5, d6};\n    for (int i = 0; i < length; ++i) {\n        if (inputs[i] < 1 || inputs[i] > 3) return;\n    }\n    Battle battle;\n    battle.nextId = count + 1;\n    battle.size = count;\n    for (int i = 0; i < count; ++i) {\n        battle.actors[i] = Actor{i + 1, i + 1, 1 + i % 3};\n    }\n    for (int t = 0; t < length; ++t) {\n        step(battle, strategy, t + 1, inputs[t]);\n    }\n}\n\n#ifndef LAB_WEB\nint main() {\n    std::printf(\"frame,kind,id,lane,before,after,source\\n\");\n    // 参数依次为策略、位置数、帧数和最多 6 帧的伤害。末尾未使用的值填 0。\n    simulate(0, 3, 3, 2, 1, 2, 0, 0, 0);\n    return 0;\n}\n#endif\n";
const tsFile = "/** 单位身份稳定。位置由替补继承，数组下标可以改变。 */\ninterface ReplayUnit {\n    id: number;\n    lane: number;\n    hp: number;\n}\n\ntype CombatEvent = [number, number, number, number, number, number, number];\n\n/** 按位置创建帧零状态，之后的 ID 永远不复用。 */\nfunction startActors(count: number): ReplayUnit[] {\n    const actors: ReplayUnit[] = [];\n    for (let i = 0; i < count; i++) {\n        actors.push({id:i+1, lane:i+1, hp:1+i%3});\n    }\n    return actors;\n}\n\n/** 计算当前生命总和。 */\nfunction sumHealth(actors: ReplayUnit[]): number {\n    let sum = 0;\n    for (const actor of actors) sum += actor.hp;\n    return sum;\n}\n\n/** 输入固定后，按每帧开始时的 ID 升序结算，下一帧才使用新的名单。 */\nfunction referenceRun(count: number, inputs: number[]): CombatEvent[] {\n    if (!Number.isInteger(count) || count < 1 || count > 6) throw Error('位置数超出范围');\n    if (inputs.length < 1 || inputs.length > 6) throw Error('帧数超出范围');\n    let actors = startActors(count);\n    let nextId = count + 1;\n    const events: CombatEvent[] = [];\n    for (let t = 0; t < inputs.length; t++) {\n        const damage = inputs[t];\n        const frame = t + 1;\n        if (!Number.isInteger(damage) || damage < 1 || damage > 3) throw Error('伤害超出范围');\n        events.push([frame, 0, 0, 0, actors.length, sumHealth(actors), damage]);\n        const next: ReplayUnit[] = [];\n        for (const actor of actors) {\n            const hp = Math.max(0, actor.hp - damage);\n            events.push([frame, 1, actor.id, actor.lane, actor.hp, hp, damage]);\n            if (hp > 0) {\n                next.push({id:actor.id, lane:actor.lane, hp});\n            } else {\n                next.push({id:nextId, lane:actor.lane, hp:4});\n                events.push([frame, 2, nextId, actor.lane, 0, 4, actor.id]);\n                nextId++;\n            }\n        }\n        next.sort((a,b)=>a.id-b.id);\n        actors = next;\n        events.push([frame, 3, 0, 0, actors.length, sumHealth(actors), damage]);\n    }\n    return events;\n}\n";
const imageData = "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";
if (typeof module!=="undefined") module.exports={referenceRun,startActors,cppFile,tsFile,imageData};
