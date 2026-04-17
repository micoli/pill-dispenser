#pragma once

#include "pillData.h"
#include "esphome/components/web_server_idf/web_server_idf.h"

class DataHandler : public esphome::web_server_idf::AsyncWebHandler
{
public:
    bool canHandle(AsyncWebServerRequest* req) const override;
    bool isRequestHandlerTrivial() const override { return false; }
    void handleRequest(AsyncWebServerRequest* req) override;

private:
    struct EntityDef
    {
        const char* url;
        const char* entity_name;
        const char* nvs_key;
    };

    static constexpr EntityDef ENTITIES[] = {
        {"/data/patients",      "patients",      "patients"},
        {"/data/medications",   "medications",   "medications"},
        {"/data/silos",         "silos",         "silos"},
        {"/data/prescriptions", "prescriptions", "pres"},
    };

    static const EntityDef* resolve_(const std::string& url);
};

// ── Implémentations inline ──────────────────────────────────────────────────

inline bool DataHandler::canHandle(AsyncWebServerRequest* req) const
{
#pragma GCC diagnostic push
#pragma GCC diagnostic ignored "-Wdeprecated-declarations"
    const std::string u = req->url();
#pragma GCC diagnostic pop
    return u == "/data/patients"      || u == "/data/medications" ||
           u == "/data/silos"         || u == "/data/prescriptions";
}

inline const DataHandler::EntityDef* DataHandler::resolve_(const std::string& url)
{
    for (const auto& ent : ENTITIES) {
        if (url == ent.url) return &ent;
    }
    return nullptr;
}

inline void DataHandler::handleRequest(AsyncWebServerRequest* req)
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

    const EntityDef* ent = resolve_(url);
    if (!ent) {
        req->send(404);
        return;
    }

    if (method == HTTP_GET) {
        auto snap = PillDataStore::get();
        std::string result;
        if      (ent->entity_name == std::string("patients"))      result = snap.patients;
        else if (ent->entity_name == std::string("medications"))   result = snap.medications;
        else if (ent->entity_name == std::string("silos"))         result = snap.silos;
        else if (ent->entity_name == std::string("prescriptions")) result = snap.prescriptions;
        req->send(200, "application/json", result.c_str());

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
        PillDataStore::set(ent->entity_name, std::move(body));
        req->send(200, "application/json", "{\"ok\":true}");
    }
}
