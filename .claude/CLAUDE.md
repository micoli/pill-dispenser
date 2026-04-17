* esphome est lancé dans un docker , le repertoire mappé est /Users/omichaud/src/esphome/.esphome
* pour acceder a esphome, il faut lancer "docker exec -it local-pill-dispenser bash"
* pour formatter le code c++, utilise la commande astyle

## Architecture ESPHome

* fichier principal : `esphome/pill-dispenser.yaml`
* affichage ST7789V 240x320, rotation 270° → résolution logique 320x240
* tactile CST328 (I2C 0x1A sur internal_i2c)
* PCA9685 (0x40 sur external_i2c, 50Hz) → servos via pca_channel0/1
* AS5600 encodeur magnétique → angle roue
* stepper ULN2003 via PCF8574 (0x20)

## Servos

* `servo_rail` (pca_channel0) : rail du mécanisme central
* `servo_auger` (pca_channel1) : roue sous le silo
* plage valeurs ESPHome : -1.0 à +1.0 (−½ tour = -0.5, +½ tour = +0.5, ±1/32 = ±0.03125)

## Pages LVGL

| id            | rôle                              | accès depuis       |
|---------------|-----------------------------------|--------------------|
| page_boot     | démarrage                         | boot priority 600  |
| page_home     | accueil                           | complete_boot      |
| page_wheel    | contrôle roue + navigation        | page_home on_click |
| page_dispense | liste prescriptions               | btn_to_dispense    |
| page_mechanism| suivi visuel dispensation + STOP  | dispense_pill      |

* template de page : status bar 320x35 (y=0, bg 0x1a2a3a) + content 320x205 (y=35, bg 0x203040)
* bouton retour convention : 44x40 à (272, 4) pour haut-droite, (272, 206) pour bas-droite
* mise à jour labels depuis script : `lv_label_set_text(id(lbl_xxx), "texte")`
* changement de page depuis script : action `lvgl.page.show: page_xxx`
* dessin canvas : via C++ externe `pillDispenser::draw_wheel(id(my_canvas), id(wheel_angle))`

## Scripts importants

* `update_statusbar` : met à jour les icônes WiFi/AS5600/Touch sur toutes les pages → **ajouter les labels de chaque nouvelle page ici**
* `go_to_silo(silo_index: int)` : déplace la roue vers un silo via boucle AS5600
* `dispense_pill` : séquence complète de dispensation (rail + auger + vibration)
* `stop_dispense` : arrêt d'urgence (`script.stop: dispense_pill` + rétractation servos)

## Patterns scripts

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

## Validation

* valider la config (sans flash) : `docker exec local-pill-dispenser bash -c "cd /config && esphome config pill-dispenser.yaml"`
* flasher : `docker exec local-pill-dispenser bash -c "cd /config && esphome run pill-dispenser.yaml"`
* noter : `docker exec -it` échoue en non-TTY → utiliser sans `-it` pour les commandes non-interactives
