#pragma once

#include <cstring>
#include <string>
#include <vector>
#include "esp_crt_bundle.h"
#include "esp_heap_caps.h"
#include "esp_http_client.h"
#include "esphome/components/web_server_idf/web_server_idf.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

static inline bool str_ends_with(const std::string& s, const char* suffix) {
    size_t sl = strlen(suffix);
    return s.size() >= sl && s.compare(s.size() - sl, sl, suffix) == 0;
}

class WebAppProxy : public esphome::web_server_idf::AsyncWebHandler {
public:
    struct Asset {
        std::string path;
        const char* content_type{nullptr};
        std::string etag;
        uint8_t*    data{nullptr};
        size_t      size{0};
        bool        gzipped{false};

        Asset() = default;
        Asset(const Asset&) = delete;
        Asset& operator=(const Asset&) = delete;
        Asset(Asset&& o) noexcept
            : path(std::move(o.path)), content_type(o.content_type),
              etag(std::move(o.etag)), data(o.data), size(o.size), gzipped(o.gzipped)
        { o.data = nullptr; }
        ~Asset() { if (data) heap_caps_free(data); }
    };

    bool canHandle(AsyncWebServerRequest* req) const override {
        if (req->method() != HTTP_GET) return false;
        char buf[AsyncWebServerRequest::URL_BUF_SIZE];
        auto u = req->url_to(buf);
        if (u == "/" || u == "/index.html") return true;
        if (!ready_) return false;
        return find_(std::string(u)) != nullptr;
    }

    bool isRequestHandlerTrivial() const override { return false; }

    void handleRequest(AsyncWebServerRequest* req) override {
        char buf[AsyncWebServerRequest::URL_BUF_SIZE];
        auto u = req->url_to(buf);
        std::string path = (u == "/") ? "/index.html" : std::string(u);

        if (!ready_ || assets_.empty()) {
            req->send(200, "text/html", status_page_());
            return;
        }

        const Asset* a = find_(path);
        if (!a || !a->data) { req->send(404); return; }
        auto* resp = req->beginResponse(200, a->content_type, a->data, a->size);
        if (a->gzipped)       resp->addHeader("Content-Encoding", "gzip");
        if (!a->etag.empty()) resp->addHeader("ETag", a->etag.c_str());
        resp->addHeader("Cache-Control", "public, max-age=3600");
        req->send(resp);
    }

    void start_fetch(const char* base_url) {
        if (fetching_ || ready_) return;
        fetching_ = true;
        base_url_ = base_url;
        xTaskCreatePinnedToCore(fetch_task_, "proxy_fetch", 16384, this, 4, nullptr, 0);
    }

    bool is_ready()    const { return ready_; }
    bool is_fetching() const { return fetching_; }
    size_t asset_count() const { return assets_.size(); }
    const std::string& errors() const { return errors_; }

private:
    std::vector<Asset> assets_;
    std::string errors_;
    bool ready_{false};
    bool fetching_{false};
    const char* base_url_{nullptr};

    const char* status_page_() const {
        if (fetching_) return
            "<!DOCTYPE html><html>"
            "<head>"
            "  <meta charset=utf-8>"
            "  <meta name=viewport content=\"width=device-width,initial-scale=1\">"
            "  <meta http-equiv=refresh content=5>"
            "  <title>Pill Dispenser</title>"
            "  <style>"
            "    body{font-family:sans-serif;text-align:center;padding:2em;color:#333}"
            "    a{color:#0074d9;margin:0 .5em}"
            "  </style>"
            "</head>"
            "<body>"
            "  <h2>Pill Dispenser</h2>"
            "  <p>Chargement de l&#39;interface en cours&hellip;</p>"
            "  <p><a href=/proxy/status>&#x2139; &Eacute;tat du proxy</a>"
            "   &mdash; <a href=/ui/>&#x2699; ESPHome UI</a></p>"
            "</body>"
            "</html>";
        return
            "<!DOCTYPE html><html>"
            "<head>"
            "  <meta charset=utf-8>"
            "  <meta name=viewport content=\"width=device-width,initial-scale=1\">"
            "  <title>Pill Dispenser</title>"
            "  <style>body{font-family:sans-serif;text-align:center;padding:2em;color:#333}"
            "  a{color:#0074d9;margin:0 .5em}</style>"
            "</head>"
            "  <body>"
            "  <h2>Pill Dispenser</h2>"
            "  <p>&#x26A0; Erreur : aucun asset charg&eacute;.</p>"
            "  <p><a href=/proxy/status>&#x2139; &Eacute;tat du proxy</a>"
            "   &mdash; <a href=/ui/>&#x2699; ESPHome UI</a></p>"
            "</body></html>";
    }

    struct FetchState {
        uint8_t* data{nullptr};
        size_t   size{0};
        bool     gzipped{false};
        bool     failed{false};
        char     etag[64]{};
    };

