import { env, PreTrainedModel, MobileNetV2ImageProcessor, RawImage } from '@huggingface/transformers'
import { riceParts, type RicePart } from './rice-parts'
import type { Prediction, Result } from './data'

type Scan = { image: Blob; extra?: Blob; base: string; part: RicePart }

interface RiceLabels { classes: string[] }

let runtime: Promise<void> | undefined
let rice: ReturnType<typeof loadRice> | undefined

async function configure(base: string) {
  env.allowRemoteModels = false
  env.allowLocalModels = true
  env.localModelPath = new URL('models/', base).href
  const wasm = env.backends.onnx.wasm!
  wasm.numThreads = 1
  wasm.wasmPaths = undefined
  if (import.meta.env.PROD) {
    const response = await fetch(new URL('runtime.wasm.bin', base))
    if (!response.ok || !response.body) throw new Error('WASM runtime could not be loaded')
    wasm.wasmBinary = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  }
}

function rank(values: Float32Array, labels: string[]): Prediction[] {
  if (values.length !== labels.length || values.some(value => !Number.isFinite(value))) {
    throw new Error('Invalid model output')
  }
  const maximum = Math.max(...values)
  const weights = Array.from(values, value => Math.exp(value - maximum))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return weights.map((weight, index) => ({ label: labels[index], score: weight / total }))
    .sort((left, right) => right.score - left.score)
}

async function loadRice(base: string) {
  const response = await fetch(new URL('models/rice/labels.json', base))
  if (!response.ok) throw new Error('Rice label metadata unavailable')
  const settings = await response.json() as RiceLabels
  const model = await PreTrainedModel.from_pretrained('rice', { device: 'wasm', dtype: 'q8', local_files_only: true })
  const processor = await MobileNetV2ImageProcessor.from_pretrained('rice', { local_files_only: true })
  return { model, processor, settings }
}

async function classify(image: Blob, base: string, part: RicePart) {
  const { model, processor, settings } = await (rice ??= loadRice(base))
  const { pixel_values } = await processor(await RawImage.fromBlob(image))
  const { logits } = await model({ input: pixel_values })
  const ranked = rank(logits.data as Float32Array, settings.classes)
  const [first, second] = ranked
  const eligible = new Set<string>(riceParts[part].classes)
  const outsidePart = !eligible.has(first.label)
  const top = outsidePart ? [] : ranked.filter(item => eligible.has(item.label)).slice(0, 3)
  return {
    part,
    outsidePart,
    top: top.map(item => ({ ...item, label: 'rice___' + item.label })),
    uncertain: outsidePart || part === 'plant' || first.score < 0.9 || first.score - second.score < 0.2,
  }
}

self.onmessage = async ({ data }: MessageEvent<Scan>) => {
  try {
    await (runtime ??= configure(data.base))
    const primary = await classify(data.image, data.base, data.part)
    const extra = data.extra ? await classify(data.extra, data.base, data.part) : undefined
    const disagrees = extra !== undefined && primary.top[0]?.label !== extra.top[0]?.label
    const result: Result = {
      ...primary,
      reviewed: extra !== undefined,
      disagrees,
      uncertain: primary.uncertain || extra?.uncertain === true || disagrees,
    }
    self.postMessage(result)
  } catch (error) {
    runtime = undefined
    rice = undefined
    console.error(error)
    self.postMessage({ error: 'วิเคราะห์ภาพไม่สำเร็จ ลองเปิดเว็บขณะออนไลน์ให้โหลดไฟล์ครบ แล้วลองอีกครั้ง' })
  }
}
