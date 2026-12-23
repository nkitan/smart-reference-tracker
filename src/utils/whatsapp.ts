/**
 * WhatsApp helpers for formatting patient reference messages and opening
 * wa.me links. Keeping URL construction pure makes it straightforward to test.
 */

export interface WhatsAppUrlResult {
  url?: string
  error?: string
}

export interface OpenWhatsAppResult extends WhatsAppUrlResult {
  ok: boolean
}

/**
 * Normalizes a phone number into E.164-like form ("+<digits>") or returns
 * null when the input is empty or not a plausible international number.
 *
 * Accepts common separators (spaces, dashes, dots, parentheses) and an
 * optional leading plus sign. WhatsApp requires 8-15 digits.
 */
export function normalizePhoneNumber(phoneNumber: string): string | null {
  if (typeof phoneNumber !== 'string') return null
  const compact = phoneNumber.trim().replace(/[\s().-]/g, '')
  if (!/^\+?\d+$/.test(compact)) return null
  const digits = compact.replace(/^\+/, '')
  if (digits.length < 8 || digits.length > 15) return null
  return `+${digits}`
}

/**
 * Sanitizes user-supplied text so it cannot break WhatsApp markdown or inject
 * unexpected line breaks into a pre-formatted message.
 */
export function sanitizeWhatsAppText(input: string): string {
  return input
    .replace(/[*_~`]/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
}

/**
 * Formats a WhatsApp message with patient and reference details
 * for doctors to quickly communicate about patient references.
 */
export function formatWhatsAppMessage(
  patientName: string,
  patientId: string,
  provisionalDiagnosis: string,
  admittedDept: string,
  reason: string,
  fromUserName: string,
  fromDepartment: string,
  date: Date = new Date(),
): string {
  const currentDateTime = date.toLocaleString()

  return `🏥 *Medical Reference Alert*

👤 *Patient Details:*
• Name: ${sanitizeWhatsAppText(patientName)}
• ID: ${sanitizeWhatsAppText(patientId)}
• Current Department: ${sanitizeWhatsAppText(admittedDept)}
• Provisional Diagnosis: ${sanitizeWhatsAppText(provisionalDiagnosis)}

📋 *Reference Details:*
• Reason: ${sanitizeWhatsAppText(reason)}
• Referred by: Dr. ${sanitizeWhatsAppText(fromUserName)} (${sanitizeWhatsAppText(fromDepartment)})
• Time: ${currentDateTime}

Please review and respond as soon as possible.

Thank you! 🙏`
}

/**
 * Formats a WhatsApp message for contacting the on-call doctor
 * of a department.
 */
export function formatOnCallMessage(
  userDoctorName: string,
  userDepartment: string,
  targetDepartment: string,
  date: Date = new Date(),
): string {
  const currentDateTime = date.toLocaleString()

  return `Hello,

I am Dr. ${sanitizeWhatsAppText(userDoctorName)} from the ${sanitizeWhatsAppText(userDepartment)} department.

I'm contacting you as the on-call doctor for ${sanitizeWhatsAppText(targetDepartment)} regarding a patient referral or consultation.

Date/Time: ${currentDateTime}

Please let me know if you're available to discuss.

Thank you,
Dr. ${sanitizeWhatsAppText(userDoctorName)}`
}

/**
 * Builds and validates a wa.me URL without touching browser APIs.
 */
export function buildWhatsAppUrl(phoneNumber: string, message: string): WhatsAppUrlResult {
  if (!phoneNumber || phoneNumber.trim() === '') {
    return { error: 'Phone number is missing or invalid. Cannot open WhatsApp.' }
  }

  const normalized = normalizePhoneNumber(phoneNumber)
  if (!normalized) {
    return {
      error:
        'Phone number must contain 8 to 15 digits with an optional leading + sign.',
    }
  }

  if (!message || message.trim() === '') {
    return { error: 'Message content is missing. Cannot open WhatsApp.' }
  }

  // wa.me expects the number without a leading plus sign.
  const waNumber = normalized.slice(1)
  return {
    url: `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`,
  }
}

/**
 * Opens a WhatsApp chat with the specified phone number and pre-filled message.
 */
export function openWhatsApp(phoneNumber: string, message: string): OpenWhatsAppResult {
  const result = buildWhatsAppUrl(phoneNumber, message)
  if (!result.url) {
    return { ok: false, error: result.error }
  }

  try {
    if (typeof window === 'undefined' || typeof window.open !== 'function') {
      return { ok: false, url: result.url, error: 'Unable to open a browser window.' }
    }

    const newWindow = window.open(result.url, '_blank', 'noopener,noreferrer')

    if (!newWindow) {
      return {
        ok: false,
        url: result.url,
        error: 'Unable to open WhatsApp. Please check your popup blocker settings.',
      }
    }

    return { ok: true, url: result.url }
  } catch (error) {
    console.error('Error opening WhatsApp:', error)
    return { ok: false, url: result.url, error: 'An error occurred while trying to open WhatsApp.' }
  }
}
