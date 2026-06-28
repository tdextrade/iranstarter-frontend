import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProjectCard from "../../../components/project-card";
import { getProjects } from "../../../lib/api";
import { CATEGORY_ITEMS, findCategoryBySlug } from "../../../lib/categories";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return CATEGORY_ITEMS.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = findCategoryBySlug(slug);

  if (!category) {
    return {
      title: "دسته‌بندی نامعتبر",
    };
  }

  const title = `پروژه‌های ${category.name}`;
  const description = `لیست پروژه‌های دسته ${category.name} در ایران‌استارتر`;
  const canonical = `/category/${category.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const category = findCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const projects = ((await getProjects()) ?? []).filter(
    (project) => project.category === category.name,
  );

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:space-y-8 md:px-8 md:py-10">
      <section className="rounded-[28px] border border-[#e1dacd] bg-white p-4 shadow-[0_20px_60px_rgba(0,0,0,0.06)] md:p-7">
        <p className="text-sm font-bold text-[#067362]">دسته‌بندی</p>
        <h1 className="mt-2 text-3xl font-black">پروژه‌های {category.name}</h1>
        <p className="mt-2 text-sm text-[#444]">{category.example}</p>
        <div className="mt-4">
          <Link
            href={`/discover?category=${encodeURIComponent(category.name)}`}
            className="text-sm font-black text-[#067362] underline"
          >
            مشاهده با فیلتر در صفحه کشف
          </Link>
        </div>
      </section>

      {projects.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#bdbdbd] bg-white p-6 text-sm text-[#5b5b5b]">
          هنوز پروژه‌ای در دسته {category.name} ثبت نشده است.
        </p>
      ) : (
        <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project._id} project={project} />
          ))}
        </section>
      )}
    </main>
  );
}
