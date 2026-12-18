// Builds the hidden Supabase login email from role + phone/username.
// Must match backend/app/accounts.py (login_email, normalize_phone).

export type Role = "mother" | "health_worker" | "admin";

const LOGIN_EMAIL_DOMAIN = "users.matrikontho.local";
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Bangladeshi mobile number -> "01XXXXXXXXX", or null if it is not valid. */
export function normalizePhone(raw: string): string | null {
  let s = (raw || "").replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
  s = s.replace(/[\s\-().]/g, "");
  if (s.startsWith("+880")) s = "0" + s.slice(4);
  else if (s.startsWith("880")) s = "0" + s.slice(3);
  return /^01[3-9]\d{8}$/.test(s) ? s : null;
}

/** Mothers and admins log in with a phone number, health workers with a username. */
export const usesPhone = (role: Role) => role !== "health_worker";

export function cleanLoginId(role: Role, raw: string): string {
  if (usesPhone(role)) return normalizePhone(raw) ?? (raw || "").trim();
  return (raw || "").trim().toLowerCase();
}

export function loginEmail(role: Role, loginId: string): string {
  const prefix = { mother: "mother", health_worker: "hw", admin: "admin" }[role];
  return `${prefix}.${cleanLoginId(role, loginId)}@${LOGIN_EMAIL_DOMAIN}`;
}
