import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Balance } from '../components/Balance'
import { EntryForm } from '../components/EntryForm'
import { useLedgerData } from '../components/ledgerData'
import { db } from '../db/client'
import { addEntry, balanceOf, deleteEntry, updateEntry } from '../db/ledger'
import type { Entry } from '../db/schema'
import { useI18n } from '../i18n/context'
import { formatDate } from '../lib/date'
import { formatTaka } from '../lib/money'
import { whatsAppLink } from '../lib/phone'

export function PartyPage() {
  const { id } = useParams()
  const { t, language, money } = useI18n()
  const data = useLedgerData()
  const [editing, setEditing] = useState<Entry | null>(null)

  const party = data.parties.find((item) => item.id === id)
  if (!party) return <p className="empty">{t.notFound}</p>

  const entries = data.entries
    .filter((entry) => entry.partyId === party.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
  const balance = balanceOf(entries)
  const options = [
    { type: 'gave' as const, label: t.gave, tone: 'due' as const },
    { type: 'got' as const, label: t.got, tone: 'paid' as const },
  ]

  return (
    <>
      <Link to="/">← {t.back}</Link>
      <section className="card party">
        <h1>{party.name}</h1>
        {party.phone && <a href={`tel:${party.phone}`}>{party.phone}</a>}
        <Balance value={balance} />
        {balance > 0 && party.phone && (
          <a
            className="remind"
            target="_blank"
            rel="noreferrer"
            href={whatsAppLink(
              party.phone,
              t.reminder.replace('{amount}', formatTaka(balance, language)),
            )}
          >
            {t.remind}
          </a>
        )}
      </section>

      {editing ? (
        <EntryForm
          key={editing.id}
          options={options}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSave={async (values) => {
            await updateEntry(db, editing.id, values)
            setEditing(null)
          }}
        />
      ) : (
        <EntryForm
          key="new"
          options={options}
          onSave={(values) => addEntry(db, { ...values, partyId: party.id })}
        />
      )}

      {entries.length === 0 && <p className="empty">{t.noEntries}</p>}
      <ul className="list">
        {entries.map((entry) => (
          <li key={entry.id} className="entry">
            <span>
              {entry.type === 'gave' ? t.gave : t.got}
              <small>
                {formatDate(entry.date, language)}
                {entry.note && ` · ${entry.note}`}
              </small>
            </span>
            <span className={entry.type === 'gave' ? 'due' : 'paid'}>{money(entry.amount)}</span>
            <span className="actions">
              <button
                className="plain"
                onClick={() => {
                  setEditing(entry)
                  window.scrollTo({ top: 0 })
                }}
              >
                {t.edit}
              </button>
              <button
                className="plain"
                onClick={() => {
                  if (!window.confirm(t.confirmDelete)) return
                  if (editing?.id === entry.id) setEditing(null)
                  void deleteEntry(db, entry.id)
                }}
              >
                {t.delete}
              </button>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
