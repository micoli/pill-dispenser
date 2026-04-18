## Data Model

**Text sensors (NVS + REST) :**

| Sensor | Contenu |
|--------|---------|
| `ts_patients` | `[{id, name, ...}]` |
| `ts_medications` | `[{id, name, ...}]` |
| `ts_silos` | `[{id, medication_id}]` (8 entrées, IDs 0-7) |
| `ts_prescriptions` | `[{patient_id, medication_id, enabled, ...}]` |

**Globals principaux :**

| ID | Type | Rôle |
|----|------|------|
| `wheel_angle` | int | Position roue actuelle (0-359°) |
| `boot_done` | bool | Boot sequence terminée |
| `silo_seeking` | bool | Boucle feedback active |
| `target_silo_angle` | float | Angle cible pour seek |
| `last_interaction_time` | uint32_t | Dernier touch (idle timeout 30s) |

---
