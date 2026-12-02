import { createHash } from 'node:crypto'
import { readdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const root = 'dist'

const riceModel = await readFile(join(root, 'models/rice/onnx/model_quantized.onnx'))
const riceHash = createHash('sha256').update(riceModel).digest('hex')
if (riceHash !== '9f78b4268baa25602e63c8ce5d0b88a8ee3ae80b5bc379d5e1881ab76dbc3cac') {
  throw new Error('Rice ONNX model is incomplete or differs from the verified checkpoint')
}

async function walk(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = await Promise.all(entries.map(entry => entry.isDirectory()
    ? walk(join(directory, entry.name), prefix + entry.name + '/')
    : prefix + entry.name))
  return files.flat()
}
const builtFiles = await walk(root)
const wasmFiles = builtFiles.filter(file => file.endsWith('.wasm'))
if (wasmFiles.length !== 1) throw new Error('Expected exactly one bundled WASM runtime')
const wasmPath = join(root, wasmFiles[0])
const compressed = 'runtime.wasm.bin'
await writeFile(join(root, compressed), gzipSync(await readFile(wasmPath), { level: 9 }))
await unlink(wasmPath)
const files = [...builtFiles.filter(file =>
  file !== 'sw.js' && file !== '.nojekyll' && file !== wasmFiles[0]), compressed].sort()
const html = await readFile(join(root, 'index.html'), 'utf8')
const references = Array.from(html.matchAll(/(?:src|href)="\.\/([^"]+)"/g), match => match[1])
const manifest = JSON.parse(await readFile(join(root, 'manifest.webmanifest'), 'utf8'))
const shell = [...new Set(['index.html', ...references, ...manifest.icons.map(icon => icon.src)])]
if (!shell.every(file => files.includes(file))) throw new Error('Offline shell has a missing file')
const template = await readFile('scripts/sw.js', 'utf8')
const hash = createHash('sha256').update(template)
for (const file of files) hash.update(file).update(await readFile(join(root, file)))
await writeFile(join(root, 'sw.js'), template
  .replace('__VERSION__', hash.digest('hex').slice(0, 16))
  .replace('__FILES__', JSON.stringify(files))
  .replace('__SHELL__', JSON.stringify(shell)))

