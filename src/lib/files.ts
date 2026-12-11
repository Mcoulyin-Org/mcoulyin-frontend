// What a document check accepts: the composer and the check start screen share these rules.
// They follow the back-end (ingest/sniff.py): legacy .doc is refused there, so it is here too.

export const MAX_BYTES = 20 * 1024 * 1024
export const ACCEPT = '.pdf,.docx,.txt,.md'

/** Why a file cannot be checked, or null when it can. */
export function fileProblem(file: File): 'badFormat' | 'tooLarge' | null {
  const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
  if (!ACCEPT.split(',').includes(ext)) return 'badFormat'
  if (file.size > MAX_BYTES) return 'tooLarge'
  return null
}
