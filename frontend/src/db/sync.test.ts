import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addEntry, addParty, updateEntry } from './ledger'
import { LedgerDatabase } from './schema'
import { countPending, pushChanges, restoreLedger, type LedgerPayload } from './sync'

const EMPTY: LedgerPayload = { parties: [], entries: [], cashEntries: [] }

let db: LedgerDatabase
let pushed: LedgerPayload[]
const api = {
  pull: vi.fn(async () => EMPTY),
  push: vi.fn(async (payload: LedgerPayload) => void pushed.push(payload)),
}

beforeEach(() => {
  db = new LedgerDatabase(`test-${crypto.randomUUID()}`)
  pushed = []
  vi.clearAllMocks()
})
afterEach(() => db.delete())

async function sale(amount = 100) {
  const party = await addParty(db, { type: 'customer', name: 'রফিক', phone: '' })
  return addEntry(db, { partyId: party.id, type: 'gave', amount, note: '', date: '2026-12-21' })
}

describe('pushChanges', () => {
  it('sends parties before entries and leaves nothing pending', async () => {
    await sale()
    expect(await countPending(db)).toBe(2)

    await pushChanges(db, api)

    expect(pushed.map((p) => [p.parties.length, p.entries.length])).toEqual([[1, 0], [0, 1]])
    expect(pushed[1].entries[0]).not.toHaveProperty('dirty')
    expect(await countPending(db)).toBe(0)
  })

  it('splits a large ledger into batches', async () => {
    for (let i = 0; i < 501; i++) await addParty(db, { type: 'customer', name: `${i}`, phone: '' })
    await pushChanges(db, api)
    expect(pushed.map((p) => p.parties.length)).toEqual([500, 1])
  })

  it('keeps records pending when the server cannot be reached', async () => {
    await sale()
    api.push.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(pushChanges(db, api)).rejects.toThrow('Failed to fetch')
    expect(await countPending(db)).toBe(2)
  })

  it('sends again when a record is edited during the sync', async () => {
    const entry = await sale()
    api.push.mockImplementation(async (payload) => {
      pushed.push(payload)
      if (pushed.length === 2) await updateEntry(db, entry.id, { amount: 250 })
    })

    await pushChanges(db, api)

    expect(pushed.at(-1)?.entries[0].amount).toBe(250)
    expect(await countPending(db)).toBe(0)
  })
})

describe('restoreLedger', () => {
  it('adds server records and replaces older local ones only', async () => {
    const entry = await sale(100)
    const { dirty: _dirty, ...remote } = entry
    const other = { ...remote, id: crypto.randomUUID(), amount: 700 }

    api.pull.mockResolvedValueOnce({
      ...EMPTY,
      entries: [{ ...remote, amount: 1, updatedAt: entry.updatedAt - 1 }, other],
    })
    await restoreLedger(db, api)
    expect(await db.entries.get(entry.id)).toMatchObject({ amount: 100, dirty: 1 })
    expect(await db.entries.get(other.id)).toMatchObject({ amount: 700, dirty: 0 })

    api.pull.mockResolvedValueOnce({
      ...EMPTY,
      entries: [{ ...remote, amount: 300, updatedAt: entry.updatedAt + 1 }],
    })
    await restoreLedger(db, api)
    expect(await db.entries.get(entry.id)).toMatchObject({ amount: 300, dirty: 0 })
  })
})
