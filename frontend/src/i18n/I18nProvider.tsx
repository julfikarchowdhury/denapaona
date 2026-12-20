import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { formatTaka, type Language } from '../lib/money'
import { I18nContext } from './context'
import { bn, en } from './messages'

const STORAGE_KEY = 'denapaona.language'

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() =>
    localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'bn',
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, language)
    document.documentElement.lang = language
  }, [language])

  const value = useMemo(
    () => ({
      language,
      t: language === 'bn' ? bn : en,
      money: (poisha: number) => `৳${formatTaka(poisha, language)}`,
      toggleLanguage: () => setLanguage((current) => (current === 'bn' ? 'en' : 'bn')),
    }),
    [language],
  )

  return <I18nContext value={value}>{children}</I18nContext>
}
