// 第 19 课。先找到第一个少算的像素，再改 intersects，最后才读取计时结果。
#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <vector>

struct RGB { float r, g, b; };
struct Light { float x, y, radius; RGB color; };
struct Tile { int x0, y0, x1, y1; };  // 左下原点，循环使用半开区间

#ifdef USE_ANSWER
#include "answer.hpp"
#else
// 待审的 AI 提案。只要灯心不在块内，就跳过这盏灯。请改写这一处。
bool intersects(const Light& light, const Tile& tile) {
    return light.x >= tile.x0 && light.x < tile.x1 &&
           light.y >= tile.y0 && light.y < tile.y1;
}
#endif

struct Scene {
    int width, height, tileSize;
    std::vector<Light> lights;
};

// 两条路径共享同一公式。保持线性颜色，允许亮度超过 1。
RGB shade(float x, float y, const std::vector<Light>& lights) {
    RGB sum{};
    for (const Light& light : lights) {
        const float dx = x - light.x;
        const float dy = y - light.y;
        const float d2 = dx * dx + dy * dy;
        const float t = std::max(0.0f, 1.0f - d2 / (light.radius * light.radius));
        const float weight = t * t;
        sum.r += weight * light.color.r;
        sum.g += weight * light.color.g;
        sum.b += weight * light.color.b;
    }
    return sum;
}

struct Frame {
    std::vector<RGB> pixels;
    std::vector<Light> bucket;
    unsigned long long entries = 0;
    unsigned long long pixelTests = 0;

    explicit Frame(const Scene& s) : pixels(s.width * s.height) {
        bucket.reserve(s.lights.size());
    }

    void paint(int width, const Tile& tile, const std::vector<Light>& lights) {
        for (int y = tile.y0; y < tile.y1; ++y) {
            for (int x = tile.x0; x < tile.x1; ++x) {
                pixels[y * width + x] = shade(x + 0.5f, y + 0.5f, lights);
            }
        }
        const int area = (tile.x1 - tile.x0) * (tile.y1 - tile.y0);
        pixelTests += static_cast<unsigned long long>(area) * lights.size();
    }

    void render(const Scene& s, bool tiled) {
        entries = 0;
        pixelTests = 0;
        if (!tiled) {
            paint(s.width, {0, 0, s.width, s.height}, s.lights);
            return;
        }

        for (int y = 0; y < s.height; y += s.tileSize) {
            for (int x = 0; x < s.width; x += s.tileSize) {
                const int endX = std::min(x + s.tileSize, s.width);
                const int endY = std::min(y + s.tileSize, s.height);
                const Tile tile{x, y, endX, endY};
                bucket.clear();
                for (const Light& light : s.lights) {
                    if (intersects(light, tile)) {
                        bucket.push_back(light);
                    }
                }
                entries += bucket.size();
                paint(s.width, tile, bucket);
            }
        }
    }
};

// 逐像素比较和校验和均在计时区间外。两张图都要实际读回。
bool verify(const Scene& s, const Frame& full, const Frame& tiled, double& checksum) {
    int first = -1;
    float maxError = 0;
    double energy = 0;
    for (int i = 0; i < s.width * s.height; ++i) {
        const RGB a = full.pixels[i];
        const RGB b = tiled.pixels[i];
        const float dr = std::abs(a.r - b.r);
        const float dg = std::abs(a.g - b.g);
        const float db = std::abs(a.b - b.b);
        if (!std::isfinite(dr + dg + db)) {
            std::printf("Non-finite color at (%d,%d)\n", i % s.width, i / s.width);
            return false;
        }
        maxError = std::max({maxError, dr, dg, db});
        if (first < 0 && maxError > 1e-6f) first = i;
        energy += a.r + a.g + a.b + b.r + b.g + b.b;
    }
    checksum += energy;
    if (first >= 0) {
        const RGB a = full.pixels[first];
        const RGB b = tiled.pixels[first];
        std::printf("First mismatch (%d,%d)  A=(%.6f,%.6f,%.6f)  B=(%.6f,%.6f,%.6f)  max |delta|=%.7g\n",
                    first % s.width, first / s.width, a.r, a.g, a.b, b.r, b.g, b.b, maxError);
        return false;
    }
    return true;
}

