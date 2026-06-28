"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATEGORY_ITEMS } from "../lib/categories";
import { getProjects } from "../lib/api";
import type { Project } from "../lib/types";

export default function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const isMod = event.metaKey || event.ctrlKey;
      if (isMod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    inputRef.current?.focus();
    if (projects.length === 0) {
      void getProjects().then((items) => setProjects(items ?? []));
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open, projects.length]);

  const normalized = query.trim().toLowerCase();

  const matchedProjects = useMemo(() => {
    if (!normalized) return projects.slice(0, 5);
    return projects
      .filter((project) =>
        `${project.title} ${project.summary} ${project.category}`
          .toLowerCase()
          .includes(normalized),
      )
      .slice(0, 6);
  }, [normalized, projects]);

  const matchedCategories = useMemo(() => {
    if (!normalized) return CATEGORY_ITEMS.slice(0, 5);
    return CATEGORY_ITEMS.filter((item) =>
      `${item.name} ${item.example}`.toLowerCase().includes(normalized),
    ).slice(0, 5);
  }, [normalized]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const trigger = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="جستجو"
      className="hidden items-center gap-2 rounded-full border border-[#e7e2d6] bg-[#fbf8f1] px-4 py-2 text-sm text-[#5b5547] transition hover:border-[#067362] hover:text-[#067362] md:flex"
    >
      <SearchIcon />
      <span>یه چیزی بگرد...</span>
      <kbd className="rounded-md border border-[#dcd3bf] bg-white px-1.5 py-0.5 text-[10px] font-black text-[#5b5547]">
        ⌘K
      </kbd>
    </button>
  );

  const dialog = open ? (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#e7e2d6] bg-white shadow-[0_30px_80px_rgba(0,0,0,0.2)]">
        <div className="flex items-center gap-3 border-b border-[#f0ead9] px-4 py-3">
          <SearchIcon />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="اسم پروژه، دسته‌بندی یا هر چیزی..."
            className="flex-1 bg-transparent text-base outline-none placeholder:text-[#a39e91]"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                if (matchedProjects[0]) {
                  go(
                    `/project/${encodeURIComponent(matchedProjects[0].slug ?? matchedProjects[0]._id)}`,
                  );
                } else if (normalized) {
                  go(`/discover?q=${encodeURIComponent(normalized)}`);
                }
              }
            }}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-md border border-[#e7e2d6] bg-[#fbf8f1] px-2 py-0.5 text-[10px] font-black text-[#5b5547] hover:bg-white"
          >
            X
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {matchedProjects.length > 0 ? (
            <Section title="پروژه‌ها">
              {matchedProjects.map((project) => (
                <CommandRow
                  key={project._id}
                  title={project.title}
                  subtitle={project.summary}
                  badge={project.category}
                  onClick={() =>
                    go(
                      `/project/${encodeURIComponent(project.slug ?? project._id)}`,
                    )
                  }
                />
              ))}
            </Section>
          ) : null}

          {matchedCategories.length > 0 ? (
            <Section title="دسته‌بندی‌ها">
              {matchedCategories.map((category) => (
                <CommandRow
                  key={category.slug}
                  title={category.name}
                  subtitle={category.example}
                  badge="دسته"
                  onClick={() =>
                    go(
                      `/discover?category=${encodeURIComponent(category.name)}`,
                    )
                  }
                />
              ))}
            </Section>
          ) : null}

          <Section title="میانبرها">
            <CommandRow
              title="کشف پروژه‌ها"
              subtitle="همه کمپین‌ها رو ببین"
              badge="صفحه"
              onClick={() => go("/discover")}
            />
            <CommandRow
              title="ساخت پروژه جدید"
              subtitle="یه کمپین تازه راه بنداز"
              badge="صفحه"
              onClick={() => go("/start-project")}
            />
            <CommandRow
              title="ذخیره‌شده‌ها"
              subtitle="پروژه‌هایی که نشون کردی"
              badge="پنل"
              onClick={() => go("/dashboard/saved")}
            />
            <CommandRow
              title="پنل کاربر"
              subtitle="پروژه‌ها و حمایت‌های تو"
              badge="پنل"
              onClick={() => go("/dashboard")}
            />
          </Section>

          {normalized && matchedProjects.length === 0 ? (
            <p className="px-3 py-3 text-sm text-[#6c6457]">
              چیزی پیدا نشد.{" "}
              <Link
                href={`/discover?q=${encodeURIComponent(normalized)}`}
                onClick={() => setOpen(false)}
                className="font-black text-[#067362]"
              >
                توی همه پروژه‌ها بگرد
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {trigger}
      {mounted && dialog ? createPortal(dialog, document.body) : null}
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-2 last:mb-0">
      <p className="px-3 py-1.5 text-[11px] font-black tracking-[0.18em] text-[#a39e91]">
        {title}
      </p>
      <div>{children}</div>
    </div>
  );
}

function CommandRow({
  title,
  subtitle,
  badge,
  onClick,
}: {
  title: string;
  subtitle: string;
  badge: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right transition hover:bg-[#f4fbf7]"
    >
      <div className="flex-1 overflow-hidden">
        <p className="truncate text-sm font-black text-[#1c1c1c]">{title}</p>
        <p className="truncate text-xs text-[#6c6457]">{subtitle}</p>
      </div>
      {/* <span className="rounded-full bg-[#f5efe2] px-2.5 py-1 text-[10px] font-black text-[#5c5244]">
        {badge}
      </span> */}
    </button>
  );
}

function SearchIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-[#067362]"
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="20" y1="20" x2="16.65" y2="16.65" />
    </svg>
  );
}
