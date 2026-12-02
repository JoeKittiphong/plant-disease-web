import { lazy, Suspense, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { base, sampleUrl } from './assets'
import { thaiLabel, type Result } from './data'
import { riceParts, type RicePart } from './rice-parts'
import { Scores } from './Scores'
import { useImage } from './use-image'

const SampleGallery = lazy(() => import('./SampleGallery'))

async function prepare(file: Blob) {
  if (file.size > 25 * 1024 * 1024) throw new Error('เลือกภาพขนาดไม่เกิน 25 MB')
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('แปลงภาพไม่สำเร็จ')), 'image/jpeg', 0.88))
  } finally { bitmap.close() }
}

export function Scan() {
  const [part, setPart] = useState<RicePart>('leaf')
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [sampleGroup, setSampleGroup] = useState('healthy_rice_leaf')
  const [extra, setExtra] = useState<Blob>()
  const extraUrl = useImage(extra)
  const [image, setImage] = useState<Blob>()
  const [result, setResult] = useState<Result>()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const url = useImage(image)
  const worker = useRef<Worker | null>(null)
  useEffect(() => () => worker.current?.terminate(), [])
  async function select(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) void loadImage(async () => file, 'เปิดภาพไม่ได้ ลองใช้ไฟล์ JPEG, PNG หรือ WebP')
  }

  function selectSample(filename: string, button: HTMLButtonElement) {
    const gallery = button.closest('details')
    void loadImage(async () => {
      const response = await fetch(sampleUrl(filename))
      if (!response.ok) throw new Error('Sample image unavailable')
      return response.blob()
    }, 'เปิดภาพตัวอย่างไม่ได้ ลองใหม่อีกครั้ง').then(loaded => {
      if (loaded && gallery) {
        gallery.open = false
        gallery.querySelector('summary')?.focus()
      }
    })
  }

  async function loadImage(source: () => Promise<Blob>, errorMessage: string) {
    if (busy) return false
    setBusy('กำลังเตรียมภาพ…')
    setImage(undefined)
    setExtra(undefined)
    setResult(undefined)
    setError('')
    try {
      setImage(await prepare(await source()))
      return true
    } catch (err) {
      setError(err instanceof Error && err.message.includes('25 MB') ? err.message : errorMessage)
      return false
    }
    finally { setBusy('') }
  }

  async function selectExtra(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || busy) return
    setBusy('กำลังเตรียมภาพเสริม…')
    setError('')
    try { setExtra(await prepare(file)) }
    catch { setError('เปิดภาพเสริมไม่ได้ ใช้ภาพ JPEG, PNG หรือ WebP ขนาดไม่เกิน 25 MB') }
    finally { setBusy('') }
  }

  function analyze() {
    if (!image || busy) return
    setError('')
    setResult(undefined)
    setBusy('กำลังวิเคราะห์ภาพ…')
    try {
      const active = worker.current ??= new Worker(new URL('./inference.worker.ts', import.meta.url), { type: 'module' })
      active.onerror = () => {
        active.terminate()
        worker.current = null
        setError('เปิดตัววิเคราะห์ไม่ได้ ลองโหลดหน้าเว็บใหม่')
        setBusy('')
      }
      active.onmessage = async ({data}: MessageEvent<Result | {error:string}>) => {
        if ('error' in data) setError(data.error)
        else {
          setResult(data)
          try {
            const { db } = await import('./database')
            await db.scans.add({ ...data, image, extra, date: Date.now() })
          }
          catch { setError('วิเคราะห์สำเร็จ แต่บันทึกประวัติลงเครื่องไม่ได้') }
        }
        setBusy('')
      }
      active.postMessage({image, extra, base, part})
    } catch {
      setError('เบราว์เซอร์เปิดตัววิเคราะห์ไม่ได้')
      setBusy('')
    }
  }

  return <>
    <section className="hero"><h1>ตรวจอาการข้าว</h1><p>เลือกส่วนที่เห็นอาการ แล้วดูวิธีถ่ายภาพให้เห็นจุดสำคัญ</p></section>
    <section className="card scan">
      <fieldset className="crop-picker" disabled={!!busy}>
        <legend>ส่วนที่มีอาการ</legend>
        <div>
          {(Object.keys(riceParts) as RicePart[]).map(value => (
            <label key={value} className="crop-option">
              <input type="radio" name="part" checked={part === value} onChange={() => {
                setPart(value)
                setGalleryOpen(false)
                setImage(undefined)
                setExtra(undefined)
                setResult(undefined)
                setError('')
              }} />
              {riceParts[value].label}
            </label>
          ))}
        </div>
      </fieldset>
      <p>{riceParts[part].photo}</p>
      <p className="muted">คัดกรอง {riceParts[part].classes.map(name => thaiLabel('rice___' + name).replace(/^ข้าว · /, '')).join(' · ')}</p>
      {part === 'plant' && <p className="muted">โหมดทั้งกอเป็นการคัดกรองเบื้องต้น ควรถ่ายใกล้ส่วนที่ผิดปกติเพิ่ม โรครากปมดูได้ในคู่มือ</p>}
      <div className="slot">{image && url ? <img src={url} alt="ภาพข้าวที่เลือก" /> : <><img className="leaf" src="./leaf.svg" alt="" /><strong>เพิ่มภาพข้าว</strong><span>ถ่ายให้เห็นส่วนที่เลือกชัดเจน</span></>}</div>
      <div className="actions">
        <label className="button dark">ถ่ายภาพ<input type="file" aria-label="ถ่ายภาพ" accept="image/*" capture="environment" disabled={!!busy} onChange={select}/></label>
        <label className="button light">อัปโหลดภาพ<input type="file" aria-label="อัปโหลดภาพ" accept="image/*" disabled={!!busy} onChange={select}/></label>
      </div>
      <details key={part} onToggle={event => setGalleryOpen(event.currentTarget.open)}>
        <summary className="button light sample-toggle">เลือกภาพตัวอย่าง</summary>
        {galleryOpen && <Suspense fallback={<p role="status">กำลังโหลดภาพตัวอย่าง…</p>}>
          <SampleGallery part={part} busy={!!busy} group={sampleGroup} changeGroup={setSampleGroup} selectSample={selectSample}/>
        </Suspense>}
      </details>
      {image && <>
        {extra && extraUrl && <div className="record"><img src={extraUrl} alt="ภาพข้าวเสริม"/><button className="button light" disabled={!!busy} onClick={() => { setExtra(undefined); setResult(undefined) }}>เอาภาพเสริมออก</button></div>}
        {(extra || result?.uncertain) && <div className="card">
          <h2>{extra ? 'ภาพเสริม' : 'ลองเพิ่มภาพอีกมุม'}</h2>
          <p>ถ่ายต้นเดิมอีกมุม ให้เห็นตำแหน่งอาการและส่วนที่เลือกชัดขึ้น แล้วกดวิเคราะห์อีกครั้ง</p>
          <div className="actions">
            <label className="button light">ถ่ายภาพเสริม<input type="file" aria-label="ถ่ายภาพเสริม" accept="image/*" capture="environment" disabled={!!busy} onChange={selectExtra}/></label>
            <label className="button light">อัปโหลดภาพเสริม<input type="file" aria-label="อัปโหลดภาพเสริม" accept="image/*" disabled={!!busy} onChange={selectExtra}/></label>
          </div>
        </div>}
        <button className="button analyze" disabled={!!busy} onClick={analyze}>{extra ? 'ตรวจเทียบสองภาพ' : 'วิเคราะห์ภาพ'}</button>
      </>}
      {busy && <p role="status">{busy}</p>}
      {error && <p role="alert" className="warn">{error}</p>}
    </section>
    {result && <Scores result={result}/>}
    <p className="privacy">รูปภาพและประวัติเก็บในอุปกรณ์นี้</p>
  </>
}
