"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProjectCard from "../../../components/project-card";
import { getProjects } from "../../../lib/api";
import { useSavedProjects } from "../../../lib/saves";
import { faNumber } from "../../../lib/format";
import type { Project } from "../../../lib/types";

export default function SavedProjectsPage() {
  const { saved } = useSavedProjects();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const data = (await getProjects()) ?? [];
      if (!cancelled) {
        setProjects(data);
        setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const savedSet = new Set(saved);
  const items = projects.filter((project) => savedSet.has(project._id));

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:space-y-8 md:px-8 md:py-12">
      <section>
        <h1 className="text-3xl font-black md:text-4xl">ذخیره‌شده‌ها</h1>
        <p className="mt-1 text-sm text-[#666]">
          {faNumber(items.length)} پروژه نشون کردی · فقط روی این مرورگر ذخیره
          می‌شه
        </p>
      </section>

      {loading ? (
        <div className="h-32 animate-pulse rounded-2xl bg-[#f1efea]" />
      ) : items.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#dcd6c8] bg-white p-10 text-center">
          <p className="text-base font-black">هنوز چیزی ذخیره نکردی</p>
          <p className="mt-2 text-sm text-[#666]">
            روی آیکن بوک‌مارک هر پروژه بزن تا اینجا جمع شه.
          </p>
          <Link
            href="/discover"
            className="mt-5 inline-block rounded-full bg-[#111] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#067362]"
          >
            ببین چی هست
          </Link>
        </section>
      ) : (
        <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((project) => (
            <ProjectCard key={project._id} project={project} />
          ))}
        </section>
      )}
    </main>
  );
}
