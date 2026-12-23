// The way back from the emails Supabase sends (new password, confirm the address): it puts the session, or an error, after
// the # of /login. Read before the Google sign-in (google.ts), which comes back to the same page in the same way.

/** Back from the "forgot password" email: the refresh token to trade for a session, or what went wrong with the link. */
export function parseRecoveryHash(hash: string): { refreshToken: string } | { error: string } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const refreshToken = params.get('refresh_token') ?? '';
  if (params.get('type') === 'recovery' && params.get('access_token') && /^[A-Za-z0-9_-]{6,512}$/.test(refreshToken)) return { refreshToken };
  if (params.get('error_code') === 'otp_expired') return { error: 'This link has expired or was already used. Please ask for a new one.' };
  return null;
}
