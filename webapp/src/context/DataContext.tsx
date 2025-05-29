import { createContext, useContext, type ReactNode } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { readText, writeText } from '../api/esphome'
import type { Patient, Medication, Silo, Prescription } from '../types'

const SILO_DEFAULT: Silo[] = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  medication_id: null,
}))

// ── localStorage helpers ──────────────────────────────────────────────────────

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function loadCache<T>(key: string, fallback: T): T {
  const v = localStorage.getItem(`cache_${key}`)
  return v ? parseJson<T>(v, fallback) : fallback
}

function saveCache(key: string, data: unknown) {
  localStorage.setItem(`cache_${key}`, JSON.stringify(data))
}

// ── Context types ─────────────────────────────────────────────────────────────

interface DataContextValue {
  patients: Patient[]
  medications: Medication[]
  silos: Silo[]
  prescriptions: Prescription[]
  loading: boolean
  saving: boolean
  error: string | null
  online: boolean
  refresh: () => void
  savePatients: (data: Patient[]) => Promise<void>
  saveMedications: (data: Medication[]) => Promise<void>
  saveSilos: (data: Silo[]) => Promise<void>
  savePrescriptions: (data: Prescription[]) => Promise<void>
}

const DataContext = createContext<DataContextValue | null>(null)

// ── Provider ──────────────────────────────────────────────────────────────────

export function DataProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  // ── Queries ────────────────────────────────────────────────────────────────

  const patientsQ = useQuery({
    queryKey: ['patients'],
    queryFn: () => readText('patients_data').then(r => {
      const data = parseJson<Patient[]>(r, [])
      saveCache('patients', data)
      return data
    }),
    placeholderData: loadCache<Patient[]>('patients', []),
  })

  const medicationsQ = useQuery({
    queryKey: ['medications'],
    queryFn: () => readText('medications_data').then(r => {
      const data = parseJson<Medication[]>(r, [])
      saveCache('medications', data)
      return data
    }),
    placeholderData: loadCache<Medication[]>('medications', []),
  })

  const silosQ = useQuery({
    queryKey: ['silos'],
    queryFn: () => readText('silos_data').then(r => {
      const data = parseJson<Silo[]>(r, SILO_DEFAULT)
      saveCache('silos', data)
      return data
    }),
    placeholderData: loadCache<Silo[]>('silos', SILO_DEFAULT),
  })

  const prescriptionsQ = useQuery({
    queryKey: ['prescriptions'],
    queryFn: () => readText('prescriptions_data').then(r => {
      const data = parseJson<Prescription[]>(r, [])
      saveCache('prescriptions', data)
      return data
    }),
    placeholderData: loadCache<Prescription[]>('prescriptions', []),
  })

  // ── Mutations ──────────────────────────────────────────────────────────────

  function makeMutation<T>(entityId: string, queryKey: string, cacheKey: string) {
    return useMutation<void, Error, T>({
      mutationFn: (data: T) => writeText(entityId, JSON.stringify(data)),
      onSuccess: (_, data) => {
        saveCache(cacheKey, data)
        queryClient.setQueryData([queryKey], data)
      },
    })
  }

  const patientsMut     = makeMutation<Patient[]>     ('patients_data',      'patients',      'patients')
  const medicationsMut  = makeMutation<Medication[]>  ('medications_data',   'medications',   'medications')
  const silosMut        = makeMutation<Silo[]>        ('silos_data',         'silos',         'silos')
  const prescriptionsMut = makeMutation<Prescription[]>('prescriptions_data', 'prescriptions', 'prescriptions')

  // ── Derived state ──────────────────────────────────────────────────────────

  const loading = patientsQ.isFetching || medicationsQ.isFetching || silosQ.isFetching || prescriptionsQ.isFetching
  const saving  = patientsMut.isPending || medicationsMut.isPending || silosMut.isPending || prescriptionsMut.isPending

  const anyError = patientsQ.error ?? medicationsQ.error ?? silosQ.error ?? prescriptionsQ.error
    ?? patientsMut.error ?? medicationsMut.error ?? silosMut.error ?? prescriptionsMut.error
  const error = anyError ? (anyError instanceof Error ? anyError.message : 'Erreur') : null

  const online = !patientsQ.isError && !medicationsQ.isError && !silosQ.isError && !prescriptionsQ.isError

  const refresh = () => {
    void queryClient.invalidateQueries()
  }

  // ── Wrappers pour conserver l'interface existante ──────────────────────────

  const savePatients     = (data: Patient[])      => patientsMut.mutateAsync(data)
  const saveMedications  = (data: Medication[])   => medicationsMut.mutateAsync(data)
  const saveSilos        = (data: Silo[])         => silosMut.mutateAsync(data)
  const savePrescriptions = (data: Prescription[]) => prescriptionsMut.mutateAsync(data)

  const value: DataContextValue = {
    patients:      patientsQ.data      ?? loadCache<Patient[]>     ('patients',      []),
    medications:   medicationsQ.data   ?? loadCache<Medication[]>  ('medications',   []),
    silos:         silosQ.data         ?? loadCache<Silo[]>        ('silos',         SILO_DEFAULT),
    prescriptions: prescriptionsQ.data ?? loadCache<Prescription[]>('prescriptions', []),
    loading,
    saving,
    error,
    online,
    refresh,
    savePatients,
    saveMedications,
    saveSilos,
    savePrescriptions,
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside DataProvider')
  return ctx
}
