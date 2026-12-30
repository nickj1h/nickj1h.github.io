// 参考实现。对每一轴做夹取，找到块上离灯心最近的点。
bool intersects(const Light& light, const Tile& tile) {
    const float x = std::clamp(light.x, static_cast<float>(tile.x0), static_cast<float>(tile.x1));
    const float y = std::clamp(light.y, static_cast<float>(tile.y0), static_cast<float>(tile.y1));
    const float dx = light.x - x;
    const float dy = light.y - y;
    return dx * dx + dy * dy <= light.radius * light.radius;
}
