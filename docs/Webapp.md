## Webapp (`webapp/`)

- **React 18** + TypeScript 5.6, React Router 6, React Query 5
- **Vite 5** + Vite PWA Plugin → `dist/` servi par web_server ESP32
- **TailwindCSS 3.4**, Lucide Icons
- **i18next** : FR uniquement (`src/i18n/fr.json`)
- `DataContext.tsx` : cache React Query des endpoints `/data/*`
- `esphome.ts` : client fetch avec headers CORS

Pages : Dashboard, Patients, Medications, Silos, Prescriptions, Settings, Wheel

---