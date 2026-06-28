"use client";

import { useCallback, useEffect, useState } from "react";

const SAVED_KEY = "iranstarter_saved_projects";
const RECENT_KEY = "iranstarter_recent_projects";
const SAVED_EVENT = "iranstarter:saved-changed";

const readList = (key: string): string[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
};

const writeList = (key: string, list: string[]) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: { key } }));
};

export const getSavedProjects = () => readList(SAVED_KEY);
export const getRecentProjects = () => readList(RECENT_KEY);

export const toggleSavedProject = (projectId: string) => {
  const current = readList(SAVED_KEY);
  const next = current.includes(projectId)
    ? current.filter((id) => id !== projectId)
    : [projectId, ...current];
  writeList(SAVED_KEY, next.slice(0, 200));
  return next.includes(projectId);
};

export const pushRecentProject = (projectId: string) => {
  if (!projectId) return;
  const current = readList(RECENT_KEY).filter((id) => id !== projectId);
  writeList(RECENT_KEY, [projectId, ...current].slice(0, 20));
};

export const useSavedProjects = () => {
  const [saved, setSaved] = useState<string[]>([]);

  useEffect(() => {
    setSaved(readList(SAVED_KEY));
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ key: string }>).detail;
      if (!detail || detail.key === SAVED_KEY) {
        setSaved(readList(SAVED_KEY));
      }
    };
    window.addEventListener(SAVED_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(SAVED_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const isSaved = useCallback(
    (projectId: string) => saved.includes(projectId),
    [saved],
  );

  const toggle = useCallback((projectId: string) => {
    toggleSavedProject(projectId);
  }, []);

  return { saved, isSaved, toggle };
};
