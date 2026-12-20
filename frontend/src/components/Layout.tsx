import { useLiveQuery } from 'dexie-react-hooks'
import { NavLink, Outlet, ScrollRestoration } from 'react-router-dom'
import { db } from '../db/schema'
import { useI18n } from '../i18n/context'
import type { LedgerData } from './ledgerData'
import { UpdatePrompt } from './UpdatePrompt'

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
        <strong>{t.appName}</strong>
        <button onClick={toggleLanguage}>{language === 'bn' ? 'English' : 'বাংলা'}</button>
      </header>
      <UpdatePrompt />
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
