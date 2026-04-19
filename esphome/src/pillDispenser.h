#pragma once

#include "pillData.h"
#include "pillWebApi.h"
#include "pillLogic.h"
#include "pillUI.h"
#include "pillMechanism.h"
#include "pillQR.h"
#include "pillProxy.h"
#include "esphome/components/web_server_base/web_server_base.h"

namespace PillDispenser
{

inline WebAppProxy* proxy = nullptr;

inline void init()
{
    PillDataStore::init("pill");
    static DataHandler data_handler;
    static WebAppProxy proxy_handler;
    static ProxyStatusHandler status_handler{proxy_handler};
    static EspHomeUiHandler ui_handler;
    proxy = &proxy_handler;
    esphome::web_server_base::global_web_server_base->add_handler(&data_handler);
    esphome::web_server_base::global_web_server_base->add_handler(&proxy_handler);
    esphome::web_server_base::global_web_server_base->add_handler(&status_handler);
    esphome::web_server_base::global_web_server_base->add_handler(&ui_handler);
}

} // namespace PillDispenser
