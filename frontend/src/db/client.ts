import { loadSession } from '../lib/session'
import { LedgerDatabase } from './schema'

const session = loadSession()

/**
 * Each shop has its own database, so two shops using one phone never mix.
 * The page reloads on login and logout, which selects the right one.
 */
export const db = new LedgerDatabase(session ? `denapaona-${session.user.id}` : 'denapaona')
