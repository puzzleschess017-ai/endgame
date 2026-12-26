/**
 * What to tell a person about an error. Our own messages are plain Errors and are shown as they are. What the browser throws has a
 * name of its own (a TypeError "Failed to fetch" when the connection is gone, a SyntaxError when the answer is not JSON) and says it
 * in English and in its own words, so `fallback` is shown instead.
 */
export function errorText(err: unknown, fallback: string): string {
  return err instanceof Error && err.name === 'Error' && err.message ? err.message : fallback;
}
