"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import {
  apiSend,
  getMeClient,
  getNotificationsClient,
} from "../../../lib/api";
import { withAuthHeaders } from "../../../lib/auth";
import { faNumber, timeAgo } from "../../../lib/format";
import type { CurrentUser, NotificationSummary } from "../../../lib/types";

import type { NotificationKind } from "../../../lib/types";

const KIND_META: Record<
  NotificationKind,
  { label: string; tone: string; icon: string }
> = {
  comment: {
    label: "نظر جدید",
    tone: "bg-[#eef6ff] text-[#2458a6]",
    icon: "💬",
  },
  reply: {
    label: "پاسخ جدید",
    tone: "bg-[#eef6ff] text-[#2458a6]",
    icon: "↩️",
  },
  pledge: {
    label: "حمایت جدید",
    tone: "bg-[#e8f8f4] text-[#067362]",
    icon: "🤝",
  },
  update: {
    label: "آپدیت سازنده",
    tone: "bg-[#fff3df] text-[#9a5b00]",
    icon: "📣",
  },
  milestone: {
    label: "مرحله پروژه",
    tone: "bg-[#e8f8f4] text-[#067362]",
    icon: "🎯",
  },
  project_approved: {
    label: "تایید پروژه",
    tone: "bg-[#e8f8f4] text-[#067362]",
    icon: "✅",
  },
  project_rejected: {
    label: "نیاز به اصلاح",
    tone: "bg-[#fdecec] text-[#b23b3b]",
    icon: "⚠️",
  },
  campaign_successful: {
    label: "کمپین موفق",
    tone: "bg-[#e8f8f4] text-[#067362]",
    icon: "🎉",
  },
  campaign_failed: {
    label: "کمپین ناموفق",
    tone: "bg-[#fdecec] text-[#b23b3b]",
    icon: "💔",
  },
};

export default function DashboardNotificationsPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [notifications, setNotifications] = useState<NotificationSummary>({
    total: 0,
    items: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const me = await getMeClient(withAuthHeaders());
      if (!me) {
        router.replace("/login?next=/dashboard/notifications");
        return;
      }

      setUser(me);

      if (me?.termsAccepted) {
        const data = await getNotificationsClient(withAuthHeaders());
        if (data) {
          setNotifications(data);
          // Mark everything read once the user opens this page.
          if ((data.unread ?? 0) > 0) {
            void apiSend("/users/notifications/read", {
              headers: withAuthHeaders(),
            });
          }
        }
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
            onPress={() =>
              router.push("/terms/accept?next=/dashboard/notifications")
            }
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
        <h1 className="text-3xl font-black md:text-4xl">نوتیفیکیشن‌ها</h1>
        <p className="mt-1 text-sm text-[#666]">
          {faNumber(notifications.total)} اتفاق اخیر
        </p>
      </section>

      {notifications.items.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#dcd6c8] bg-white p-8 text-center">
          <p className="text-base font-black">هنوز خبری نیست</p>
          <p className="mt-2 text-sm text-[#666]">
            وقتی کسی پروژه‌ت رو حمایت کنه یا نظر بده، اینجا می‌بینی.
          </p>
        </section>
      ) : (
        <section className="grid gap-3">
          {notifications.items.map((item) => {
            const meta = KIND_META[item.kind];
            return (
              <article
                key={`${item.kind}-${item.id}`}
                className="flex gap-4 rounded-2xl border border-[#ddd] bg-white p-4 transition hover:border-[#067362]"
              >
                <div
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-lg ${meta.tone}`}
                >
                  {meta.icon}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${meta.tone}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-xs font-bold text-[#767676]">
                      {timeAgo(item.createdAt)}
                    </span>
                  </div>
                  <h2 className="mt-1 text-base font-black">{item.title}</h2>
                  <p className="mt-1 text-sm leading-7 text-[#4f4f4f]">
                    {item.body}
                  </p>
                  <p className="mt-2 text-xs text-[#6a6a6a]">
                    توسط: {item.actorName} · در پروژه{" "}
                    <Link
                      href={`/project/${item.projectSlug ?? item.projectId}`}
                      className="font-black text-[#067362]"
                    >
                      {item.projectTitle}
                    </Link>
                  </p>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
