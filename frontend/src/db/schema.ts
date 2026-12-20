import Dexie, { type EntityTable } from 'dexie'

/** Fields shared by every record that syncs with the server. */
export interface SyncRecord {
  id: string
  createdAt: number
  updatedAt: number
  deletedAt: number | null
  /** 1 while the server has not confirmed the latest change. Indexed, so not a boolean. */
  dirty: 0 | 1
}

export interface Party extends SyncRecord {
  type: 'customer' | 'supplier'
  name: string
  phone: string
}

export interface Entry extends SyncRecord {
  partyId: string
  /** `gave`: the party owes the shop more. `got`: the party owes the shop less. */
  type: 'gave' | 'got'
  amount: number
  note: string
  /** Local calendar day, YYYY-MM-DD. */
  date: string
}

export interface CashEntry extends SyncRecord {
  type: 'in' | 'out'
  amount: number
  note: string
  date: string
}

export class LedgerDatabase extends Dexie {
  parties!: EntityTable<Party, 'id'>
  entries!: EntityTable<Entry, 'id'>
  cashEntries!: EntityTable<CashEntry, 'id'>

  constructor(name = 'denapaona') {
    super(name)
    this.version(1).stores({
      parties: 'id, dirty',
      entries: 'id, partyId, date, dirty',
      cashEntries: 'id, date, dirty',
    })
  }
}

export const db = new LedgerDatabase()
