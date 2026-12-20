export type Language = 'bn' | 'en'

const BANGLA_DIGITS = '০১২৩৪৫৬৭৮৯'

/** Largest accepted amount, in poisha: ৳99,99,99,999.99. */
export const MAX_POISHA = 99_999_999_999

export function toLatinDigits(text: string): string {
  return text.replace(/[০-৯]/g, (digit) => String(BANGLA_DIGITS.indexOf(digit)))
}

/** Converts typed taka to integer poisha, or null when it is not a valid positive amount. */
export function parseTaka(text: string): number | null {
  const value = toLatinDigits(text).replace(/[,\s]/g, '')
  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(value)
  if (!match) return null

  // Built from digits rather than multiplied, so no float rounding can occur.
  const poisha = Number((match[1] || '0') + (match[2] ?? '').padEnd(2, '0'))
  return poisha > 0 && poisha <= MAX_POISHA ? poisha : null
}

export function formatTaka(poisha: number, language: Language): string {
  return new Intl.NumberFormat(language === 'bn' ? 'bn-BD' : 'en-IN', {
    minimumFractionDigits: poisha % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(poisha / 100)
}
