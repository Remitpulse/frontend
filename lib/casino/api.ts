/** Same-origin path of the Next.js route that relays requests to the backend. */
export const RELAY_PATH = '/api/casino'

/**
 * Calls the backend through the same-origin relay.
 *
 * With no input it performs a GET, which returns the current session state.
 * With input it POSTs the JSON body; every backend action is selected by its
 * `action` field (for example `{ action: 'deposit-prepare', amount, wallet }`).
 * Non-2xx responses throw an Error carrying the backend's `error` message.
 */
export async function relayRequest<T>(input?: Record<string, unknown>): Promise<T> {
  const response = await fetch(
    RELAY_PATH,
    input
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        }
      : {},
  )
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Casino request failed.')
  return result as T
}
