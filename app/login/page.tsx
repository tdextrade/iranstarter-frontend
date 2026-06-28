"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiBaseUrl, backendBaseUrl } from "../../lib/api";
import { getSafeNextPath, setToken } from "../../lib/auth";
import { faNumber, normalizeDigits } from "../../lib/format";
import { InputOTP } from "@heroui/react";

const PHONE_REGEX = /^09\d{9}$/;
const CODE_LENGTH = 5;
const RESEND_SECONDS = 30;
const OTP_SESSION_KEY = "iranstarter_otp_flow";

type Step = "phone" | "code" | "name";
type Status = { kind: "idle" | "error" | "success"; message: string };
type SavedOtpFlow = {
  step: Extract<Step, "code" | "name">;
  phone: string;
  resendUntil?: number;
  signupToken?: string;
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-md px-4 py-16">
          <div className="h-64 animate-pulse rounded-2xl bg-[#f1efea]" />
        </main>
      }
    >
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<Step>("phone");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState<string>("");
  const [status, setStatus] = useState<Status>({ kind: "idle", message: "" });
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [signupToken, setSignupToken] = useState<string | null>(null);

  const appleNotice = searchParams.get("apple") === "soon";
  const nextPath = getSafeNextPath(searchParams.get("next"), "/dashboard");
  const authCallbackUrl = useCallback(
    (token: string) =>
      `/auth/callback?token=${encodeURIComponent(token)}&next=${encodeURIComponent(nextPath)}`,
    [nextPath],
  );
  const externalAuthUrl = useCallback(
    (provider: "google" | "apple") =>
      `${backendBaseUrl}/api/auth/${provider}?next=${encodeURIComponent(nextPath)}`,
    [nextPath],
  );

  const clearSavedOtpFlow = useCallback(() => {
    window.sessionStorage.removeItem(OTP_SESSION_KEY);
  }, []);

  const saveOtpFlow = useCallback((flow: SavedOtpFlow) => {
    window.sessionStorage.setItem(OTP_SESSION_KEY, JSON.stringify(flow));
  }, []);

  useEffect(() => {
    const raw = window.sessionStorage.getItem(OTP_SESSION_KEY);
    if (!raw) return;

    let hydrateTimer: number | undefined;

    try {
      const saved = JSON.parse(raw) as Partial<SavedOtpFlow>;
      if (
        (saved.step === "code" || saved.step === "name") &&
        typeof saved.phone === "string" &&
        PHONE_REGEX.test(saved.phone)
      ) {
        hydrateTimer = window.setTimeout(() => {
          setStep(saved.step as Extract<Step, "code" | "name">);
          setPhone(saved.phone as string);
          setSignupToken(
            saved.step === "name" && typeof saved.signupToken === "string"
              ? saved.signupToken
              : null,
          );
          setResendIn(
            typeof saved.resendUntil === "number"
              ? Math.max(0, Math.ceil((saved.resendUntil - Date.now()) / 1000))
              : 0,
          );
          setStatus({
            kind: "idle",
            message:
              saved.step === "code"
                ? "کد تایید رو وارد کن."
                : "برای ساخت حساب اسمت رو وارد کن.",
          });
        }, 0);
      }
    } catch {
      clearSavedOtpFlow();
    }

    return () => {
      if (hydrateTimer !== undefined) {
        window.clearTimeout(hydrateTimer);
      }
    };
  }, [clearSavedOtpFlow]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = window.setInterval(() => {
      setResendIn((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendIn]);

  const phoneNormalized = useMemo(() => {
    const digits = normalizeDigits(phone)
      .replace(/[\s\-()]/g, "")
      .replace(/^\+98/, "0")
      .replace(/^0098/, "0")
      .replace(/^98(\d{10})$/, "0$1");
    return digits.replace(/[^0-9]/g, "");
  }, [phone]);
  const codeNormalized = useMemo(
    () => normalizeDigits(code).replace(/[^0-9]/g, ""),
    [code],
  );
  const fullNameNormalized = useMemo(() => fullName.trim(), [fullName]);
  const isFullNameValid =
    fullNameNormalized.length >= 2 && fullNameNormalized.length <= 80;
  const canSubmitPhone = PHONE_REGEX.test(phoneNormalized) && !busy;
  const canSubmitCode = codeNormalized.length === CODE_LENGTH && !busy;
  const canSubmitName = Boolean(signupToken) && isFullNameValid && !busy;

  const requestOtp = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSubmitPhone) return;
    setBusy(true);
    setStatus({ kind: "idle", message: "" });

    try {
      const response = await fetch(`${apiBaseUrl}/auth/otp/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneNormalized }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus({
          kind: "error",
          message: data.message ?? "ارسال کد ناموفق بود.",
        });
        setBusy(false);
        return;
      }

      setStep("code");
      setCode("");
      setFullName("");
      setSignupToken(null);
      setResendIn(RESEND_SECONDS);
      saveOtpFlow({
        step: "code",
        phone: phoneNormalized,
        resendUntil: Date.now() + RESEND_SECONDS * 1000,
      });
      setDevCode(typeof data.devCode === "string" ? data.devCode : null);
      setStatus({
        kind: "success",
        message: `کد به ${phoneNormalized} فرستاده شد.`,
      });
    } catch {
      setStatus({ kind: "error", message: "ارتباط برقرار نشد." });
    }
    setBusy(false);
  };

  const submitCode = useCallback(
    async (joined: string) => {
      setBusy(true);
      setStatus({ kind: "idle", message: "" });

      try {
        const response = await fetch(`${apiBaseUrl}/auth/otp/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            phone: phoneNormalized,
            code: normalizeDigits(joined).replace(/[^0-9]/g, ""),
          }),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          setStatus({
            kind: "error",
            message: data.message ?? "کد درست نیست.",
          });
          setBusy(false);
          return;
        }

        if (
          data.needsFullName === true &&
          typeof data.signupToken === "string"
        ) {
          setSignupToken(data.signupToken);
          setFullName("");
          setStep("name");
          saveOtpFlow({
            step: "name",
            phone: phoneNormalized,
            signupToken: data.signupToken,
          });
          setStatus({
            kind: "success",
            message: "کد تایید شد. برای ساخت حساب اسمت رو وارد کن.",
          });
          setBusy(false);
        } else if (typeof data.token === "string") {
          setToken(data.token);
          clearSavedOtpFlow();
          setStatus({ kind: "success", message: "وارد شدی! 🎉" });
          router.push(authCallbackUrl(data.token));
        } else {
          setStatus({ kind: "error", message: "ورود انجام نشد." });
          setBusy(false);
        }
      } catch {
        setStatus({ kind: "error", message: "ارتباط برقرار نشد." });
        setBusy(false);
      }
    },
    [authCallbackUrl, clearSavedOtpFlow, phoneNormalized, router, saveOtpFlow],
  );

  const completeProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmitName || !signupToken) return;
    setBusy(true);
    setStatus({ kind: "idle", message: "" });

    try {
      const response = await fetch(`${apiBaseUrl}/auth/otp/complete-profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          signupToken,
          fullName: fullNameNormalized,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus({
          kind: "error",
          message: data.message ?? "ساخت حساب انجام نشد.",
        });
        setBusy(false);
        return;
      }

      if (typeof data.token === "string") {
        setToken(data.token);
        clearSavedOtpFlow();
        setStatus({ kind: "success", message: "وارد شدی! 🎉" });
        router.push(authCallbackUrl(data.token));
      } else {
        setStatus({ kind: "error", message: "ورود انجام نشد." });
        setBusy(false);
      }
    } catch {
      setStatus({ kind: "error", message: "ارتباط برقرار نشد." });
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-65px)] max-w-md flex-col justify-center px-4 py-10 md:py-16">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-black md:text-4xl">خوش اومدی</h1>
        <p className="text-sm text-[#666]">
          {step === "phone"
            ? "شماره موبایلت رو وارد کن"
            : step === "code"
              ? "کد تاییدی که فرستادیم رو بزن"
              : "برای ساخت حساب اسمت رو وارد کن"}
        </p>
      </div>

      {appleNotice && step === "phone" ? (
        <div className="mt-6 rounded-2xl border border-[#f2dcb0] bg-[#fff6df] px-4 py-3 text-sm text-[#5a4b2f]">
          ورود با اپل به‌زودی اضافه می‌شه.
        </div>
      ) : null}

      <div className="mt-8 rounded-2xl border border-[#e7e2d6] bg-white p-6 shadow-[0_18px_50px_rgba(0,0,0,0.04)] md:p-7">
        {step === "phone" ? (
          <form onSubmit={requestOtp} className="space-y-5">
            <div>
              <label
                htmlFor="phone-input"
                className="block text-sm font-bold text-[#333]"
              >
                شماره موبایل
              </label>
              <div
                className="mt-2 flex items-center gap-2 rounded-2xl border border-[#e7e2d6] bg-[#fafaf7] px-4 py-3 transition focus-within:border-[#067362] focus-within:bg-white"
                dir="ltr"
              >
                <input
                  id="phone-input"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  dir="ltr"
                  placeholder="09121234567"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className="flex-1 bg-transparent text-base font-bold outline-none placeholder:font-normal placeholder:text-[#aaa]"
                />
              </div>
              <p className="mt-2 text-xs text-[#888]">
                با وارد کردن شماره،{" "}
                <Link href="/terms" className="font-bold text-[#067362]">
                  قوانین
                </Link>{" "}
                رو قبول داری.
              </p>
            </div>

            {status.kind === "error" ? (
              <p className="rounded-xl bg-[#ffecec] px-3 py-2 text-sm text-[#b42318]">
                {status.message}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!canSubmitPhone}
              className="w-full rounded-full bg-[#067362] py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(6,115,98,0.25)] transition hover:bg-[#045f52] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "..." : "ارسال کد تایید"}
            </button>
          </form>
        ) : step === "code" ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#333]">
                <span className="font-bold" dir="ltr">
                  0{phoneNormalized.slice(1)}
                </span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setStatus({ kind: "idle", message: "" });
                  setDevCode(null);
                  setSignupToken(null);
                  clearSavedOtpFlow();
                }}
                className="text-xs font-bold text-[#067362] hover:underline"
              >
                تغییر شماره
              </button>
            </div>

            <div dir="ltr" className="w-full">
              {/* {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    codeInputsRef.current[index] = element;
                  }}
                  value={digit}
                  onChange={(event) => setCodeDigit(index, event.target.value)}
                  onKeyDown={(event) => handleCodeKey(index, event)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  aria-label={`رقم ${index + 1} از ${CODE_LENGTH}`}
                  className="h-14 w-full rounded-xl border border-[#e7e2d6] bg-[#fafaf7] text-center text-2xl font-black outline-none transition focus:border-[#067362] focus:bg-white"
                />
              ))} */}
              <InputOTP
                maxLength={5}
                value={code}
                onChange={(value) =>
                  setCode(normalizeDigits(value).replace(/[^0-9]/g, ""))
                }
                autoFocus
                variant="secondary"
                className="w-full"
                onComplete={submitCode}
              >
                <InputOTP.Group>
                  <InputOTP.Slot className="size-16 text-4xl" index={0} />
                  <InputOTP.Slot className="size-16 text-4xl" index={1} />
                  <InputOTP.Slot className="size-16 text-4xl" index={2} />
                  <InputOTP.Slot className="size-16 text-4xl" index={3} />
                  <InputOTP.Slot className="size-16 text-4xl" index={4} />
                </InputOTP.Group>
              </InputOTP>
            </div>

            {devCode ? (
              <p className="text-center text-xs text-[#888]">
                کد دموی توسعه: <span className="font-black">{devCode}</span>
              </p>
            ) : null}

            {status.kind === "error" ? (
              <p className="rounded-xl bg-[#ffecec] px-3 py-2 text-sm text-[#b42318]">
                {status.message}
              </p>
            ) : null}
            {status.kind === "success" && busy === false ? (
              <p className="rounded-xl bg-[#e8f8f4] px-3 py-2 text-sm text-[#067362]">
                {status.message}
              </p>
            ) : null}

            <button
              type="button"
              disabled={!canSubmitCode}
              onClick={() => void submitCode(codeNormalized)}
              className="w-full rounded-full bg-[#067362] py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(6,115,98,0.25)] transition hover:bg-[#045f52] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "..." : "تایید و ورود"}
            </button>

            <div className="text-center text-sm">
              {resendIn > 0 ? (
                <span className="text-[#888]">
                  ارسال مجدد کد بعد از {faNumber(resendIn)} ثانیه
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void requestOtp()}
                  className="font-bold text-[#067362] hover:underline"
                >
                  ارسال مجدد کد
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={completeProfile} className="space-y-5">
            <div className="rounded-2xl bg-[#e8f8f4] px-4 py-3 text-sm font-bold text-[#067362]">
              شماره موبایل تایید شد.
            </div>

            <div>
              <label
                htmlFor="full-name-input"
                className="block text-sm font-bold text-[#333]"
              >
                نام و نام خانوادگی
              </label>
              <div className="mt-2 rounded-2xl border border-[#e7e2d6] bg-[#fafaf7] px-4 py-3 transition focus-within:border-[#067362] focus-within:bg-white">
                <input
                  id="full-name-input"
                  type="text"
                  autoComplete="name"
                  dir="rtl"
                  placeholder="اسم کامل خود را وارد کنید"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  autoFocus
                  className="w-full bg-transparent text-base font-bold outline-none placeholder:font-normal placeholder:text-[#aaa]"
                />
              </div>
            </div>

            {status.kind === "error" ? (
              <p className="rounded-xl bg-[#ffecec] px-3 py-2 text-sm text-[#b42318]">
                {status.message}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!canSubmitName}
              className="w-full rounded-full bg-[#067362] py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(6,115,98,0.25)] transition hover:bg-[#045f52] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "..." : "ساخت حساب و ورود"}
            </button>
          </form>
        )}
      </div>

      <div className="hidden mt-8">
        <div className="flex items-center gap-3 text-xs text-[#888]">
          <span className="h-px flex-1 bg-[#e7e2d6]" />
          <span>یا</span>
          <span className="h-px flex-1 bg-[#e7e2d6]" />
        </div>

        <div className="mt-4 grid gap-3">
          <button
            type="button"
            onClick={() => {
              window.location.href = externalAuthUrl("google");
            }}
            className="flex items-center justify-center gap-3 rounded-full border border-[#e7e2d6] bg-white py-3 text-sm font-bold text-[#1c1c1c] transition hover:border-[#111] hover:bg-[#fafaf7]"
          >
            <GoogleIcon />
            ادامه با گوگل
          </button>

          <button
            type="button"
            onClick={() => {
              window.location.href = externalAuthUrl("apple");
            }}
            className="flex items-center justify-center gap-3 rounded-full border border-[#1c1c1c] bg-[#111] py-3 text-sm font-bold text-white transition hover:bg-black"
          >
            <AppleIcon />
            ادامه با اپل
          </button>
        </div>
      </div>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 11v3.2h4.5c-.2 1.2-1.5 3.5-4.5 3.5-2.7 0-4.9-2.2-4.9-5s2.2-5 4.9-5c1.5 0 2.6.6 3.2 1.2L17.5 7C16.1 5.7 14.2 5 12 5c-3.9 0-7 3.1-7 7s3.1 7 7 7c4 0 6.7-2.8 6.7-6.8 0-.5 0-.9-.1-1.2H12z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M17.05 12.04c-.03-2.85 2.33-4.22 2.44-4.29-1.33-1.94-3.4-2.21-4.13-2.24-1.76-.18-3.44 1.04-4.33 1.04-.91 0-2.28-1.02-3.75-.99-1.93.03-3.71 1.12-4.7 2.85-2.01 3.48-.51 8.63 1.44 11.45.96 1.39 2.1 2.94 3.58 2.88 1.44-.06 1.98-.93 3.72-.93 1.73 0 2.22.93 3.74.9 1.55-.03 2.53-1.4 3.47-2.79 1.1-1.6 1.55-3.16 1.57-3.24-.03-.02-3-1.16-3.05-4.64zM14.21 4.36c.8-.96 1.33-2.3 1.19-3.63-1.15.05-2.55.77-3.37 1.73-.74.85-1.39 2.21-1.21 3.52 1.28.1 2.59-.65 3.39-1.62z" />
    </svg>
  );
}
