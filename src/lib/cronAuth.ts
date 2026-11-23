export const ALLOWED_TASKS = ['heartbeat', 'fetchEpisodes', 'importEwtn', 'formEmailRetry', 'purgeFormResponses', 'prayer', 'events', 'news', 'pledge'] as const

export function isCronAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret) return false
  if (!header) return false
  return header === `Bearer ${secret}`
}
