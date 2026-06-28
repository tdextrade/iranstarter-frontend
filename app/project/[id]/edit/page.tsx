"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiSend, getMeClient, getProjectById } from "../../../../lib/api";
import { withAuthHeaders } from "../../../../lib/auth";
import type { ProjectFaq } from "../../../../lib/types";

export default function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [denied, setDenied] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [form, setForm] = useState({
    title: "",
    summary: "",
    category: "",
    description: "",
    risks: "",
  });
  const [faqs, setFaqs] = useState<ProjectFaq[]>([]);

  useEffect(() => {
    (async () => {
      const [me, project] = await Promise.all([
        getMeClient(withAuthHeaders()),
        getProjectById(id),
      ]);
      if (!me) {
        router.replace(`/login?next=/project/${id}/edit`);
        return;
      }
      if (!project) {
        setDenied(true);
        setLoading(false);
        return;
      }
      if (project.ownerId !== me.id) {
        setDenied(true);
        setLoading(false);
        return;
      }
      setStatus(project.status);
      setIsLive(project.status === "live");
      setForm({
        title: project.title,
        summary: project.summary,
        category: project.category,
        description: project.description,
        risks: project.risks ?? "",
      });
      setFaqs(project.faqs ?? []);
      setLoading(false);
    })();
  }, [id, router]);

  const update = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    setSaving(true);
    setMessage("");
    const cleanFaqs = faqs.filter(
      (faq) => faq.question.trim() && faq.answer.trim(),
    );
    const body = isLive
      ? { description: form.description, risks: form.risks, faqs: cleanFaqs }
      : { ...form, faqs: cleanFaqs };
    const result = await apiSend(`/projects/${id}`, {
      method: "PATCH",
      body,
      headers: withAuthHeaders(),
    });
    setMessage(result.ok ? "تغییرات ذخیره شد. ✅" : result.message);
    setSaving(false);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-[#f1efea]" />
      </main>
    );
  }

  if (denied) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-black">دسترسی غیرمجاز</h1>
        <p className="mt-2 text-sm text-[#666]">
          فقط سازنده می‌تواند این پروژه را ویرایش کند.
        </p>
        <Link
          href="/dashboard/created"
          className="mt-6 inline-block rounded-full bg-[#111] px-6 py-3 text-sm font-bold text-white!"
        >
          پروژه‌های من
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 md:px-8 md:py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black md:text-4xl">ویرایش پروژه</h1>
        <Link
          href={`/project/${id}`}
          className="text-sm font-bold text-[#067362] hover:underline"
        >
          دیدن پروژه
        </Link>
      </div>

      {isLive ? (
        <p className="rounded-2xl bg-[#fff3df] px-4 py-3 text-sm font-bold text-[#9a5b00]">
          پروژه زنده است؛ فقط توضیحات، ریسک‌ها و سوالات متداول قابل ویرایش‌اند.
        </p>
      ) : null}
      {status === "rejected" ? (
        <p className="rounded-2xl bg-[#fdecec] px-4 py-3 text-sm font-bold text-[#b23b3b]">
          این پروژه رد شده است. پس از اصلاح، از صفحه پروژه‌های من دوباره برای
          بررسی ارسالش کن.
        </p>
      ) : null}

      <div className="space-y-4 rounded-2xl border border-[#e7e2d6] bg-white p-6">
        {!isLive ? (
          <>
            <Field label="عنوان">
              <input
                className="einput"
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
              />
            </Field>
            <Field label="خلاصه">
              <input
                className="einput"
                value={form.summary}
                onChange={(e) => update("summary", e.target.value)}
              />
            </Field>
            <Field label="دسته‌بندی">
              <input
                className="einput"
                value={form.category}
                onChange={(e) => update("category", e.target.value)}
              />
            </Field>
          </>
        ) : null}

        <Field label="توضیحات کامل">
          <textarea
            className="einput min-h-40"
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
          />
        </Field>

        <Field label="ریسک‌ها و چالش‌ها">
          <textarea
            className="einput min-h-28"
            value={form.risks}
            onChange={(e) => update("risks", e.target.value)}
          />
        </Field>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#2b2b2b]">
              سوالات متداول (FAQ)
            </span>
            <button
              type="button"
              onClick={() =>
                setFaqs((prev) => [...prev, { question: "", answer: "" }])
              }
              className="text-sm font-bold text-[#067362] hover:underline"
            >
              + افزودن سوال
            </button>
          </div>
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="space-y-2 rounded-2xl border border-[#eee4d2] bg-[#faf7f1] p-3"
            >
              <input
                className="einput"
                placeholder="سوال"
                value={faq.question}
                onChange={(e) =>
                  setFaqs((prev) =>
                    prev.map((item, i) =>
                      i === index
                        ? { ...item, question: e.target.value }
                        : item,
                    ),
                  )
                }
              />
              <textarea
                className="einput"
                placeholder="پاسخ"
                value={faq.answer}
                onChange={(e) =>
                  setFaqs((prev) =>
                    prev.map((item, i) =>
                      i === index ? { ...item, answer: e.target.value } : item,
                    ),
                  )
                }
              />
              <button
                type="button"
                onClick={() =>
                  setFaqs((prev) => prev.filter((_, i) => i !== index))
                }
                className="text-xs font-bold text-[#b23b3b] hover:underline"
              >
                حذف
              </button>
            </div>
          ))}
        </div>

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
        :global(.einput) {
          width: 100%;
          border-radius: 0.9rem;
          border: 1px solid #dcd6c8;
          background: #faf7f1;
          padding: 0.7rem 1rem;
          font-size: 0.9rem;
          outline: none;
        }
        :global(.einput:focus) {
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
