#pragma once
#include "lvgl.h"
#include "qrcode.h"

namespace PillQR {

static lv_obj_t* s_canvas = nullptr;

static void display_func_(esp_qrcode_handle_t qr) {
    if (!s_canvas) return;
    int size = esp_qrcode_get_size(qr);
    int scale = 160 / (size + 4);
    if (scale < 1) scale = 1;
    int off = (160 - size * scale) / 2;
    lv_canvas_fill_bg(s_canvas, lv_color_white(), LV_OPA_COVER);
    lv_draw_rect_dsc_t rd;
    lv_draw_rect_dsc_init(&rd);
    rd.bg_color = lv_color_black();
    rd.border_width = 0;
    rd.radius = 0;
    for (int y = 0; y < size; y++)
        for (int x = 0; x < size; x++)
            if (esp_qrcode_get_module(qr, x, y))
                lv_canvas_draw_rect(s_canvas, off + x * scale, off + y * scale, scale, scale, &rd);
}

inline void render_qr(lv_obj_t* cv, const char* url) {
    s_canvas = cv;
    esp_qrcode_config_t cfg;
    cfg.display_func = display_func_;
    cfg.max_qrcode_version = 10;
    cfg.qrcode_ecc_level = ESP_QRCODE_ECC_LOW;
    esp_qrcode_generate(&cfg, url);
    s_canvas = nullptr;
}

inline void render_ap_qr(lv_obj_t* cv, const char* ssid, const char* password) {
    char uri[256];
    snprintf(uri, sizeof(uri), "WIFI:T:WPA;S:%s;P:%s;;", ssid, password);
    render_qr(cv, uri);
}

} // namespace PillQR
