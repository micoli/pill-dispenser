import { useTranslation } from 'react-i18next'
import WheelView from '../components/WheelView'

export default function Wheel() {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="text-xl font-semibold text-slate-100 mb-6">{t('wheel')}</h1>
      <WheelView />
    </div>
  )
}
