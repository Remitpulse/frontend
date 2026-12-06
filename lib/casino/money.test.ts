import { describe, expect, it } from 'vitest'
import { parseXlm, STROOPS, xlm } from './money'

describe('STROOPS', () => {
  it('is ten million stroops per XLM', () => {
    expect(STROOPS).toBe(10_000_000n)
  })
})

describe('parseXlm', () => {
  it.each([
    ['0', 0n],
    ['1', 10_000_000n],
    ['1.5', 15_000_000n],
    ['0.0000001', 1n],
    ['12.3456789', 123_456_789n],
    ['999999999999.9999999', 9_999_999_999_999_999_999n],
  ])('parses %s XLM as %s stroops', (input, expected) => {
    expect(parseXlm(input)).toBe(expected)
  })

  it.each([
    ['', 'empty string'],
    ['-1', 'negative amount'],
    ['1.', 'trailing decimal point'],
    ['.5', 'missing whole part'],
    ['1.23456789', 'more than seven decimals'],
    ['1,000', 'thousands separator'],
    ['1e3', 'exponent notation'],
    [' 1', 'leading whitespace'],
    ['1000000000000', 'more than twelve whole digits'],
  ])('rejects %j (%s)', (input) => {
    expect(() => parseXlm(input)).toThrow('Enter an XLM amount with up to seven decimal places.')
  })

  it.each([[1], [null], [undefined], [10n]])('rejects non-string input %s', (input) => {
    expect(() => parseXlm(input)).toThrow()
  })
})

describe('xlm', () => {
  it('pads to two decimals by default', () => {
    expect(xlm(10_000_000n)).toBe('1.00')
    expect(xlm('0')).toBe('0.00')
    expect(xlm('15000000')).toBe('1.50')
  })

  it('keeps every significant stroop beyond the requested precision', () => {
    expect(xlm('1234567')).toBe('0.1234567')
    expect(xlm(123_456_789n)).toBe('12.3456789')
    expect(xlm(1n)).toBe('0.0000001')
  })

  it('honours a custom precision', () => {
    expect(xlm(10_000_000n, 0)).toBe('1')
    expect(xlm(10_000_000n, 4)).toBe('1.0000')
    expect(xlm(15_000_000n, 0)).toBe('1.5')
  })

  it('uses a typographic minus for negative amounts', () => {
    expect(xlm(-15_000_000n)).toBe('−1.50')
    expect(xlm('-1')).toBe('−0.0000001')
  })

  it('round-trips with parseXlm', () => {
    for (const value of ['0.0000001', '1.25', '42.1234567', '1000']) {
      expect(parseXlm(xlm(parseXlm(value), 0))).toBe(parseXlm(value))
    }
  })
})
