#pragma once

#include <optional>
#include <cmath>
#include <climits>

namespace PillMechanism
{

inline int silo_seek_step(std::optional<uint16_t> raw, float range_scale,
                          float target_deg, float tolerance_deg)
{
    if (!raw.has_value()) return INT_MIN;

    float current = raw.value() * as5600::RAW_TO_DEGREES * range_scale;
    float diff = target_deg - current;

    while (diff > 180.0f) diff -= 360.0f;
    while (diff < -180.0f) diff += 360.0f;

    if (fabsf(diff) <= tolerance_deg) return INT_MIN;

    return (int)(diff * (4096.0f / 360.0f));
}

} // namespace PillMechanism
