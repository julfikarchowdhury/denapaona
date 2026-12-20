const STORAGE_KEY = 'denapaona.session'

export interface Session {
  token: string
  user: { id: number; shop_name: string; phone: string }
  /** True once the shop's existing records have been copied to this phone. */
  restored: boolean
}

export function loadSession(): Session | null {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored ? (JSON.parse(stored) as Session) : null
}

export function saveSession(session: Session): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY)
}
