import { useI18n } from '../i18n/context'
import { clearSession, loadSession } from '../lib/session'
import { useSync } from './useSync'

export function SyncStatus() {
  const { t, language } = useI18n()
  const { pending, state } = useSync()

  if (state === 'signedOut') {
    return (
      <div className="notice" role="alert">
        {t.signedOut}
        <button
          onClick={() => {
            // Unsynced entries stay on the phone and sync after the next login.
            clearSession()
            window.location.assign('/')
          }}
        >
          {t.logIn}
        </button>
      </div>
    )
  }

  let text = t.synced
  if (!loadSession()?.restored) text = state === 'failed' ? t.restoreFailed : t.restoring
  else if (pending > 0) {
    const count = pending.toLocaleString(language === 'bn' ? 'bn-BD' : 'en-IN')
    text = t.notSynced.replace('{count}', count)
  } else if (state === 'failed') text = t.offline

  return (
    <p className={`sync ${pending > 0 ? 'waiting' : ''}`} role="status">
      {text}
    </p>
  )
}
