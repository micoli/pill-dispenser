## Webapp (`webapp/`)

- **React 18** + TypeScript 5.6, React Router 6, React Query 5
- **Vite 5** + Vite PWA Plugin → `dist/` servi par web_server ESP32
- **TailwindCSS 3.4**, Lucide Icons
- **i18next** : FR uniquement (`src/i18n/fr.json`)
- `DataContext.tsx` : cache React Query des endpoints `/data/*`
- `esphome.ts` : client fetch — détecte l'environnement (ESP32 IP, GitHub Pages, dev) et sélectionne la base URL
- Modes de déploiement :
  - **Dev** : Vite proxy vers ESP32
  - **Servi depuis ESP32** : paths relatifs, même origine
  - **GitHub Pages** : ESP32 URL stockée dans `localStorage.esp32_url`

Pages : Dashboard, Patients, Medications, Silos, Prescriptions, Settings, Wheel

---