import { supabase } from "./supabase";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Calls the FastAPI backend with the logged-in user's token. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  return (await request(path, init)).json() as Promise<T>;
}

/** Same as api(), for a file download. */
export async function apiBlob(path: string): Promise<Blob> {
  return (await request(path, {})).blob();
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "সার্ভারে সংযোগ করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = typeof body?.detail === "string" ? body.detail : "কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।";
    throw new ApiError(res.status, detail);
  }
  return res;
}

export type Profile = {
  id: string;
  role: "mother" | "health_worker" | "admin";
  login_id: string;
  full_name: string;
  phone: string;
  designation: string;
  health_complex: string;
  assigned_area: string;
  is_demo: boolean;
};