    static esp_err_t http_event_(esp_http_client_event_t* evt) {
        auto* st = static_cast<FetchState*>(evt->user_data);
        switch (evt->event_id) {
            case HTTP_EVENT_ON_HEADER:
                if (strcasecmp(evt->header_key, "Content-Encoding") == 0)
                    st->gzipped = (strncmp(evt->header_value, "gzip", 4) == 0);
                if (strcasecmp(evt->header_key, "ETag") == 0)
                    strncpy(st->etag, evt->header_value, sizeof(st->etag) - 1);
                break;
            case HTTP_EVENT_ON_DATA:
                if (!st->failed) {
                    uint8_t* nb = (uint8_t*)heap_caps_realloc(
                        st->data, st->size + evt->data_len, MALLOC_CAP_SPIRAM);
                    if (nb) {
                        memcpy(nb + st->size, evt->data, evt->data_len);
                        st->data = nb;
                        st->size += evt->data_len;
                    } else {
                        heap_caps_free(st->data);
                        st->data = nullptr;
                        st->size = 0;
                        st->failed = true;
                    }
                }
                break;
            default: break;
        }
        return ESP_OK;
    }

    const Asset* find_(const std::string& path) const {
        for (const auto& a : assets_)
            if (a.path == path) return &a;
        return nullptr;
    }

    static const char* content_type_(const std::string& path) {
        if (str_ends_with(path, ".js"))          return "application/javascript";
        if (str_ends_with(path, ".css"))         return "text/css";
        if (str_ends_with(path, ".html"))        return "text/html";
        if (str_ends_with(path, ".json"))        return "application/json";
        if (str_ends_with(path, ".webmanifest")) return "application/manifest+json";
        if (str_ends_with(path, ".svg"))         return "image/svg+xml";
        if (str_ends_with(path, ".png"))         return "image/png";
        return "application/octet-stream";
    }

    bool fetch_one_(const std::string& url, const std::string& path) {
        FetchState st{};
        esp_http_client_config_t cfg{};
        cfg.url               = url.c_str();
        cfg.crt_bundle_attach = esp_crt_bundle_attach;
        cfg.timeout_ms        = 20000;
        cfg.buffer_size       = 8192;
        cfg.event_handler     = http_event_;
        cfg.user_data         = &st;

        auto* client = esp_http_client_init(&cfg);
        if (!client) return false;
        esp_http_client_perform(client);
        int status = esp_http_client_get_status_code(client);
        esp_http_client_cleanup(client);

        if (status != 200 || st.failed || !st.data || st.size == 0) {
            if (st.data) heap_caps_free(st.data);
            char msg[192];
            snprintf(msg, sizeof(msg), "[%s] HTTP %d%s",
                path.c_str(), status, st.failed ? " (alloc failed)" : "");
            errors_ += msg;
            errors_ += '\n';
            return false;
        }

        Asset a;
        a.path         = path;
        a.content_type = content_type_(path);
        a.etag         = st.etag;
        a.data         = st.data;
        a.size         = st.size;
        a.gzipped      = st.gzipped;
        assets_.push_back(std::move(a));
        return true;
    }

    // Parse src="..." and href="..." values from HTML, returning absolute paths like /assets/xxx.js
    void parse_asset_paths_(const std::string& html, std::vector<std::string>& out) {
        for (const char* attr : {"src=\"", "href=\""}) {
            size_t pos = 0;
            while ((pos = html.find(attr, pos)) != std::string::npos) {
                pos += strlen(attr);
                size_t end = html.find('"', pos);
                if (end == std::string::npos) break;
                std::string raw = html.substr(pos, end - pos);
                std::string path;
                if (raw.size() >= 2 && raw[0] == '.' && raw[1] == '/')
                    path = raw.substr(1); // "./assets/..." → "/assets/..."
                else if (!raw.empty() && raw[0] == '/')
                    path = raw;           // "/assets/..." or "/registerSW.js" etc.
                if (!path.empty() && path != "/") {
                    bool dup = false;
                    for (const auto& p : out) if (p == path) { dup = true; break; }
                    if (!dup) out.push_back(path);
                }
                pos = end + 1;
            }
        }
    }

    static void fetch_task_(void* arg) {
        auto* self = static_cast<WebAppProxy*>(arg);
        self->fetch_all_();
        self->fetching_ = false;
        vTaskDelete(nullptr);
    }

