import { useState } from 'react'
import { Plus, Pencil, Trash2, Clock, ToggleLeft, ToggleRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useData } from '../context/DataContext'
import type { Prescription } from '../types'
import Modal, { FormField, Input, Select, Btn } from '../components/Modal'

type PrescriptionForm = Omit<Prescription, 'id'>

const emptyForm = (): PrescriptionForm => ({
  patient_id: '',
  medication_id: '',
  times: ['08:00'],
  quantity: 1,
  enabled: true,
})

export default function Prescriptions() {
  const { patients, medications, prescriptions, saving, savePrescriptions } = useData()
  const { t } = useTranslation()
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; data: PrescriptionForm; id?: string } | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [filterPatient, setFilterPatient] = useState<string>('')

  const patMap = new Map(patients.map(p => [p.id, p.name]))
  const medMap = new Map(medications.map(m => [m.id, m]))

  const filtered = filterPatient
    ? prescriptions.filter(p => p.patient_id === filterPatient)
    : prescriptions

  const openCreate = () =>
    setModal({
      mode: 'create',
      data: { ...emptyForm(), patient_id: filterPatient || (patients[0]?.id ?? ''), medication_id: medications[0]?.id ?? '' },
    })

  const openEdit = (pr: Prescription) =>
    setModal({ mode: 'edit', data: { patient_id: pr.patient_id, medication_id: pr.medication_id, times: [...pr.times], quantity: pr.quantity, enabled: pr.enabled }, id: pr.id })

  const handleSave = async () => {
    if (!modal) return
    let updated: Prescription[]
    if (modal.mode === 'create') {
      updated = [...prescriptions, { id: crypto.randomUUID(), ...modal.data }]
    } else {
      updated = prescriptions.map(p => p.id === modal.id ? { ...p, ...modal.data } : p)
    }
    await savePrescriptions(updated)
    setModal(null)
  }

  const handleDelete = async () => {
    if (!deleteId) return
    await savePrescriptions(prescriptions.filter(p => p.id !== deleteId))
    setDeleteId(null)
  }

  const toggleEnabled = async (id: string) => {
    await savePrescriptions(prescriptions.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p))
  }

  const addTime = () => setModal(m => m ? { ...m, data: { ...m.data, times: [...m.data.times, '12:00'] } } : m)
  const removeTime = (i: number) => setModal(m => m ? { ...m, data: { ...m.data, times: m.data.times.filter((_, idx) => idx !== i) } } : m)
  const setTime = (i: number, v: string) => setModal(m => m ? { ...m, data: { ...m.data, times: m.data.times.map((t, idx) => idx === i ? v : t) } } : m)

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold text-slate-100">{t('prescriptions')}</h1>
        <button
          onClick={openCreate}
          disabled={patients.length === 0 || medications.length === 0}
          className="flex items-center gap-2 px-3 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-sm text-white transition-colors"
        >
          <Plus size={15} />
          {t('add')}
        </button>
      </div>

      {patients.length > 0 && (
        <div className="mb-4">
          <select
            value={filterPatient}
            onChange={e => setFilterPatient(e.target.value)}
            className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="">{t('all_patients')}</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      )}

      {(patients.length === 0 || medications.length === 0) && (
        <div className="p-3 mb-4 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-400 text-sm">
          {patients.length === 0 ? t('create_patients_first') : t('create_medications_first')}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-slate-500 text-sm bg-slate-800/50 rounded-xl p-8 text-center">
          {filterPatient ? t('no_prescriptions_for_patient') : t('no_prescriptions')}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map(pr => {
            const patName = patMap.get(pr.patient_id) ?? '?'
            const med = medMap.get(pr.medication_id)
            const medLabel = med ? `${med.name}${med.dosage ? ` ${med.dosage}` : ''}` : '?'
            return (
              <div key={pr.id} className={`p-4 rounded-xl border transition-colors ${
                pr.enabled ? 'bg-slate-800 border-slate-700' : 'bg-slate-800/40 border-slate-700/50 opacity-60'
              }`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-slate-100 truncate">{patName}</div>
                    <div className="text-sm text-slate-400 mt-0.5 truncate">{medLabel}{pr.quantity > 1 ? ` × ${pr.quantity}` : ''}</div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {pr.times.map((ti, i) => (
                        <span key={i} className="flex items-center gap-1 px-2 py-0.5 bg-slate-700 rounded text-xs text-slate-300">
                          <Clock size={11} />
                          {ti}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => void toggleEnabled(pr.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        pr.enabled ? 'text-emerald-400 hover:bg-slate-700' : 'text-slate-500 hover:bg-slate-700'
                      }`}
                      title={pr.enabled ? t('disable') : t('activate')}
                    >
                      {pr.enabled ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                    </button>
                    <button
                      onClick={() => openEdit(pr)}
                      className="p-2 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-700 transition-colors"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => setDeleteId(pr.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modal && (
        <Modal
          title={modal.mode === 'create' ? t('new_prescription') : t('edit_prescription')}
          onClose={() => setModal(null)}
          footer={
            <>
              <Btn variant="secondary" onClick={() => setModal(null)}>{t('cancel')}</Btn>
              <Btn
                onClick={() => void handleSave()}
                disabled={!modal.data.patient_id || !modal.data.medication_id || modal.data.times.length === 0 || saving}
              >
                {saving ? t('saving') : t('save')}
              </Btn>
            </>
          }
        >
          <FormField label={t('field_patient')}>
            <Select value={modal.data.patient_id} onChange={e => setModal(m => m ? { ...m, data: { ...m.data, patient_id: e.target.value } } : m)}>
              <option value="">{t('choose')}</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </FormField>

          <FormField label={t('field_medication')}>
            <Select value={modal.data.medication_id} onChange={e => setModal(m => m ? { ...m, data: { ...m.data, medication_id: e.target.value } } : m)}>
              <option value="">{t('choose')}</option>
              {medications.map(m => <option key={m.id} value={m.id}>{m.name}{m.dosage ? ` ${m.dosage}` : ''}</option>)}
            </Select>
          </FormField>

          <FormField label={t('field_quantity')}>
            <Input
              type="number"
              min={1}
              value={modal.data.quantity}
              onChange={e => setModal(m => m ? { ...m, data: { ...m.data, quantity: Number(e.target.value) } } : m)}
            />
          </FormField>

          <FormField label={t('field_schedule')}>
            <div className="flex flex-col gap-2">
              {modal.data.times.map((ti, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    type="time"
                    value={ti}
                    onChange={e => setTime(i, e.target.value)}
                    className="flex-1"
                  />
                  {modal.data.times.length > 1 && (
                    <button
                      onClick={() => removeTime(i)}
                      className="px-3 py-2 bg-slate-700 hover:bg-rose-500/20 hover:text-rose-400 rounded-lg text-slate-400 text-sm transition-colors"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={addTime}
                className="flex items-center gap-1.5 text-sm text-sky-400 hover:text-sky-300 mt-1"
              >
                <Plus size={14} />
                {t('add_schedule')}
              </button>
            </div>
          </FormField>

          <div className="flex items-center gap-3">
            <input
              id="enabled"
              type="checkbox"
              checked={modal.data.enabled}
              onChange={e => setModal(m => m ? { ...m, data: { ...m.data, enabled: e.target.checked } } : m)}
              className="w-4 h-4 accent-sky-500"
            />
            <label htmlFor="enabled" className="text-sm text-slate-300">{t('active_prescription')}</label>
          </div>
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
          <p className="text-slate-300 text-sm">{t('delete_prescription_confirm')}</p>
        </Modal>
      )}
    </div>
  )
}
