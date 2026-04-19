// En développement : proxy Vite vers ESP32 (pas de CORS).
// Servi depuis ESP32 (hostname = IP) : same-origin, chemins relatifs.
// Servi depuis GitHub Pages : URL ESP32 stockée en localStorage.
const isServedFromEsp32 = (): boolean =>
  /^\d+\.\d+\.\d+\.\d+$/.test(window.location.hostname)

const base = (): string => {
  if (import.meta.env.DEV) return ''
  if (isServedFromEsp32()) return ''
  return localStorage.getItem('esp32_url') ?? 'http://192.168.2.173'
}

// patients_data → /data/patients, silos_data → /data/silos, etc.
const entityPath = (entityId: string): string =>
  '/data/' + entityId.replace('_data', '')

export async function readText(entityId: string): Promise<string> {
  const r = await fetch(`${base()}${entityPath(entityId)}`, {
    signal: AbortSignal.timeout(5000),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status} reading ${entityId}`)
  return r.text()
}

export async function writeText(entityId: string, value: string): Promise<void> {
  const r = await fetch(`${base()}${entityPath(entityId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: value,
    signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status} writing ${entityId}`)
}

export async function pressButton(id: string): Promise<void> {
  const r = await fetch(`${base()}/button/${id}/press`, {
    method: 'POST',
    signal: AbortSignal.timeout(5000),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status} pressing button ${id}`)
}

export async function ping(): Promise<boolean> {
  try {
    const r = await fetch(`${base()}/data/patients`, {
      signal: AbortSignal.timeout(3000),
    })
    return r.ok
  } catch {
    return false
  }
}
