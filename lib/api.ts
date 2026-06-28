import {
  BackedProjectItem,
  CurrentUser,
  CreatorProfile,
  MyPledge,
  NotificationSummary,
  PagedProjects,
  Project,
  ProjectAnalytics,
  ProjectDetail,
} from "./types";

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/api";
const backendBase = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

const safeFetch = async <T>(url: string): Promise<T | null> => {
  try {
    const response = await fetch(url, { cache: "no-store" });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
};

const safeFetchWithCredentials = async <T>(
  url: string,
  headers: HeadersInit = {}
): Promise<T | null> => {
  try {
    const response = await fetch(url, {
      credentials: "include",
      cache: "no-store",
      headers,
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
};

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string; payload?: unknown };

/**
 * Authenticated mutation helper. Pass auth headers via `withAuthHeaders()`.
 * Returns a discriminated result so callers can show server error messages.
 */
export const apiSend = async <T = unknown>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    headers?: HeadersInit;
    isForm?: boolean;
  } = {}
): Promise<ApiResult<T>> => {
  const { method = "POST", body, headers = {}, isForm = false } = options;
  try {
    const response = await fetch(`${apiBase}${path}`, {
      method,
      credentials: "include",
      headers: isForm
        ? headers
        : { "Content-Type": "application/json", ...headers },
      body: isForm
        ? (body as BodyInit)
        : body !== undefined
          ? JSON.stringify(body)
          : undefined,
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message:
          (payload && typeof payload === "object" && "message" in payload
            ? String((payload as { message?: unknown }).message)
            : "") || "خطایی رخ داد. دوباره تلاش کن.",
        payload,
      };
    }

    return { ok: true, data: payload as T };
  } catch {
    return { ok: false, status: 0, message: "اتصال به سرور برقرار نشد." };
  }
};

export const apiBaseUrl = apiBase;
export const backendBaseUrl = backendBase;

const normalizeRouteId = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const buildQuery = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : "";
};

export type ProjectQuery = {
  search?: string;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
};

export const getProjectsPaged = (query: ProjectQuery = {}) =>
  safeFetch<PagedProjects>(`${apiBase}/projects${buildQuery(query)}`);

// Backward-compatible array fetch (unwraps the paginated response).
export const getProjects = async (
  query: ProjectQuery = {}
): Promise<Project[] | null> => {
  const paged = await getProjectsPaged({ limit: 48, ...query });
  return paged ? paged.items : null;
};

export const getProjectById = (projectId: string) =>
  safeFetch<ProjectDetail>(
    `${apiBase}/projects/${encodeURIComponent(normalizeRouteId(projectId))}`
  );

export const getMeClient = (headers: HeadersInit = {}) =>
  safeFetchWithCredentials<CurrentUser>(`${apiBase}/users/me`, headers);

export const getBackedProjectsClient = (headers: HeadersInit = {}) =>
  safeFetchWithCredentials<BackedProjectItem[]>(
    `${apiBase}/users/backed-projects`,
    headers
  );

export const getMyPledgesClient = (headers: HeadersInit = {}) =>
  safeFetchWithCredentials<MyPledge[]>(`${apiBase}/users/me/pledges`, headers);

export const getNotificationsClient = (headers: HeadersInit = {}) =>
  safeFetchWithCredentials<NotificationSummary>(
    `${apiBase}/users/notifications`,
    headers
  );

export const getPublicProfile = (userId: string) =>
  safeFetch<CreatorProfile>(`${apiBase}/users/${encodeURIComponent(userId)}/profile`);

export const getProjectAnalyticsClient = (
  projectId: string,
  headers: HeadersInit = {}
) =>
  safeFetchWithCredentials<ProjectAnalytics>(
    `${apiBase}/projects/${encodeURIComponent(projectId)}/analytics`,
    headers
  );

export const toBackendMediaUrl = (url?: string) => {
  if (!url) {
    return undefined;
  }

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  return `${backendBase}${url}`;
};

export const toman = (value: number) =>
  new Intl.NumberFormat("fa-IR").format(value) + " تومان";

export const progressPercent = (funded: number, goal: number) => {
  if (goal <= 0) {
    return 0;
  }

  return Math.min(100, Math.round((funded / goal) * 100));
};
