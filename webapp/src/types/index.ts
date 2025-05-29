export interface Patient {
  id: string
  name: string
  notes?: string
}

export interface Medication {
  id: string
  name: string
  dosage?: string
  color?: string
}

export interface Silo {
  id: number           // 0-7
  medication_id: string | null
  quantity?: number
}

export interface Prescription {
  id: string
  patient_id: string
  medication_id: string
  times: string[]      // ["08:00", "12:00", "20:00"]
  quantity: number
  enabled: boolean
}
