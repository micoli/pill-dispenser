#pragma once

#include <string>
#include "pillData.h"
#include "esphome/components/json/json_util.h"

namespace PillLogic
{

inline std::string silo_label(int wheel_angle_deg, const PillDataStore::Snapshot& data)
{
    JsonDocument s_doc, m_doc;
    deserializeJson(s_doc, data.silos.c_str());
    deserializeJson(m_doc, data.medications.c_str());

    std::map<std::string, std::string> med_names;
    for (JsonObject m : m_doc.as<JsonArray>())
        med_names[m["id"].as<std::string>()] = m["name"].as<std::string>();

    int silo_idx = ((2 - (int)round(wheel_angle_deg / 45.0f)) % 8 + 8) % 8;
    std::string silo_label_str = "Silo " + std::to_string(silo_idx + 1);

    for (JsonObject s : s_doc.as<JsonArray>()) {
        if (s["id"].as<int>() == silo_idx) {
            std::string mid = s["medication_id"].isNull() ? "" : s["medication_id"].as<std::string>();
            if (!mid.empty() && med_names.count(mid))
                silo_label_str += " - " + med_names[mid];
            else
                silo_label_str += " - Vide";
            break;
        }
    }

    return silo_label_str;
}

inline std::string dispense_content(const PillDataStore::Snapshot& data)
{
    JsonDocument p_doc, m_doc, s_doc, pr_doc;
    deserializeJson(p_doc, data.patients.c_str());
    deserializeJson(m_doc, data.medications.c_str());
    deserializeJson(s_doc, data.silos.c_str());
    deserializeJson(pr_doc, data.prescriptions.c_str());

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
        by_patient[pid].push_back(mid);
    }

    std::string result;
    for (const auto& [pid, mids] : by_patient) {
        std::string pname = pat_names.count(pid) ? pat_names[pid] : pid;
        result += pname + " : ";
        for (const auto& mid : mids) {
            std::string mname = med_names.count(mid) ? med_names[mid] : mid;
            int silo = med_silo.count(mid) ? med_silo[mid] : -1;
            result += mname;
            if (silo >= 0) result += " (Silo " + std::to_string(silo + 1) + ")";
            result += " ; ";
        }
        result += "\n";
    }

    if (result.empty()) result = "Aucune prescription";
    return result;
}

} // namespace PillLogic
