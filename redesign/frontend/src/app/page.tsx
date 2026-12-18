"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function Index() {
  const router = useRouter();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => router.replace(data.session ? "/home" : "/login"));
  }, [router]);
  return null;
}
