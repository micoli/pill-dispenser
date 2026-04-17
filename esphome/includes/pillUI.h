#pragma once

#include <cstdint>
#include <cmath>
#include "lvgl.h"

namespace PillUI
{

struct StatusWidgets
{
    lv_obj_t* wifi;
    lv_obj_t* as5600;
    lv_obj_t* touch;
};

void draw_wheel(lv_obj_t* cv, int wheel_angle_deg);
void update_status_bars(bool wifi_ok, bool as5600_ok, bool touch_ok,
                        StatusWidgets home, StatusWidgets wheel,
                        StatusWidgets dispense, StatusWidgets mechanism);

// ── Implementation ──────────────────────────────────────────────────────────

namespace internal_
{
static constexpr uint32_t SILO_COLORS[] = {
    0xFF6B6B, 0xFF6B9D, 0xC44569, 0xFFA502,
    0xFD7272, 0xFDCB6E, 0x6C5CE7, 0x0984E3,
};

inline void draw_status_label(lv_obj_t* obj, const char* text, lv_color_t color)
{
    if (!obj) return;
    lv_label_set_text(obj, text);
    lv_obj_set_style_text_color(obj, color, 0);
}
}

inline void draw_wheel(lv_obj_t* cv, int wheel_angle_deg)
{
    if (!cv) return;

    const int cx = 100, cy = 60, rx = 80, ry = 50;
    const float PI = 3.14159265f;

    for (int pass = 0; pass < 2; pass++) {
        for (int i = 0; i < 8; i++) {
            float a = (wheel_angle_deg * PI / 180.0f) + i * PI / 4.0f;
            float ca = cosf(a), sa = sinf(a);
            bool is_front = (sa >= 0.0f);
            if (is_front != (pass == 1)) continue;

            int sx = cx + (int)(ca * rx);
            int sy = cy + (int)(sa * ry);
            float depth = (sa + 1.0f) / 2.0f;
            int sw = 9 + (int)(depth * 13);
            int sh = 6 + (int)(depth * 7);

            bool active = (fabsf(sa - 1.0f) < 0.18f);

            lv_draw_rect_dsc_t rd;
            lv_draw_rect_dsc_init(&rd);
            rd.radius = 3;
            rd.bg_opa = LV_OPA_COVER;
            if (active) {
                rd.bg_color = lv_color_hex(0x00C89E);
                rd.border_color = lv_color_hex(0xFFFF00);
                rd.border_width = 2;
                rd.border_opa = LV_OPA_COVER;
            } else {
                uint32_t base_hex = internal_::SILO_COLORS[i];
                float f = 0.3f + depth * 0.7f;
                uint8_t r = (uint8_t)(((base_hex >> 16) & 0xFF) * f);
                uint8_t g = (uint8_t)(((base_hex >> 8) & 0xFF) * f);
                uint8_t b = (uint8_t)((base_hex & 0xFF) * f);
                rd.bg_color = lv_color_make(r, g, b);
            }
            lv_canvas_draw_rect(cv, sx - sw / 2, sy - sh / 2, sw, sh, &rd);

            lv_draw_label_dsc_t td;
            lv_draw_label_dsc_init(&td);
            td.color = lv_color_white();
            td.opa = LV_OPA_COVER;
            td.font = &lv_font_montserrat_12;
            char num[3];
            snprintf(num, sizeof(num), "%d", i + 1);
            int ty = sy - sh / 2 - 14;
            if (ty < 0) ty = 0;
            lv_canvas_draw_text(cv, sx - 5, ty, 12, &td, num);
        }
    }

    lv_draw_rect_dsc_t hd;
    lv_draw_rect_dsc_init(&hd);
    hd.radius = LV_RADIUS_CIRCLE;
    hd.bg_color = lv_color_hex(0x447C8B);
    hd.bg_opa = LV_OPA_COVER;
    lv_canvas_draw_rect(cv, cx - 5, cy - 3, 10, 6, &hd);
}

inline void update_status_bars(bool wifi_ok, bool as5600_ok, bool touch_ok,
                               StatusWidgets home, StatusWidgets wheel,
                               StatusWidgets dispense, StatusWidgets mechanism)
{
    const char* wifi_text = wifi_ok ? "✅" : "⚠️";
    lv_color_t wifi_color = wifi_ok ? lv_color_hex(0x00C89E) : lv_color_hex(0xF5B05B);

    const char* as_text = as5600_ok ? "✅" : "❌";
    lv_color_t as_color = as5600_ok ? lv_color_hex(0x00C89E) : lv_color_hex(0x8f4657);

    const char* touch_text = touch_ok ? "✅" : "❌";
    lv_color_t touch_color = touch_ok ? lv_color_hex(0x00C89E) : lv_color_hex(0x8f4657);

    internal_::draw_status_label(home.wifi, wifi_text, wifi_color);
    internal_::draw_status_label(home.as5600, as_text, as_color);
    internal_::draw_status_label(home.touch, touch_text, touch_color);

    internal_::draw_status_label(wheel.wifi, wifi_text, wifi_color);
    internal_::draw_status_label(wheel.as5600, as_text, as_color);
    internal_::draw_status_label(wheel.touch, touch_text, touch_color);

    internal_::draw_status_label(dispense.wifi, wifi_text, wifi_color);
    internal_::draw_status_label(dispense.as5600, as_text, as_color);
    internal_::draw_status_label(dispense.touch, touch_text, touch_color);

    internal_::draw_status_label(mechanism.wifi, wifi_text, wifi_color);
    internal_::draw_status_label(mechanism.as5600, as_text, as_color);
    internal_::draw_status_label(mechanism.touch, touch_text, touch_color);
}

} // namespace PillUI
