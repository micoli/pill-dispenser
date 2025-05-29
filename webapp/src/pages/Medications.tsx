import { useState } from 'react'
import { Plus, Pencil, Trash2, Pill } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useData } from '../context/DataContext'
import type { Medication } from '../types'
import Modal, { FormField, Input, Btn } from '../components/Modal'

const PALETTE = [
  '#E74C3C',
  '#E67E22',
  '#F1C40F',
  '#2ECC71',
  '#1ABC9C',
  '#3498DB',
  '#9B59B6',
  '#E91E63',
]

const DEFAULT_COLOR = PALETTE[5]

const empty = (): Omit<Medication, 'id'> => ({ name: '', dosage: '', color: DEFAULT_COLOR })

export default function Medications() {
  const { medications, silos, saving, saveMedications } = useData()
  const { t } = useTranslation()
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; data: Omit<Medication, 'id'>; id?: string } | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const siloForMed = new Map(silos.map(s => [s.medication_id ?? '', s.id]))

  const openCreate = () => setModal({ mode: 'create', data: empty() })
  const openEdit = (m: Medication) => setModal({ mode: 'edit', data: { name: m.name, dosage: m.dosage ?? '', color: m.color ?? DEFAULT_COLOR }, id: m.id })

  const handleSave = async () => {
    if (!modal) return
    let updated: Medication[]
    if (modal.mode === 'create') {
      updated = [...medications, { id: crypto.randomUUID(), name: modal.data.name.trim(), dosage: modal.data.dosage?.trim(), color: modal.data.color }]
    } else {
      updated = medications.map(m => m.id === modal.id ? { ...m, name: modal.data.name.trim(), dosage: modal.data.dosage?.trim(), color: modal.data.color } : m)
    }
    await saveMedications(updated)
    setModal(null)
  }

  const handleDelete = async () => {
    if (!deleteId) return
    await saveMedications(medications.filter(m => m.id !== deleteId))
    setDeleteId(null)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-slate-100">{t('medications')}</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-3 py-2 bg-sky-600 hover:bg-sky-500 rounded-lg text-sm text-white transition-colors"
        >
          <Plus size={15} />
          {t('add')}
        </button>
      </div>

      {medications.length === 0 ? (
        <div className="text-slate-500 text-sm bg-slate-800/50 rounded-xl p-8 text-center">
          {t('no_medications')}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {medications.map(med => {
            const silo_id = siloForMed.get(med.id)
            const color = med.color ?? DEFAULT_COLOR
            return (
              <div key={med.id} className="flex items-center gap-3 p-4 bg-slate-800 border border-slate-700 rounded-xl">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${color}26` }}
                >
                  <Pill size={18} style={{ color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-100 truncate">{med.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    {med.dosage && <span className="text-xs text-slate-400">{med.dosage}</span>}
                    {silo_id !== undefined ? (
                      <span className="text-xs px-1.5 py-0.5 bg-amber-500/15 border border-amber-500/30 rounded text-amber-400">{t('silo_n', { n: silo_id+1 })}</span>
                    ) : (
                      <span className="text-xs text-slate-500">{t('not_assigned')}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEdit(med)}
                    className="p-2 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-700 transition-colors"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => setDeleteId(med.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modal && (
        <Modal
          title={modal.mode === 'create' ? t('new_medication') : t('edit_medication')}
          onClose={() => setModal(null)}
          footer={
            <>
              <Btn variant="secondary" onClick={() => setModal(null)}>{t('cancel')}</Btn>
              <Btn onClick={() => void handleSave()} disabled={!modal.data.name.trim() || saving}>
                {saving ? t('saving') : t('save')}
              </Btn>
            </>
          }
        >
          <FormField label={t('field_name')}>
            <Input
              value={modal.data.name}
              onChange={e => setModal(m => m ? { ...m, data: { ...m.data, name: e.target.value } } : m)}
              placeholder={t('placeholder_medication_name')}
              autoFocus
            />
          </FormField>
          <FormField label={t('field_dosage')}>
            <Input
              value={modal.data.dosage ?? ''}
              onChange={e => setModal(m => m ? { ...m, data: { ...m.data, dosage: e.target.value } } : m)}
              placeholder={t('placeholder_dosage')}
            />
          </FormField>
          <FormField label={t('field_color')}>
            <div className="flex gap-2 flex-wrap">
              {PALETTE.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setModal(m => m ? { ...m, data: { ...m.data, color: c } } : m)}
                  className="w-8 h-8 rounded-lg transition-transform hover:scale-110 focus:outline-none"
                  style={{
                    backgroundColor: c,
                    boxShadow: modal.data.color === c ? `0 0 0 3px white` : 'none',
                    transform: modal.data.color === c ? 'scale(1.15)' : undefined,
                  }}
                />
              ))}
            </div>
          </FormField>
        </Modal>
      )}

      {deleteId && (
        <Modal
          title={t('confirm_delete')}
          onClose={() => setDeleteId(null)}
          footer={
            <>
              <Btn variant="secondary" onClick={() => setDeleteId(null)}>{t('cancel')}</Btn>
              <Btn variant="danger" onClick={() => void handleDelete()} disabled={saving}>
                {saving ? t('deleting') : t('delete')}
              </Btn>
            </>
          }
        >
          <p className="text-slate-300 text-sm">
            {t('delete')} <strong>{medications.find(m => m.id === deleteId)?.name}</strong> ?
          </p>
        </Modal>
      )}
    </div>
  )
}
