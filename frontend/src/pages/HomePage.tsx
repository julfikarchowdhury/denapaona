import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Balance } from '../components/Balance'
import { useLedgerData } from '../components/ledgerData'
import { PartyForm } from '../components/PartyForm'
import { balancesByParty, totalsOf } from '../db/ledger'
import { useI18n } from '../i18n/context'
import { toLatinDigits } from '../lib/money'

export function HomePage() {
  const { t, money } = useI18n()
  const { parties, entries } = useLedgerData()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)

  const balances = useMemo(() => balancesByParty(entries), [entries])
  const totals = totalsOf(balances.values())
  const query = search.trim().toLowerCase()
  // Alphabetical, so a name never moves after an entry is saved.
  const visible = parties
    .filter(
      (party) =>
        party.name.toLowerCase().includes(query) || party.phone.includes(toLatinDigits(query)),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'bn'))

  return (
    <>
      <section className="card totals">
        <div>
          <span>{t.willReceive}</span>
          <strong className="due">{money(totals.receivable)}</strong>
        </div>
        <div>
          <span>{t.willPay}</span>
          <strong className="paid">{money(totals.payable)}</strong>
        </div>
      </section>

      {adding ? (
        <PartyForm
          onSaved={(party) => void navigate(`/party/${party.id}`)}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <button className="wide" onClick={() => setAdding(true)}>
          + {t.addParty}
        </button>
      )}

      {parties.length > 0 && (
        <input
          type="search"
          value={search}
          placeholder={t.search}
          aria-label={t.search}
          onChange={(event) => setSearch(event.target.value)}
        />
      )}
      {visible.length === 0 && (
        <p className="empty">{parties.length === 0 ? t.noParties : t.noMatches}</p>
      )}
      <ul className="list">
        {visible.map((party) => (
          <li key={party.id}>
            <Link to={`/party/${party.id}`}>
              <span>
                {party.name}
                <small>{t[party.type]}</small>
              </span>
              <Balance value={balances.get(party.id) ?? 0} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
