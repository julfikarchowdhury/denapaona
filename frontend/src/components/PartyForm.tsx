import { useState, type SubmitEvent } from 'react'
import { db } from '../db/client'
import { addParty } from '../db/ledger'
import type { Party } from '../db/schema'
import { useI18n } from '../i18n/context'
import { normalizePhone } from '../lib/phone'

interface Props {
  onSaved: (party: Party) => void
  onCancel: () => void
}

export function PartyForm({ onSaved, onCancel }: Props) {
  const { t } = useI18n()
  const [type, setType] = useState<Party['type']>('customer')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized = phone.trim() ? normalizePhone(phone) : ''
    if (!name.trim()) return setError(t.nameRequired)
    if (normalized === null) return setError(t.invalidPhone)
    if (saving) return

    setSaving(true)
    try {
      onSaved(await addParty(db, { type, name: name.trim(), phone: normalized }))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <div className="row">
        {(['customer', 'supplier'] as const).map((value) => (
          <label key={value} className="choice">
            <input
              type="radio"
              name="type"
              checked={type === value}
              onChange={() => setType(value)}
            />
            {t[value]}
          </label>
        ))}
      </div>
      <label>
        {t.name}
        <input value={name} maxLength={100} onChange={(event) => setName(event.target.value)} />
      </label>
      <label>
        {t.phone}
        <input
          type="tel"
          value={phone}
          maxLength={20}
          onChange={(event) => setPhone(event.target.value)}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={saving}>{t.save}</button>
      <button type="button" className="plain" onClick={onCancel}>
        {t.cancel}
      </button>
    </form>
  )
}
