"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Chip } from "@heroui/react";
import { apiBaseUrl, apiSend, toman } from "../../../lib/api";
import { withAuthHeaders } from "../../../lib/auth";
import type { CurrentUser, Project, ProjectStatus } from "../../../lib/types";
import NormalizedNumberInput from "../../../components/normalized-number-input";

const inputClass =
  "w-full rounded-xl border border-[#d8d0c2] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#067362]";
const textareaClass =
  "w-full rounded-xl border border-[#d8d0c2] bg-white px-4 py-3 text-sm leading-7 outline-none transition focus:border-[#067362]";

export default function DashboardCreatedPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string>("");
  const [rewardAmounts, setRewardAmounts] = useState<Record<string, string>>(
    {},
  );

  useEffect(() => {
    const load = async () => {
      try {
        const userResponse = await fetch(`${apiBaseUrl}/users/me`, {
          credentials: "include",
          headers: withAuthHeaders(),
        });

        if (!userResponse.ok) {
          router.replace("/login?next=/dashboard/created");
          return;
        }

        const me = (await userResponse.json()) as CurrentUser;
        setUser(me);

        if (!me.termsAccepted) {
          setLoading(false);
          return;
        }

        const projectResponse = await fetch(`${apiBaseUrl}/projects/mine`, {
          credentials: "include",
          headers: withAuthHeaders(),
        });
        if (projectResponse.ok) {
          const myProjects = (await projectResponse.json()) as Project[];
          setProjects(myProjects);
        }
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [router]);

  const createReward = async (projectId: string, formData: FormData) => {
    const payload = {
      title: String(formData.get("title") || ""),
      description: String(formData.get("description") || ""),
      minAmountToman: String(formData.get("minAmountToman") || ""),
      deliveryEstimate: String(formData.get("deliveryEstimate") || ""),
    };

    const response = await fetch(
      `${apiBaseUrl}/projects/${projectId}/rewards`,
      {
        method: "POST",
        credentials: "include",
        headers: withAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      },
    );

    const data = await response
      .json()
      .catch(() => ({ message: "ثبت نشد. دوباره امتحان کن." }));
    if (!response.ok) {
      if (data.termsRequired) {
        router.push("/terms/accept?next=/dashboard/created");
        return;
      }
    }
    setMessage(data.message ?? "پاداش اضافه شد ✓");
  };

  const submitForReview = async (projectId: string) => {
    const result = await apiSend(`/projects/${projectId}/submit`, {
      headers: withAuthHeaders(),
    });
    if (result.ok) {
      setMessage("پروژه برای بررسی ارسال شد ✓");
      setProjects((prev) =>
        prev.map((project) =>
          project._id === projectId
            ? { ...project, status: "review" as ProjectStatus }
            : project,
        ),
      );
    } else {
      setMessage(result.message);
    }
  };

  const createUpdate = async (projectId: string, formData: FormData) => {
    const payload = {
      title: String(formData.get("title") || ""),
      body: String(formData.get("body") || ""),
      milestoneId: String(formData.get("milestoneId") || "") || undefined,
    };

    const response = await fetch(
      `${apiBaseUrl}/projects/${projectId}/updates`,
      {
        method: "POST",
        credentials: "include",
        headers: withAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      },
    );

    const data = await response
      .json()
      .catch(() => ({ message: "ثبت نشد. دوباره امتحان کن." }));
    if (!response.ok) {
      if (data.termsRequired) {
        router.push("/terms/accept?next=/dashboard/created");
        return;
      }
    }
    setMessage(data.message ?? "آپدیت گذاشته شد ✓");
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 md:px-8">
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
            onPress={() => router.push("/terms/accept?next=/dashboard/created")}
          >
            مشاهده قوانین
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 md:space-y-8 md:px-8 md:py-12">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black md:text-4xl">پروژه‌های من</h1>
          <p className="mt-1 text-sm text-[#666]">
            پاداش‌ها و آپدیت‌ها رو از اینجا اضافه کن
          </p>
        </div>
        <Link
          href="/start-project"
          className="rounded-full bg-[#111] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#067362]"
        >
          + پروژه جدید
        </Link>
      </section>

      {message ? (
        <p className="rounded-xl bg-[#e8f8f4] p-4 text-sm text-[#037362]">
          {message}
        </p>
      ) : null}

      <section className="space-y-4 rounded-2xl border border-[#d6d6d6] bg-white p-7">
        {projects.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#bdbdbd] p-6 text-sm text-[#5b5b5b]">
            هنوز هیچ پروژه‌ای نساختی. وقتشه شروع کنی!
          </p>
        ) : (
          <div className="grid gap-6">
            {projects.map((project) => (
              <article
                key={project._id}
                className="space-y-4 rounded-2xl border border-[#ddd] p-5"
              >
                <div>
                  <h3 className="text-lg font-black">{project.title}</h3>
                  <p className="mt-1 text-sm text-[#4a4a4a]">
                    {project.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
                    <span>هدف: {toman(project.goalAmountToman)}</span>
                    <span>
                      جمع‌آوری‌شده: {toman(project.fundedAmountToman)}
                    </span>
                    <span>
                      وضعیت: <StatusChip status={project.status} />
                    </span>
                    {project.status === "live" ? (
                      <span>{project.daysLeft} روز باقی‌مانده</span>
                    ) : null}
                  </div>
                  {project.status === "rejected" && project.rejectionReason ? (
                    <p className="mt-2 rounded-xl bg-[#fdecec] px-3 py-2 text-xs font-bold text-[#b23b3b]">
                      دلیل رد: {project.rejectionReason}
                    </p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={`/project/${project._id}/edit`}
                      className="rounded-full border border-[#dcd6c8] px-4 py-1.5 text-xs font-bold text-[#111] hover:border-[#111]"
                    >
                      ویرایش
                    </Link>
                    <Link
                      href={`/dashboard/created/${project._id}/analytics`}
                      className="rounded-full border border-[#dcd6c8] px-4 py-1.5 text-xs font-bold text-[#111] hover:border-[#111]"
                    >
                      آمار
                    </Link>
                    {project.status === "draft" ||
                    project.status === "rejected" ? (
                      <button
                        onClick={() => void submitForReview(project._id)}
                        className="rounded-full bg-[#067362] px-4 py-1.5 text-xs font-bold text-white"
                      >
                        ارسال برای بررسی
                      </button>
                    ) : null}
                  </div>
                </div>

                {project.milestones && project.milestones.length > 0 ? (
                  <div className="grid gap-2 rounded-xl border border-[#e6dfd3] bg-[#fcfbf8] p-4 text-sm">
                    <p className="font-black">مراحل بودجه</p>
                    {project.milestones.map((milestone) => (
                      <div
                        key={milestone._id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2"
                      >
                        <span className="font-bold">{milestone.title}</span>
                        <span className="text-[#666]">
                          {toman(milestone.amountToman)} ·{" "}
                          {milestone.status === "approved"
                            ? "تایید شده"
                            : milestone.status === "submitted"
                              ? "در انتظار تایید حامی‌ها"
                              : milestone.status === "in_progress"
                                ? "فعال"
                                : "در صف"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="grid gap-4 md:grid-cols-2">
                  <form
                    className="space-y-3 rounded-xl border border-[#e6dfd3] bg-[#fcfbf8] p-4"
                    onSubmit={async (event) => {
                      event.preventDefault();
                      await createReward(
                        project._id,
                        new FormData(event.currentTarget),
                      );
                      event.currentTarget.reset();
                      setRewardAmounts((prev) => ({
                        ...prev,
                        [project._id]: "",
                      }));
                    }}
                  >
                    <p className="font-black">پاداش جدید</p>
                    <input
                      name="title"
                      placeholder="مثلا: تیشرت اختصاصی"
                      className={inputClass}
                      required
                    />
                    <input
                      name="description"
                      placeholder="چی شامل می‌شه؟"
                      className={inputClass}
                      required
                    />
                    <NormalizedNumberInput
                      name="minAmountToman"
                      placeholder="حداقل مبلغ (تومان)"
                      className={inputClass}
                      value={rewardAmounts[project._id] ?? ""}
                      onValueChange={(value) =>
                        setRewardAmounts((prev) => ({
                          ...prev,
                          [project._id]: value,
                        }))
                      }
                      required
                    />
                    <input
                      name="deliveryEstimate"
                      placeholder="مثلا: تا ۳۰ روز"
                      className={inputClass}
                      required
                    />
                    <Button
                      type="submit"
                      className="w-full rounded-full bg-[#067362] font-bold text-white"
                    >
                      اضافه کن
                    </Button>
                  </form>

                  <form
                    className="space-y-3 rounded-xl border border-[#e6dfd3] bg-[#fcfbf8] p-4"
                    onSubmit={async (event) => {
                      event.preventDefault();
                      await createUpdate(
                        project._id,
                        new FormData(event.currentTarget),
                      );
                      event.currentTarget.reset();
                    }}
                  >
                    <p className="font-black">آپدیت جدید</p>
                    {project.milestones && project.milestones.length > 0 ? (
                      <select name="milestoneId" className={inputClass}>
                        <option value="">آپدیت عمومی</option>
                        {project.milestones
                          .filter(
                            (milestone) =>
                              milestone.status === "in_progress" ||
                              milestone.status === "submitted",
                          )
                          .map((milestone) => (
                            <option key={milestone._id} value={milestone._id}>
                              ارسال برای تایید: {milestone.title}
                            </option>
                          ))}
                      </select>
                    ) : null}
                    <input
                      name="title"
                      placeholder="یه تیتر کوتاه"
                      className={inputClass}
                      required
                    />
                    <textarea
                      name="body"
                      placeholder="چی شده؟ به حامی‌ها بگو..."
                      rows={3}
                      className={textareaClass}
                      required
                    />
                    <Button
                      type="submit"
                      className="w-full rounded-full bg-[#067362] font-bold text-white"
                    >
                      ارسال آپدیت
                    </Button>
                  </form>
                </div>

                <Link
                  href={`/project/${project.slug ?? project._id}`}
                  className="inline-block text-sm font-bold text-[#067362]"
                >
                  دیدن صفحه پروژه
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

const STATUS_CHIP: Record<
  ProjectStatus,
  { label: string; color: "success" | "danger" | "warning" | "default" }
> = {
  live: { label: "فعال", color: "success" },
  successful: { label: "موفق", color: "success" },
  failed: { label: "ناموفق", color: "danger" },
  rejected: { label: "رد شده", color: "danger" },
  review: { label: "در بررسی", color: "warning" },
  draft: { label: "پیش‌نویس", color: "default" },
};

function StatusChip({ status }: { status: ProjectStatus }) {
  const meta = STATUS_CHIP[status] ?? STATUS_CHIP.draft;
  return (
    <Chip color={meta.color} variant="soft">
      {meta.label}
    </Chip>
  );
}
