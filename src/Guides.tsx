import { NavLink, useSearchParams } from 'react-router-dom'
import { sampleUrl } from './assets'
import { riceParts } from './rice-parts'
import { riceSamples } from './samples'

export default function Guides() {
  const selected = useSearchParams()[0].get('part')
  const groups = Object.entries(riceParts)
  const visibleGroups = groups.filter(([part]) => part === selected)
  return <><h1>คู่มือสังเกตอาการข้าว</h1>
    {visibleGroups.length > 0 && <NavLink to="/guide" className="button light">ดูคู่มือทุกส่วน</NavLink>}
    {(visibleGroups.length ? visibleGroups : groups).map(([part, group]) => <section key={part} className="card">
      <h2>{group.label}</h2><p>{group.photo}</p>
      {part === 'sheath' && <div className="sample-grid my-3">
        {riceSamples.find(group => group.id === 'sheath_blight')?.files.map((file, index) => (
          <figure key={file} className="sample"><img src={sampleUrl(file)} alt={'ตัวอย่างกาบใบแห้งรูปที่ ' + (index + 1)} loading="lazy" width="256" height="256"/><figcaption className="p-2 text-sm">กาบใบแห้ง · รูปที่ {index + 1}</figcaption></figure>
        ))}
        <a className="text-sm underline" href="./samples/rice-credits.txt" download>ที่มาภาพ · CC BY 4.0</a>
      </div>}
      <ul className="space-y-3">{group.topics.map(([title, body]) => <li key={title}><strong>{title}</strong><p>{body}</p></li>)}</ul>
    </section>)}
    <p className="muted"><a className="underline" href="https://rkb.ricethailand.go.th/web/content_page.php?code=9SJUNVNKR8KHKCAC35AUT698RJ6YM">แหล่งอ้างอิง · กรมการข้าว</a></p>
  </>
}
