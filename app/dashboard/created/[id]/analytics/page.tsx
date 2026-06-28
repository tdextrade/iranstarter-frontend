"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  getProjectAnalyticsClient,
  progressPercent,
  toman,
} from "../../../../../lib/api";
import { withAuthHeaders } from "../../../../../lib/auth";
import { faNumber } from "../../../../../lib/format";
import type { ProjectAnalytics } from "../../../../../lib/types";

export default function ProjectAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<ProjectAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const result = await getProjectAnalyticsClient(id, withAuthHeaders());
      setData(result);
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-[#f1efea]" />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-black">آماری در دسترس نیست</h1>
        <p className="mt-2 text-sm text-[#666]">
          یا پروژه پیدا نشد یا دسترسی نداری.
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

  const progress = progressPercent(
    data.project.fundedAmountToman,
    data.project.goalAmountToman,
  );
  const maxCumulative =
    data.timeline.length > 0
      ? data.timeline[data.timeline.length - 1].cumulative
      : 0;

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 md:px-8 md:py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black md:text-3xl">
          {data.project.title}
        </h1>
        <Link
          href="/dashboard/created"
          className="text-sm font-bold text-[#067362] hover:underline"
        >
          بازگشت
        </Link>
      </div>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="جمع حمایت" value={toman(data.totalPledgedToman)} />
        <Stat label="پیشرفت" value={`${faNumber(progress)}٪`} />
        <Stat label="حامی‌ها" value={faNumber(data.backerCount)} />
        <Stat label="میانگین حمایت" value={toman(data.averagePledgeToman)} />
      </section>

      <section className="rounded-2xl border border-[#e7e2d6] bg-white p-6">
        <h2 className="mb-4 text-lg font-black">روند تامین مالی</h2>
        {data.timeline.length === 0 ? (
          <p className="text-sm text-[#666]">هنوز حمایتی ثبت نشده.</p>
        ) : (
          <div className="flex h-48 items-end gap-1.5">
            {data.timeline.map((point) => (
              <div
                key={point.date}
                className="group relative flex-1"
                title={`${point.date}: ${toman(point.cumulative)}`}
              >
                <div
                  className="w-full rounded-t bg-[#067362] transition group-hover:bg-[#045a4d]"
                  style={{
                    height: `${
                      maxCumulative > 0
                        ? Math.max(4, (point.cumulative / maxCumulative) * 180)
                        : 4
                    }px`,
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#e7e2d6] bg-white p-6">
        <h2 className="mb-4 text-lg font-black">پاداش‌ها</h2>
        {data.rewards.length === 0 ? (
          <p className="text-sm text-[#666]">پاداشی تعریف نشده.</p>
        ) : (
          <div className="space-y-2">
            {data.rewards.map((reward) => (
              <div
                key={reward._id}
                className="flex items-center justify-between rounded-2xl border border-[#f0ead9] bg-[#fdfbf4] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-black">{reward.title}</p>
                  <p className="text-xs text-[#888]">
                    {toman(reward.minAmountToman)}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#067362]">
                  {faNumber(reward.backers)} حامی
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#e7e2d6] bg-white p-4 text-center">
      <p className="text-lg font-black text-[#111]">{value}</p>
      <p className="mt-1 text-xs text-[#888]">{label}</p>
    </div>
  );
}