bool checkScene(const Scene& s, unsigned long long expectedEntries, int x, int y, float expectedRed) {
    Frame full(s), tiled(s);
    full.render(s, false);
    tiled.render(s, true);
    std::printf("%dx%d  entries=%llu  pixel tests=%llu -> %llu\n",
                s.width, s.height, tiled.entries, full.pixelTests, tiled.pixelTests);
    double checksum = 0;
    if (!verify(s, full, tiled, checksum)) return false;
    // 两条路径共用 shade。单独核对手算值，防止两者恰好一起算错。
    const float red = full.pixels[y * s.width + x].r;
    if (std::abs(red - expectedRed) > 1e-6f) {
        std::printf("Manual check (%d,%d) expected R=%.7g, got %.7g\n", x, y, expectedRed, red);
        return false;
    }
    if (tiled.entries != expectedEntries) {
        std::printf("Expected %llu entries. Check circle vs. tile boundaries.\n", expectedEntries);
        return false;
    }
    return true;
}

bool test() {
    const Scene web{128, 128, 32, {
        {16, 16, 22, {1, 0.35f, 0.12f}},
        {66, 56, 24, {0.12f, 0.65f, 1}},
        {96, 96, 18, {0.65f, 0.30f, 1}},
        {118, 40, 28, {0.25f, 1, 0.60f}}
    }};
    if (!checkScene(web, 17, 32, 16, 0.19095455f)) return false;

    // 右侧和上侧有残块。第一盏灯的中心在屏幕外，两盏灯叠加可超过 1。
    const Scene edge{35, 33, 32, {
        {36, 32, 3, {1, 0, 0}},
        {34, 32, 1, {3, 0, 0}}
    }};
    if (!checkScene(edge, 4, 34, 32, 1.27160494f)) return false;
    if (!checkScene({9, 5, 4, {}}, 0, 0, 0, 0)) return false;

    const Tile tile{0, 0, 32, 32};
    const Light tangent{35, 16, 3, {1, 1, 1}};
    const Light cornerTangent{35, 36, 5, {1, 1, 1}};
    const Light nearCorner{35, 35, 4, {1, 1, 1}};
    const bool keepTangents = intersects(tangent, tile) && intersects(cornerTangent, tile);
    if (!keepTangents || intersects(nearCorner, tile)) {
        std::puts("Check exact tangency and corner distance.");
        return false;
    }
    return true;
}

constexpr int runs = 40;
using Samples = std::array<double, runs>;

double measure(const Scene& s, Frame& frame, bool tiled) {
    using Clock = std::chrono::steady_clock;
    const auto start = Clock::now();
    frame.render(s, tiled);
    const auto elapsed = Clock::now() - start;
    return std::chrono::duration<double, std::milli>(elapsed).count();
}

void report(const char* label, Samples times) {
    std::sort(times.begin(), times.end());
    const int p50 = (runs * 50 + 99) / 100 - 1;
    const int p95 = (runs * 95 + 99) / 100 - 1;
    std::printf("%s  P50 %.3f ms  P95 %.3f ms\n", label, times[p50], times[p95]);
}

bool benchmark(bool dense) {
    Scene s{192, 108, 16, {}};
    for (int i = 0; i < 64; ++i) {
        const float x = static_cast<float>((37 * i + 5) % s.width);
        const float y = static_cast<float>((23 * i + 7) % s.height);
        const float radius = dense ? 256.0f : 12.0f;
        s.lights.push_back({x, y, radius, {0.4f, 0.6f, 1}});
    }

    Frame full(s), tiled(s);
    Samples a{}, b{};
    double checksum = 0;
    for (int i = -6; i < runs; ++i) {
        // 每对输入一致。微移第一盏灯，避免反复计算完全相同的输出。
        s.lights[0].x = 5.0f + 0.125f * i;
        double fullMs, tiledMs;
        if (i % 2 == 0) {
            fullMs = measure(s, full, false);
            tiledMs = measure(s, tiled, true);
        } else {
            tiledMs = measure(s, tiled, true);
            fullMs = measure(s, full, false);
        }
        if (!verify(s, full, tiled, checksum)) return false;
        if (i >= 0) {
            a[i] = fullMs;
            b[i] = tiledMs;
        }
    }
    std::printf("\n%s  last entries=%llu  pixel tests=%llu -> %llu  bucket=%zu bytes  checksum=%.6f\n",
                dense ? "dense" : "sparse", tiled.entries, full.pixelTests, tiled.pixelTests,
                tiled.bucket.capacity() * sizeof(Light), checksum);
    report("all  ", a);
    report("tiled", b);
    return true;
}

int main() {
    if (!test()) return 1;
    std::puts("Checks passed. Max channel error <= 1e-6.");
    if (!benchmark(false)) return 1;
    if (!benchmark(true)) return 1;
    return 0;
}
