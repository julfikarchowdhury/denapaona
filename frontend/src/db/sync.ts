import type { CashEntry, Entry, LedgerDatabase, Party, SyncRecord } from './schema'

const BATCH_SIZE = 500

/** Parties come first because the server rejects entries of unknown parties. */
const LISTS = ['parties', 'entries', 'cashEntries'] as const
type List = (typeof LISTS)[number]

type Remote<T> = Omit<T, 'dirty'>

export interface LedgerPayload {
  parties: Remote<Party>[]
  entries: Remote<Entry>[]
  cashEntries: Remote<CashEntry>[]
}

export interface SyncApi {
  pull: () => Promise<LedgerPayload>
  push: (payload: LedgerPayload) => Promise<void>
}

const tablesOf = (db: LedgerDatabase) => LISTS.map((list) => db.table<SyncRecord, string>(list))

export async function countPending(db: LedgerDatabase): Promise<number> {
  const counts = await Promise.all(
    tablesOf(db).map((table) => table.where('dirty').equals(1).count()),
  )
  return counts.reduce((sum, count) => sum + count, 0)
}

/** Copies server records to this phone. A local change that is newer is kept. */
export async function restoreLedger(db: LedgerDatabase, api: SyncApi): Promise<void> {
  const data = await api.pull()
  await db.transaction('rw', tablesOf(db), async () => {
    for (const list of LISTS) {
      const table = db.table<SyncRecord, string>(list)
      const local = await table.bulkGet(data[list].map((record) => record.id))
      const newer = data[list].filter(
        (record, index) => record.updatedAt > (local[index]?.updatedAt ?? -1),
      )
      await table.bulkPut(newer.map((record) => ({ ...record, dirty: 0 })))
    }
  })
}

/** Sends unsynced records in batches until none are left. */
export async function pushChanges(db: LedgerDatabase, api: SyncApi): Promise<void> {
  for (let batch = await nextBatch(db); batch; batch = await nextBatch(db)) {
    const { list, records } = batch
    await api.push({
      parties: [],
      entries: [],
      cashEntries: [],
      [list]: records.map(({ dirty: _dirty, ...record }) => record),
    })
    await markSynced(db, list, records)
  }
}

/** One transaction, so entries are only picked when every party is already synced. */
function nextBatch(db: LedgerDatabase): Promise<{ list: List; records: SyncRecord[] } | null> {
  return db.transaction('r', tablesOf(db), async () => {
    for (const list of LISTS) {
      const table = db.table<SyncRecord, string>(list)
      const records = await table.where('dirty').equals(1).limit(BATCH_SIZE).toArray()
      if (records.length > 0) return { list, records }
    }
    return null
  })
}

/** A record edited while it was being sent stays unsynced, so the edit is sent next. */
async function markSynced(db: LedgerDatabase, list: List, sent: SyncRecord[]): Promise<void> {
  const table = db.table<SyncRecord, string>(list)
  await db.transaction('rw', table, async () => {
    const current = await table.bulkGet(sent.map((record) => record.id))
    const unchanged = current.filter(
      (record, index): record is SyncRecord => record?.updatedAt === sent[index].updatedAt,
    )
    await table.bulkPut(unchanged.map((record) => ({ ...record, dirty: 0 })))
  })
}
