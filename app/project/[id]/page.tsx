import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ProjectDetailClient from "../../../components/project-detail-client";
import { getProjectById, toBackendMediaUrl } from "../../../lib/api";
import { findCategoryByName } from "../../../lib/categories";

type PageProps = {
  params: Promise<{ id: string }>;
};

const normalizeRouteId = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const routeId = normalizeRouteId(id);
  const project = await getProjectById(routeId);

  if (!project) {
    return {
      title: "پروژه پیدا نشد",
    };
  }

  const category = findCategoryByName(project.category);
  const canonicalPath = `/project/${encodeURIComponent(
    project.slug ?? project._id,
  )}`;
  const coverImageUrl = toBackendMediaUrl(project.coverImageUrl);

  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: project.title,
      description: project.summary,
      type: "article",
      url: canonicalPath,
      images: coverImageUrl ? [{ url: coverImageUrl }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: project.title,
      description: project.summary,
      images: coverImageUrl ? [coverImageUrl] : [],
    },
    keywords: [project.category, "سرمایه‌گذاری جمعی", "ایران‌استارتر"],
    category: category?.name,
  };
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { id } = await params;
  const routeId = normalizeRouteId(id);
  const project = await getProjectById(routeId);

  if (!project) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 md:px-8">
        <p className="rounded-2xl border border-[#d6d6d6] bg-white p-7">
          پروژه موردنظر پیدا نشد.
        </p>
      </main>
    );
  }

  const canonicalId = project.slug ?? project._id;
  if (routeId !== canonicalId) {
    redirect(`/project/${encodeURIComponent(canonicalId)}`);
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.summary,
    genre: project.category,
    inLanguage: "fa-IR",
    image: toBackendMediaUrl(project.coverImageUrl),
    url: `/project/${encodeURIComponent(canonicalId)}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <ProjectDetailClient initialProject={project} />
    </>
  );
}
