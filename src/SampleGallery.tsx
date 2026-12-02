import { sampleUrl } from './assets'
import { riceSamples } from './samples'
import type { RicePart } from './rice-parts'

export default function SampleGallery({ part, busy, group, changeGroup, selectSample }: {
  part: RicePart
  busy: boolean
  group: string
  changeGroup: (group: string) => void
  selectSample: (file: string, button: HTMLButtonElement) => void
}) {
  const partSamples = riceSamples.filter(sample => sample.part === part)
  const selectedSamples = partSamples.find(sample => sample.id === group) ?? partSamples[0]
  return <>
    <div className="my-3">
      <label htmlFor="sample-group" className="font-semibold">กลุ่มภาพตัวอย่าง</label>
      <select id="sample-group" value={selectedSamples?.id ?? ''} disabled={!!busy}
        onChange={event => changeGroup(event.target.value)}
        className="mt-1 min-h-11 w-full rounded-lg border border-emerald-900/25 bg-white px-3">
        {partSamples.map(group => (
          <option key={group.id} value={group.id}>{group.label} ({group.files.length} รูป)</option>
        ))}
      </select>
    </div>
    <div className="sample-grid">{selectedSamples?.files.map((file, index) => (
      <button key={file} type="button" className="sample" disabled={!!busy} aria-label={selectedSamples.label + ' รูปที่ ' + (index + 1)} onClick={event => selectSample(file, event.currentTarget)}>
        <img src={sampleUrl(file)} alt="" loading="lazy" width="256" height="256" /><span>รูปที่ {index + 1}</span>
      </button>
    ))}</div>
    <p className="muted mt-2">ชื่ออาการมาจากป้ายกำกับต้นทาง</p>
    <p className="muted mt-2">ภาพจาก <a className="underline" href="./samples/rice-credits.txt" download>เครดิตและสิทธิ์ใช้ภาพ</a></p>
  </>
}
