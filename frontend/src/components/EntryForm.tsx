import { useState, type SubmitEvent } from 'react'
import { useI18n } from '../i18n/context'
import { today } from '../lib/date'
import { parseTaka } from '../lib/money'

export interface EntryValues<T extends string> {
  type: T
  amount: number
  note: string
  date: string
}

interface Props<T extends string> {
  options: { type: T; label: string; tone: 'due' | 'paid' }[]
  initial?: EntryValues<T>
  onSave: (values: EntryValues<T>) => Promise<unknown>
  onCancel?: () => void
}

export function EntryForm<T extends string>({ options, initial, onSave, onCancel }: Props<T>) {
  const { t } = useI18n()
  const [amount, setAmount] = useState(initial ? String(initial.amount / 100) : '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [date, setDate] = useState(initial?.date ?? today())
  const [invalid, setInvalid] = useState(false)
  const [saving, setSaving] = useState(false)

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = event.nativeEvent.submitter as HTMLButtonElement | null
    const type = options.find((option) => option.type === submitter?.value)?.type
    const poisha = parseTaka(amount)
    setInvalid(poisha === null)
    if (!type || poisha === null || saving) return

    setSaving(true)
    try {
      await onSave({ type, amount: poisha, note: note.trim(), date: date || today() })
      setAmount('')
      setNote('')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <label>
        {t.amount}
        <input
          className="amount-input"
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          aria-invalid={invalid}
          onChange={(event) => setAmount(event.target.value)}
        />
      </label>
      {invalid && <p role="alert">{t.invalidAmount}</p>}
      <div className="row">
        <label>
          {t.note}
          <input value={note} maxLength={255} onChange={(event) => setNote(event.target.value)} />
        </label>
        <label>
          {t.date}
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
      </div>
      <div className="row">
        {options.map((option) => (
          <button key={option.type} value={option.type} className={option.tone} disabled={saving}>
            {option.label}
          </button>
        ))}
      </div>
      {onCancel && (
        <button type="button" className="plain" onClick={onCancel}>
          {t.cancel}
        </button>
      )}
    </form>
  )
}
