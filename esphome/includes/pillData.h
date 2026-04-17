#pragma once

#include <string>
#include <atomic>
#include "nvs_flash.h"
#include "nvs.h"
#include "freertos/FreeRTOS.h"
#include "freertos/semphr.h"

class PillDataStore
{
public:
    struct Snapshot
    {
        std::string patients, medications, silos, prescriptions;
    };

    static void init(const char* nvs_namespace);
    static Snapshot get();
    static void set(const std::string& entity, std::string json);
    static bool consume_refresh();

private:
    static constexpr const char* DEFAULT_SILOS =
        "[{\"id\":0,\"medication_id\":null}"
        ",{\"id\":1,\"medication_id\":null}"
        ",{\"id\":2,\"medication_id\":null}"
        ",{\"id\":3,\"medication_id\":null}"
        ",{\"id\":4,\"medication_id\":null}"
        ",{\"id\":5,\"medication_id\":null}"
        ",{\"id\":6,\"medication_id\":null}"
        ",{\"id\":7,\"medication_id\":null}]";

    inline static std::string patients_      = "[]";
    inline static std::string medications_   = "[]";
    inline static std::string silos_         = DEFAULT_SILOS;
    inline static std::string prescriptions_ = "[]";
    inline static std::atomic<bool> refresh_needed_{false};
    inline static SemaphoreHandle_t mutex_ = nullptr;
    inline static const char* nvs_ns_ = nullptr;

    static std::string nvs_read_(const char* key, const char* def);
    static void nvs_save_(const char* key, const std::string& val);
};

// ── Implémentations inline ──────────────────────────────────────────────────

inline PillDataStore::Snapshot PillDataStore::get()
{
    Snapshot s;
    if (xSemaphoreTake(mutex_, pdMS_TO_TICKS(200)) == pdTRUE) {
        s = {patients_, medications_, silos_, prescriptions_};
        xSemaphoreGive(mutex_);
    }
    return s;
}

inline void PillDataStore::set(const std::string& entity, std::string json)
{
    const char* key = nullptr;
    std::string* cache = nullptr;

    if      (entity == "patients")      { cache = &patients_;    key = "patients"; }
    else if (entity == "medications")   { cache = &medications_; key = "medications"; }
    else if (entity == "silos")         { cache = &silos_;       key = "silos"; }
    else if (entity == "prescriptions") { cache = &prescriptions_; key = "pres"; }

    if (!cache) return;

    xSemaphoreTake(mutex_, portMAX_DELAY);
    *cache = std::move(json);
    xSemaphoreGive(mutex_);

    nvs_save_(key, *cache);
    refresh_needed_.store(true, std::memory_order_relaxed);
}

inline bool PillDataStore::consume_refresh()
{
    return refresh_needed_.exchange(false);
}

inline void PillDataStore::init(const char* nvs_ns)
{
    nvs_ns_ = nvs_ns;
    mutex_  = xSemaphoreCreateMutex();

    patients_      = nvs_read_("patients",    "[]");
    medications_   = nvs_read_("medications", "[]");
    silos_         = nvs_read_("silos",       DEFAULT_SILOS);
    prescriptions_ = nvs_read_("pres",        "[]");
}

inline std::string PillDataStore::nvs_read_(const char* key, const char* def)
{
    nvs_handle_t h;
    if (nvs_open(nvs_ns_, NVS_READONLY, &h) != ESP_OK) return def;
    size_t sz = 0;
    if (nvs_get_str(h, key, nullptr, &sz) != ESP_OK) {
        nvs_close(h);
        return def;
    }
    std::string result(sz, '\0');
    nvs_get_str(h, key, result.data(), &sz);
    nvs_close(h);
    while (!result.empty() && result.back() == '\0') result.pop_back();
    return result;
}

inline void PillDataStore::nvs_save_(const char* key, const std::string& val)
{
    nvs_handle_t h;
    if (nvs_open(nvs_ns_, NVS_READWRITE, &h) != ESP_OK) return;
    nvs_set_str(h, key, val.c_str());
    nvs_commit(h);
    nvs_close(h);
}
