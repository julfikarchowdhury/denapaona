import { useLiveQuery } from 'dexie-react-hooks'
import { NavLink, Outlet, ScrollRestoration } from 'react-router-dom'
import { db } from '../db/client'
import { countPending } from '../db/sync'
import { useI18n } from '../i18n/context'
import { api } from '../lib/api'
import { clearSession, loadSession } from '../lib/session'
import type { LedgerData } from './ledgerData'
import { SyncStatus } from './SyncStatus'

async function logOut(unsyncedWarning: string, question: string) {
  const pending = await countPending(db)
  if (!window.confirm(pending > 0 ? unsyncedWarning : question)) return

  await api.logout().catch(() => undefined)
  // Unsynced entries exist only here, so the phone copy is removed only when it is safe.
  if (pending === 0) await db.delete()
  clearSession()
  window.location.assign('/')
}

/**
 * Loads the ledger once for all pages. The list is then ready as soon as a page
 * opens, so the scroll position can be restored when the user goes back.
 */
export function Layout() {
  const { t, language, toggleLanguage } = useI18n()
  const data = useLiveQuery(async (): Promise<LedgerData> => {
    const [parties, entries] = await Promise.all([db.parties.toArray(), db.entries.toArray()])
    return {
      parties: parties.filter((party) => !party.deletedAt),
      entries: entries.filter((entry) => !entry.deletedAt),
    }
  }, [])

  return (
    <>
      <header className="app-header">
        <strong>{loadSession()?.user.shop_name}</strong>
        <button onClick={toggleLanguage}>{language === 'bn' ? 'English' : 'বাংলা'}</button>
        <button onClick={() => void logOut(t.logOutUnsynced, t.confirmLogOut)}>{t.logOut}</button>
      </header>
      <SyncStatus />
      {data && (
        <main>
          <Outlet context={data} />
        </main>
      )}
      <nav className="tabs">
        <NavLink to="/" end>
          {t.ledger}
        </NavLink>
        <NavLink to="/cashbox">{t.cashbox}</NavLink>
      </nav>
      <ScrollRestoration getKey={(location) => location.pathname} />
    </>
  )
}
