import { useRegisterSW } from 'virtual:pwa-register/react'
import { useI18n } from '../i18n/context'

export function UpdatePrompt() {
  const { t } = useI18n()
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null
  return (
    <div className="notice" role="status">
      {t.updateReady}
      <button onClick={() => void updateServiceWorker(true)}>{t.update}</button>
    </div>
  )
}
