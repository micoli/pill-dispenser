import { useState } from 'react'
import { Wifi, CheckCircle, AlertCircle, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ping } from '../api/esphome'
import { useData } from '../context/DataContext'
import { FormField, Input, Btn } from '../components/Modal'

export default function SettingsPage() {
  const { refresh } = useData()
  const { t } = useTranslation()
  const [url, setUrl] = useState<string>(localStorage.getItem('esp32_url') ?? 'http://192.168.2.173')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<boolean | null>(null)

  const handleSaveUrl = () => {
    localStorage.setItem('esp32_url', url.trim())
    setTestResult(null)
  }

  const handleTest = async () => {
    localStorage.setItem('esp32_url', url.trim())
    setTesting(true)
    setTestResult(null)
    const ok = await ping()
    setTestResult(ok)
    setTesting(false)
  }

  const handleRefresh = async () => {
    handleSaveUrl()
    await refresh()
  }

  return (
    <div>
      <h1 className="text-xl font-semibold text-slate-100 mb-6">{t('settings_title')}</h1>

      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 mb-4">
        <h2 className="font-medium text-slate-200 mb-4 flex items-center gap-2">
          <Wifi size={16} className="text-sky-400" />
          {t('esp32_connection')}
        </h2>

        <FormField label={t('field_esp32_url')}>
          <div className="flex gap-2">
            <Input
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="http://192.168.2.173"
              className="flex-1"
            />
          </div>
        </FormField>

        {import.meta.env.DEV && (
          <div className="flex items-start gap-2 p-3 mb-4 bg-sky-500/10 border border-sky-500/30 rounded-lg text-sky-300 text-xs">
            <Wifi size={13} className="mt-0.5 shrink-0" />
            <span>
              {t('dev_mode_info', { url: import.meta.env.VITE_ESP32_URL ?? 'http://192.168.2.173' })}
            </span>
          </div>
        )}

        {testResult !== null && (
          <div className={`flex items-center gap-2 p-3 mb-4 rounded-lg text-sm ${
            testResult
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
          }`}>
            {testResult ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
            {testResult ? t('connection_success') : t('connection_failed')}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Btn onClick={handleSaveUrl}>{t('save_url')}</Btn>
          <Btn
            variant="secondary"
            onClick={() => void handleTest()}
            disabled={testing}
          >
            {testing ? (
              <span className="flex items-center gap-1.5">
                <span className="animate-spin inline-block w-3 h-3 border-2 border-current border-t-transparent rounded-full" />
                {t('testing')}
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <Wifi size={14} />
                {t('test_connection')}
              </span>
            )}
          </Btn>
          <Btn
            variant="secondary"
            onClick={() => void handleRefresh()}
          >
            <span className="flex items-center gap-1.5">
              <RotateCcw size={14} />
              {t('reload_data')}
            </span>
          </Btn>
        </div>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h2 className="font-medium text-slate-200 mb-3">{t('info_title')}</h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <dt className="text-slate-400">{t('info_device')}</dt>
          <dd className="text-slate-200">ESP32-S3</dd>
          <dt className="text-slate-400">{t('info_display')}</dt>
          <dd className="text-slate-200">ST7789V 320×240</dd>
          <dt className="text-slate-400">{t('info_silos')}</dt>
          <dd className="text-slate-200">8</dd>
          <dt className="text-slate-400">{t('info_api')}</dt>
          <dd className="text-slate-200">ESPHome Web Server v3</dd>
        </dl>
      </div>

      <div className="bg-slate-800 border border-rose-500/20 rounded-xl p-5 mt-4">
        <h2 className="font-medium text-rose-400 mb-3 flex items-center gap-2">
          <AlertCircle size={16} />
          {t('danger_zone')}
        </h2>
        <p className="text-sm text-slate-400 mb-3">
          {t('clear_cache_info')}
        </p>
        <button
          onClick={() => {
            ['patients', 'medications', 'silos', 'prescriptions'].forEach(k => localStorage.removeItem(`cache_${k}`))
            window.location.reload()
          }}
          className="px-4 py-2 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 rounded-lg text-sm text-rose-400 transition-colors"
        >
          {t('clear_cache')}
        </button>
      </div>
    </div>
  )
}
