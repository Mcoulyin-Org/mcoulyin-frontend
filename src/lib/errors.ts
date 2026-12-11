// What the user reads when a call fails. The server's own words stay in the detail line, in
// English, for whoever runs the demo; the sentence above it is in the interface language.

import { ApiError } from '../api/errors'
import type { COPY } from '../i18n'

type Copy = (typeof COPY)['fr']

export function describeError(error: unknown, t: Copy): string {
  if (!(error instanceof ApiError)) return t.errors.offline // fetch itself failed: no server
  switch (error.status) {
    case 401:
    case 403:
      return t.errors.auth
    case 413:
      return t.tooLarge
    case 415:
      return t.badFormat
    case 429:
      return t.errors.rateLimit
    case 502:
    case 504:
      return t.errors.offline
    case 503:
      return t.errors.unavailable
    default:
      return t.errors.server(error.status)
  }
}
