import DiscoverClient from "../../components/discover-client";
import { getProjects } from "../../lib/api";

type DiscoverPageProps = {
  searchParams: Promise<{ category?: string }>;
};

export default async function DiscoverPage({ searchParams }: DiscoverPageProps) {
  const projects = (await getProjects()) ?? [];
  const params = await searchParams;
  const initialCategory =
    typeof params.category === "string" ? params.category : undefined;

  return (
    <DiscoverClient
      initialProjects={projects}
      initialCategory={initialCategory}
    />
  );
}
