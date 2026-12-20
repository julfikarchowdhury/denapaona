import { useI18n } from '../i18n/context'

export function Balance({ value }: { value: number }) {
  const { t, money } = useI18n()
  if (value === 0) return <span className="balance">{t.settled}</span>
  return (
    <span className={`balance ${value > 0 ? 'due' : 'paid'}`}>
      <small>{value > 0 ? t.receive : t.pay}</small> {money(Math.abs(value))}
    </span>
  )
}
