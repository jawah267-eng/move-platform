import type { OfficeCopy } from '@/features/office/i18n/en'
import { OfficeRuleError } from '@/features/office/services/officeService'

export function officeErrorMessage(
  error: unknown,
  messages: OfficeCopy['errors'],
): string {
  return error instanceof OfficeRuleError ? messages[error.code] : messages.unknown
}
