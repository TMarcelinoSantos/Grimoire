import type { Feature } from '@/data/characters'

const SMALL = /^(of|the|and|to|in|with|a|an|or|for)$/
const isTitle = (text: string) => text.split(/\s+/).every((word) => SMALL.test(word) || /^[^a-z]/.test(word))

export const newFeature = (name: string, text = ''): Feature => ({ name, text, max: 0, used: 0, reset: 'long' })

/**
 * Splits a sheet's features text into entries. A paragraph starts a new one when it opens with a short
 * capitalised title, as in "Eyes of Night. You can see…" or "Damage Immunities: poison".
 */
export function parseFeatures(text = ''): Feature[] {
  const list: Feature[] = []
  const paragraphs = text
    .replace(/\r\n?/g, '\n')
    .replace(/^-{3,}.*$/gm, '') // rulers such as "-----Other Traits-----"
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
  for (const paragraph of paragraphs) {
    const [, name, body] =
      paragraph.match(/^([^.\n]{2,60})\.\s+([^]+)$/) ?? paragraph.match(/^([^:\n]{2,40}):\s*([^]+)$/) ?? []
    const last = list[list.length - 1]
    if (name && body && isTitle(name)) list.push(newFeature(name, body))
    else if (last) last.text += `\n\n${paragraph}`
    else list.push(newFeature('Other features', paragraph))
  }
  return list
}
