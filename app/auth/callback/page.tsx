"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Registered callback URL for the client application. The embedded flow
 * never navigates here (the OAuth popup completes on the isolated host);
 * this page exists so the redirect_uri origin stays registered and any
 * stray navigation lands back on the dashboard.
 */
export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/");
  }, [router]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-6">
      <p className="text-sm text-slate-500">Returning to superFinance…</p>
    </main>
  );
}
