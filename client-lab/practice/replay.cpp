// 第 15 课 · C++17 调试起点，故意保留两处会改变回放结果的错误。
// 目标是使十步结算均与参考端相同。保留特效和传入候选的顺序。
#include <cstdio>

struct Target {
    char id;
    int distance;
};

struct RandomStream {
    int seed;
    int next() {
        seed = (seed * 17 + 43) % 97;
        return seed;
    }
};

struct CombatState {
    int hpA = 80;
    int hpB = 80;
    RandomStream combat{13};
    RandomStream visual{31};
    int sparkCount = 0;
};

char chooseTarget(const Target& first, const Target& second) {
    if (first.distance <= second.distance) {
        return first.id;
    }
    return second.id;
}

void playEffect(CombatState& state) {
    state.sparkCount = 1 + state.combat.next() % 5;
}

void attack(CombatState& state, int tick) {
    Target a{'A', 2};
    Target b{'B', 2};
    if (tick != 5) {
        if (tick % 2 == 1) {
            a.distance = 1;
        } else {
            b.distance = 1;
        }
    }

    // 模拟客户端容器与参考端的遍历顺序相反。
    const char target = chooseTarget(b, a);
    const int damage = 3 + state.combat.next() % 8;
    if (target == 'A') {
        state.hpA -= damage;
    } else {
        state.hpB -= damage;
    }
    std::printf("%d,%c,%d,%d,%d,%d\n", tick, target, damage, state.hpA, state.hpB, state.combat.seed);
}

int main() {
    CombatState state;
    std::printf("tick,target,damage,hpA,hpB,seed\n");
    for (int tick = 1; tick <= 10; ++tick) {
        if (tick == 3) {
            playEffect(state);
        }
        attack(state, tick);
    }
    return state.sparkCount > 0 ? 0 : 1;
}
