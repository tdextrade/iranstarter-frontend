"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiSend, getMeClient } from "../../../lib/api";
import { withAuthHeaders } from "../../../lib/auth";

export default function EditProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    headline: "",
    bio: "",
    website: "",
    location: "",
  });

  useEffect(() => {
    (async () => {
      const me = await getMeClient(withAuthHeaders());
      if (!me) {
        router.replace("/login?next=/dashboard/profile");
        return;
      }
      setUserId(me.id);
      setForm({
        fullName: me.fullName ?? "",
        headline: me.headline ?? "",
        bio: me.bio ?? "",
        website: me.website ?? "",
        location: me.location ?? "",
      });
      setLoading(false);
    })();
  }, [router]);

  const update = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    setSaving(true);
    setMessage("");
    const result = await apiSend("/users/me", {
      method: "PATCH",
      body: form,
      headers: withAuthHeaders(),
    });
    setMessage(result.ok ? "پروفایل ذخیره شد. ✅" : result.message);
    setSaving(false);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-[#f1efea]" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8 md:px-8 md:py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black md:text-4xl">ویرایش پروفایل</h1>
        {userId ? (
          <Link
            href={`/u/${userId}`}
            className="text-sm font-bold text-[#067362] hover:underline"
          >
            دیدن پروفایل عمومی
          </Link>
        ) : null}
      </div>

      <div className="space-y-4 rounded-2xl border border-[#e7e2d6] bg-white p-6">
        <Field label="نام و نام خانوادگی">
          <input
            className="input"
            value={form.fullName}
            onChange={(e) => update("fullName", e.target.value)}
          />
        </Field>
        <Field label="عنوان کوتاه (مثلا: طراح بازی مستقل)">
          <input
            className="input"
            value={form.headline}
            onChange={(e) => update("headline", e.target.value)}
          />
        </Field>
        <Field label="درباره من">
          <textarea
            className="input min-h-28"
            value={form.bio}
            onChange={(e) => update("bio", e.target.value)}
          />
        </Field>
        <Field label="وب‌سایت">
          <input
            className="input"
            placeholder="https://"
            value={form.website}
            onChange={(e) => update("website", e.target.value)}
          />
        </Field>
        <Field label="شهر / استان">
          <input
            className="input"
            value={form.location}
            onChange={(e) => update("location", e.target.value)}
          />
        </Field>

        {message ? (
          <p className="text-sm font-bold text-[#067362]">{message}</p>
        ) : null}

        <button
          onClick={save}
          disabled={saving}
          className="rounded-full bg-[#111] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#067362] disabled:opacity-50"
        >
          {saving ? "در حال ذخیره…" : "ذخیره تغییرات"}
        </button>
      </div>

      <style jsx>{`
        :global(.input) {
          width: 100%;
          border-radius: 0.9rem;
          border: 1px solid #dcd6c8;
          background: #faf7f1;
          padding: 0.75rem 1rem;
          font-size: 0.9rem;
          outline: none;
        }
        :global(.input:focus) {
          border-color: #067362;
          background: #fff;
        }
      `}</style>
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-bold text-[#2b2b2b]">{label}</span>
      {children}
    </label>
  );
}
