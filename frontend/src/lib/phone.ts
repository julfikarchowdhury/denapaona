import { toLatinDigits } from './money'

/** Returns a Bangladeshi mobile number as 01XXXXXXXXX, or null when it is not valid. */
export function normalizePhone(text: string): string | null {
  const digits = toLatinDigits(text).replace(/[\s()+-]/g, '')
  const match = /^(?:88)?(01[3-9]\d{8})$/.exec(digits)
  return match ? match[1] : null
}

export function whatsAppLink(phone: string, message: string): string {
  return `https://wa.me/88${phone}?text=${encodeURIComponent(message)}`
}
