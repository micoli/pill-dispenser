
## C++ Components (`esphome/src/`)

| Fichier | Classe/Fonction | Rôle |
|---------|----------------|------|
| `pillDispenser.h` | `init()` | Initialise PillDataStore + enregistre DataHandler, WebAppProxy, ProxyStatusHandler, EspHomeUiHandler |
| `pillData.h` | `PillDataStore` | NVS read/write (mutex FreeRTOS), snapshot JSON, flag refresh |
| `pillLogic.h` | `silo_label()`, `dispense_content()` | Parse JSON → texte affiché (silo courant, liste prescriptions) |
| `pillUI.h` | `draw_wheel()`, `update_status_bars()` | Rendu LVGL canvas (8 silos en perspective 3D elliptique) |
| `pillMechanism.h` | `silo_seek_step()` | Boucle feedback stepper → encodeur (retourne INT_MIN si atteint) |
| `pillWebApi.h` | `DataHandler` | Handler HTTP GET/POST pour endpoints `/data/*` |
| `pillProxy.h` | `WebAppProxy`, `ProxyStatusHandler`, `EspHomeUiHandler` | Proxy webapp depuis GitHub Pages (cache SPIRAM), page statut `/proxy/status`, UI ESPHome native `/ui/` |
| `pillQR.h` | `PillQR::render_qr()`, `render_ap_qr()` | Génère QR code sur canvas LVGL via esp_qrcode |

---