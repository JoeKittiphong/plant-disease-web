import type { RicePart } from './rice-parts'


export interface Prediction { label: string; score: number }
export interface Result {
  crop?: string
  part?: RicePart
  outsidePart?: boolean
  reviewed?: boolean
  disagrees?: boolean
  top: Prediction[]
  uncertain: boolean
}
export interface Entry extends Result { id?: number; date: number; image: Blob; extra?: Blob }
const crops: Record<string,string> = {
  rice:'ข้าว', apple:'แอปเปิล', blueberry:'บลูเบอร์รี', cherry:'เชอร์รี', cherry_including_sour:'เชอร์รี',
  corn:'ข้าวโพด', corn_maize:'ข้าวโพด', grape:'องุ่น', orange:'ส้ม', peach:'พีช',
  pepper:'พริกหวาน', pepper_bell:'พริกหวาน', potato:'มันฝรั่ง', raspberry:'ราสป์เบอร์รี',
  soybean:'ถั่วเหลือง', squash:'สควอช', strawberry:'สตรอว์เบอร์รี', tomato:'มะเขือเทศ',
}
const conditions: Record<string,string> = {
  bacterial_blight:'โรคขอบใบแห้ง', bacterial_streak:'โรคใบขีดโปร่งแสง',
  bakanae:'โรคถอดฝักดาบ', brown_spot:'โรคใบจุดสีน้ำตาล',
  false_smut:'โรคดอกกระถิน', grassy_stunt_virus:'โรคเขียวเตี้ย (Grassy stunt)',
  hispa:'แมลงดำหนามข้าว', leaf_blast:'โรคไหม้', leaf_scald:'โรคใบวงสีน้ำตาล',
  narrow_brown_spot:'โรคใบขีดสีน้ำตาล', neck_blast:'โรคไหม้คอรวง',
  ragged_stunt_virus:'โรคใบหงิก (โรคจู๋)', sheath_blight:'โรคกาบใบแห้ง',
  sheath_rot:'โรคกาบใบเน่า', stem_rot:'โรคลำต้นเน่า', tungro:'โรคใบสีส้ม (Tungro)',
  bacterial_leaf_blight:'โรคขอบใบแห้ง', blast:'โรคไหม้', other:'อาการอื่น', healthy:'ใบปกติ', apple_scab:'โรคสะเก็ดแอปเปิล', black_rot:'โรคเน่าดำ', cedar_apple_rust:'โรคราสนิมแอปเปิล',
  powdery_mildew:'โรคราแป้ง', cercospora_leaf_spot_gray_leaf_spot:'โรคใบจุดสีเทา',
  common_rust:'โรคราสนิม', northern_leaf_blight:'โรคใบไหม้แผลใหญ่',
  esca_black_measles:'โรคเอสกา', leaf_blight_isariopsis_leaf_spot:'โรคใบไหม้',
  haunglongbing_citrus_greening:'โรคกรีนนิ่ง', huanglongbing_citrus_greening:'โรคกรีนนิ่ง',
  bacterial_spot:'โรคใบจุดแบคทีเรีย', early_blight:'โรคใบไหม้ระยะแรก', late_blight:'โรคใบไหม้ระยะหลัง',
  leaf_scorch:'โรคใบไหม้', leaf_mold:'โรคราใบ', septoria_leaf_spot:'โรคใบจุดเซปโทเรีย',
  spider_mites_two_spotted_spider_mite:'ไรแดงสองจุด', target_spot:'โรคใบจุดวง', 
  tomato_yellow_leaf_curl_virus:'โรคใบหงิกเหลือง', tomato_mosaic_virus:'โรคใบด่างมะเขือเทศ',
}
export function thaiLabel(label: string) {
  const [crop, condition] = label.toLowerCase().split('___').map(part =>
    part.replace(/[^a-z]+/g, '_').replace(/^_|_$/g, ''))
  return crops[crop] && conditions[condition] ? crops[crop] + ' · ' + conditions[condition] : label.replaceAll('_', ' ')
}
