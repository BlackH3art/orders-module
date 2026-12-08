/** Emails are stored trimmed + lowercased; every lookup normalises its input the same way. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
