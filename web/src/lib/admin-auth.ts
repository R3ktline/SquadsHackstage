// HTTP basic auth for organizers: any user name, password = ADMIN_PASSWORD.
// shortcut: one shared password, swap for real organizer accounts after the hackathon.
export function isAdmin(authorization: string | null): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  const encoded = authorization?.match(/^Basic (.+)$/)?.[1];
  if (!expected || !encoded) return false;
  return atob(encoded).split(":").slice(1).join(":") === expected;
}
