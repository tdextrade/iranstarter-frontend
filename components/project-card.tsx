"use client";

import Image from "next/image";
import Link from "next/link";
import { Project } from "../lib/types";
import { progressPercent, toBackendMediaUrl } from "../lib/api";
import { compactToman, faNumber } from "../lib/format";
import SaveButton from "./save-button";

const STATUS_META: Record<
  Project["status"],
  { label: string; className: string }
> = {
  live: {
    label: "فعال",
    className: "bg-[#e8f8f4] text-[#067362]",
  },
  successful: {
    label: "موفق",
    className: "bg-[#eef6ff] text-[#2458a6]",
  },
  failed: {
    label: "ناموفق",
    className: "bg-[#fdecec] text-[#b23b3b]",
  },
  rejected: {
    label: "رد شده",
    className: "bg-[#fdecec] text-[#b23b3b]",
  },
  review: {
    label: "در بررسی",
    className: "bg-[#fff3df] text-[#9a5b00]",
  },
  draft: {
    label: "پیش‌نویس",
    className: "bg-[#f1f1f1] text-[#555]",
  },
};

const STAGE_META: Record<
  "fresh" | "gaining" | "almost-there" | "completed",
  string
> = {
  fresh: "تازه شروع",
  gaining: "در حال رشد",
  "almost-there": "نزدیک هدف",
  completed: "موفق",
};

export default function ProjectCard({
  project,
  stage,
  highlight,
}: {
  project: Project;
  stage?: "fresh" | "gaining" | "almost-there" | "completed";
  highlight?: string;
}) {
  const progress = progressPercent(
    project.fundedAmountToman,
    project.goalAmountToman,
  );
  const cover = toBackendMediaUrl(project.coverImageUrl);
  const statusMeta = STATUS_META[project.status];
  const urgent = project.status === "live" && project.daysLeft <= 5;
  const trending = progress >= 60 && project.status === "live";

  return (
    <Link
      href={`/project/${encodeURIComponent(project.slug ?? project._id)}`}
      className="group relative block overflow-hidden rounded-[30px] border border-[#e3ddd2] bg-white shadow-[0_18px_50px_rgba(0,0,0,0.06)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_70px_rgba(0,0,0,0.1)] focus-visible:ring-2 focus-visible:ring-[#067362] focus-visible:outline-none"
    >
      <div className="relative h-56 w-full overflow-hidden bg-[#f5f7f6]">
        {cover ? (
          <Image
            src={cover}
            alt={project.title}
            fill
            sizes="(min-width: 1280px) 360px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#6e6e6e]">
            بدون کاور
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-black shadow-sm ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>
            {highlight ? (
              <span className="rounded-full bg-[#111]/80 px-3 py-1 text-xs font-black text-white backdrop-blur">
                {highlight}
              </span>
            ) : trending ? (
              <span className="rounded-full bg-[#067362] px-3 py-1 text-xs font-black text-white">
                در حال رشد
              </span>
            ) : null}
            {stage ? (
              <span className="rounded-full bg-black/55 px-3 py-1 text-xs font-black text-white backdrop-blur">
                {STAGE_META[stage]}
              </span>
            ) : null}
          </div>
          <SaveButton projectId={project._id} />
        </div>

        {urgent ? (
          <div className="absolute bottom-3 right-4 left-4 flex items-center justify-between gap-2 rounded-full bg-[#b42318]/95 px-3 py-1.5 text-xs font-bold text-white shadow-md">
            <span>فقط {faNumber(project.daysLeft)} روز مونده!</span>
          </div>
        ) : null}
      </div>

      <div className="space-y-4 p-5">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-full bg-[#e8f8f4] px-3 py-1 text-xs font-black text-[#067362]">
              {project.category}
            </span>
            <span className="rounded-full bg-[#f4efe4] px-3 py-1 text-xs font-bold text-[#5c564a]">
              {faNumber(progress)}٪ تامین‌شده
            </span>
          </div>

          <h3 className="line-clamp-2 text-xl font-black leading-8 text-[#111]">
            {project.title}
          </h3>
          <p className="line-clamp-2 text-sm leading-7 text-[#3e3e3e]">
            {project.summary}
          </p>
        </div>

        <div className="space-y-2">
          <div className="h-2.5 overflow-hidden rounded-full bg-[#e7e0d3]">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#0a7a69_0%,#31b49e_100%)] transition-[width] duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-bold text-[#61594d]">
            <span>{compactToman(project.fundedAmountToman)}</span>
            <span>هدف: {compactToman(project.goalAmountToman)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#faf7f1] p-3 text-sm">
          <div>
            <p className="text-xs text-[#726b60]">روز مونده</p>
            <p className="mt-1 font-black">{faNumber(project.daysLeft)}</p>
          </div>
          <div>
            <p className="text-xs text-[#726b60]">دسته</p>
            <p className="mt-1 truncate font-black">{project.category}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
