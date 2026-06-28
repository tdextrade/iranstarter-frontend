"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import {
  apiBaseUrl,
  getBackedProjectsClient,
  getMeClient,
  getNotificationsClient,
} from "../../lib/api";
import { withAuthHeaders } from "../../lib/auth";
import { compactToman, faNumber } from "../../lib/format";
import { useSavedProjects } from "../../lib/saves";
import type {
  BackedProjectItem,
  CurrentUser,
  NotificationSummary,
  Project,
} from "../../lib/types";

type Stats = {
  created: Project[];
  backed: BackedProjectItem[];
  notifications: NotificationSummary;
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats>({
    created: [],
    backed: [],
    notifications: { total: 0, items: [] },
  });
  const { saved } = useSavedProjects();

  useEffect(() => {
    const load = async () => {
      const me = await getMeClient(withAuthHeaders());
      if (!me) {
        router.replace("/login?next=/dashboard");
        return;
      }

      setUser(me);

      if (me?.termsAccepted) {
        const [createdResponse, backed, notifications] = await Promise.all([
          fetch(`${apiBaseUrl}/projects/mine`, {
            credentials: "include",
            headers: withAuthHeaders(),
          }).then(async (response) =>
            response.ok ? ((await response.json()) as Project[]) : [],
          ),
          getBackedProjectsClient(withAuthHeaders()),
          getNotificationsClient(withAuthHeaders()),
        ]);
        setStats({
          created: createdResponse,
          backed: backed ?? [],
          notifications: notifications ?? { total: 0, items: [] },
        });
      }
      setLoading(false);
    };

    void load();
  }, [router]);

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">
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
            قبل از ادامه قوانین رو یه نگاه بنداز و قبول کن.
          </p>
          <Button
            className="mt-5 rounded-full bg-[#111] px-6 py-2.5 font-bold text-white"
            onPress={() => router.push("/terms/accept?next=/dashboard")}
          >
            مشاهده قوانین
          </Button>
        </div>
      </main>
    );
  }

  const totalRaised = stats.created.reduce(
    (sum, project) => sum + project.fundedAmountToman,
    0,
  );
  const totalPledged = stats.backed.reduce(
    (sum, item) => sum + item.totalAmountToman,
    0,
  );
  const greetingName = /^کاربر \d{4}$/.test(user.fullName) ? "" : user.fullName;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:space-y-8 md:px-8 md:py-10">
      <section className="space-y-2">
        <h1 className="text-3xl font-black md:text-4xl">
          سلام {greetingName} 👋
        </h1>
        <p className="text-sm text-[#666]">{user.email}</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="جمع‌شده توی پروژه‌هام"
          value={compactToman(totalRaised)}
          accent="#067362"
        />
        <StatCard
          label="جمع حمایت‌های من"
          value={compactToman(totalPledged)}
          accent="#2458a6"
        />
        <StatCard label="پروژه‌هام" value={faNumber(stats.created.length)} />
        <StatCard
          label="پروژه‌هایی که حمایت کردم"
          value={faNumber(stats.backed.length)}
        />
      </section>

      <section className="flex flex-wrap gap-3">
        <Link
          href="/start-project"
          className="rounded-full bg-[#111] px-5 py-2.5 text-sm font-bold text-white! transition hover:bg-[#067362]"
        >
          + پروژه جدید
        </Link>
        <Link
          href="/discover"
          className="rounded-full border border-[#dcd6c8] bg-white px-5 py-2.5 text-sm font-bold text-[#111] transition hover:border-[#111]"
        >
          پروژه‌ها رو ببین
        </Link>
      </section>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashLink
          href="/dashboard/created"
          title="پروژه‌های من"
          desc="مدیریت پاداش‌ها و آپدیت‌ها"
          badge={faNumber(stats.created.length)}
        />
        <DashLink
          href="/dashboard/backed"
          title="حمایت‌های من"
          desc="هر چی تا الان حمایت کردی"
          badge={faNumber(stats.backed.length)}
        />
        <DashLink
          href="/dashboard/saved"
          title="ذخیره‌شده‌ها"
          desc="پروژه‌هایی که برا بعد گذاشتی"
          badge={faNumber(saved.length)}
        />
        <DashLink
          href="/dashboard/notifications"
          title="نوتیفیکیشن‌ها"
          desc="اتفاقای اخیر پروژه‌ها"
          badge={faNumber(stats.notifications.total)}
          accent={stats.notifications.total > 0}
        />
      </section>
    </main>
  );
}

function StatCard({
  label,
  value,
  accent = "#1c1c1c",
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e7e2d6] bg-white p-4">
      <p className="text-xs text-[#888]">{label}</p>
      <p className="mt-2 text-xl font-black" style={{ color: accent }}>
        {value}
      </p>
    </div>
  );
}

function DashLink({
  href,
  title,
  desc,
  badge,
  accent,
}: {
  href: string;
  title: string;
  desc: string;
  badge: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group block rounded-2xl border border-[#e7e2d6] bg-white p-5 transition hover:border-[#111]"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-black">{title}</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
            accent ? "bg-[#067362] text-white" : "bg-[#f3f0e8] text-[#5c5244]"
          }`}
        >
          {badge}
        </span>
      </div>
      <p className="mt-2 text-sm text-[#666]">{desc}</p>
    </Link>
  );
}
