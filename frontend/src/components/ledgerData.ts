import { useOutletContext } from 'react-router-dom'
import type { Entry, Party } from '../db/schema'

export interface LedgerData {
  parties: Party[]
  entries: Entry[]
}

/** Ledger records loaded by `Layout`. */
export const useLedgerData = () => useOutletContext<LedgerData>()
