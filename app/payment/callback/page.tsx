"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiSend, toman } from "../../../lib/api";
import { withAuthHeaders } from "../../../lib/auth";

type VerifyState =
  | { status: "verifying" }
  | { status: "success"; fundedAmountToman?: number; refId?: string }
  | { status: "error"; message: string };

function PaymentCallbackInner() {
  const params = useSearchParams();
  const pledgeId = params.get("pledge");
  // ZarinPal returns `Authority` / `Status` (capitalized); the mock uses the
  // same casing. Fall back to lowercase just in case.
  const authority = params.get("Authority") ?? params.get("authority");
  const gatewayStatus = params.get("Status") ?? params.get("status");
  const [state, setState] = useState<VerifyState>({ status: "verifying" });

  useEffect(() => {
    if (!pledgeId) {
      setState({ status: "error", message: "شناسه حمایت در دسترس نیست." });
      return;
    }

    let cancelled = false;
    (async () => {
      const result = await apiSend<{
        ok: boolean;
        message?: string;
        fundedAmountToman?: number;
        refId?: string;
      }>(`/pledges/${pledgeId}/verify`, {
        body: { authority, status: gatewayStatus },
        headers: withAuthHeaders(),
      });

      if (cancelled) return;

      if (result.ok && result.data.ok) {
        setState({
          status: "success",
          fundedAmountToman: result.data.fundedAmountToman,
          refId: result.data.refId,
        });
      } else {
        setState({
          status: "error",
          message: result.ok
            ? (result.data.message ?? "پرداخت تایید نشد.")
            : result.message,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pledgeId, authority, gatewayStatus]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      {state.status === "verifying" ? (
        <>
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#e7e0d3] border-t-[#067362]" />
          <h1 className="mt-6 text-xl font-black">در حال تایید پرداخت…</h1>
          <p className="mt-2 text-sm text-[#666]">یه لحظه صبر کن.</p>
        </>
      ) : state.status === "success" ? (
        <>
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[#e8f8f4] text-3xl">
            ✅
          </div>
          <h1 className="mt-6 text-2xl font-black">حمایتت ثبت شد! ✨</h1>
          <p className="mt-2 text-sm leading-7 text-[#3b3b3b]">
            مبلغ حمایت رزرو شد. در مدل «همه یا هیچ»، فقط در صورتی که پروژه به
            هدفش نرسد مبلغ پرداختی شما به حساب شما بازگردانده خواهد شد
          </p>
          {state.refId ? (
            <p className="mt-2 text-xs text-[#414141]">
              کد پیگیری: {state.refId}
            </p>
          ) : null}
          {typeof state.fundedAmountToman === "number" ? (
            <p className="mt-1 text-sm font-bold text-[#067362]">
              جمع حمایت‌های پروژه: {toman(state.fundedAmountToman)}
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard/backed"
              className="rounded-full bg-[#111] px-6 py-3 text-sm font-bold text-white! transition hover:bg-[#067362]"
            >
              حمایت‌های من
            </Link>
            <Link
              href="/discover"
              className="rounded-full border border-[#dcd6c8] bg-white px-6 py-3 text-sm font-bold text-[#111]"
            >
              کشف پروژه‌های بیشتر
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[#fdecec] text-3xl">
            ⚠️
          </div>
          <h1 className="mt-6 text-2xl font-black">پرداخت کامل نشد</h1>
          <p className="mt-2 text-sm leading-7 text-[#555]">{state.message}</p>
          <Link
            href="/discover"
            className="mt-6 rounded-full bg-[#111] px-6 py-3 text-sm font-bold text-white! transition hover:bg-[#067362]"
          >
            بازگشت به پروژه‌ها
          </Link>
        </>
      )}
    </main>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center">…</div>}>
      <PaymentCallbackInner />
    </Suspense>
  );
}
