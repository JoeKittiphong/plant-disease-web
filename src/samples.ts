import type { RicePart } from './rice-parts'

interface SampleGroup {
  id: string
  part: RicePart
  label: string
  files: string[]
}

export const riceSamples: SampleGroup[] = [
  { id: 'false_smut', part: 'panicle', label: 'ข้าว · โรคดอกกระถิน',
    files: ['false-smut-example.jpg'] },
  { id: 'tungro', part: 'plant', label: 'ข้าว · โรคใบสีส้ม (Tungro)',
    files: ['tungro-example.jpg'] },
  { id: 'healthy_rice_leaf', part: 'leaf', label: 'ข้าว · ใบปกติ',
    files: ['rice-healthy.jpg', 'healthy_rice_leaf-1.jpg', 'healthy_rice_leaf-2.jpg', 'healthy_rice_leaf-3.jpg', 'healthy_rice_leaf-4.jpg', 'healthy_rice_leaf-5.jpg'] },
  { id: 'leaf_blast', part: 'leaf', label: 'ข้าว · โรคไหม้',
    files: ['rice-blast.jpg', 'leaf_blast-1.jpg', 'leaf_blast-2.jpg', 'leaf_blast-3.jpg', 'leaf_blast-4.jpg', 'leaf_blast-5.jpg'] },
  { id: 'bacterial_leaf_blight', part: 'leaf', label: 'ข้าว · โรคขอบใบแห้ง',
    files: ['bacterial_leaf_blight-1.jpg', 'bacterial_leaf_blight-2.jpg', 'bacterial_leaf_blight-3.jpg', 'bacterial_leaf_blight-4.jpg', 'bacterial_leaf_blight-5.jpg'] },
  { id: 'brown_spot', part: 'leaf', label: 'ข้าว · ใบจุดสีน้ำตาล',
    files: ['brown_spot-1.jpg', 'brown_spot-2.jpg', 'brown_spot-3.jpg', 'brown_spot-4.jpg', 'brown_spot-5.jpg'] },
  { id: 'leaf_scald', part: 'leaf', label: 'ข้าว · โรคใบวงสีน้ำตาล',
    files: ['leaf_scald-1.jpg', 'leaf_scald-2.jpg', 'leaf_scald-3.jpg', 'leaf_scald-4.jpg', 'leaf_scald-5.jpg'] },
  { id: 'sheath_blight', part: 'sheath', label: 'ข้าว · โรคกาบใบแห้ง',
    files: ['sheath_blight-1.jpg', 'sheath_blight-2.jpg', 'sheath_blight-3.jpg', 'sheath_blight-4.jpg', 'sheath_blight-5.jpg'] },
]