    void fetch_all_() {
        std::string base(base_url_);
        while (!base.empty() && base.back() == '/') base.pop_back();

        // Fetch index.html into a temporary std::string for parsing
        std::string html;
        {
            FetchState st{};
            esp_http_client_config_t cfg{};
            std::string url = base + "/index.html";
            cfg.url               = url.c_str();
            cfg.crt_bundle_attach = esp_crt_bundle_attach;
            cfg.timeout_ms        = 20000;
            cfg.buffer_size       = 4096;
            cfg.event_handler     = http_event_;
            cfg.user_data         = &st;
            auto* client = esp_http_client_init(&cfg);
            if (client) {
                esp_http_client_perform(client);
                int status = esp_http_client_get_status_code(client);
                esp_http_client_cleanup(client);
                if (status == 200 && st.data && st.size > 0 && !st.failed) {
                    html.assign(reinterpret_cast<char*>(st.data), st.size);
                } else {
                    char msg[256];
                    snprintf(msg, sizeof(msg), "[index.html] HTTP %d%s from %s",
                        status,
                        st.failed ? " (alloc failed)" : (!st.data || st.size == 0 ? " (no data)" : ""),
                        url.c_str());
                    errors_ += msg;
                    errors_ += '\n';
                }
                if (st.data) heap_caps_free(st.data);
            } else {
                errors_ += "[index.html] esp_http_client_init failed\n";
            }
        }

        if (html.empty()) { ready_ = true; return; }

        // Store index.html in PSRAM
        {
            uint8_t* p = (uint8_t*)heap_caps_malloc(html.size(), MALLOC_CAP_SPIRAM);
            if (p) {
                memcpy(p, html.data(), html.size());
                Asset a;
                a.path         = "/index.html";
                a.content_type = "text/html";
                a.data         = p;
                a.size         = html.size();
                assets_.push_back(std::move(a));
            }
        }

        // Discover and fetch assets referenced in HTML
        std::vector<std::string> paths;
        parse_asset_paths_(html, paths);
        for (const auto& path : paths) {
            fetch_one_(base + path, path);
            vTaskDelay(pdMS_TO_TICKS(100));
        }

        // Fetch well-known root-level files (404 handled gracefully)
        for (const char* p : {"/registerSW.js", "/sw.js", "/manifest.webmanifest", "/favicon.svg"}) {
            if (!find_(p)) {
                fetch_one_(base + p, p);
                vTaskDelay(pdMS_TO_TICKS(100));
            }
        }

        ready_ = true;
    }
};

class ProxyStatusHandler : public esphome::web_server_idf::AsyncWebHandler {
public:
    explicit ProxyStatusHandler(const WebAppProxy& proxy) : proxy_(proxy) {}

    bool canHandle(AsyncWebServerRequest* req) const override {
        if (req->method() != HTTP_GET) return false;
        char buf[AsyncWebServerRequest::URL_BUF_SIZE];
        return std::string(req->url_to(buf)) == "/proxy/status";
    }

    bool isRequestHandlerTrivial() const override { return false; }

    void handleRequest(AsyncWebServerRequest* req) override {
        std::string body =
            "<!DOCTYPE html><html><head>"
            "<meta charset=utf-8>"
            "<meta name=viewport content=\"width=device-width,initial-scale=1\">"
            "<title>Proxy Status</title>"
            "<style>body{font-family:monospace;padding:1em}"
            "pre{background:#f4f4f4;padding:1em;white-space:pre-wrap}"
            "a{color:#0074d9}</style>"
            "</head><body><h2>Proxy Status</h2><pre>";
        char info[128];
        snprintf(info, sizeof(info),
            "ready:       %s\n"
            "fetching:    %s\n"
            "asset_count: %zu\n",
            proxy_.is_ready()    ? "true" : "false",
            proxy_.is_fetching() ? "true" : "false",
            proxy_.asset_count());
        body += info;
        if (!proxy_.errors().empty()) {
            body += "\nErrors:\n";
            body += proxy_.errors();
        }
        body += "</pre><p><a href=/>&#x2190; Accueil</a>"
                " &mdash; <a href=/ui/>&#x2699; ESPHome UI</a></p>"
                "</body></html>";
        req->send(200, "text/html", body.c_str());
    }

private:
    const WebAppProxy& proxy_;
};

static constexpr char ESPHOME_UI_HTML[] =
    "<!DOCTYPE html><html><head>"
    "<meta charset=utf-8>"
    "<meta name=viewport content=\"width=device-width,initial-scale=1,user-scalable=no\">"
    "<script src=\"https://oi.esphome.io/v3/www.js\"></script>"
    "</head><body><esp-app></esp-app></body></html>";

class EspHomeUiHandler : public esphome::web_server_idf::AsyncWebHandler {
public:
    bool canHandle(AsyncWebServerRequest* req) const override {
        char buf[AsyncWebServerRequest::URL_BUF_SIZE];
        std::string u(req->url_to(buf));
        return u.size() >= 3 && u.substr(0, 3) == "/ui" &&
               (u.size() == 3 || u[3] == '/');
    }

    bool isRequestHandlerTrivial() const override { return false; }

    void handleRequest(AsyncWebServerRequest* req) override {
        char buf[AsyncWebServerRequest::URL_BUF_SIZE];
        std::string u(req->url_to(buf));
        if (u == "/ui" || u == "/ui/" || u == "/ui/index.html") {
            req->send(200, "text/html", ESPHOME_UI_HTML);
            return;
        }
        std::string target = u.substr(3);
        if (target.empty()) target = "/";
        req->redirect(target);
    }
};
