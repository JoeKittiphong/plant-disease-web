import Dexie, { type Table } from 'dexie'
import type { Entry } from './data'

class LeafDatabase extends Dexie {
  scans!: Table<Entry, number>
  constructor() {
    super('leaf-scan')
    this.version(1).stores({ scans: '++id,date' })
  }
}
export const db = new LeafDatabase()

