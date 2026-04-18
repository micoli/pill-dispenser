# pill-dispenser — CLAUDE.md

## Projet

Distributeur automatique de médicaments basé sur ESP32-S3. 8 silos rotatifs, interface tactile LVGL, webapp React pour gestion distante. Données persistées en NVS, API REST sur port 80.

---

## Dev Tooling

| Action | Commande |
|--------|----------|
| Valider config (sans flash) | `docker exec local-pill-dispenser bash -c "cd /config && esphome config pill-dispenser.yaml"` |
| Flasher | `docker exec local-pill-dispenser bash -c "cd /config && esphome run pill-dispenser.yaml"` |
| Accès shell Docker | `docker exec -it local-pill-dispenser bash` |
| Format C++ | `astyle` |
| Webapp dev | `cd webapp && npm run dev` |
| Webapp build | `cd webapp && npm run build` |

- Docker mappe `/Users/omichaud/src/esphome/.esphome` → `/config`
- Commandes non-interactives : utiliser sans `-it`

---

## Architecture

```
esphome/
  pill-dispenser.yaml          # Config principale (14 packages)
  packages/                    # 27 fichiers YAML modulaires
    scripts/                   # Scripts ESPHome (boot, nav, display, wheel, dispense)
    lvgl/                      # Pages LVGL (5 pages)
  src/                         # C++ custom (inline headers)
  components/cst328/           # Driver touchscreen externe
webapp/                        # React 18 + Vite + PWA
```

---

## Hardware

| Composant | Type | Connexion | Détails |
|-----------|------|-----------|---------|
| ESP32-S3 DevKit-C1 | MCU | — | 240MHz, 8MB flash, PSRAM octal 80MHz |
| ST7789V | Display | SPI + GPIO5 (backlight LEDC) | 240×320, rotation 270° → logique 320×240 |
| CST328 | Touchscreen | internal_i2c @ 0x1A | 320×240 |
| AS5600 | Encodeur magnétique | external_i2c | Angle roue, sens antihoraire |
| ULN2003 (28BYJ-48) | Stepper | PCF8574 pins 0-3 | max 250 steps/s, sleep_when_done |
| PCF8574 | I/O expander | external_i2c @ 0x20 | 4 pins stepper |
| PCA9685 | PWM driver | external_i2c @ 0x40, 50Hz | ch0=servo_rail, ch1=servo_auger, ch2=laser |
| ADS1115 | ADC | external_i2c | A0: photorésistance, gain 6.144 |
| I2S speaker | Audio | GPIO38/48/47 | Notifications audio |

---

## YAML Packages

| Fichier | Rôle |
|---------|------|
| `board.yaml` | ESP32-S3 platform config |
| `platform.yaml` | Logger, API HA, SNTP (Europe/Paris), web_server |
| `hardware.yaml` | I2C buses, SPI, AS5600, display, touchscreen |
| `peripherals.yaml` | PCA9685, PCF8574, servos, stepper, ADS1115 |
| `sensors.yaml` | AS5600 angle (filtré 5pts), photorésistance |
| `text_sensors.yaml` | JSON stores : patients, medications, silos, prescriptions |
| `buttons.yaml` | Boutons web (rotate, stepper control) |
| `numbers.yaml` | Sliders position servos |
| `colors.yaml` | 7 couleurs LVGL (black, blue, white, red, green, orange, muted) |
| `fonts.yaml` | Montserrat 12/14/16/24/28/36pt + Material Design Icons |
| `globals.yaml` | wheel_angle, boot_done, silo_seeking, last_interaction_time… |
| `interval.yaml` | Timer 1s (boot timeout, refresh flag, idle) + 60s (horloge, statusbar) |
| `display_output.yaml` | Backlight LEDC |
| `wifi.yaml` | WiFi 2.4GHz + AP fallback + captive portal |
| `ota.yaml` | OTA avec progression LVGL |
| `audio.yaml` | Config I2S speaker |
| `scripts/scripts_boot.yaml` | `boot_check` : autotest AS5600 + CST328 |
| `scripts/scripts_navigation.yaml` | `show_home_page`, `complete_boot`, `toggle_nav_menu`, `update_statusbar`, `update_interaction_time` |
| `scripts/scripts_display.yaml` | `refresh_display`, `update_silo_label`, `draw_wheel`, `update_time_label`, `update_home_page` |
| `scripts/scripts_wheel.yaml` | `rotate(angle)`, `go_to_silo(silo_index)`, `silo_feedback_loop` |
| `scripts/scripts_dispense.yaml` | `dispense_pill`, `stop_dispense` |
| `lvgl/lvgl_base.yaml` | Setup LVGL, statusbar, menu nav popup, popup OTA |
| `lvgl/page_boot.yaml` | Écran démarrage + autotest hardware |
| `lvgl/page_home.yaml` | Accueil : heure, prochaine distribution |
| `lvgl/page_wheel.yaml` | Contrôle roue + canvas + info silo |
| `lvgl/page_dispense.yaml` | Liste prescriptions + bouton Dispenser |
| `lvgl/page_mechanism.yaml` | Suivi séquence dispensation + bouton STOP |

