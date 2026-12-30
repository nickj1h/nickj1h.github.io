/** 单位身份稳定。位置由替补继承，数组下标可以改变。 */
interface ReplayUnit {
    id: number;
    lane: number;
    hp: number;
}

type CombatEvent = [number, number, number, number, number, number, number];

/** 按位置创建帧零状态，之后的 ID 永远不复用。 */
function startActors(count: number): ReplayUnit[] {
    const actors: ReplayUnit[] = [];
    for (let i = 0; i < count; i++) {
        actors.push({id:i+1, lane:i+1, hp:1+i%3});
    }
    return actors;
}

/** 计算当前生命总和。 */
function sumHealth(actors: ReplayUnit[]): number {
    let sum = 0;
    for (const actor of actors) sum += actor.hp;
    return sum;
}

/** 输入固定后，按每帧开始时的 ID 升序结算，下一帧才使用新的名单。 */
function referenceRun(count: number, inputs: number[]): CombatEvent[] {
    if (!Number.isInteger(count) || count < 1 || count > 6) throw Error('位置数超出范围');
    if (inputs.length < 1 || inputs.length > 6) throw Error('帧数超出范围');
    let actors = startActors(count);
    let nextId = count + 1;
    const events: CombatEvent[] = [];
    for (let t = 0; t < inputs.length; t++) {
        const damage = inputs[t];
        const frame = t + 1;
        if (!Number.isInteger(damage) || damage < 1 || damage > 3) throw Error('伤害超出范围');
        events.push([frame, 0, 0, 0, actors.length, sumHealth(actors), damage]);
        const next: ReplayUnit[] = [];
        for (const actor of actors) {
            const hp = Math.max(0, actor.hp - damage);
            events.push([frame, 1, actor.id, actor.lane, actor.hp, hp, damage]);
            if (hp > 0) {
                next.push({id:actor.id, lane:actor.lane, hp});
            } else {
                next.push({id:nextId, lane:actor.lane, hp:4});
                events.push([frame, 2, nextId, actor.lane, 0, 4, actor.id]);
                nextId++;
            }
        }
        next.sort((a,b)=>a.id-b.id);
        actors = next;
        events.push([frame, 3, 0, 0, actors.length, sumHealth(actors), damage]);
    }
    return events;
}
