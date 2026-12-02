export const base = new URL(import.meta.env.BASE_URL, location.href).href
export function sampleUrl(file: string) {
  return new URL('samples/' + file, base).href
}
