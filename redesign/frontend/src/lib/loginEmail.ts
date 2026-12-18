// Builds the hidden Supabase login email from role + phone/username.
// Must match backend/app/accounts.py (login_email, normalize_phone).

export type Role = "mother" | "health_worker";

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

export function cleanLoginId(role: Role, raw: string): string {
  if (role === "mother") return normalizePhone(raw) ?? (raw || "").trim();
  return (raw || "").trim().toLowerCase();
}

export function loginEmail(role: Role, loginId: string): string {
  const prefix = role === "mother" ? "mother" : "hw";
  return `${prefix}.${cleanLoginId(role, loginId)}@${LOGIN_EMAIL_DOMAIN}`;
}
