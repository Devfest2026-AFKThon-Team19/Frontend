const WHITESPACE_RE = /[\s\u00A0]/u

function normalizeForCount(text: string): string {
  return text.normalize('NFC').replace(/\r\n/g, '\n')
}

export function countWithSpaces(text: string): number {
  return Array.from(normalizeForCount(text)).length
}

export function countWithoutSpaces(text: string): number {
  let count = 0
  for (const ch of normalizeForCount(text)) {
    if (!WHITESPACE_RE.test(ch)) {
      count += 1
    }
  }
  return count
}
