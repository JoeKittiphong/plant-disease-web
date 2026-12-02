import { riceParts } from './rice-parts'
import { thaiLabel, type Result } from './data'

export function Scores({ result }: { result: Result }) {
  return <section className="card" aria-label="ผลวิเคราะห์">
    <div className={'badge ' + (result.uncertain ? 'warn' : '')}>{result.uncertain ? 'ยังไม่แน่ใจ' : 'ผลประเมินเบื้องต้น'}</div>
    <h2>{result.part ? 'ผลประเมิน · ' + riceParts[result.part].label : 'ผลประเมินจากภาพ'}</h2>
    {result.outsidePart && <p>ผลอันดับแรกอยู่นอกกลุ่มที่เลือก ลองตรวจส่วนที่เลือกหรือถ่ายจุดที่มีอาการให้ชัดขึ้น</p>}
    <ol className="scores">{result.top.map(({label,score}) => <li key={label}>
      <div><span>{thaiLabel(label)}</span><strong>{(score * 100).toFixed(1)}%</strong></div>
      <progress value={score} max={1} aria-label={thaiLabel(label)} />
    </li>)}</ol>
    <p className="muted">คะแนนเป็นผลจากโมเดลและอาจสูงได้แม้ทายผิด</p>
    {result.reviewed && <p>{result.disagrees ? 'สองภาพให้ผลต่างกัน ควรให้ผู้เชี่ยวชาญตรวจภาพ' : 'ตรวจเทียบกับภาพเสริมแล้ว'}</p>}
  </section>
}
