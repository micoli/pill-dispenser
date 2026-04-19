## Pages LVGL

| ID | Accès depuis | Widgets clés | Rôle |
|----|-------------|--------------|------|
| `page_boot` | démarrage (priority 600) | lbl_boot_wifi, lbl_boot_as5600, lbl_boot_touch | Autotest hardware, attend WiFi 25s |
| `page_home` | `complete_boot` | lbl_home_datetime, lbl_home_next_dist | Accueil, clic → page_wheel |
| `page_wheel` | clic page_home | my_canvas, lbl_silo_info, lbl_wheel_angle | Contrôle roue, boutons ±15° |
| `page_dispense` | btn_to_dispense | lbl_dispense_list, lbl_dispense_time | Liste prescriptions, btn Dispenser |
| `page_mechanism` | `dispense_pill` | lbl_mech_step_*, lbl_rail_state, btn_stop | Suivi séquence + STOP urgence |
| `page_info` | — | qr_canvas, lbl_info_ip, lbl_webapp_status | QR code URL webapp + statut connexion WiFi |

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
