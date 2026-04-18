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

## Conventions Servos

- Plage ESPHome : -1.0 à +1.0
- ±0.5 = ±½ tour ; ±0.03125 = ±1/32 tour
- `servo_rail` (pca_channel0) : rail du mécanisme central
- `servo_auger` (pca_channel1) : roue sous le silo

---
