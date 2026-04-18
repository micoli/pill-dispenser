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
