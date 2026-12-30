/** 第 15 课 · TypeScript 参考端。使用整数状态，独立于渲染频率。 */
type ActorId = 'A' | 'B';

interface Target {
    id: ActorId;
    distance: number;
}

interface CombatState {
    hpA: number;
    hpB: number;
    seed: number;
}

/** 输入顺序可能不同，目标的第二排序键由规则明确指定。 */
function chooseTarget(a: Target, b: Target): ActorId {
    if (a.distance !== b.distance) {
        return a.distance < b.distance ? a.id : b.id;
    }
    return a.id < b.id ? a.id : b.id;
}

/** 执行一次逻辑攻击，返回该步结算后的 CSV 记录。 */
function attack(state: CombatState, tick: number): string {
    const a: Target = { id: 'A', distance: 2 };
    const b: Target = { id: 'B', distance: 2 };
    if (tick !== 5) {
        if (tick % 2 === 1) {
            a.distance = 1;
        } else {
            b.distance = 1;
        }
    }
    const target = chooseTarget(a, b);
    state.seed = (state.seed * 17 + 43) % 97;
    const damage = 3 + state.seed % 8;
    if (target === 'A') {
        state.hpA -= damage;
    } else {
        state.hpB -= damage;
    }
    return [tick, target, damage, state.hpA, state.hpB, state.seed].join(',');
}

/** 参考端不播放特效。运行两次时，状态重新初始化。 */
function replayReference(): string {
    const state: CombatState = { hpA: 80, hpB: 80, seed: 13 };
    const rows: string[] = ['tick,target,damage,hpA,hpB,seed'];
    for (let tick = 1; tick <= 10; tick++) {
        rows.push(attack(state, tick));
    }
    return rows.join('\n');
}

console.log(replayReference());
