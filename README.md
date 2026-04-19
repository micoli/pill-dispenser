# Pill Dispenser

## Projet

ESP32-S3-based automatic pill dispenser. 8 rotary silos, LVGL touchscreen interface, React webapp for remote management. Data persisted in NVS, REST API on port 80

![full-box.png](docs/full-box.png)
![full-box-45.png](docs/full-box-45.png)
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

[C++-Components.md](docs/C++-Components.md)
[Data-Model.md](docs/Data-Model.md)
[Hardware.md](docs/Hardware.md)
[Pages-LVGL.md](docs/Pages-LVGL.md)
[REST-API.md](docs/REST-API.md)
[Webapp.md](docs/Webapp.md)
[YAML-Packages.md](docs/YAML-Packages.md)

