import Link from "next/link";
import ProjectCard from "../components/project-card";
import { getProjects, progressPercent } from "../lib/api";
import { compactToman, faNumber } from "../lib/format";
import { CATEGORY_ITEMS, MAIN_CATEGORY_SLUGS } from "../lib/categories";
import type { Project } from "../lib/types";

export default async function HomePage() {
  const projects = (await getProjects()) ?? [];
  const totalFunded = projects.reduce(
    (sum, item) => sum + item.fundedAmountToman,
    0,
  );
  const fundedProjects = projects.filter(
    (project) =>
      project.status === "successful" ||
      progressPercent(project.fundedAmountToman, project.goalAmountToman) >=
        100,
  ).length;
  const liveProjects = projects.filter(
    (project) => project.status === "live",
  ).length;
  const mainCategories = MAIN_CATEGORY_SLUGS.map((slug) =>
    CATEGORY_ITEMS.find((category) => category.slug === slug),
  ).filter((item): item is NonNullable<typeof item> => Boolean(item));

  const featuredProjects = [...projects]
    .sort((left, right) => {
      const score = (project: Project) =>
        progressPercent(project.fundedAmountToman, project.goalAmountToman) +
        (project.status === "live" ? 18 : 0) -
        Math.min(project.daysLeft, 30);
      return score(right) - score(left);
    })
    .slice(0, 6);

  const trendingProjects = [...projects]
    .filter((project) => project.status === "live")
    .sort(
      (left, right) =>
        progressPercent(right.fundedAmountToman, right.goalAmountToman) -
        progressPercent(left.fundedAmountToman, left.goalAmountToman),
    )
    .slice(0, 3);

  const newestProjects = [...projects]
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    )
    .slice(0, 3);

  const endingSoon = [...projects]
    .filter((project) => project.status === "live" && project.daysLeft > 0)
    .sort((left, right) => left.daysLeft - right.daysLeft)
    .slice(0, 3);

  return (
    <main className="mx-auto min-h-screen w-full min-w-0 max-w-7xl space-y-14 overflow-x-clip px-4 py-4 md:space-y-20 md:px-8 md:py-14">
      <section className="grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          {/* <span className="inline-flex items-center gap-2 rounded-full bg-[#e8f8f4] px-3 py-1.5 text-xs font-bold text-[#067362]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#067362]" />
            یه جای ایرانی برای پروژه‌های خلاق
          </span> */}

          <h1 className="text-4xl font-black leading-snug tracking-tight md:text-6xl md:leading-[1.15]">
            ایده‌ت رو بساز،
            <br />
            ما حامیش رو پیدا می‌کنیم
          </h1>

          <p className="max-w-xl text-base leading-8 text-[#555] md:text-lg">
            یه صفحه ساده برای پروژه‌ت بساز، ویدیو و پاداش بذار، و ببین چقدر آدم
            دوست داره ازت حمایت کنه.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/start-project"
              className="rounded-full bg-[#111] px-6 py-3 text-sm font-bold text-white! transition hover:bg-[#067362]"
            >
              ایده دارم
            </Link>
            <Link
              href="/discover"
              className="rounded-full border border-[#dcd6c8] bg-white px-6 py-3 text-sm font-bold text-[#111] transition hover:border-[#111]"
            >
              ایده هارو ببینم
            </Link>
          </div>

          {/* <div className="flex flex-wrap gap-6 pt-2">
            <Stat label="جمع حمایت‌ها" value={compactToman(totalFunded)} />
            <Stat label="پروژه فعال" value={faNumber(liveProjects)} />
            <Stat label="پروژه موفق" value={faNumber(fundedProjects)} />
          </div> */}
        </div>

        <div className="relative aspect-square w-full max-w-md justify-self-center md:justify-self-end">
          <div className="absolute inset-0 rounded-[40%_60%_55%_45%/55%_45%_60%_40%] bg-[linear-gradient(135deg,#dff8f0_0%,#fff1ce_100%)] blur-2xl" />
          <div className="relative grid h-full grid-cols-2 grid-rows-2 gap-4 lg:p-6">
            <div className="row-span-2 flex flex-col justify-between rounded-2xl bg-white p-5 shadow-[0_18px_50px_rgba(0,0,0,0.08)]">
              <span className="text-xs font-bold text-[#067362]">۱</span>
              <div>
                <p className="text-base font-black">صفحه پروژه</p>
                <p className="mt-2 text-xs leading-6 text-[#666]">
                  عنوان، ویدیو، اهداف و پاداش
                </p>
              </div>
            </div>
            <div className="flex flex-col justify-between rounded-2xl bg-[#111] p-5 text-white shadow-[0_18px_50px_rgba(0,0,0,0.16)]">
              <span className="text-xs font-bold text-[#7ce0ca]">۲</span>
              <div>
                <p className="text-sm font-black">معرفی</p>
                <p className="mt-1 text-[12px] text-white/70">
                  آدم‌ها پروژه‌ت رو پیدا می‌کنن
                </p>
              </div>
            </div>
            <div className="flex flex-col justify-between rounded-2xl bg-[#fff8e1] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.08)]">
              <span className="text-xs font-bold text-[#7a5b00]">۳</span>
              <div>
                <p className="text-sm font-black">حمایت</p>
                <p className="mt-1 text-[12px] text-[#7a5b00]/80">
                  پول جمع می‌شه
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {trendingProjects.length > 0 ? (
        <section className="space-y-6">
          <SectionHeader
            tag="پرطرفدار"
            title="پروژه های پرطرفدار"
            href="/discover?sort=most-funded"
          />
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {trendingProjects.map((project, index) => (
              <ProjectCard
                key={project._id}
                project={project}
                highlight={index === 0 ? "محبوب‌ترین" : undefined}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-6">
        <SectionHeader
          title="پیشنهاد ما"
          subtitle="پروژه‌هایی که الان ارزش دیدن دارن"
          href="/discover"
        />
        {featuredProjects.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#d6d0c0] bg-white p-8 text-center text-sm text-[#666]">
            هنوز هیچ پروژه‌ای ثبت نشده. اولین نفر باش.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {featuredProjects.map((project) => (
              <ProjectCard key={project._id} project={project} />
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        {newestProjects.length > 0 ? (
          <SidePanel
            title="تازه اومدن"
            href="/discover?sort=newest"
            items={newestProjects.map((project) => (
              <MiniRow key={project._id} project={project} kind="newest" />
            ))}
          />
        ) : null}

        {endingSoon.length > 0 ? (
          <SidePanel
            title="آخرین فرصت‌ها"
            href="/discover?sort=ending-soon"
            items={endingSoon.map((project) => (
              <MiniRow key={project._id} project={project} kind="ending" />
            ))}
          />
        ) : null}
      </section>

      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-black md:text-3xl">دنبال چی هستی؟</h2>
          <p className="mt-1 text-sm text-[#666]">
            یکی از این دسته‌ها رو انتخاب کن
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {mainCategories.map((category) => (
            <Link
              key={category.slug}
              href={`/discover?category=${encodeURIComponent(category.name)}`}
              className="rounded-full border border-[#dcd6c8] bg-white px-4 py-2 text-sm font-bold text-[#222] transition hover:border-[#111] hover:bg-[#111] hover:text-white!"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-[#111] p-8 text-white md:p-12">
        <div className="grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-center md:gap-10">
          <div>
            <h2 className="text-2xl font-black md:text-4xl">
              یه ایده تو ذهنته؟
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-7 text-white/70 md:text-base md:leading-8">
              فقط وارد شو. تو چند دقیقه صفحه پروژه‌ت آماده‌ست.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Link
              href="/start-project"
              className="rounded-full bg-white px-6 py-3 text-sm font-bold text-black! transition hover:bg-[#7ce0ca]"
            >
              همین حالا شروع کنم
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-white/20 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              ورود
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-[#888]">{label}</p>
      <p className="mt-1 text-lg font-black text-[#111]">{value}</p>
    </div>
  );
}

function SectionHeader({
  tag,
  title,
  subtitle,
  href,
}: {
  tag?: string;
  title: string;
  subtitle?: string;
  href: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {tag ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-[#fff3df] px-3 py-1 text-xs font-bold text-[#9a5b00]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#c87b00]" />
            {tag}
          </span>
        ) : null}
        <h2 className="mt-2 text-2xl font-black md:text-3xl">{title}</h2>
        {subtitle ? (
          <p className="mt-1 text-sm text-[#666]">{subtitle}</p>
        ) : null}
      </div>
      <Link
        href={href}
        className="text-sm font-bold text-[#067362] transition hover:underline"
      >
        دیدن همه
      </Link>
    </div>
  );
}

function SidePanel({
  title,
  href,
  items,
}: {
  title: string;
  href: string;
  items: React.ReactNode;
}) {
  return (
    <article className="min-w-0 max-w-full overflow-hidden rounded-2xl border border-[#e7e2d6] bg-white p-5 md:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black md:text-2xl">{title}</h2>
        <Link
          href={href}
          className="text-sm font-bold text-[#067362] transition hover:underline"
        >
          همه
        </Link>
      </div>
      <div className="mt-4 min-w-0 space-y-3">{items}</div>
    </article>
  );
}

function MiniRow({
  project,
  kind,
}: {
  project: Project;
  kind: "newest" | "ending";
}) {
  const progress = progressPercent(
    project.fundedAmountToman,
    project.goalAmountToman,
  );
  return (
    <Link
      href={`/project/${encodeURIComponent(project.slug ?? project._id)}`}
      className="flex min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-2xl border border-[#f0ead9] bg-[#fdfbf4] p-3 transition hover:border-[#111] hover:bg-white"
    >
      <div className="min-w-0 flex-1 overflow-hidden">
        <p className="truncate text-sm font-black text-[#1c1c1c]">
          {project.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-[#6c6457]">
          {project.category} · {compactToman(project.fundedAmountToman)}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e7e0d3]">
          <div
            className="h-full rounded-full bg-[#067362]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      <div className="shrink-0 rounded-xl bg-white px-3 py-2 text-center">
        {kind === "ending" ? (
          <>
            <p className="text-[10px] font-bold text-[#9a5b00]">روز مونده</p>
            <p className="text-base font-black text-[#9a5b00]">
              {faNumber(project.daysLeft)}
            </p>
          </>
        ) : (
          <>
            <p className="text-[10px] font-bold text-[#5c5244]">پیشرفت</p>
            <p className="text-base font-black text-[#067362]">
              {faNumber(progress)}٪
            </p>
          </>
        )}
      </div>
    </Link>
  );
}
