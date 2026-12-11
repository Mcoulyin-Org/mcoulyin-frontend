// Maps network and API errors to clear, user-facing messages in the active interface language.

import { ApiError } from '../api/errors'
import type { COPY } from '../i18n'

type Copy = (typeof COPY)['fr']

export function describeError(error: unknown, t: Copy): string {
  if (!(error instanceof ApiError)) return t.errors.offline
  switch (error.status) {
    case 400:
    case 422:
      return t.errors.badRequest
    case 401:
    case 403:
      return t.errors.auth
    case 408:
    case 504:
      return t.errors.timeout
    case 413:
      return t.tooLarge
    case 415:
      return t.badFormat
    case 429:
      return t.errors.rateLimit
    case 502:
    case 503:
      return t.errors.unavailable
    default:
      return t.errors.server
  }
}
