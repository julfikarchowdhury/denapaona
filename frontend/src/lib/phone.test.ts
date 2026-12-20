import { expect, it } from 'vitest'
import { normalizePhone, whatsAppLink } from './phone'

it.each(['01712345678', '+880 1712-345678', '8801712345678', '০১৭১২৩৪৫৬৭৮'])(
  'normalizes %s',
  (text) => expect(normalizePhone(text)).toBe('01712345678'),
)

it.each(['', '0171234567', '01212345678', '+911712345678', '017123456789'])(
  'rejects "%s"',
  (text) => expect(normalizePhone(text)).toBeNull(),
)

it('builds a WhatsApp link with the country code', () => {
  expect(whatsAppLink('01712345678', 'a b')).toBe('https://wa.me/8801712345678?text=a%20b')
})
