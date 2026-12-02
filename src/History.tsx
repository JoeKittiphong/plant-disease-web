import { useEffect, useState } from 'react'
import { db } from './database'
import { thaiLabel, type Entry } from './data'
import { Scores } from './Scores'
import { useImage } from './use-image'

function HistoryRow({ entry, remove }: {entry: Entry; remove: () => void}) {
  const url = useImage(entry.image)
  const extraUrl = useImage(entry.extra)
  return <article className="card">
    <div className="record"><img loading="lazy" src={url} alt="ภาพใบพืชในประวัติ"/><div><strong>{entry.top[0] ? thaiLabel(entry.top[0].label) : 'ยังไม่แน่ใจ'}</strong><p>{new Date(entry.date).toLocaleString('th-TH')}</p></div></div>
    <details><summary>ดูผลการตรวจ</summary><Scores result={entry}/>{extraUrl && <div className="record"><img loading="lazy" src={extraUrl} alt="ภาพข้าวเสริม"/></div>}</details>
    <button className="button light" onClick={remove}>ลบรายการ</button>
  </article>
}
export default function History() {
  const [entries, setEntries] = useState<Entry[]>()
  const [error, setError] = useState('')
  useEffect(() => { void db.scans.orderBy('date').reverse().toArray().then(setEntries).catch(() => setError('เปิดประวัติไม่ได้')) }, [])
  async function remove(id: number) {
    try { await db.scans.delete(id); setEntries(items => items?.filter(item => item.id !== id)) }
    catch { setError('ลบรายการไม่สำเร็จ') }
  }
  return <><h1>ประวัติการตรวจ</h1>{error && <p role="alert">{error}</p>}{entries?.length === 0 && <p className="card">ยังไม่มีประวัติการตรวจ</p>}
    {entries?.map(entry => <HistoryRow key={entry.id} entry={entry} remove={() => void remove(entry.id!)}/>)}</>
}
