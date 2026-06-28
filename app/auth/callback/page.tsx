"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiBaseUrl } from "../../../lib/api";
import { getSafeNextPath, setToken, withAuthHeaders } from "../../../lib/auth";

function AuthCallbackInner() {
  const params = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const token = params.get("token");
    const nextPath = getSafeNextPath(params.get("next"), "/dashboard");

    if (!token) {
      router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
      return;
    }

    setToken(token);
    const resolveTerms = async () => {
      const response = await fetch(`${apiBaseUrl}/users/me`, {
        credentials: "include",
        headers: withAuthHeaders({ Authorization: `Bearer ${token}` }),
      });

      if (!response.ok) {
        router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
        return;
      }

      const me = (await response.json()) as { termsAccepted?: boolean };

      if (!me.termsAccepted) {
        router.replace(`/terms/accept?next=${encodeURIComponent(nextPath)}`);
        return;
      }

      router.replace(nextPath);
    };

    void resolveTerms();
  }, [params, router]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-center">
      <p className="rounded-2xl border border-[#ddd] bg-white p-6 text-sm">در حال تکمیل ورود...</p>
    </main>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <p className="rounded-2xl border border-[#ddd] bg-white p-6 text-sm">در حال تکمیل ورود...</p>
        </main>
      }
    >
      <AuthCallbackInner />
    </Suspense>
  );
}
