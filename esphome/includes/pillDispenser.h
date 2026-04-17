#pragma once

#include "pillData.h"
#include "pillWebApi.h"
#include "pillLogic.h"
#include "pillUI.h"
#include "pillMechanism.h"
#include "esphome/components/web_server_base/web_server_base.h"

namespace PillDispenser
{

inline void init()
{
    PillDataStore::init("pill");
    static DataHandler handler;
    esphome::web_server_base::global_web_server_base->add_handler(&handler);
}

} // namespace PillDispenser
