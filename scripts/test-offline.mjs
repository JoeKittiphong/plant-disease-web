import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { chromium, devices } from '@playwright/test'

const image = process.argv[2] ?? '--all'
const mount = '/plant-disease-web/'
const root = resolve('dist')
const mime = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript',
  '.css':'text/css', '.wasm':'application/wasm', '.json':'application/json',
  '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml', '.png':'image/png' }
const requests = []
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    requests.push(path)
    const file = resolve(root, decodeURIComponent(path.slice(mount.length)) || 'index.html')
    if (!path.startsWith(mount) || !file.startsWith(root + sep)) {
      res.writeHead(404).end()
      return
    }
    const bytes = await readFile(file)
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes)
  } catch { res.writeHead(404).end() }
})
await new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen))
const origin = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {})
  const context = await browser.newContext(devices['Pixel 7'])
  const external = []
  const session = await context.newCDPSession(await context.newPage())
  const page = context.pages()[0]
  await session.send('Network.enable')
  session.on('Network.requestWillBeSent', ({request}) => {
    if (request.url.startsWith('http') && !request.url.startsWith(origin + '/')) external.push(request.url)
  })
  context.on('request', request => {
    if (request.url().startsWith('http') && !request.url().startsWith(origin + '/')) external.push(request.url())
  })
  page.on('console', message => { if (message.type() === 'error') console.error(message.text()) })
  page.on('pageerror', error => console.error(error))
  await page.goto(origin + mount)
  await page.getByRole('heading', { name: 'ตรวจอาการข้าว', exact: true }).waitFor()
  assert.ok(await page.getByLabel('อัปโหลดภาพ', { exact: true }).isEnabled())
  assert.ok(requests.every(path => !/runtime\.wasm\.bin|model_quantized\.onnx|\/samples\/|History-|Guides-|SampleGallery-|database-/.test(path)),
    'The first screen requested a deferred asset: ' + requests.join(', '))
  await page.getByText('พร้อมใช้ออฟไลน์', {exact:true}).waitFor()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  assert.equal(await page.locator('input[capture="environment"]').count(), 1)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  assert.ok(requests.some(path => path.endsWith('/models/rice/onnx/model_quantized.onnx')))
  assert.ok(requests.some(path => path.endsWith('/runtime.wasm.bin')))
  await context.setOffline(true)
  await new Promise(resolveClose => {
    server.close(resolveClose)
    server.closeAllConnections()
  })
  await page.reload()
  const scores = page.getByRole('region', {name:'ผลวิเคราะห์'})
  async function chooseSample(part, group, name) {
    await page.getByRole('radio', {name:part, exact:true}).check()
    await page.getByText('เลือกภาพตัวอย่าง', {exact:true}).click()
    await page.getByLabel('กลุ่มภาพตัวอย่าง').selectOption(group)
    await page.getByRole('button', {name, exact:true}).click()
  }
  async function analyze(part) {
    await page.getByRole('button', {name:'วิเคราะห์ภาพ', exact:true}).click()
    await scores.getByRole('heading', {name:'ผลประเมิน · '+part, exact:true}).waitFor({timeout:45000})
    return scores.locator('li').allTextContents()
  }
  if (image === '--all') {
    const fixtures = [
      ['ใบ', 'leaf_blast', 'ข้าว · โรคไหม้ รูปที่ 3', 'ข้าว · โรคไหม้'],
      ['กาบใบและโคน', 'sheath_blight', 'ข้าว · โรคกาบใบแห้ง รูปที่ 4', 'ข้าว · โรคกาบใบแห้ง'],
      ['รวงและคอรวง', 'false_smut', 'ข้าว · โรคดอกกระถิน รูปที่ 1', 'ข้าว · โรคดอกกระถิน'],
      ['ทั้งกอและราก', 'tungro', 'ข้าว · โรคใบสีส้ม (Tungro) รูปที่ 1', null],
    ]
    for (const [part, group, name, expected] of fixtures) {
      await chooseSample(part,group,name)
      const ranked = await analyze(part)
      if (expected) assert.ok(ranked[0]?.startsWith(expected), ranked.join(' | '))
      else {
        await scores.getByText('ยังไม่แน่ใจ', {exact:true}).waitFor()
        assert.ok(ranked.every(label => /ถอดฝักดาบ|เขียวเตี้ย|ใบหงิก|Tungro/.test(label)))
      }
      console.log(part, ranked[0] ?? 'ยังไม่แน่ใจ (งดแสดงชื่อโรค)')
    }
    const input = page.getByLabel('อัปโหลดภาพ', {exact:true})
    await page.getByRole('radio', {name:'รวงและคอรวง', exact:true}).check()
    assert.equal(await scores.count(), 0)
    await input.setInputFiles('public/samples/sheath_blight-4.jpg')
    assert.deepEqual(await analyze('รวงและคอรวง'), [])
    await scores.getByText('ผลอันดับแรกอยู่นอกกลุ่มที่เลือก', {exact:false}).waitFor()
    await page.getByLabel('อัปโหลดภาพเสริม', {exact:true}).setInputFiles('public/samples/false-smut-example.jpg')
    await page.getByRole('button', {name:'ตรวจเทียบสองภาพ', exact:true}).click()
    await scores.getByText('สองภาพให้ผลต่างกัน', {exact:false}).waitFor()
    await scores.getByText('ยังไม่แน่ใจ', {exact:true}).waitFor()
  } else {
    if (image === '--rice') await chooseSample('ใบ','healthy_rice_leaf','ข้าว · ใบปกติ รูปที่ 2')
    else if (image === '--rice-blast') await chooseSample('ใบ','leaf_blast','ข้าว · โรคไหม้ รูปที่ 1')
    else await page.getByLabel('อัปโหลดภาพ',{exact:true}).setInputFiles(image)
    console.log(await analyze('ใบ'))
  }
  await page.getByRole('link', {name:'ประวัติ'}).click()
  await page.getByText('ดูผลการตรวจ', {exact:true}).first().waitFor()
  await page.reload()
  await page.getByText('ดูผลการตรวจ', {exact:true}).first().click()
  await scores.waitFor()
  if (image === '--all') await page.getByRole('img',{name:'ภาพข้าวเสริม'}).waitFor()
  await page.getByRole('button', {name:'ลบรายการ'}).first().click()
  await page.getByRole('link', {name:'คู่มือ'}).click()
  await page.getByRole('heading', {name:'คู่มือสังเกตอาการข้าว'}).waitFor()
  assert.equal(new Set(requests.filter(path => /\/samples\/.*\.jpg$/.test(path))).size, 34)
  assert.deepEqual(external, [])
  console.log('Offline inference, history and guide passed. No external requests.')
} finally {
  await browser?.close()
  server.close()
}

