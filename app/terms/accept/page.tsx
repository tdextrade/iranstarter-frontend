"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Card, Checkbox, Label } from "@heroui/react";
import { apiBaseUrl, getMeClient } from "../../../lib/api";
import { getSafeNextPath, withAuthHeaders } from "../../../lib/auth";
import {
  TERMS_SECTIONS,
  TERMS_TITLE,
  TERMS_VERSION,
} from "../../../lib/terms-content";
import type { CurrentUser } from "../../../lib/types";

function TermsAcceptInner() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = getSafeNextPath(params.get("next"), "/dashboard");

  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [checked, setChecked] = useState(false);
  const [riskChecked, setRiskChecked] = useState(false);
  const [phrase, setPhrase] = useState("");

  useEffect(() => {
    const loadMe = async () => {
      const me = await getMeClient(withAuthHeaders());
      if (!me) {
        router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
        return;
      }
      setUser(me);
      setLoading(false);
    };

    void loadMe();
  }, [nextPath, router]);

  const phraseValid = useMemo(() => phrase.trim() === "قبول دارم", [phrase]);

  const submit = async () => {
    if (!checked || !riskChecked || !phraseValid) {
      setMessage(
        "برای ادامه باید تمام موارد تایید و عبارت «قبول دارم» دقیقا وارد شود.",
      );
      return;
    }

    setSubmitting(true);
    setMessage("");

    const response = await fetch(`${apiBaseUrl}/users/accept-terms`, {
      method: "POST",
      credentials: "include",
      headers: withAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ accepted: true, version: TERMS_VERSION }),
    });

    const data = await response
      .json()
      .catch(() => ({ message: "خطا در ثبت تایید" }));

    if (!response.ok) {
      setMessage(data.message ?? "تایید قرارداد ثبت نشد.");
      setSubmitting(false);
      return;
    }

    router.replace(nextPath);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 md:px-8">
        <p className="rounded-2xl border border-[#ddd] bg-white p-6">
          در حال بارگذاری قرارداد...
        </p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-8 md:py-10">
      <Card className="border border-[#e2dbcf] bg-white">
        <Card.Content className="space-y-3 p-7 md:p-8">
          <h1 className="text-3xl font-black">پذیرش قرارداد کاربری</h1>
          <p className="text-sm text-[#505050]">
            نسخه قرارداد: <span className="font-bold">{TERMS_VERSION}</span>
          </p>
          <p className="rounded-xl bg-[#fff5f5] p-4 text-sm leading-7 text-[#7a1c1c]">
            قبل از ادامه، شرایط استفاده را بخوان و تایید کن.
          </p>
        </Card.Content>
      </Card>

      <Card className="border border-[#e2dbcf] bg-white">
        <Card.Content className="p-0">
          <div className="max-h-[52vh] space-y-5 overflow-y-auto p-7 md:p-8">
            <h2 className="text-2xl font-black">{TERMS_TITLE}</h2>
            {TERMS_SECTIONS.map((section) => (
              <section key={section.title} className="space-y-2">
                <h3 className="text-lg font-black">{section.title}</h3>
                <ul className="space-y-1 text-sm leading-7 text-[#333]">
                  {section.items.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Card.Content>
      </Card>

      <Card className="border border-[#e2dbcf] bg-white">
        <Card.Content className="space-y-4 p-7 md:p-8">
          {user.termsAccepted ? (
            <p className="rounded-xl bg-[#eef9f6] p-4 text-sm leading-7 text-[#067362]">
              شما قبلا این نسخه از قرارداد را تایید کرده‌اید. در صورت نیاز
              می‌توانید دوباره آن را بازبینی کنید.
            </p>
          ) : null}

          <Checkbox
            id="terms-accept-main"
            isSelected={checked}
            onChange={setChecked}
            variant="secondary"
          >
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Content>
              <Label htmlFor="terms-accept-main">
                کل شرایط استفاده، مسئولیت‌ها و سلب مسئولیت‌ها را کامل مطالعه
                کردم و می‌پذیرم.
              </Label>
            </Checkbox.Content>
          </Checkbox>

          <Checkbox
            id="terms-accept-risk"
            isSelected={riskChecked}
            onChange={setRiskChecked}
            variant="secondary"
          >
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Content>
              <Label htmlFor="terms-accept-risk">
                ریسک عدم اجرای پروژه، عدم تحویل پاداش و نبود هرگونه تضمین مالی
                را می‌پذیرم.
              </Label>
            </Checkbox.Content>
          </Checkbox>

          <div>
            <label className="mb-2 block text-sm font-black">
              عبارت اجباری
            </label>
            <input
              placeholder="قبول دارم"
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
              className="w-full rounded-xl border border-[#d8d0c2] bg-white px-4 py-3 text-sm outline-none focus:border-[#067362]"
            />
          </div>

          <Button
            className="w-full bg-[#067362] font-black text-white"
            isDisabled={submitting}
            onPress={submit}
          >
            {submitting ? "در حال ثبت..." : "پذیرش قطعی قرارداد و ادامه"}
          </Button>

          {message ? <p className="text-sm text-red-600">{message}</p> : null}
        </Card.Content>
      </Card>
    </main>
  );
}

export default function TermsAcceptPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-10 md:px-8">
          <p className="rounded-2xl border border-[#ddd] bg-white p-6">
            در حال بارگذاری قرارداد...
          </p>
        </main>
      }
    >
      <TermsAcceptInner />
    </Suspense>
  );
}
