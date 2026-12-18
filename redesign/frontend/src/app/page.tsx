"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader } from "@/components/ui";
import { supabase } from "@/lib/supabase";

export default function Index() {
  const router = useRouter();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => router.replace(data.session ? "/home" : "/login"));
  }, [router]);
  return <Loader className="min-h-[70vh]" />;
}
