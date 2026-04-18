
## C++ Components (`esphome/src/`)

| Fichier | Classe/Fonction | Rôle |
|---------|----------------|------|
| `pillDispenser.h` | `init()` | Initialise PillDataStore + enregistre DataHandler |
| `pillData.h` | `PillDataStore` | NVS read/write (mutex FreeRTOS), snapshot JSON, flag refresh |
| `pillLogic.h` | `silo_label()`, `dispense_content()` | Parse JSON → texte affiché (silo courant, liste prescriptions) |
| `pillUI.h` | `draw_wheel()`, `update_status_bars()` | Rendu LVGL canvas (8 silos en perspective 3D elliptique) |
| `pillMechanism.h` | `silo_seek_step()` | Boucle feedback stepper → encodeur (retourne INT_MIN si atteint) |
| `pillWebApi.h` | `DataHandler` | Handler HTTP GET/POST pour endpoints `/data/*` |

---