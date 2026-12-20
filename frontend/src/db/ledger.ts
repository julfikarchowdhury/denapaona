import type { CashEntry, Entry, LedgerDatabase, Party, SyncRecord } from './schema'

type Input<T extends SyncRecord> = Omit<T, keyof SyncRecord>

function newRecord(): SyncRecord {
  const now = Date.now()
  return { id: crypto.randomUUID(), createdAt: now, updatedAt: now, deletedAt: null, dirty: 1 }
}

/** Always moves forward, so an edit within the same millisecond still counts as newer. */
function touch(record: SyncRecord) {
  return { updatedAt: Math.max(Date.now(), record.updatedAt + 1), dirty: 1 as const }
}

function assertAmount(amount: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError('Amount must be a positive integer number of poisha')
  }
}

export async function addParty(db: LedgerDatabase, input: Input<Party>): Promise<Party> {
  const party = { ...input, ...newRecord() }
  await db.parties.add(party)
  return party
}

export async function addEntry(db: LedgerDatabase, input: Input<Entry>): Promise<Entry> {
  assertAmount(input.amount)
  const entry = { ...input, ...newRecord() }
  await db.entries.add(entry)
  return entry
}

export async function addCashEntry(
  db: LedgerDatabase,
  input: Input<CashEntry>,
): Promise<CashEntry> {
  assertAmount(input.amount)
  const entry = { ...input, ...newRecord() }
  await db.cashEntries.add(entry)
  return entry
}

export async function updateEntry(
  db: LedgerDatabase,
  id: string,
  changes: Partial<Omit<Input<Entry>, 'partyId'>>,
): Promise<void> {
  if (changes.amount !== undefined) assertAmount(changes.amount)
  await db.transaction('rw', db.entries, async () => {
    const entry = await db.entries.get(id)
    if (!entry || entry.deletedAt) throw new Error('Entry not found')
    await db.entries.put({ ...entry, ...changes, ...touch(entry) })
  })
}

export async function deleteEntry(db: LedgerDatabase, id: string): Promise<void> {
  await db.transaction('rw', db.entries, async () => {
    const entry = await db.entries.get(id)
    if (!entry || entry.deletedAt) return
    const change = touch(entry)
    await db.entries.put({ ...entry, ...change, deletedAt: change.updatedAt })
  })
}

/** Positive: the shop will receive (পাবো). Negative: the shop will pay (দেবো). */
export function balanceOf(entries: Entry[]): number {
  return entries.reduce((sum, entry) => {
    if (entry.deletedAt) return sum
    return entry.type === 'gave' ? sum + entry.amount : sum - entry.amount
  }, 0)
}

export function balancesByParty(entries: Entry[]): Map<string, number> {
  const balances = new Map<string, number>()
  for (const entry of entries) {
    balances.set(entry.partyId, (balances.get(entry.partyId) ?? 0) + balanceOf([entry]))
  }
  return balances
}

export function totalsOf(balances: Iterable<number>): { receivable: number; payable: number } {
  let receivable = 0
  let payable = 0
  for (const balance of balances) {
    if (balance > 0) receivable += balance
    else payable -= balance
  }
  return { receivable, payable }
}