---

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

## Pages LVGL

| ID | Accès depuis | Widgets clés | Rôle |
|----|-------------|--------------|------|
| `page_boot` | démarrage (priority 600) | lbl_boot_wifi, lbl_boot_as5600, lbl_boot_touch | Autotest hardware, attend WiFi 25s |
| `page_home` | `complete_boot` | lbl_home_datetime, lbl_home_next_dist | Accueil, clic → page_wheel |
| `page_wheel` | clic page_home | my_canvas, lbl_silo_info, lbl_wheel_angle | Contrôle roue, boutons ±15° |
| `page_dispense` | btn_to_dispense | lbl_dispense_list, lbl_dispense_time | Liste prescriptions, btn Dispenser |
| `page_mechanism` | `dispense_pill` | lbl_mech_step_*, lbl_rail_state, btn_stop | Suivi séquence + STOP urgence |

**Conventions UI :**
- Status bar : 320×35 px
- Content area : 320×205 px, y=35, bg `0x203040`
- Bouton retour : 44×40 à `(272, 4)` (haut-droite) ou `(272, 206)` (bas-droite)
- Mise à jour label depuis script : `lv_label_set_text(id(lbl_xxx), "texte")`
- Changement de page depuis script : `lvgl.page.show: page_xxx`
- Dessin canvas : `pillUI::draw_wheel(id(my_canvas), id(wheel_angle))`
- **Ajouter les labels de chaque nouvelle page dans `update_statusbar`**

---

## Scripts importants

| ID | Paramètres | Comportement |
|----|-----------|-------------|
| `update_statusbar` | — | Vérifie WiFi/AS5600/Touch, met à jour icônes toutes pages |
| `go_to_silo` | `silo_index: int` | Calcule angle cible, lance `silo_feedback_loop` |
| `silo_feedback_loop` | — | While loop, appelle `silo_seek_step()`, déplace stepper 150ms/iter, tolérance ±3° |
| `dispense_pill` | — | Séquence : rail avant → auger avant → attente → vibration (5×100ms) → rétractation |
| `stop_dispense` | — | `script.stop: dispense_pill` + rétractation servos d'urgence |
| `refresh_display` | — | Publie JSON depuis PillDataStore vers text_sensors |

**Pattern script :**
```yaml
- id: mon_script
  mode: restart        # si rééntrant
  parameters:
    foo: int           # si paramétré
  then:
    - lambda: |-
        id(servo_rail).write(0.5f);
    - delay: 500ms
    - repeat:
        count: 5
        then:
          - delay: 100ms
    - script.stop: autre_script
    - script.execute: { id: go_to_silo, silo_index: 3 }
```

---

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

## REST API (`/data/*`)

| Méthode | Endpoint | Rôle |
|---------|----------|------|
| GET/POST | `/data/patients` | Patients |
| GET/POST | `/data/medications` | Médicaments |
| GET/POST | `/data/silos` | Silos (8 slots) |
| GET/POST | `/data/prescriptions` | Prescriptions |

---

## Webapp (`webapp/`)

- **React 18** + TypeScript 5.6, React Router 6, React Query 5
- **Vite 5** + Vite PWA Plugin → `dist/` servi par web_server ESP32
- **TailwindCSS 3.4**, Lucide Icons
- **i18next** : FR uniquement (`src/i18n/fr.json`)
- `DataContext.tsx` : cache React Query des endpoints `/data/*`
- `esphome.ts` : client fetch avec headers CORS

Pages : Dashboard, Patients, Medications, Silos, Prescriptions, Settings, Wheel

---

## Conventions Servos

- Plage ESPHome : -1.0 à +1.0
- ±0.5 = ±½ tour ; ±0.03125 = ±1/32 tour
- `servo_rail` (pca_channel0) : rail du mécanisme central
- `servo_auger` (pca_channel1) : roue sous le silo
