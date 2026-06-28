"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import ProjectCard from "./project-card";
import type { Project } from "../lib/types";
import { Button, Input, Label, ListBox, Select } from "@heroui/react";
import {
  CATEGORY_NAMES,
  findCategoryByName,
  findCategoryBySlug,
} from "../lib/categories";
import { progressPercent } from "../lib/api";
import { compactToman, faNumber } from "../lib/format";
import { useSavedProjects } from "../lib/saves";

type Props = {
  initialProjects: Project[];
  initialCategory?: string;
};

type StatusFilter = "all" | Project["status"];
type StageFilter = "all" | "fresh" | "gaining" | "almost-there" | "completed";
type SortOption =
  | "featured"
  | "newest"
  | "ending-soon"
  | "most-funded"
  | "goal-high"
  | "goal-low";

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "همه وضعیت‌ها" },
  { value: "live", label: "فعال" },
  { value: "successful", label: "موفق" },
  { value: "failed", label: "ناموفق" },
  { value: "review", label: "در بررسی" },
  { value: "draft", label: "پیش‌نویس" },
];

const STAGE_OPTIONS: Array<{ value: StageFilter; label: string }> = [
  { value: "all", label: "همه مراحل" },
  { value: "fresh", label: "شروع کمپین" },
  { value: "gaining", label: "در حال رشد" },
  { value: "almost-there", label: "نزدیک هدف" },
  { value: "completed", label: "تکمیل‌شده" },
];

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "featured", label: "پیشنهادی" },
  { value: "newest", label: "جدیدترین" },
  { value: "ending-soon", label: "نزدیک پایان" },
  { value: "most-funded", label: "بیشترین تامین مالی" },
  { value: "goal-high", label: "بیشترین هدف مالی" },
  { value: "goal-low", label: "کمترین هدف مالی" },
];

const getStage = (project: Project): Exclude<StageFilter, "all"> => {
  const progress = progressPercent(
    project.fundedAmountToman,
    project.goalAmountToman,
  );

  if (progress >= 100 || project.status === "successful") {
    return "completed";
  }
  if (progress >= 75) {
    return "almost-there";
  }
  if (progress >= 30) {
    return "gaining";
  }
  return "fresh";
};

