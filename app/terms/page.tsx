"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@heroui/react";
import { getMeClient } from "../../lib/api";
import { withAuthHeaders } from "../../lib/auth";
import {
  TERMS_SECTIONS,
  TERMS_TITLE,
  TERMS_VERSION,
} from "../../lib/terms-content";
import type { CurrentUser } from "../../lib/types";

export default function TermsPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMe = async () => {
      const me = await getMeClient(withAuthHeaders());
      setUser(me);
      setLoading(false);
    };

    void loadMe();
  }, []);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-8 md:py-10">
      <Card className="border border-[#e2dbcf] bg-white">
        <Card.Content className="space-y-4 p-7 md:p-8">
          <div className="space-y-3">
            <h1 className="text-3xl font-black">{TERMS_TITLE}</h1>
            <p className="text-sm text-[#505050]">
              نسخه قرارداد: <span className="font-bold">{TERMS_VERSION}</span>
            </p>
          </div>
          <p className="rounded-xl bg-[#fff5f5] p-4 text-sm leading-7 text-[#7a1c1c]">
            لطفا قبل از ساخت پروژه یا حمایت مالی، این شرایط را کامل بخوان.
          </p>
          <div className="flex flex-wrap gap-3">
            {loading ? null : user ? (
              <Link
                href="/terms/accept"
                className="rounded-full bg-[#067362] px-5 py-2.5 text-sm font-bold text-white! transition hover:bg-[#045f52]"
              >
                {user.termsAccepted ? "بازبینی قبولیت" : "قبول می‌کنم"}
              </Link>
            ) : (
              <Link
                href="/login?next=/terms/accept"
                className="rounded-full bg-[#067362] px-5 py-2.5 text-sm font-bold text-white! transition hover:bg-[#045f52]"
              >
                ورود برای قبول
              </Link>
            )}
            <Link
              href="/discover"
              className="rounded-full bg-[#f3f3f3] px-5 py-2.5 text-sm font-bold text-[#222]! transition hover:bg-[#e8e8e8]"
            >
              دیدن پروژه‌ها
            </Link>
          </div>
        </Card.Content>
      </Card>

      <Card className="border border-[#e2dbcf] bg-white">
        <Card.Content className="p-0">
          <div className="space-y-5 p-7 md:p-8">
            {TERMS_SECTIONS.map((section) => (
              <section key={section.title} className="space-y-2">
                <h2 className="text-lg font-black">{section.title}</h2>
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
    </main>
  );
}
