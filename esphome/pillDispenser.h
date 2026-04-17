#pragma once

#include <string>
#include <atomic>
#include <map>
#include "nvs_flash.h"
#include "nvs.h"
#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/semphr.h"
#include "esphome/components/web_server_idf/web_server_idf.h"
#include "esphome/components/web_server_base/web_server_base.h"

namespace pillDispenser
{

static const char* TAG = "pill_data";
static const char* NVS_NS = "pill";

static const char* DEFAULT_SILOS =
    "[{\"id\":0,\"medication_id\":null}"
    ",{\"id\":1,\"medication_id\":null}"
    ",{\"id\":2,\"medication_id\":null}"
    ",{\"id\":3,\"medication_id\":null}"
    ",{\"id\":4,\"medication_id\":null}"
    ",{\"id\":5,\"medication_id\":null}"
    ",{\"id\":6,\"medication_id\":null}"
    ",{\"id\":7,\"medication_id\":null}]";

std::string patients_json      = "[]";
std::string medications_json   = "[]";
std::string silos_json         = DEFAULT_SILOS;
std::string prescriptions_json = "[]";

std::atomic<bool> refresh_needed{false};
SemaphoreHandle_t cache_mutex = nullptr;

// ── NVS helpers ─────────────────────────────────────────────────────────────

static std::string nvs_read(const char* key, const char* def_val)
{
    nvs_handle_t h;
    if (nvs_open(NVS_NS, NVS_READONLY, &h) != ESP_OK) return def_val;
    size_t sz = 0;
    if (nvs_get_str(h, key, nullptr, &sz) != ESP_OK) {
        nvs_close(h);
        return def_val;
    }
    std::string result(sz, '\0');
    nvs_get_str(h, key, result.data(), &sz);
    nvs_close(h);
    while (!result.empty() && result.back() == '\0') result.pop_back();
    return result;
}

static void nvs_save(const char* key, const std::string& val)
{
    nvs_handle_t h;
    if (nvs_open(NVS_NS, NVS_READWRITE, &h) != ESP_OK) return;
    nvs_set_str(h, key, val.c_str());
    nvs_commit(h);
    nvs_close(h);
}

// ── AsyncWebHandler ──────────────────────────────────────────────────────────
// Handles GET/POST/OPTIONS on /data/{patients,medications,silos,prescriptions}
// Registered on ESPHome's existing web server (port 80) — no second httpd.

class PillDataHandler : public esphome::web_server_idf::AsyncWebHandler
{
public:
    bool canHandle(AsyncWebServerRequest* req) const override
    {
        // Use deprecated url() — simpler than url_to() span dance, same result
#pragma GCC diagnostic push
#pragma GCC diagnostic ignored "-Wdeprecated-declarations"
        const std::string u = req->url();
#pragma GCC diagnostic pop
        return u == "/data/patients"      || u == "/data/medications" ||
               u == "/data/silos"         || u == "/data/prescriptions";
    }

    bool isRequestHandlerTrivial() const override
    {
        return false;
    }

