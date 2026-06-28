"use client";

import { useEffect } from "react";
import { pushRecentProject } from "../lib/saves";

export default function RecentTracker({ projectId }: { projectId: string }) {
  useEffect(() => {
    pushRecentProject(projectId);
  }, [projectId]);

  return null;
}
