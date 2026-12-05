import { describe, expect, it } from 'vitest'
import { countWithoutSpaces, countWithSpaces } from './charCount'

describe('charCount', () => {
  it('returns 0 for empty string', () => {
    expect(countWithSpaces('')).toBe(0)
    expect(countWithoutSpaces('')).toBe(0)
  })

  it('counts Korean text with and without spaces', () => {
    expect(countWithSpaces('안녕하세요 반갑습니다')).toBe(11)
    expect(countWithoutSpaces('안녕하세요 반갑습니다')).toBe(10)
  })

  it('normalizes CRLF to LF and counts newline as 1 with spaces and 0 without', () => {
    expect(countWithSpaces('가\r\n나\r\n다')).toBe(5)
    expect(countWithoutSpaces('가\r\n나\r\n다')).toBe(3)
    expect(countWithSpaces('가\n나\n다')).toBe(5)
  })

  it('normalizes NFD Hangul to NFC before counting', () => {
    const nfd = '한글테스트'.normalize('NFD')
    expect(countWithSpaces(nfd)).toBe(5)
    expect(countWithoutSpaces(nfd)).toBe(5)
  })

  it('counts surrogate-pair characters (emoji) as a single code point', () => {
    expect(countWithSpaces('안녕 😀')).toBe(4)
    expect(countWithoutSpaces('안녕 😀')).toBe(3)
  })

  it('excludes tabs, NBSP, and fullwidth spaces in countWithoutSpaces', () => {
    const text = 'a\tb\u00A0c\u3000d\ne'
    expect(countWithSpaces(text)).toBe(9)
    expect(countWithoutSpaces(text)).toBe(5)
  })

  it('counts blank placeholders literally as written', () => {
    const text = '[빈칸: 하늘핀테크를 고른 이유]'
    expect(countWithSpaces(text)).toBe(18)
    expect(countWithoutSpaces(text)).toBe(15)
  })
})