    void handleRequest(AsyncWebServerRequest* req) override
    {
#pragma GCC diagnostic push
#pragma GCC diagnostic ignored "-Wdeprecated-declarations"
        const std::string url = req->url();
#pragma GCC diagnostic pop
        const auto method = req->method();

        if (method == HTTP_OPTIONS) {
            req->send(200, "text/plain", "");
            return;
        }

        // Resolve entity
        struct Entity {
            std::string* cache;
            const char* nvs_key;
        };
        Entity ent{nullptr, nullptr};
        if      (url == "/data/patients")      {
            ent = {&patients_json,      "patients"};
        }
        else if (url == "/data/medications")   {
            ent = {&medications_json,   "medications"};
        }
        else if (url == "/data/silos")         {
            ent = {&silos_json,         "silos"};
        }
        else if (url == "/data/prescriptions") {
            ent = {&prescriptions_json, "pres"};
        }

        if (!ent.cache) {
            req->send(404);
            return;
        }

        if (method == HTTP_GET) {
            std::string copy;
            if (xSemaphoreTake(cache_mutex, pdMS_TO_TICKS(100)) == pdTRUE) {
                copy = *ent.cache;
                xSemaphoreGive(cache_mutex);
            }
            req->send(200, "application/json", copy.c_str());

        }
        else if (method == HTTP_POST) {
            std::string body;
            size_t len = req->contentLength();
            if (len > 0) {
                body.resize(len);
                int ret = httpd_req_recv(*req, body.data(), len);
                if (ret < 0) body.clear();
                else body.resize(ret);
            }

            xSemaphoreTake(cache_mutex, portMAX_DELAY);
            *ent.cache = body;
            xSemaphoreGive(cache_mutex);

            nvs_save(ent.nvs_key, body);
            refresh_needed.store(true, std::memory_order_relaxed);
            req->send(200, "application/json", "{\"ok\":true}");
        }
    }

};

// ── get_silo_label ───────────────────────────────────────────────────────────

std::string get_silo_label(int wheel_angle_deg)
{
    std::string s_json, m_json;
    if (xSemaphoreTake(cache_mutex, pdMS_TO_TICKS(200)) == pdTRUE) {
        s_json = silos_json;
        m_json = medications_json;
        xSemaphoreGive(cache_mutex);
    }

    JsonDocument s_doc, m_doc;
    deserializeJson(s_doc, s_json.c_str());
    deserializeJson(m_doc, m_json.c_str());

    std::map<std::string, std::string> med_names;
    for (JsonObject m : m_doc.as<JsonArray>())
        med_names[m["id"].as<std::string>()] = m["name"].as<std::string>();

    int silo_idx = ((2 - (int)round(wheel_angle_deg / 45.0f)) % 8 + 8) % 8;
    std::string silo_label = "Silo " + std::to_string(silo_idx + 1);

    for (JsonObject s : s_doc.as<JsonArray>()) {
        if (s["id"].as<int>() == silo_idx) {
            std::string mid = s["medication_id"].isNull() ? "" : s["medication_id"].as<std::string>();
            if (!mid.empty() && med_names.count(mid))
                silo_label += " - " + med_names[mid];
            else
                silo_label += " - Vide";
            break;
        }
    }

    return silo_label;
}

// ── get_dispense_content ──────────────────────────────────────────────────────

std::string get_dispense_content(const std::string& patients_json,
                                 const std::string& medications_json,
                                 const std::string& silos_json,
                                 const std::string& prescriptions_json)
{
    JsonDocument p_doc, m_doc, s_doc, pr_doc;
    deserializeJson(p_doc, patients_json.c_str());
    deserializeJson(m_doc, medications_json.c_str());
    deserializeJson(s_doc, silos_json.c_str());
    deserializeJson(pr_doc, prescriptions_json.c_str());

    std::map<std::string, std::string> pat_names, med_names;
    for (JsonObject p : p_doc.as<JsonArray>())
        pat_names[p["id"].as<std::string>()] = p["name"].as<std::string>();
    for (JsonObject m : m_doc.as<JsonArray>())
        med_names[m["id"].as<std::string>()] = m["name"].as<std::string>();

    std::map<std::string, int> med_silo;
    for (JsonObject s : s_doc.as<JsonArray>()) {
        std::string mid = s["medication_id"].isNull() ? "" : s["medication_id"].as<std::string>();
        if (!mid.empty()) med_silo[mid] = s["id"].as<int>();
    }

    std::map<std::string, std::vector<std::string>> by_patient;
    for (JsonObject pr : pr_doc.as<JsonArray>()) {
        if (!pr["enabled"].as<bool>()) continue;
        std::string pid = pr["patient_id"].as<std::string>();
        std::string mid = pr["medication_id"].as<std::string>();
        std::string mname = med_names.count(mid) ? med_names[mid] : "?";
        std::string entry = "  " + mname;
        if (med_silo.count(mid)) entry += " (s" + std::to_string(med_silo[mid]) + ")";
        by_patient[pid].push_back(entry);
    }

    std::string text;
    for (auto &[pid, meds] : by_patient) {
        std::string pname = pat_names.count(pid) ? pat_names[pid] : "?";
        text += pname + "\n";
        for (auto &e : meds) text += e + "\n";
    }
    if (text.empty()) text = "Aucune prescription";

    return text;
}

// ── draw_wheel ───────────────────────────────────────────────────────────────

void draw_wheel(lv_obj_t *cv, int wheel_angle_deg)
{
    const int W = 200, H = 120;
    const int cx = W / 2, cy = H / 2;
    const int rx = 80, ry = 25;
    const float PI = 3.14159265f;

    // Charger les couleurs des médicaments par silo
    std::string s_json, m_json;
    if (xSemaphoreTake(cache_mutex, pdMS_TO_TICKS(100)) == pdTRUE) {
        s_json = silos_json;
        m_json = medications_json;
        xSemaphoreGive(cache_mutex);
    }

    // medication_id → couleur hex (uint32_t RGB)
    std::map<std::string, uint32_t> med_colors;
    {
        JsonDocument m_doc;
        deserializeJson(m_doc, m_json.c_str());
        for (JsonObject m : m_doc.as<JsonArray>()) {
            std::string mid = m["id"].as<std::string>();
            std::string col_s = m["color"].isNull() ? "" : m["color"].as<std::string>();
            uint32_t col = 0x2a5a7a;
            if (col_s.size() >= 7) {
                unsigned int hex = 0;
                sscanf(col_s.c_str() + 1, "%06x", &hex);
                col = (uint32_t)hex;
            }
            med_colors[mid] = col;
        }
    }

    // silo_id → couleur de base
    uint32_t silo_colors[8];
    for (int k = 0; k < 8; k++) silo_colors[k] = 0x2a5a7a;
    {
        JsonDocument s_doc;
        deserializeJson(s_doc, s_json.c_str());
        for (JsonObject s : s_doc.as<JsonArray>()) {
            int sid = s["id"].as<int>();
            if (sid < 0 || sid >= 8) continue;
            std::string mid = s["medication_id"].isNull() ? "" : s["medication_id"].as<std::string>();
            if (!mid.empty() && med_colors.count(mid))
                silo_colors[sid] = med_colors[mid];
        }
    }

    lv_canvas_fill_bg(cv, lv_color_hex(0x203040), LV_OPA_COVER);

    // Ellipse rim : 72 segments de 5°, couleur proportionnelle à la profondeur
    {
        lv_draw_line_dsc_t ld;
        lv_draw_line_dsc_init(&ld);
        ld.width = 2;
        ld.opa = LV_OPA_COVER;
        int px = cx + rx, py = cy;
        for (int deg = 5; deg <= 360; deg += 5) {
            float a = deg * PI / 180.0f;
            int nx = cx + (int)(cosf(a) * rx);
            int ny = cy + (int)(sinf(a) * ry);
            float d = (sinf(a) + 1.0f) / 2.0f;
            uint8_t br = (uint8_t)(50 + d * 90);
            ld.color = lv_color_make((uint8_t)(br / 5), (uint8_t)(br / 2), br);
            lv_point_t pts[2] = {{(lv_coord_t)px, (lv_coord_t)py}, {(lv_coord_t)nx, (lv_coord_t)ny}};
            lv_canvas_draw_line(cv, pts, 2, &ld);
            px = nx;
            py = ny;
        }
    }

    // 8 slots : passe 0 = arrière (sin<0), passe 1 = avant (sin>=0)
    float base = wheel_angle_deg * PI / 180.0f;
    for (int pass = 0; pass < 2; pass++) {
        for (int i = 0; i < 8; i++) {
            float a = base + i * PI / 4.0f;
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
            }
            else {
                uint32_t base_hex = silo_colors[i];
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

    // Moyeu central
    {
        lv_draw_rect_dsc_t hd;
        lv_draw_rect_dsc_init(&hd);
        hd.radius = LV_RADIUS_CIRCLE;
        hd.bg_color = lv_color_hex(0x447C8B);
        hd.bg_opa = LV_OPA_COVER;
        lv_canvas_draw_rect(cv, cx - 5, cy - 3, 10, 6, &hd);
    }
}

// ── Status bar helpers ──────────────────────────────────────────────────────────

static void update_status_label(lv_obj_t* obj, const char* text, lv_color_t color)
{
    if (!obj) return;
    lv_label_set_text(obj, text);
    lv_obj_set_style_text_color(obj, color, 0);
}

static void update_status_labels(
    const char* wifi_text, lv_color_t wifi_color,
    const char* as_text,   lv_color_t as_color,
    const char* touch_text, lv_color_t touch_color,
    lv_obj_t* lbl_wifi_home,   lv_obj_t* lbl_as_home,   lv_obj_t* lbl_touch_home,
    lv_obj_t* lbl_wifi_wheel,  lv_obj_t* lbl_as_wheel,  lv_obj_t* lbl_touch_wheel,
    lv_obj_t* lbl_wifi_disp,   lv_obj_t* lbl_as_disp,   lv_obj_t* lbl_touch_disp,
    lv_obj_t* lbl_wifi_mech,   lv_obj_t* lbl_as_mech,   lv_obj_t* lbl_touch_mech
)
{
    update_status_label(lbl_wifi_home,  wifi_text,  wifi_color);
    update_status_label(lbl_as_home,    as_text,    as_color);
    update_status_label(lbl_touch_home, touch_text, touch_color);
    update_status_label(lbl_wifi_wheel,  wifi_text,  wifi_color);
    update_status_label(lbl_as_wheel,    as_text,    as_color);
    update_status_label(lbl_touch_wheel, touch_text, touch_color);
    update_status_label(lbl_wifi_disp,   wifi_text,  wifi_color);
    update_status_label(lbl_as_disp,     as_text,    as_color);
    update_status_label(lbl_touch_disp,  touch_text, touch_color);
    update_status_label(lbl_wifi_mech,   wifi_text,  wifi_color);
    update_status_label(lbl_as_mech,     as_text,    as_color);
    update_status_label(lbl_touch_mech,  touch_text, touch_color);
}

// ── Stepper control helpers ──────────────────────────────────────────────────────

static int silo_seek_step(std::optional<uint16_t> raw, float range_scale, float target_deg, float tolerance_deg)
{
    if (!raw.has_value()) return INT_MIN;
    float current = raw.value() * as5600::RAW_TO_DEGREES * range_scale;
    float diff = target_deg - current;
    while (diff >  180.0f) diff -= 360.0f;
    while (diff < -180.0f) diff += 360.0f;
    if (fabs(diff) <= tolerance_deg) return INT_MIN;
    return (int)(diff * (4096.0f / 360.0f));
}

// ── init ─────────────────────────────────────────────────────────────────────

void init()
{
    cache_mutex = xSemaphoreCreateMutex();

    patients_json      = nvs_read("patients",    "[]");
    medications_json   = nvs_read("medications", "[]");
    silos_json         = nvs_read("silos",       DEFAULT_SILOS);
    prescriptions_json = nvs_read("pres",        "[]");
    ESP_LOGI(TAG, "NVS loaded: %u patients, %u medications chars",
             (unsigned)patients_json.size(), (unsigned)medications_json.size());

    static PillDataHandler handler;
    esphome::web_server_base::global_web_server_base->add_handler(&handler);

    refresh_needed.store(true);
    ESP_LOGI(TAG, "Handler registered on port 80 at /data/*");
}

} // namespace pill_data
