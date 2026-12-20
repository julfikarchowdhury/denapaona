import { describe, expect, it } from 'vitest'
import { formatTaka, MAX_POISHA, parseTaka } from './money'

describe('parseTaka', () => {
  it.each([
    ['875', 87500],
    ['৮৭৫', 87500],
    ['1,250.5', 125050],
    ['১,২৫০.৭৫', 125075],
    ['0.29', 29],
    ['.5', 50],
    ['999999999.99', MAX_POISHA],
  ])('reads %s as %i poisha', (text, poisha) => {
    expect(parseTaka(text)).toBe(poisha)
  })

  it.each(['', '.', '0', '-5', '1.234', '1.2.3', 'abc', '1e5', '1000000000'])(
    'rejects "%s"',
    (text) => {
      expect(parseTaka(text)).toBeNull()
    },
  )
})

describe('formatTaka', () => {
  it('uses the digits and grouping of the language', () => {
    expect(formatTaka(12345600, 'en')).toBe('1,23,456')
    expect(formatTaka(12345650, 'bn')).toBe('১,২৩,৪৫৬.৫০')
  })
})
