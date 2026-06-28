import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPublicProfile,
  progressPercent,
  toBackendMediaUrl,
} from "../../../lib/api";
import { compactToman, faNumber } from "../../../lib/format";

export default async function CreatorProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getPublicProfile(id);

  if (!profile) {
    notFound();
  }

  const { user, stats, projects } = profile;
  const initial = user.fullName?.charAt(0) ?? "؟";

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 md:px-8 md:py-12">
      <section className="flex flex-col items-center gap-4 rounded-2xl border border-[#e7e2d6] bg-white p-8 text-center md:flex-row md:text-right">
        <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full bg-[#e8f8f4] text-3xl font-black text-[#067362]">
          {user.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={toBackendMediaUrl(user.avatar)}
              alt={user.fullName}
              className="h-full w-full object-cover"
            />
          ) : (
            initial
          )}
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-black md:text-3xl">{user.fullName}</h1>
          {user.headline ? (
            <p className="mt-1 text-sm font-bold text-[#067362]">
              {user.headline}
            </p>
          ) : null}
          {user.location ? (
            <p className="mt-1 text-xs text-[#888]">📍 {user.location}</p>
          ) : null}
          {user.bio ? (
            <p className="mt-3 text-sm leading-7 text-[#555]">{user.bio}</p>
          ) : null}
          {user.website ? (
            <a
              href={user.website}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-sm font-bold text-[#067362] hover:underline"
            >
              {user.website}
            </a>
          ) : null}
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3">
        <Stat label="پروژه ساخته" value={faNumber(stats.createdCount)} />
        <Stat label="پروژه موفق" value={faNumber(stats.successfulCount)} />
        <Stat label="حمایت کرده" value={faNumber(stats.backedCount)} />
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-black md:text-2xl">پروژه‌ها</h2>
        {projects.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#dcd6c8] bg-white p-8 text-center text-sm text-[#666]">
            هنوز پروژه‌ای منتشر نشده.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((project) => {
              const progress = progressPercent(
                project.fundedAmountToman,
                project.goalAmountToman,
              );
              return (
                <Link
                  key={project._id}
                  href={`/project/${project.slug ?? project._id}`}
                  className="rounded-2xl border border-[#e7e2d6] bg-white p-5 transition hover:border-[#111]"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#e8f8f4] px-3 py-1 text-xs font-black text-[#067362]">
                      {project.category}
                    </span>
                    <span className="text-xs text-[#888]">
                      {project.status === "live"
                        ? `${faNumber(project.daysLeft)} روز مونده`
                        : project.status === "successful"
                          ? "موفق"
                          : project.status === "failed"
                            ? "ناموفق"
                            : project.status}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-black">{project.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-[#666]">
                    {project.summary}
                  </p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#e7e0d3]">
                    <div
                      className="h-full rounded-full bg-[#067362]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#067362]">
                    {compactToman(project.fundedAmountToman)} ·{" "}
                    {faNumber(progress)}٪
                  </p>
                </Link>
              );
            })}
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
