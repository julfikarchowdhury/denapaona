import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  addEntry,
  addParty,
  balanceOf,
  balancesByParty,
  deleteEntry,
  totalsOf,
  updateEntry,
} from './ledger'
import { LedgerDatabase, type Entry } from './schema'

let db: LedgerDatabase

beforeEach(() => {
  db = new LedgerDatabase(`test-${crypto.randomUUID()}`)
})
afterEach(() => db.delete())

const entry = (type: Entry['type'], amount: number, partyId = 'p1') =>
  addEntry(db, { partyId, type, amount, note: '', date: '2026-12-21' })

describe('ledger', () => {
  it('marks new records as not synced', async () => {
    const party = await addParty(db, { type: 'customer', name: 'রফিক', phone: '' })
    expect(await db.parties.get(party.id)).toMatchObject({ name: 'রফিক', dirty: 1, deletedAt: null })
  })

  it('updates the balance after adding, editing and deleting entries', async () => {
    const sale = await entry('gave', 87500)
    const payment = await entry('got', 50000)
    expect(balanceOf(await db.entries.toArray())).toBe(37500)

    await updateEntry(db, sale.id, { amount: 90000 })
    expect(balanceOf(await db.entries.toArray())).toBe(40000)

    await deleteEntry(db, payment.id)
    expect(balanceOf(await db.entries.toArray())).toBe(90000)
  })

  it('keeps deleted entries so the deletion can sync', async () => {
    const sale = await entry('gave', 100)
    await db.entries.update(sale.id, { dirty: 0 })
    await deleteEntry(db, sale.id)

    const stored = await db.entries.get(sale.id)
    expect(stored?.deletedAt).not.toBeNull()
    expect(stored?.dirty).toBe(1)
    expect(stored?.updatedAt).toBeGreaterThan(sale.updatedAt)
  })

  it('does not offset one party against another in the totals', async () => {
    await entry('gave', 70000, 'p1')
    await entry('got', 30000, 'p2')
    const balances = balancesByParty(await db.entries.toArray())
    expect(totalsOf(balances.values())).toEqual({ receivable: 70000, payable: 30000 })
  })

  it.each([0, -1, 1.5, Number.NaN])('rejects amount %d', async (amount) => {
    await expect(entry('gave', amount)).rejects.toThrow(RangeError)
  })
})
