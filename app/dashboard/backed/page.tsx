"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import {
  apiSend,
  getBackedProjectsClient,
  getMeClient,
  getMyPledgesClient,
  progressPercent,
  toman,
} from "../../../lib/api";
import { withAuthHeaders } from "../../../lib/auth";
import { compactToman, faNumber, timeAgo } from "../../../lib/format";
import type {
  BackedProjectItem,
  CurrentUser,
  MyPledge,
} from "../../../lib/types";

export default function DashboardBackedPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [items, setItems] = useState<BackedProjectItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const me = await getMeClient(withAuthHeaders());
      if (!me) {
        router.replace("/login?next=/dashboard/backed");
        return;
      }

      setUser(me);

      if (me?.termsAccepted) {
        const backed = await getBackedProjectsClient(withAuthHeaders());
        setItems(backed ?? []);
      }

      setLoading(false);
    };

    void load();
  }, [router]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 md:px-8">
        <div className="h-32 animate-pulse rounded-2xl bg-[#f1efea]" />
      </main>
    );
  }

  if (!user) {
    return null;
  }

  if (!user.termsAccepted) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 md:px-8">
        <div className="rounded-2xl border border-[#e7e2d6] bg-white p-8 text-center">
          <h1 className="text-2xl font-black">یه قدم مونده</h1>
          <p className="mt-2 text-sm text-[#666]">
            قوانین رو یه نگاه بنداز و قبول کن.
          </p>
          <Button
            className="mt-5 rounded-full bg-[#111] px-6 py-2.5 font-bold text-white"
            onPress={() => router.push("/terms/accept?next=/dashboard/backed")}
          >
            مشاهده قوانین
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:space-y-8 md:px-8 md:py-12">
      <section>
        <h1 className="text-3xl font-black md:text-4xl">حمایت‌های من</h1>
        <p className="mt-1 text-sm text-[#666]">
          پروژه‌هایی که تا الان حمایتشون کردی
        </p>
      </section>

      <MyPledgesSection />

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#dcd6c8] bg-white p-8 text-center text-sm text-[#666]">
          هنوز چیزی حمایت نکردی. یه پروژه پیدا کن و شروع کن.
        </div>
      ) : (
        <section className="grid gap-4">
          {items.map((item) => {
            const progress = progressPercent(
              item.project.fundedAmountToman,
              item.project.goalAmountToman,
            );
            const statusLabel: Record<typeof item.project.status, string> = {
              live: "فعال",
              successful: "موفق",
              failed: "ناموفق",
              rejected: "رد شده",
              review: "در بررسی",
              draft: "پیش‌نویس",
            };
            return (
              <article
                key={item.project._id}
                className="grid gap-4 rounded-2xl border border-[#ddd] bg-white p-5 md:grid-cols-[1.6fr_1fr]"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#e8f8f4] px-3 py-1 text-xs font-black text-[#067362]">
                      {item.project.category}
                    </span>
                    <span className="rounded-full bg-[#f4efe4] px-3 py-1 text-xs font-bold text-[#5c564a]">
                      {statusLabel[item.project.status]}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-black">
                    {item.project.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm text-[#4f4f4f]">
                    {item.project.summary}
                  </p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e7e0d3]">
                    <div
                      className="h-full rounded-full bg-[linear-gradient(90deg,#0a7a69_0%,#31b49e_100%)]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#5c564a]">
                    {faNumber(progress)}٪ از هدف{" "}
                    {compactToman(item.project.goalAmountToman)} ·{" "}
                    {faNumber(item.project.daysLeft)} روز باقی‌مانده
                  </p>
                </div>
                <div className="rounded-2xl bg-[#faf7f1] p-4">
                  <p className="text-xs text-[#726b60]">جمع حمایت من</p>
                  <p className="mt-1 text-xl font-black text-[#067362]">
                    {toman(item.totalAmountToman)}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#726b60]">
                    <div>
                      <p>تعداد حمایت</p>
                      <p className="mt-0.5 font-black text-[#1c1c1c]">
                        {faNumber(item.pledgeCount)}
                      </p>
                    </div>
                    <div>
                      <p>آخرین حمایت</p>
                      <p className="mt-0.5 font-black text-[#1c1c1c]">
                        {timeAgo(item.lastPledgedAt)}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/project/${item.project.slug ?? item.project._id}`}
                    className="mt-4 inline-block text-sm font-black text-[#067362]"
                  >
                    مشاهده پروژه &gt;
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

const PLEDGE_STATUS_LABEL: Record<string, { label: string; tone: string }> = {
  pending: { label: "در انتظار پرداخت", tone: "bg-[#f4efe4] text-[#5c564a]" },
  authorized: { label: "رزرو شده", tone: "bg-[#e8f8f4] text-[#067362]" },
  collected: { label: "پرداخت شده", tone: "bg-[#eef6ff] text-[#2458a6]" },
  refunded: { label: "بازگشت داده شد", tone: "bg-[#fdecec] text-[#b23b3b]" },
  canceled: { label: "لغو شده", tone: "bg-[#fdecec] text-[#b23b3b]" },
  failed: { label: "ناموفق", tone: "bg-[#fdecec] text-[#b23b3b]" },
};

function MyPledgesSection() {
  const [pledges, setPledges] = useState<MyPledge[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [shippingFor, setShippingFor] = useState<string | null>(null);

  const reload = async () => {
    const data = await getMyPledgesClient(withAuthHeaders());
    setPledges(data ?? []);
    setLoaded(true);
  };

  useEffect(() => {
    void reload();
  }, []);

  const cancel = async (pledgeId: string) => {
    if (!window.confirm("این حمایت لغو شود؟ مبلغ رزرو آزاد می‌شود.")) return;
    const result = await apiSend(`/pledges/${pledgeId}/cancel`, {
      headers: withAuthHeaders(),
    });
    if (result.ok) void reload();
    else window.alert(result.message);
  };

  if (!loaded || pledges.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-black">مدیریت حمایت‌ها</h2>
      <div className="grid gap-3">
        {pledges.map((pledge) => {
          const meta =
            PLEDGE_STATUS_LABEL[pledge.status] ?? PLEDGE_STATUS_LABEL.pending;
          return (
            <article
              key={pledge._id}
              className="rounded-2xl border border-[#e7e2d6] bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={
                      pledge.project
                        ? `/project/${pledge.project.slug ?? pledge.project._id}`
                        : "#"
                    }
                    className="truncate text-sm font-black hover:text-[#067362]"
                  >
                    {pledge.project?.title ?? "پروژه"}
                  </Link>
                  <p className="mt-0.5 text-xs text-[#666]">
                    {toman(pledge.amountToman)}
                    {pledge.reward ? ` · ${pledge.reward.title}` : ""}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${meta.tone}`}
                >
                  {meta.label}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {pledge.status === "authorized" &&
                pledge.project?.status === "live" ? (
                  <button
                    onClick={() => cancel(pledge._id)}
                    className="rounded-full border border-[#e0b4b4] px-4 py-1.5 text-xs font-bold text-[#b23b3b]"
                  >
                    لغو حمایت
                  </button>
                ) : null}
                {["authorized", "collected"].includes(pledge.status) &&
                pledge.reward ? (
                  <button
                    onClick={() =>
                      setShippingFor(
                        shippingFor === pledge._id ? null : pledge._id,
                      )
                    }
                    className="rounded-full border border-[#dcd6c8] px-4 py-1.5 text-xs font-bold text-[#111]"
                  >
                    {pledge.hasShipping
                      ? "ویرایش آدرس ارسال"
                      : "ثبت آدرس ارسال"}
                  </button>
                ) : null}
              </div>

              {shippingFor === pledge._id ? (
                <ShippingForm
                  pledgeId={pledge._id}
                  onDone={() => {
                    setShippingFor(null);
                    void reload();
                  }}
                />
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ShippingForm({
  pledgeId,
  onDone,
}: {
  pledgeId: string;
  onDone: () => void;
}) {
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    province: "",
    city: "",
    address: "",
    postalCode: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setBusy(true);
    setError("");
    const result = await apiSend(`/pledges/${pledgeId}/shipping`, {
      method: "PATCH",
      body: form,
      headers: withAuthHeaders(),
    });
    setBusy(false);
    if (result.ok) onDone();
    else setError(result.message);
  };

  const set = (k: keyof typeof form, v: string) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  return (
    <div className="mt-3 grid gap-2 rounded-2xl border border-[#eee4d2] bg-[#faf7f1] p-3 md:grid-cols-2">
      <input
        className="sinput"
        placeholder="نام گیرنده"
        value={form.fullName}
        onChange={(e) => set("fullName", e.target.value)}
      />
      <input
        className="sinput"
        placeholder="موبایل"
        value={form.phone}
        onChange={(e) => set("phone", e.target.value)}
      />
      <input
        className="sinput"
        placeholder="استان"
        value={form.province}
        onChange={(e) => set("province", e.target.value)}
      />
      <input
        className="sinput"
        placeholder="شهر"
        value={form.city}
        onChange={(e) => set("city", e.target.value)}
      />
      <input
        className="sinput md:col-span-2"
        placeholder="نشانی کامل"
        value={form.address}
        onChange={(e) => set("address", e.target.value)}
      />
      <input
        className="sinput"
        placeholder="کد پستی"
        value={form.postalCode}
        onChange={(e) => set("postalCode", e.target.value)}
      />
      <div className="flex items-center gap-2 md:col-span-2">
        <button
          onClick={save}
          disabled={busy}
          className="rounded-full bg-[#111] px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
        >
          {busy ? "…" : "ذخیره آدرس"}
        </button>
        {error ? <span className="text-xs text-[#b23b3b]">{error}</span> : null}
      </div>
      <style jsx>{`
        :global(.sinput) {
          border-radius: 0.75rem;
          border: 1px solid #dcd6c8;
          background: #fff;
          padding: 0.55rem 0.85rem;
          font-size: 0.8rem;
          outline: none;
        }
        :global(.sinput:focus) {
          border-color: #067362;
        }
      `}</style>
    </div>
  );
}
