// The browser side of "Forgot password?" (the server side is server/passwordReset.ts). The link in the email opens
// /login#reset=<token>.

/** The one-time token of the link, from the address fragment; null when there is none. */
export function parseResetHash(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('reset') ?? '';
  return /^[A-Za-z0-9_-]{8,256}$/.test(token) ? token : null;
}

/** Whether the server can send the email (it needs a mail service). When it can not, the page does not offer it. */
export async function resetIsOn(): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/reset');
    return response.ok && ((await response.json()) as { on?: unknown }).on === true;
  } catch {
    return false;
  }
}

/** Asks for the email, in the language of the page; null when all went well, else what went wrong. */
export async function askForReset(email: string, lang: string): Promise<string | null> {
  try {
    const response = await fetch('/api/auth/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), lang }) });
    if (response.ok) return null;
    const body = (await response.json().catch(() => null)) as { error?: unknown } | null;
    return typeof body?.error === 'string' ? body.error : 'The email could not be sent. Please try again later.';
  } catch {
    return 'Could not reach the server. Check your connection and try again.';
  }
}