export default function DiscoverClient({
  initialProjects,
  initialCategory,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialCategoryName = useMemo(() => {
    if (!initialCategory) {
      return "همه";
    }
    const bySlug = findCategoryBySlug(initialCategory)?.name;
    if (bySlug) {
      return bySlug;
    }
    const byName = findCategoryByName(initialCategory)?.name;
    return byName ?? "همه";
  }, [initialCategory]);

  const categories = useMemo(() => {
    const unique = new Set([
      ...CATEGORY_NAMES,
      ...initialProjects.map((project) => project.category),
    ]);
    return ["همه", ...Array.from(unique)];
  }, [initialProjects]);

  const category = useMemo(() => {
    const fromUrl = searchParams.get("category");
    const resolvedFromUrl = fromUrl
      ? (findCategoryBySlug(fromUrl)?.name ??
        findCategoryByName(fromUrl)?.name ??
        fromUrl)
      : initialCategoryName;
    return categories.includes(resolvedFromUrl) ? resolvedFromUrl : "همه";
  }, [categories, initialCategoryName, searchParams]);

  const status = (searchParams.get("status") as StatusFilter | null) ?? "all";
  const stage = (searchParams.get("stage") as StageFilter | null) ?? "all";
  const sort = (searchParams.get("sort") as SortOption | null) ?? "featured";
  const onlySaved = searchParams.get("saved") === "1";
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [visibleCount, setVisibleCount] = useState(12);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const deferredQuery = useDeferredValue(query);
  const { saved, isSaved } = useSavedProjects();

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  useEffect(() => {
    setVisibleCount(12);
  }, [deferredQuery, status, stage, sort, category, onlySaved]);

  const updateFilters = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === "all" || value === "featured") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    const href = params.toString()
      ? `${pathname}?${params.toString()}`
      : pathname;
    router.replace(href, { scroll: false });
  };

  const applyCategory = (nextCategory: string) => {
    updateFilters({
      category: nextCategory === "همه" ? null : nextCategory,
    });
  };

  const filtered = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLowerCase();

    return initialProjects
      .filter((project) => {
        const projectProgress = progressPercent(
          project.fundedAmountToman,
          project.goalAmountToman,
        );
        const text =
          `${project.title} ${project.summary} ${project.category}`.toLowerCase();
        const matchesCategory =
          category === "همه" || project.category === category;
        const matchesQuery =
          normalizedQuery === "" || text.includes(normalizedQuery);
        const matchesStatus = status === "all" || project.status === status;
        const matchesStage =
          stage === "all" ||
          (stage === "completed" &&
            (projectProgress >= 100 || project.status === "successful")) ||
          (stage === "almost-there" &&
            projectProgress >= 75 &&
            projectProgress < 100) ||
          (stage === "gaining" &&
            projectProgress >= 30 &&
            projectProgress < 75) ||
          (stage === "fresh" && projectProgress < 30);
        const matchesSaved = !onlySaved || isSaved(project._id);

        return (
          matchesCategory &&
          matchesQuery &&
          matchesStatus &&
          matchesStage &&
          matchesSaved
        );
      })
      .sort((left, right) => {
        switch (sort) {
          case "newest":
            return (
              new Date(right.createdAt).getTime() -
              new Date(left.createdAt).getTime()
            );
          case "ending-soon":
            return left.daysLeft - right.daysLeft;
          case "most-funded":
            return right.fundedAmountToman - left.fundedAmountToman;
          case "goal-high":
            return right.goalAmountToman - left.goalAmountToman;
          case "goal-low":
            return left.goalAmountToman - right.goalAmountToman;
          case "featured":
          default: {
            const score = (project: Project) =>
              progressPercent(
                project.fundedAmountToman,
                project.goalAmountToman,
              ) +
              (project.status === "live" ? 20 : 0) -
              Math.min(project.daysLeft, 30);
            return score(right) - score(left);
          }
        }
      });
  }, [
    category,
    deferredQuery,
    initialProjects,
    sort,
    stage,
    status,
    onlySaved,
    isSaved,
  ]);

  const visible = filtered.slice(0, visibleCount);
  const canLoadMore = visible.length < filtered.length;

  const stats = useMemo(() => {
    const liveCount = filtered.filter(
      (project) => project.status === "live",
    ).length;
    const completedCount = filtered.filter(
      (project) =>
        project.status === "successful" ||
        progressPercent(project.fundedAmountToman, project.goalAmountToman) >=
          100,
    ).length;
    const totalRaised = filtered.reduce(
      (sum, project) => sum + project.fundedAmountToman,
      0,
    );

    return { liveCount, completedCount, totalRaised };
  }, [filtered]);

  const hasActiveFilters =
    query.trim() !== "" ||
    category !== "همه" ||
    status !== "all" ||
    stage !== "all" ||
    sort !== "featured" ||
    onlySaved;

  const clearAll = () => {
    setQuery("");
    router.replace(pathname, { scroll: false });
  };

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-4 md:space-y-10 md:px-8 md:py-12">
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black md:text-5xl">همه پروژه‌ها</h1>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearAll}
              className="text-sm font-bold text-[#067362] transition hover:underline"
            >
              پاک کردن فیلترها
            </button>
          ) : null}
        </div>

        <div className="rounded-2xl border border-[#e7e2d6] bg-white p-4 md:p-5">
          <div className="space-y-3">
            <Input
              variant="secondary"
              placeholder="بگرد: اسم پروژه، خلاصه، دسته‌بندی..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className={"lg:w-1/3 w-full"}
              onBlur={() =>
                updateFilters({
                  q: query.trim() === "" ? null : query.trim(),
                })
              }
            />

            <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1 text-sm font-bold text-[#454545]">
                <Select
                  aria-label="دسته‌بندی"
                  value={category}
                  onChange={(value) => applyCategory(String(value))}
                  variant="secondary"
                  className="w-full"
                >
                  <Label>دسته‌بندی</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {categories.map((item) => (
                        <ListBox.Item key={item} id={item} textValue={item}>
                          {item}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </label>

              <label className="space-y-1 text-sm font-bold text-[#454545]">
                <Select
                  aria-label="وضعیت کمپین"
                  value={status}
                  onChange={(value) => updateFilters({ status: String(value) })}
                  variant="secondary"
                  className="w-full"
                >
                  <Label>وضعیت کمپین</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {STATUS_OPTIONS.map((item) => (
                        <ListBox.Item
                          key={item.value}
                          id={item.value}
                          textValue={item.label}
                        >
                          {item.label}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </label>

              <label className="space-y-1 text-sm font-bold text-[#454545]">
                <Select
                  aria-label="مرحله تامین مالی"
                  value={stage}
                  onChange={(value) => updateFilters({ stage: String(value) })}
                  variant="secondary"
                  className="w-full"
                >
                  <Label>مرحله تامین مالی</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {STAGE_OPTIONS.map((item) => (
                        <ListBox.Item
                          key={item.value}
                          id={item.value}
                          textValue={item.label}
                        >
                          {item.label}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </label>

              <label className="space-y-1 text-sm font-bold text-[#454545]">
                <Select
                  aria-label="مرتب‌سازی"
                  value={sort}
                  onChange={(value) => updateFilters({ sort: String(value) })}
                  variant="secondary"
                  className="w-full"
                >
                  <Label>مرتب‌سازی</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {SORT_OPTIONS.map((item) => (
                        <ListBox.Item
                          key={item.value}
                          id={item.value}
                          textValue={item.label}
                        >
                          {item.label}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </label>
            </div>
          </div>
        </div>

        <div className="flex items-center overflow-x-auto scrollbar-hide gap-2">
          {categories.slice(1).map((item) => (
            <Button
              key={item}
              onPress={() => applyCategory(item)}
              className={`rounded-full border text-nowrap px-3 py-1.5 text-xs font-bold transition ${
                category === item
                  ? "border-[#111] bg-[#111] text-white"
                  : "border-[#dcd6c8] bg-white text-[#2f2f2f] hover:border-[#111]"
              }`}
            >
              {item}
            </Button>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => updateFilters({ saved: onlySaved ? null : "1" })}
          className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
            onlySaved
              ? "border-[#e2c25f] bg-[#fff8e1] text-[#7a5b00]"
              : "border-[#dcd6c8] bg-white text-[#2f2f2f] hover:border-[#111]"
          }`}
        >
          {onlySaved
            ? `فقط ذخیره‌شده‌ها (${faNumber(saved.length)}) — نمایش همه`
            : `فقط ذخیره‌شده‌های من (${faNumber(saved.length)})`}
        </button>
        {hasActiveFilters ? (
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            {category !== "همه" ? <Chip>{category}</Chip> : null}
            {status !== "all" ? (
              <Chip>
                {STATUS_OPTIONS.find((item) => item.value === status)?.label}
              </Chip>
            ) : null}
            {stage !== "all" ? (
              <Chip>
                {STAGE_OPTIONS.find((item) => item.value === stage)?.label}
              </Chip>
            ) : null}
            {query.trim() !== "" ? <Chip>"{query.trim()}"</Chip> : null}
          </div>
        ) : null}
      </section>

      {filtered.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#dcd6c8] bg-white p-8 text-center md:p-12">
          <p className="text-base font-black">چیزی پیدا نشد</p>
          <p className="mt-2 text-sm text-[#666]">
            یکم فیلترها رو تغییر بده یا با کلمه دیگه‌ای امتحان کن.
          </p>
          <Button
            className="mt-5 rounded-full bg-[#111] px-5 py-2.5 font-bold text-white"
            onPress={clearAll}
          >
            ریست فیلترها
          </Button>
        </section>
      ) : (
        <>
          <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((project) => (
              <ProjectCard
                key={project._id}
                project={project}
                stage={getStage(project)}
              />
            ))}
          </section>
          {canLoadMore ? (
            <div className="flex justify-center pt-4">
              <Button
                className="rounded-full bg-[#111] px-6 py-3 text-sm font-bold text-white"
                onPress={() => setVisibleCount((prev) => prev + 12)}
              >
                {faNumber(filtered.length - visible.length)} تای دیگه رو نشون
                بده
              </Button>
            </div>
          ) : null}
        </>
      )}
    </main>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-[#f3f0e8] px-3 py-1.5 text-[#3a3a3a]">
      {children}
    </span>
  );
}
