import { useState } from 'react'
import { Package, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useData } from '../context/DataContext'
import type { Silo } from '../types'
import { Select, Btn } from '../components/Modal'

export default function Silos() {
  const { medications, silos, saving, saveSilos } = useData()
  const { t } = useTranslation()
  const [localSilos, setLocalSilos] = useState<Silo[]>(silos)
  const [dirty, setDirty] = useState(false)

  const medMap = new Map(medications.map(m => [m.id, m]))

  const handleChange = (siloId: number, medicationId: string | null, quantity?: number) => {
    setLocalSilos(prev =>
      prev.map(s => s.id === siloId ? { ...s, medication_id: medicationId, quantity } : s)
    )
    setDirty(true)
  }

  const handleSave = async () => {
    await saveSilos(localSilos)
    setDirty(false)
  }

  const handleReset = () => {
    setLocalSilos(silos)
    setDirty(false)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">{t('silos')}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{t('assign_medication_to_silos')}</p>
        </div>
        {dirty && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-slate-300 transition-colors"
            >
              <RotateCcw size={14} />
              {t('cancel')}
            </button>
            <Btn onClick={() => void handleSave()} disabled={saving}>
              {saving ? t('saving') : t('save')}
            </Btn>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {localSilos.map(silo => {
          const med = silo.medication_id ? medMap.get(silo.medication_id) : undefined
          return (
            <div
              key={silo.id}
              className={`p-4 rounded-xl border transition-colors ${
                silo.medication_id
                  ? 'bg-slate-800 border-emerald-500/30'
                  : 'bg-slate-800/50 border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                  silo.medication_id ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'
                }`}>
                  {silo.id +1}
                </div>
                <Package size={14} className={silo.medication_id ? 'text-emerald-400' : 'text-slate-500'} />
              </div>

              <Select
                value={silo.medication_id ?? ''}
                onChange={e => handleChange(silo.id, e.target.value || null)}
              >
                <option value="">{t('empty_silo')}</option>
                {medications.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name}{m.dosage ? ` ${m.dosage}` : ''}
                  </option>
                ))}
              </Select>

              {silo.medication_id && (
                <div className="mt-2">
                  <input
                    type="number"
                    min="0"
                    value={silo.quantity ?? ''}
                    onChange={e => handleChange(silo.id, silo.medication_id, e.target.value ? Number(e.target.value) : undefined)}
                    placeholder={t('placeholder_quantity')}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-slate-500"
                  />
                  {med && (
                    <div className="text-xs text-slate-400 mt-1 truncate">{med.name}{med.dosage ? ` — ${med.dosage}` : ''}</div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {medications.length === 0 && (
        <p className="mt-4 text-sm text-amber-400/80">
          {t('no_medications_for_silos')}
        </p>
      )}
    </div>
  )
}
