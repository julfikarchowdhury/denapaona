import { useState, type SubmitEvent } from 'react'
import { useI18n } from '../i18n/context'
import { api, ApiError } from '../lib/api'
import { toLatinDigits } from '../lib/money'
import { normalizePhone } from '../lib/phone'
import { saveSession } from '../lib/session'

export function AuthPage() {
  const { t, language, toggleLanguage } = useI18n()
  const [registering, setRegistering] = useState(false)
  const [shopName, setShopName] = useState('')
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  function messageFor(cause: unknown): string {
    if (!(cause instanceof ApiError)) return t.noConnection
    if (cause.status === 429) return t.tooManyAttempts
    if (cause.status !== 422) return t.serverError
    if (!registering) return t.wrongLogin
    return cause.fields.includes('phone') ? t.phoneTaken : t.serverError
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedPhone = normalizePhone(phone)
    const normalizedPin = toLatinDigits(pin)
    if (registering && !shopName.trim()) return setError(t.shopNameRequired)
    if (!normalizedPhone) return setError(t.invalidPhone)
    if (!/^\d{6}$/.test(normalizedPin)) return setError(t.invalidPin)

    setError('')
    setSending(true)
    try {
      const credentials = { phone: normalizedPhone, pin: normalizedPin }
      const result = registering
        ? await api.register({ ...credentials, shop_name: shopName.trim() })
        : await api.login(credentials)
      saveSession({ ...result, restored: false })
      // Asks the browser not to clear the ledger when storage runs low.
      await navigator.storage?.persist?.().catch(() => false)
      window.location.assign('/')
    } catch (cause) {
      setError(messageFor(cause))
      setSending(false)
    }
  }

  return (
    <main className="auth">
      <button type="button" className="plain" onClick={toggleLanguage}>
        {language === 'bn' ? 'English' : 'বাংলা'}
      </button>
      <h1>{t.appName}</h1>
      <p>{t.tagline}</p>
      <form className="card form" onSubmit={submit}>
        {registering && (
          <label>
            {t.shopName}
            <input
              value={shopName}
              maxLength={100}
              autoComplete="organization"
              onChange={(event) => setShopName(event.target.value)}
            />
          </label>
        )}
        <label>
          {t.mobile}
          <input
            type="tel"
            value={phone}
            maxLength={20}
            autoComplete="username"
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>
        <label>
          {t.pin}
          {/* Visible while registering: a mistyped PIN cannot be reset in the app yet. */}
          <input
            type={registering ? 'text' : 'password'}
            inputMode="numeric"
            value={pin}
            maxLength={6}
            autoComplete={registering ? 'new-password' : 'current-password'}
            onChange={(event) => setPin(event.target.value)}
          />
        </label>
        {registering && <small>{t.rememberPin}</small>}
        {error && <p role="alert">{error}</p>}
        <button disabled={sending}>{registering ? t.register : t.logIn}</button>
        <button
          type="button"
          className="plain"
          onClick={() => {
            setRegistering(!registering)
            setError('')
          }}
        >
          {registering ? t.haveAccount : t.needAccount}
        </button>
      </form>
    </main>
  )
}
