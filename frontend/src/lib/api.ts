import type { LedgerPayload } from '../db/sync'
import { loadSession, type Session } from './session'

export class ApiError extends Error {
  readonly status: number
  readonly fields: string[]

  constructor(status: number, fields: string[]) {
    super(`Request failed with status ${status}`)
    this.status = status
    this.fields = fields
  }
}

async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const token = loadSession()?.token
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  })

  if (!response.ok) {
    const details = (await response.json().catch(() => null)) as { errors?: object } | null
    throw new ApiError(response.status, Object.keys(details?.errors ?? {}))
  }
  return (response.status === 204 ? undefined : await response.json()) as T
}

type AuthResponse = Omit<Session, 'restored'>

export const api = {
  register: (data: { shop_name: string; phone: string; pin: string }) =>
    request<AuthResponse>('POST', '/register', data),
  login: (data: { phone: string; pin: string }) => request<AuthResponse>('POST', '/login', data),
  logout: () => request<void>('POST', '/logout'),
  pull: () => request<LedgerPayload>('GET', '/ledger'),
  push: (payload: LedgerPayload) => request<void>('POST', '/ledger/sync', payload),
}
