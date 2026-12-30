// Client Lab · 战斗回放练习。一次输入等于一个逻辑帧。
// 策略 0 是初始故障，1 是固定帧初人数，2 边走边删，3 反向处理。
// 记录的列为 frame,kind,id,lane,before,after,source。
// kind 1 是受击，source 为伤害。kind 2 是替补登场，source 为上一名角色的 ID。
// kind 0 和 3 是帧开始与结束，before 和 after 分别记录人数和生命总和。
#ifdef LAB_WEB
extern "C" void emit(int frame, int kind, int id, int lane, int before, int after, int source);
#else
#include <cstdio>
void emit(int frame, int kind, int id, int lane, int before, int after, int source) {
    std::printf("%d,%d,%d,%d,%d,%d,%d\n", frame, kind, id, lane, before, after, source);
}
#endif

struct Actor {
    int id;
    int lane;
    int hp;
};

// 最多 6 个位置。每个位置同一帧最多新增一个 4 点生命的替补，伤害上限为 3。
struct Battle {
    Actor actors[12];
    int size;
    int nextId;
};

int totalHp(const Battle& battle) {
    int total = 0;
    for (int i = 0; i < battle.size; ++i) total += battle.actors[i].hp;
    return total;
}

void eraseAt(Battle& battle, int i) {
    for (int j = i; j + 1 < battle.size; ++j) {
        battle.actors[j] = battle.actors[j + 1];
    }
    --battle.size;
}

// 观察者只接收整数，不参与修改战斗。
void hit(Battle& battle, int i, int frame, int damage) {
    Actor& actor = battle.actors[i];
    const int before = actor.hp;
    actor.hp -= damage;
    if (actor.hp < 0) actor.hp = 0;
    emit(frame, 1, actor.id, actor.lane, before, actor.hp, damage);
    if (actor.hp == 0) {
        Actor fresh{battle.nextId, actor.lane, 4};
        ++battle.nextId;
        battle.actors[battle.size] = fresh;
        ++battle.size;
        emit(frame, 2, fresh.id, fresh.lane, 0, fresh.hp, actor.id);
    }
}

void step(Battle& battle, int strategy, int frame, int damage) {
    const int initial = battle.size;
    emit(frame, 0, 0, 0, initial, totalHp(battle), damage);

    // 练习区。先比较循环的上界，然后观察移除成员的时机。
    if (strategy == 3) {
        for (int i = initial - 1; i >= 0; --i) {
            hit(battle, i, frame, damage);
        }
    } else {
        for (int i = 0; i < (strategy == 1 ? initial : battle.size); ++i) {
            hit(battle, i, frame, damage);
            if (strategy == 2 && battle.actors[i].hp == 0) {
                eraseAt(battle, i);
            }
        }
    }

    // 帧末稳定压缩。保留幸存者和替补之间的相对顺序。
    int kept = 0;
    for (int i = 0; i < battle.size; ++i) {
        if (battle.actors[i].hp > 0) {
            battle.actors[kept] = battle.actors[i];
            ++kept;
        }
    }
    battle.size = kept;
    emit(frame, 3, 0, 0, kept, totalHp(battle), damage);
}

extern "C" void simulate(int strategy, int count, int length,
                         int d1, int d2, int d3, int d4, int d5, int d6) {
    if (count < 1 || count > 6 || length < 1 || length > 6) return;
    if (strategy < 0 || strategy > 3) return;
    const int inputs[6] = {d1, d2, d3, d4, d5, d6};
    for (int i = 0; i < length; ++i) {
        if (inputs[i] < 1 || inputs[i] > 3) return;
    }
    Battle battle;
    battle.nextId = count + 1;
    battle.size = count;
    for (int i = 0; i < count; ++i) {
        battle.actors[i] = Actor{i + 1, i + 1, 1 + i % 3};
    }
    for (int t = 0; t < length; ++t) {
        step(battle, strategy, t + 1, inputs[t]);
    }
}

#ifndef LAB_WEB
int main() {
    std::printf("frame,kind,id,lane,before,after,source\n");
    // 参数依次为策略、位置数、帧数和最多 6 帧的伤害。末尾未使用的值填 0。
    simulate(0, 3, 3, 2, 1, 2, 0, 0, 0);
    return 0;
}
#endif
