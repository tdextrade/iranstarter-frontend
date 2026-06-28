"use client";

import {
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  apiBaseUrl,
  apiSend,
  getMeClient,
  progressPercent,
  toman,
  toBackendMediaUrl,
} from "../lib/api";
import { withAuthHeaders } from "../lib/auth";
import { TERMS_VERSION } from "../lib/terms-content";
import type { ProjectComment, ProjectDetail, Reward } from "../lib/types";
import SaveButton from "./save-button";
import ShareMenu from "./share-menu";
import { compactToman, faNumber, initials, timeAgo } from "../lib/format";
import { pushRecentProject } from "../lib/saves";
import NormalizedNumberInput from "./normalized-number-input";

type Props = {
  initialProject: ProjectDetail;
};

type TabKey = "story" | "milestones" | "rewards" | "updates" | "comments";

type ActionState = {
  type: "idle" | "success" | "error";
  message: string;
};

export default function ProjectDetailClient({ initialProject }: Props) {
  const router = useRouter();
  const [project, setProject] = useState<ProjectDetail>(initialProject);
  const [activeTab, setActiveTab] = useState<TabKey>("story");
  const [pledgeOpen, setPledgeOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);

  useEffect(() => {
    pushRecentProject(initialProject._id);
  }, [initialProject._id]);

  const progress = useMemo(
    () => progressPercent(project.fundedAmountToman, project.goalAmountToman),
    [project.fundedAmountToman, project.goalAmountToman],
  );

  const projectPath = `/project/${encodeURIComponent(project.slug ?? project._id)}`;

  const cover = toBackendMediaUrl(project.coverImageUrl);
  const video = toBackendMediaUrl(project.promoVideoUrl);
  const gallery = (project.galleryImageUrls ?? [])
    .map((url) => toBackendMediaUrl(url))
    .filter((url): url is string => Boolean(url));

  const allMedia = useMemo(() => {
    const list: Array<{ kind: "video" | "image"; src: string }> = [];
    if (video) list.push({ kind: "video", src: video });
    if (cover) list.push({ kind: "image", src: cover });
    gallery.forEach((src) => list.push({ kind: "image", src }));
    return list;
  }, [video, cover, gallery]);

  const activeMedia = allMedia[galleryIndex] ?? null;

  const statusLabel =
    project.status === "live"
      ? "فعال"
      : project.status === "successful"
        ? "موفق"
        : project.status === "failed"
          ? "ناموفق"
          : project.status === "review"
            ? "در بررسی"
            : project.status === "rejected"
              ? "رد شده"
              : "پیش‌نویس";

  const remaining = Math.max(
    project.goalAmountToman - project.fundedAmountToman,
    0,
  );

  return (
    <main className="overflow-x-clip pb-32 lg:pb-12">
      <div className="mx-auto max-w-6xl px-4 pt-4 md:px-6 md:pt-6">
        <nav className="flex flex-wrap items-center gap-1 md:text-sm text-xs text-[#888]">
          <Link href="/" className="hover:text-[#067362]">
            خانه
          </Link>
          <span>/</span>
          <Link href="/discover" className="hover:text-[#067362]">
            پروژه‌ها
          </Link>
          <span>/</span>
          <Link
            href={`/discover?category=${encodeURIComponent(project.category)}`}
            className="hover:text-[#067362]"
          >
            {project.category}
          </Link>
        </nav>
      </div>

      <header className="mx-auto max-w-6xl px-4 pt-2 md:px-6 md:pt-0">
        {/* <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#e8f8f4] px-2.5 py-1 text-xs font-bold text-[#067362]">
            {project.category}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
              project.status === "live"
                ? "bg-[#e8f8f4] text-[#067362]"
                : project.status === "successful"
                  ? "bg-[#eef6ff] text-[#2458a6]"
                  : "bg-[#f5efe2] text-[#5c5244]"
            }`}
          >
            {statusLabel}
          </span>
        </div> */}

        <h1 className="mt-0 text-2xl font-black leading-[1.3] tracking-tight md:mt-4 md:text-4xl lg:text-5xl">
          {project.title}
        </h1>

        <p className="mt-3 max-w-3xl text-base leading-8 text-[#444] md:text-lg">
          {project.summary}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link
            href={project.owner ? `/u/${project.owner.id}` : "#"}
            className="flex items-center gap-2 rounded-full transition hover:opacity-80"
          >
            <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-[#067362] text-xs font-black text-white">
              {project.owner?.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={toBackendMediaUrl(project.owner.avatar)}
                  alt={project.owner.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials(project.owner?.fullName ?? "سازنده")
              )}
            </span>
            <div className="text-xs">
              <p className="font-bold text-[#1c1c1c]">
                {project.owner?.fullName ?? "سازنده پروژه"}
              </p>
              <p className="text-[#888]">{timeAgo(project.createdAt)}</p>
            </div>
          </Link>
          <div className="ms-auto flex items-center gap-2">
            <SaveButton projectId={project._id} />
            <ShareMenu
              title={project.title}
              text={project.summary}
              variant="icon"
            />
          </div>
        </div>
      </header>

      <section className="mx-auto mt-6 grid max-w-6xl gap-8 px-4 md:mt-8 md:px-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-10">
        <div className="min-w-0 space-y-4">
          <div className="max-w-full overflow-hidden rounded-2xl bg-[#0f0f0f]">
            <div className="relative aspect-video w-full">
              {activeMedia?.kind === "video" ? (
                <video
                  key={activeMedia.src}
                  controls
                  className="h-full w-full object-cover"
                >
                  <source src={activeMedia.src} />
                </video>
              ) : activeMedia ? (
                <Image
                  src={activeMedia.src}
                  alt={project.title}
                  fill
                  sizes="(min-width: 1024px) 640px, 100vw"
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-white/50">
                  عکسی اضافه نشده
                </div>
              )}
            </div>
          </div>

          {allMedia.length > 1 ? (
            <div className="max-w-full -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
              <div className="flex gap-2">
                {allMedia.map((item, index) => (
                  <button
                    key={`${item.kind}-${item.src}-${index}`}
                    type="button"
                    onClick={() => setGalleryIndex(index)}
                    aria-label={`نمایش ${index + 1}`}
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition md:h-20 md:w-28 ${
                      galleryIndex === index
                        ? "border-[#067362]"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    {item.kind === "video" ? (
                      <div className="flex h-full w-full items-center justify-center bg-[#0f0f0f] text-white">
                        <PlayIcon />
                      </div>
                    ) : (
                      <Image
                        src={item.src}
                        alt={`نمایش ${index + 1}`}
                        fill
                        sizes="120px"
                        className="object-cover"
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3 lg:hidden">
            <FundStat
              label="جمع شده"
              value={compactToman(project.fundedAmountToman)}
              accent="#067362"
            />
            <FundStat
              label="پیشرفت"
              value={`${faNumber(progress)}٪`}
              accent="#067362"
            />
            <FundStat label="حامی" value={faNumber(project.backerCount)} />
            <FundStat label="روز مونده" value={faNumber(project.daysLeft)} />
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="space-y-5 rounded-2xl border border-[#e7e2d6] bg-white p-5 md:p-6">
            <div>
              <p className="text-3xl font-black text-[#067362] md:text-4xl">
                {compactToman(project.fundedAmountToman)}
              </p>
              <p className="mt-1 text-sm text-[#666]">
                از هدف {compactToman(project.goalAmountToman)}
              </p>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-[#f1ede0]">
              <div
                className="h-full rounded-full bg-[#067362] transition-[width] duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 border-t border-[#f0ead9] pt-4">
              <Metric label="پیشرفت" value={`${faNumber(progress)}٪`} />
              <Metric label="حامی" value={faNumber(project.backerCount)} />
              <Metric label="روز مونده" value={faNumber(project.daysLeft)} />
            </div>

            {typeof project.releasedAmountToman === "number" ? (
              <div className="rounded-2xl bg-[#faf7f1] p-3 text-sm">
                <p className="text-xs text-[#888]">آزادشده برای اجرا</p>
                <p className="mt-1 font-black">
                  {compactToman(project.releasedAmountToman)}
                </p>
              </div>
            ) : null}

            {project.status === "live" ? (
              <button
                type="button"
                onClick={() => setPledgeOpen(true)}
                className="w-full rounded-full bg-[#067362] py-3 text-sm font-bold text-white shadow-[0_10px_25px_rgba(6,115,98,0.25)] transition hover:bg-[#045f52] active:scale-[0.99]"
              >
                حمایت می‌کنم
              </button>
            ) : (
              <div className="w-full rounded-full bg-[#f1efea] py-3 text-center text-sm font-bold text-[#888]">
                {project.status === "successful"
                  ? "این کمپین با موفقیت تمام شد 🎉"
                  : project.status === "failed"
                    ? "این کمپین به هدف نرسید"
                    : "این پروژه هنوز فعال نیست"}
              </div>
            )}

            <p className="text-center text-xs text-[#888]">
              {remaining > 0
                ? `${compactToman(remaining)} تا هدف مونده`
                : "این پروژه به هدف رسیده 🎉"}
            </p>

            {project.rewards.length > 0 ? (
              <div className="border-t border-[#f0ead9] pt-4">
                <p className="text-xs font-bold text-[#888]">پاداش از</p>
                <p className="mt-1 text-lg font-black">
                  {toman(
                    Math.min(...project.rewards.map((r) => r.minAmountToman)),
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("rewards")}
                  className="mt-2 text-xs font-bold text-[#067362] hover:underline"
                >
                  {faNumber(project.rewards.length)} پاداش رو ببین
                </button>
              </div>
            ) : null}
          </div>
        </aside>
      </section>

      <section className="mx-auto mt-10 max-w-6xl px-4 md:mt-14 md:px-6">
        <div className="sticky top-[68px] z-20 -mx-4 overflow-x-auto bg-[#fafaf7]/95 px-4 backdrop-blur md:mx-0 md:px-0">
          <div className="flex gap-1 border-b border-[#e7e2d6]">
            {(
              [
                { id: "story", label: "درباره پروژه" },
                {
                  id: "milestones",
                  label: "مراحل",
                  count: project.milestones?.length ?? 0,
                },
                {
                  id: "rewards",
                  label: "پاداش‌ها",
                  count: project.rewards.length,
                },
                {
                  id: "updates",
                  label: "آپدیت‌ها",
                  count: project.updates.length,
                },
                {
                  id: "comments",
                  label: "نظرات",
                  count: project.comments.length,
                },
              ] as Array<{ id: TabKey; label: string; count?: number }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-bold transition ${
                  activeTab === tab.id
                    ? "text-[#067362]"
                    : "text-[#666] hover:text-[#111]"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      activeTab === tab.id
                        ? "bg-[#e8f8f4] text-[#067362]"
                        : "bg-[#f3f0e8] text-[#5c5244]"
                    }`}
                  >
                    {faNumber(tab.count)}
                  </span>
                ) : null}
                {activeTab === tab.id ? (
                  <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-[#067362]" />
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className="py-8 md:py-10">
          {activeTab === "story" ? (
            <StoryTab
              description={project.description}
              risks={project.risks}
              faqs={project.faqs}
            />
          ) : null}
          {activeTab === "milestones" ? (
            <MilestonesTab
              project={project}
              setProject={setProject}
              projectPath={projectPath}
              router={router}
            />
          ) : null}
          {activeTab === "rewards" ? (
            <RewardsTab
              rewards={project.rewards}
              onPledge={() => setPledgeOpen(true)}
            />
          ) : null}
          {activeTab === "updates" ? (
            <UpdatesTab updates={project.updates} />
          ) : null}
          {activeTab === "comments" ? (
            <CommentsTab
              project={project}
              setProject={setProject}
              projectPath={projectPath}
              router={router}
            />
          ) : null}
        </div>
      </section>

      <MobileBottomBar
        progress={progress}
        funded={project.fundedAmountToman}
        status={project.status}
        onPledge={() => setPledgeOpen(true)}
      />

      {pledgeOpen ? (
        <PledgeModal
          project={project}
          setProject={setProject}
          onClose={() => setPledgeOpen(false)}
          router={router}
          projectPath={projectPath}
        />
      ) : null}
    </main>
  );
}

function FundStat({
  label,
  value,
  accent = "#1c1c1c",
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e7e2d6] bg-white p-3">
      <p className="text-xs text-[#888]">{label}</p>
      <p className="mt-1 text-base font-black" style={{ color: accent }}>
        {value}
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] text-[#888]">{label}</p>
      <p className="mt-0.5 text-base font-black text-[#1c1c1c]">{value}</p>
    </div>
  );
}

function MobileBottomBar({
  progress,
  funded,
  status,
  onPledge,
}: {
  progress: number;
  funded: number;
  status: ProjectDetail["status"];
  onPledge: () => void;
}) {
  const isLive = status === "live";
  const statusText =
    status === "successful"
      ? "موفق شد 🎉"
      : status === "failed"
        ? "به هدف نرسید"
        : status === "review"
          ? "در حال بررسی"
          : status === "rejected"
            ? "رد شده"
            : "پیش‌نویس";

  return (
    <div className="fixed inset-x-0 bottom-16 z-40 md:bottom-0 lg:hidden">
      <div className="border-t border-[#e7e2d6] bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className="flex-1 overflow-hidden">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold text-[#067362]">
                {compactToman(funded)}
              </span>
              <span className="text-xs font-bold text-[#888]">
                {faNumber(progress)}٪
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#f1ede0]">
              <div
                className="h-full rounded-full bg-[#067362]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          {isLive ? (
            <button
              type="button"
              onClick={onPledge}
              className="shrink-0 rounded-full bg-[#067362] px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(6,115,98,0.24)]"
            >
              حمایت
            </button>
          ) : (
            <span className="shrink-0 rounded-full bg-[#f1efea] px-5 py-2.5 text-sm font-bold text-[#666]">
              {statusText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function StoryTab({
  description,
  risks,
  faqs,
}: {
  description: string;
  risks?: string;
  faqs?: { question: string; answer: string }[];
}) {
  return (
    <article className="max-w-3xl space-y-10">
      <p className="whitespace-pre-line text-base leading-9 text-[#333]">
        {description}
      </p>

      {risks && risks.trim() ? (
        <section>
          <h3 className="mb-3 text-lg font-black text-[#1c1c1c]">
            ریسک‌ها و چالش‌ها
          </h3>
          <p className="whitespace-pre-line rounded-2xl border border-[#f0ead9] bg-[#fdfbf4] p-5 text-sm leading-8 text-[#444]">
            {risks}
          </p>
        </section>
      ) : null}

      {faqs && faqs.length > 0 ? (
        <section>
          <h3 className="mb-3 text-lg font-black text-[#1c1c1c]">
            سوالات متداول
          </h3>
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <details
                key={index}
                className="rounded-2xl border border-[#f0ead9] bg-white p-4"
              >
                <summary className="cursor-pointer text-sm font-black text-[#1c1c1c]">
                  {faq.question}
                </summary>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-[#555]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}

function MilestonesTab({
  project,
  setProject,
  projectPath,
  router,
}: {
  project: ProjectDetail;
  setProject: Dispatch<SetStateAction<ProjectDetail>>;
  projectPath: string;
  router: ReturnType<typeof useRouter>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [state, setState] = useState<ActionState>({
    type: "idle",
    message: "",
  });

  const approve = async (milestoneId: string) => {
    setBusyId(milestoneId);
    setState({ type: "idle", message: "" });

    const response = await fetch(
      `${apiBaseUrl}/projects/${project._id}/milestones/${milestoneId}/approve`,
      {
        method: "POST",
        credentials: "include",
        headers: withAuthHeaders({ "Content-Type": "application/json" }),
      },
    );

    const data = await response
      .json()
      .catch(() => ({ message: "تایید ثبت نشد." }));

    if (!response.ok) {
      if (data.termsRequired) {
        router.push(`/terms/accept?next=${encodeURIComponent(projectPath)}`);
        setBusyId(null);
        return;
      }
      setState({
        type: "error",
        message: data.message ?? "تایید ثبت نشد.",
      });
      setBusyId(null);
      return;
    }

    setProject((prev) => ({
      ...prev,
      releasedAmountToman:
        data.milestone?.status === "approved"
          ? (prev.releasedAmountToman ?? 0) + (data.milestone.amountToman ?? 0)
          : prev.releasedAmountToman,
      milestones: (prev.milestones ?? []).map((milestone) =>
        milestone._id === milestoneId ? data.milestone : milestone,
      ),
    }));
    setState({
      type: "success",
      message: data.message ?? "تایید شما ثبت شد.",
    });
    setBusyId(null);
  };

  if (!project.milestones || project.milestones.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-[#d8d0c4] bg-white p-5 text-sm text-[#666]">
        برای این پروژه هنوز مرحله بودجه ثبت نشده است.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#e7e2d6] bg-white p-4 text-sm leading-7 text-[#555]">
        پول هر مرحله بعد از آپدیت سازنده و تایید حداقل ۵۱٪ حامی‌ها برای مرحله
        بعدی آزاد می‌شود.
      </div>

      {state.type !== "idle" ? (
        <p
          className={
            state.type === "success"
              ? "rounded-xl bg-[#e8f8f4] p-4 text-sm text-[#067362]"
              : "rounded-xl bg-[#ffecec] p-4 text-sm text-[#b42318]"
          }
        >
          {state.message}
        </p>
      ) : null}

      {project.milestones.map((milestone, index) => (
        <article
          key={milestone._id}
          className="rounded-2xl border border-[#e7e2d6] bg-white p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#888]">مرحله {index + 1}</p>
              <h3 className="mt-1 text-lg font-black">{milestone.title}</h3>
            </div>
            <span className="rounded-full bg-[#f3f0e8] px-3 py-1 text-xs font-black text-[#5c5244]">
              {milestone.status === "approved"
                ? "تایید شده"
                : milestone.status === "submitted"
                  ? "در انتظار تایید"
                  : milestone.status === "in_progress"
                    ? "فعال"
                    : "در صف"}
            </span>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#555]">
            {milestone.description}
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-bold text-[#333]">
            <span>{toman(milestone.amountToman)}</span>
            <span>{faNumber(milestone.dueDays)} روز</span>
            <span>{faNumber(milestone.approvalCount ?? 0)} تایید</span>
          </div>
          {milestone.status === "submitted" ? (
            <button
              type="button"
              disabled={busyId === milestone._id}
              onClick={() => void approve(milestone._id)}
              className="mt-4 rounded-full bg-[#067362] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {busyId === milestone._id ? "..." : "تایید انجام این مرحله"}
            </button>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function RewardsTab({
  rewards,
  onPledge,
}: {
  rewards: Reward[];
  onPledge: () => void;
}) {
  if (rewards.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#dcd6c8] bg-white p-8 text-center">
        <p className="text-base font-black">پاداشی نداره</p>
        <p className="mt-2 text-sm text-[#666]">
          ولی هنوز می‌تونی بدون پاداش حمایت کنی.
        </p>
        <button
          type="button"
          onClick={onPledge}
          className="mt-5 rounded-full bg-[#067362] px-5 py-2.5 text-sm font-bold text-white"
        >
          حمایت می‌کنم
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {rewards.map((reward) => {
        const remaining =
          typeof reward.limit === "number"
            ? Math.max(reward.limit - reward.claimedCount, 0)
            : null;
        const soldOut = remaining === 0;
        return (
          <div
            key={reward._id}
            className={`flex flex-col rounded-2xl border bg-white p-5 transition ${
              soldOut
                ? "border-[#e7e2d6] opacity-60"
                : "border-[#e7e2d6] hover:border-[#067362] hover:shadow-[0_18px_45px_rgba(0,0,0,0.05)]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-black">{reward.title}</h3>
              <span className="shrink-0 rounded-full bg-[#e8f8f4] px-3 py-1 text-xs font-black text-[#067362]">
                {toman(reward.minAmountToman)}
              </span>
            </div>
            <p className="mt-2 flex-1 text-sm leading-7 text-[#555]">
              {reward.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#666]">
              <span className="rounded-full bg-[#faf7f1] px-3 py-1">
                ⏱ {reward.deliveryEstimate}
              </span>
              <span className="rounded-full bg-[#faf7f1] px-3 py-1">
                {faNumber(reward.claimedCount)} حامی
              </span>
              {remaining !== null ? (
                <span
                  className={`rounded-full px-3 py-1 ${
                    soldOut
                      ? "bg-[#ffecec] text-[#b42318]"
                      : "bg-[#fff8e1] text-[#7a5b00]"
                  }`}
                >
                  {soldOut ? "تمام شد" : `${faNumber(remaining)} باقی‌مونده`}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onPledge}
              disabled={soldOut}
              className={`mt-4 w-full rounded-full py-2.5 text-sm font-bold transition ${
                soldOut
                  ? "cursor-not-allowed bg-[#f1efea] text-[#888]"
                  : "bg-[#111] text-white hover:bg-[#067362]"
              }`}
            >
              {soldOut ? "تمام شد" : "این رو می‌خوام"}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function UpdatesTab({ updates }: { updates: ProjectDetail["updates"] }) {
  if (updates.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#dcd6c8] bg-white p-8 text-center">
        <p className="text-base font-black">هنوز آپدیتی نیست</p>
        <p className="mt-2 text-sm text-[#666]">
          سازنده وقتی خبر تازه‌ای داشته باشه اینجا می‌ذاره.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-4">
      {updates.map((update, index) => (
        <article
          key={update._id}
          className="rounded-2xl border border-[#e7e2d6] bg-white p-5 md:p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#fff3df] text-sm font-black text-[#9a5b00]">
                {faNumber(updates.length - index)}
              </span>
              <div>
                <h3 className="text-base font-black">{update.title}</h3>
                <p className="text-xs text-[#888]">
                  {timeAgo(update.createdAt)}
                </p>
              </div>
            </div>
          </div>
          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#444]">
            {update.body}
          </p>
        </article>
      ))}
    </div>
  );
}

function CommentsTab({
  project,
  setProject,
  projectPath,
  router,
}: {
  project: ProjectDetail;
  setProject: React.Dispatch<React.SetStateAction<ProjectDetail>>;
  projectPath: string;
  router: ReturnType<typeof useRouter>;
}) {
  const [comment, setComment] = useState("");
  const [state, setState] = useState<ActionState>({
    type: "idle",
    message: "",
  });
  const [busy, setBusy] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  useEffect(() => {
    void getMeClient(withAuthHeaders()).then((me) =>
      setCurrentUserId(me?.id ?? null),
    );
  }, []);

  const ownerId = project.owner?.id ?? project.ownerId;

  const topLevel = project.comments.filter((item) => !item.parentId);
  const repliesByParent = new Map<string, ProjectComment[]>();
  for (const item of project.comments) {
    if (item.parentId) {
      const list = repliesByParent.get(item.parentId) ?? [];
      list.push(item);
      repliesByParent.set(item.parentId, list);
    }
  }

  const postComment = async (body: string, parentId?: string) => {
    const response = await fetch(
      `${apiBaseUrl}/projects/${project._id}/comments`,
      {
        method: "POST",
        credentials: "include",
        headers: withAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ body, ...(parentId ? { parentId } : {}) }),
      },
    );
    const data = await response
      .json()
      .catch(() => ({ message: "نظرت ثبت نشد." }));
    if (!response.ok) {
      if (data.termsRequired) {
        router.push(`/terms/accept?next=${encodeURIComponent(projectPath)}`);
        return null;
      }
      setState({ type: "error", message: data.message ?? "نظرت ثبت نشد." });
      return null;
    }
    return data as ProjectComment;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    setState({ type: "idle", message: "" });
    const created = await postComment(comment.trim());
    if (created) {
      setProject((prev) => ({
        ...prev,
        comments: [...prev.comments, created],
      }));
      setComment("");
      setState({ type: "success", message: "نظرت اضافه شد ✓" });
    }
    setBusy(false);
  };

  const submitReply = async (parentId: string) => {
    if (!replyText.trim()) return;
    setBusy(true);
    const created = await postComment(replyText.trim(), parentId);
    if (created) {
      setProject((prev) => ({
        ...prev,
        comments: [...prev.comments, created],
      }));
      setReplyText("");
      setReplyTo(null);
    }
    setBusy(false);
  };

  const saveEdit = async (commentId: string) => {
    if (!editText.trim()) return;
    setBusy(true);
    const result = await apiSend<{ body: string; editedAt: string }>(
      `/projects/comments/${commentId}`,
      {
        method: "PATCH",
        body: { body: editText.trim() },
        headers: withAuthHeaders(),
      },
    );
    if (result.ok) {
      setProject((prev) => ({
        ...prev,
        comments: prev.comments.map((item) =>
          item._id === commentId
            ? {
                ...item,
                body: result.data.body,
                editedAt: result.data.editedAt,
              }
            : item,
        ),
      }));
      setEditingId(null);
      setEditText("");
    } else {
      setState({ type: "error", message: result.message });
    }
    setBusy(false);
  };

  const removeComment = async (commentId: string) => {
    if (!window.confirm("این نظر حذف شود؟")) return;
    const result = await apiSend(`/projects/comments/${commentId}`, {
      method: "DELETE",
      headers: withAuthHeaders(),
    });
    if (result.ok) {
      setProject((prev) => ({
        ...prev,
        comments: prev.comments.map((item) =>
          item._id === commentId ? { ...item, deleted: true, body: "" } : item,
        ),
      }));
    }
  };

  const renderComment = (item: ProjectComment, isReply = false) => {
    const canModify =
      !item.deleted &&
      (item.user.id === currentUserId || ownerId === currentUserId);
    const canEdit = !item.deleted && item.user.id === currentUserId;
    return (
      <article
        key={item._id}
        className={`rounded-2xl border border-[#e7e2d6] bg-white p-4 md:p-5 ${
          isReply ? "ms-6 mt-3 border-[#f0ead9] bg-[#fdfbf4]" : ""
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#067362] text-xs font-black text-white">
            {initials(item.user.fullName)}
          </span>
          <div className="flex-1">
            <p className="text-sm font-black">{item.user.fullName}</p>
            <p className="text-xs text-[#888]">
              {timeAgo(item.createdAt)}
              {item.editedAt ? " · ویرایش‌شده" : ""}
            </p>
          </div>
        </div>

        {editingId === item._id ? (
          <div className="mt-3 space-y-2">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={3}
              className="w-full rounded-2xl border border-[#e7e2d6] bg-white px-4 py-3 text-sm outline-none focus:border-[#067362]"
            />
            <div className="flex gap-2">
              <button
                onClick={() => saveEdit(item._id)}
                disabled={busy}
                className="rounded-full bg-[#111] px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50"
              >
                ذخیره
              </button>
              <button
                onClick={() => setEditingId(null)}
                className="rounded-full border border-[#dcd6c8] px-4 py-1.5 text-xs font-bold"
              >
                لغو
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm leading-7 text-[#444]">
            {item.deleted ? (
              <span className="italic text-[#999]">این نظر حذف شده است.</span>
            ) : (
              item.body
            )}
          </p>
        )}

        {!item.deleted ? (
          <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold text-[#888]">
            {!isReply ? (
              <button
                onClick={() => {
                  setReplyTo(replyTo === item._id ? null : item._id);
                  setReplyText("");
                }}
                className="hover:text-[#067362]"
              >
                پاسخ
              </button>
            ) : null}
            {canEdit ? (
              <button
                onClick={() => {
                  setEditingId(item._id);
                  setEditText(item.body);
                }}
                className="hover:text-[#067362]"
              >
                ویرایش
              </button>
            ) : null}
            {canModify ? (
              <button
                onClick={() => removeComment(item._id)}
                className="hover:text-[#b42318]"
              >
                حذف
              </button>
            ) : null}
          </div>
        ) : null}

        {replyTo === item._id ? (
          <div className="mt-3 space-y-2">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              rows={2}
              placeholder="پاسختو بنویس…"
              className="w-full rounded-2xl border border-[#e7e2d6] bg-white px-4 py-2 text-sm outline-none focus:border-[#067362]"
            />
            <button
              onClick={() => submitReply(item._id)}
              disabled={busy || !replyText.trim()}
              className="rounded-full bg-[#111] px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50"
            >
              ارسال پاسخ
            </button>
          </div>
        ) : null}

        {(repliesByParent.get(item._id) ?? []).map((reply) =>
          renderComment(reply, true),
        )}
      </article>
    );
  };

  return (
    <div className="max-w-3xl space-y-6">
      <form onSubmit={submit} className="space-y-3">
        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          rows={3}
          placeholder="یه چیزی بنویس..."
          className="w-full rounded-2xl border border-[#e7e2d6] bg-white px-4 py-3 text-sm leading-7 outline-none transition focus:border-[#067362]"
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-[#888]">
            {state.type === "error" ? (
              <span className="text-[#b42318]">{state.message}</span>
            ) : state.type === "success" ? (
              <span className="text-[#067362]">{state.message}</span>
            ) : (
              "نظرت روی صفحه پروژه می‌شینه."
            )}
          </p>
          <button
            type="submit"
            disabled={busy || !comment.trim()}
            className="rounded-full bg-[#111] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#067362] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "..." : "ارسال"}
          </button>
        </div>
      </form>

      {topLevel.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#dcd6c8] bg-white p-8 text-center text-sm text-[#666]">
          هنوز کسی نظر نداده. اولین نفر باش.
        </div>
      ) : (
        <div className="space-y-3">
          {topLevel.map((item) => renderComment(item))}
        </div>
      )}
    </div>
  );
}

function PledgeModal({
  project,
  setProject,
  onClose,
  router,
  projectPath,
}: {
  project: ProjectDetail;
  setProject: React.Dispatch<React.SetStateAction<ProjectDetail>>;
  onClose: () => void;
  router: ReturnType<typeof useRouter>;
  projectPath: string;
}) {
  const [selectedRewardId, setSelectedRewardId] = useState<string | null>(
    project.rewards[0]?._id ?? null,
  );
  const [withoutReward, setWithoutReward] = useState(
    project.rewards.length === 0,
  );
  const [customAmount, setCustomAmount] = useState("100000");
  const [agreed, setAgreed] = useState(false);
  const [state, setState] = useState<ActionState>({
    type: "idle",
    message: "",
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const selectedReward = withoutReward
    ? undefined
    : project.rewards.find((reward) => reward._id === selectedRewardId);

  const amount = withoutReward
    ? Number(customAmount) || 0
    : (selectedReward?.minAmountToman ?? 0);

  const canPledge =
    agreed &&
    !busy &&
    (withoutReward ? amount >= 10_000 : Boolean(selectedReward));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!agreed) {
      setState({ type: "error", message: "اول تیک قبول قوانین رو بزن." });
      return;
    }
    if (withoutReward && amount < 10_000) {
      setState({ type: "error", message: "حداقل ۱۰٬۰۰۰ تومن باید بذاری." });
      return;
    }
    setBusy(true);
    setState({ type: "idle", message: "" });

    const response = await fetch(
      `${apiBaseUrl}/projects/${project._id}/pledges`,
      {
        method: "POST",
        credentials: "include",
        headers: withAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          amountToman: amount,
          ...(withoutReward ? {} : { rewardId: selectedReward?._id }),
          termsAcceptedAgain: agreed,
          termsVersion: TERMS_VERSION,
        }),
      },
    );

    const data = await response
      .json()
      .catch(() => ({ message: "یه مشکلی پیش اومد." }));

    if (!response.ok) {
      if (data.termsRequired) {
        router.push(`/terms/accept?next=${encodeURIComponent(projectPath)}`);
        setBusy(false);
        return;
      }
      setState({
        type: "error",
        message: data.message ?? "حمایتت ثبت نشد. دوباره امتحان کن.",
      });
      setBusy(false);
      return;
    }

    // The pledge is created as "pending"; the backer is redirected to the
    // payment gateway to authorize. Funding is confirmed on the callback page.
    if (data.redirectUrl) {
      setState({
        type: "success",
        message: "در حال انتقال به درگاه پرداخت…",
      });
      window.location.href = data.redirectUrl as string;
      return;
    }

    setState({
      type: "error",
      message: "اتصال به درگاه پرداخت برقرار نشد. دوباره تلاش کن.",
    });
    setBusy(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white md:rounded-2xl">
        <div className="flex items-center justify-between border-b border-[#f0ead9] px-5 py-4">
          <div>
            <p className="text-xs text-[#888]">حمایت از پروژه</p>
            <p className="line-clamp-1 text-base font-black">{project.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="grid h-9 w-9 place-items-center rounded-full text-[#666] hover:bg-[#f4f4f4]"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={submit}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
          <button
            type="button"
            onClick={() => setWithoutReward(true)}
            className={`block w-full rounded-2xl border p-4 text-right transition ${
              withoutReward
                ? "border-[#067362] bg-[#f4fbf7]"
                : "border-[#e7e2d6] bg-white hover:border-[#067362]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-black">فقط حمایت می‌کنم</p>
                <p className="mt-1 text-xs leading-6 text-[#666]">
                  بدون پاداش — هر چقدر دوست داری
                </p>
              </div>
              {withoutReward ? <CheckMark /> : null}
            </div>
            {withoutReward ? (
              <div className="mt-4">
                <label className="text-xs font-bold text-[#666]">
                  مبلغ (تومان)
                </label>
                <NormalizedNumberInput
                  value={customAmount}
                  onValueChange={setCustomAmount}
                  className="mt-1 w-full rounded-xl border border-[#e7e2d6] bg-white px-3 py-2.5 text-base font-bold outline-none focus:border-[#067362]"
                />
                <p className="mt-1 text-xs text-[#888]">حداقل ۱۰٬۰۰۰ تومن</p>
              </div>
            ) : null}
          </button>

          {project.rewards.map((reward) => {
            const isSelected =
              !withoutReward && reward._id === selectedRewardId;
            const remaining =
              typeof reward.limit === "number"
                ? Math.max(reward.limit - reward.claimedCount, 0)
                : null;
            const soldOut = remaining === 0;
            return (
              <button
                key={reward._id}
                type="button"
                disabled={soldOut}
                onClick={() => {
                  setWithoutReward(false);
                  setSelectedRewardId(reward._id);
                }}
                className={`block w-full rounded-2xl border p-4 text-right transition ${
                  soldOut
                    ? "cursor-not-allowed border-[#e7e2d6] opacity-50"
                    : isSelected
                      ? "border-[#067362] bg-[#f4fbf7]"
                      : "border-[#e7e2d6] bg-white hover:border-[#067362]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-black">{reward.title}</p>
                      <span className="rounded-full bg-[#e8f8f4] px-2 py-0.5 text-xs font-black text-[#067362]">
                        {toman(reward.minAmountToman)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-7 text-[#555]">
                      {reward.description}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#666]">
                      <span className="rounded-full bg-[#faf7f1] px-2.5 py-0.5">
                        تحویل {reward.deliveryEstimate}
                      </span>
                      {remaining !== null ? (
                        <span
                          className={`rounded-full px-2.5 py-0.5 ${
                            soldOut
                              ? "bg-[#ffecec] text-[#b42318]"
                              : "bg-[#fff8e1] text-[#7a5b00]"
                          }`}
                        >
                          {soldOut
                            ? "تمام شد"
                            : `${faNumber(remaining)} باقی‌مونده`}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  {isSelected ? <CheckMark /> : null}
                </div>
              </button>
            );
          })}
        </form>

        <div className="space-y-3 border-t border-[#f0ead9] bg-[#faf7f1] p-5">
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-1 h-4 w-4 accent-[#067362]"
            />
            <span className="text-[#444]">
              من{" "}
              <Link
                href="/terms"
                target="_blank"
                className="font-black text-[#067362] underline"
              >
                قوانین پلتفرم
              </Link>{" "}
              رو خوندم و قبول دارم
            </span>
          </label>
          {state.type === "error" ? (
            <p className="rounded-xl bg-[#ffecec] px-3 py-2 text-sm text-[#b42318]">
              {state.message}
            </p>
          ) : null}
          {state.type === "success" ? (
            <p className="rounded-xl bg-[#e8f8f4] px-3 py-2 text-sm text-[#067362]">
              {state.message}
            </p>
          ) : null}
          <button
            type="button"
            onClick={submit}
            disabled={!canPledge}
            className="w-full rounded-full bg-[#067362] py-3 text-base font-bold text-white shadow-[0_10px_25px_rgba(6,115,98,0.25)] transition hover:bg-[#045f52] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy
              ? "در حال ثبت..."
              : `حمایت ${amount > 0 ? compactToman(amount) : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
}

function CheckMark() {
  return (
    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#067362] text-xs font-black text-white">
      ✓
    </span>
  );
}

function PlayIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <polygon points="6 4 20 12 6 20 6 4" />
    </svg>
  );
}
