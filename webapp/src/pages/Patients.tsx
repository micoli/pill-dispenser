import { useState } from 'react'
import { UserPlus, Pencil, Trash2, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useData } from '../context/DataContext'
import type { Patient } from '../types'
import Modal, { FormField, Input, Textarea, Btn } from '../components/Modal'

const empty = (): Omit<Patient, 'id'> => ({ name: '', notes: '' })

export default function Patients() {
  const { patients, saving, savePatients } = useData()
  const { t } = useTranslation()
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; data: Omit<Patient, 'id'>; id?: string } | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const openCreate = () => setModal({ mode: 'create', data: empty() })
  const openEdit = (p: Patient) => setModal({ mode: 'edit', data: { name: p.name, notes: p.notes ?? '' }, id: p.id })

  const handleSave = async () => {
    if (!modal) return
    let updated: Patient[]
    if (modal.mode === 'create') {
      updated = [...patients, { id: crypto.randomUUID(), name: modal.data.name.trim(), notes: modal.data.notes?.trim() }]
    } else {
      updated = patients.map(p => p.id === modal.id ? { ...p, name: modal.data.name.trim(), notes: modal.data.notes?.trim() } : p)
    }
    await savePatients(updated)
    setModal(null)
  }

  const handleDelete = async () => {
    if (!deleteId) return
    await savePatients(patients.filter(p => p.id !== deleteId))
    setDeleteId(null)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-slate-100">{t('patients')}</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-3 py-2 bg-sky-600 hover:bg-sky-500 rounded-lg text-sm text-white transition-colors"
        >
          <UserPlus size={15} />
          {t('add')}
        </button>
      </div>

      {patients.length === 0 ? (
        <div className="text-slate-500 text-sm bg-slate-800/50 rounded-xl p-8 text-center">
          {t('no_patients')}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {patients.map(p => (
            <div key={p.id} className="flex items-center gap-3 p-4 bg-slate-800 border border-slate-700 rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-sky-500/15 flex items-center justify-center shrink-0">
                <User size={18} className="text-sky-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-slate-100 truncate">{p.name}</div>
                {p.notes && <div className="text-xs text-slate-400 truncate mt-0.5">{p.notes}</div>}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => openEdit(p)}
                  className="p-2 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-700 transition-colors"
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={() => setDeleteId(p.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition-colors"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal
          title={modal.mode === 'create' ? t('new_patient') : t('edit_patient')}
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
          <FormField label={t('field_full_name')}>
            <Input
              value={modal.data.name}
              onChange={e => setModal(m => m ? { ...m, data: { ...m.data, name: e.target.value } } : m)}
              placeholder={t('placeholder_patient_name')}
              autoFocus
            />
          </FormField>
          <FormField label={t('field_notes')}>
            <Textarea
              value={modal.data.notes ?? ''}
              onChange={e => setModal(m => m ? { ...m, data: { ...m.data, notes: e.target.value } } : m)}
              placeholder={t('placeholder_notes')}
            />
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
            {t('delete')} <strong>{patients.find(p => p.id === deleteId)?.name}</strong> ? {t('irreversible_action')}
          </p>
        </Modal>
      )}
    </div>
  )
}
