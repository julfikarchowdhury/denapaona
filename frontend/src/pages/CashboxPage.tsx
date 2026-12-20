import { useLiveQuery } from 'dexie-react-hooks'
import { EntryForm } from '../components/EntryForm'
import { db } from '../db/client'
import { addCashEntry } from '../db/ledger'
import { useI18n } from '../i18n/context'
import { formatDate } from '../lib/date'

export function CashboxPage() {
  const { t, language, money } = useI18n()
  const entries = useLiveQuery(async () => {
    const all = await db.cashEntries.toArray()
    return all
      .filter((entry) => !entry.deletedAt)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
  }, [])
  if (!entries) return null

  const balance = entries.reduce(
    (sum, entry) => (entry.type === 'in' ? sum + entry.amount : sum - entry.amount),
    0,
  )

  return (
    <>
      <section className="card totals">
        <div>
          <span>{t.cashBalance}</span>
          <strong>
            {balance < 0 && '−'}
            {money(Math.abs(balance))}
          </strong>
        </div>
      </section>
      <EntryForm
        options={[
          { type: 'out', label: t.cashOut, tone: 'due' },
          { type: 'in', label: t.cashIn, tone: 'paid' },
        ]}
        onSave={(values) => addCashEntry(db, values)}
      />
      {entries.length === 0 && <p className="empty">{t.noEntries}</p>}
      <ul className="list">
        {entries.map((entry) => (
          <li key={entry.id} className="entry">
            <span>
              {entry.type === 'in' ? t.cashIn : t.cashOut}
              <small>
                {formatDate(entry.date, language)}
                {entry.note && ` · ${entry.note}`}
              </small>
            </span>
            <span className={entry.type === 'in' ? 'paid' : 'due'}>{money(entry.amount)}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
