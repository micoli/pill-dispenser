import { useMemo } from 'react'
import { RefreshCw, Clock, User, Pill, AlertCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useData } from '../context/DataContext'
import WheelView from '../components/WheelView'

interface DoseSlot {
  time: string
  patientName: string
  medicationName: string
  siloId: number | null
  quantity: number
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function now_hhmm() {
  const d = new Date()
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export default function Dashboard() {
  const { patients, medications, silos, prescriptions, loading, error, refresh } = useData()
  const { t } = useTranslation()

  const schedule = useMemo<DoseSlot[]>(() => {
    const patMap = new Map(patients.map(p => [p.id, p.name]))
    const medMap = new Map(medications.map(m => [m.id, m]))
    const siloMedMap = new Map(silos.map(s => [s.medication_id ?? '', s.id]))

    const slots: DoseSlot[] = []
    for (const pr of prescriptions) {
      if (!pr.enabled) continue
      const patientName = patMap.get(pr.patient_id) ?? '?'
      const med = medMap.get(pr.medication_id)
      if (!med) continue
      const medicationName = med.dosage ? `${med.name} ${med.dosage}` : med.name
      const siloId = siloMedMap.get(pr.medication_id) ?? null
      for (const ti of pr.times) {
        slots.push({ time: ti, patientName, medicationName, siloId, quantity: pr.quantity })
      }
    }
    return slots.sort((a, b) => a.time.localeCompare(b.time))
  }, [patients, medications, silos, prescriptions])

  const currentTime = now_hhmm()

  const upcoming = schedule.filter(s => s.time >= currentTime).slice(0, 5)
  const past = schedule.filter(s => s.time < currentTime)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">{t('dashboard')}</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {t('planning_du', { date: new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) })}
          </p>
        </div>
        <button
          onClick={() => void refresh()}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-slate-300 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          {t('refresh')}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-sm">
          <AlertCircle size={15} />
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: t('stat_patients'), value: patients.length, color: 'sky' },
          { label: t('stat_medications'), value: medications.length, color: 'emerald' },
          { label: t('stat_active_silos'), value: silos.filter(s => s.medication_id).length, color: 'amber' },
          { label: t('stat_prescriptions'), value: prescriptions.filter(p => p.enabled).length, color: 'violet' },
        ].map(stat => (
          <div key={stat.label} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <div className="text-2xl font-bold text-slate-100">{stat.value}</div>
            <div className="text-xs text-slate-400 mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Roue */}
      <div className="mb-6">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wide mb-3">{t('wheel')}</h2>
        <WheelView />
      </div>

      {/* Prochaines doses */}
      <div className="mb-6">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wide mb-3">{t('upcoming_doses')}</h2>
        {upcoming.length === 0 ? (
          <div className="text-slate-500 text-sm bg-slate-800/50 rounded-xl p-4">
            {schedule.length === 0 ? t('no_active_prescriptions') : t('all_doses_past')}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {upcoming.map((slot, i) => (
              <SlotCard key={i} slot={slot} isPast={false} isNext={i === 0} />
            ))}
          </div>
        )}
      </div>

      {/* Prises passées */}
      {past.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wide mb-3">{t('past_doses')}</h2>
          <div className="flex flex-col gap-2">
            {past.map((slot, i) => (
              <SlotCard key={i} slot={slot} isPast={true} isNext={false} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function SlotCard({ slot, isPast, isNext }: { slot: DoseSlot; isPast: boolean; isNext: boolean }) {
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
      isNext
        ? 'bg-sky-500/10 border-sky-500/30'
        : isPast
        ? 'bg-slate-800/50 border-slate-700/50 opacity-60'
        : 'bg-slate-800 border-slate-700'
    }`}>
      <div className={`flex items-center justify-center w-12 h-12 rounded-lg shrink-0 ${
        isNext ? 'bg-sky-500/20' : isPast ? 'bg-slate-700/50' : 'bg-slate-700'
      }`}>
        <Clock size={16} className={isNext ? 'text-sky-400' : 'text-slate-400'} />
        <span className={`ml-1 text-xs font-bold ${isNext ? 'text-sky-300' : 'text-slate-400'}`}>{slot.time}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <User size={13} className="text-slate-400 shrink-0" />
          <span className="text-sm font-medium text-slate-200 truncate">{slot.patientName}</span>
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <Pill size={13} className="text-slate-400 shrink-0" />
          <span className="text-sm text-slate-400 truncate">{slot.medicationName}</span>
          {slot.quantity > 1 && <span className="text-xs text-slate-500">×{slot.quantity}</span>}
        </div>
      </div>
      {slot.siloId !== null && (
        <div className="shrink-0 px-2 py-1 bg-amber-500/15 border border-amber-500/30 rounded-lg text-xs font-medium text-amber-400">
          S{slot.siloId}
        </div>
      )}
    </div>
  )
}
