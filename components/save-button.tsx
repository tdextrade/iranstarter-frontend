"use client";

import { useEffect, useState } from "react";
import { toggleSavedProject, useSavedProjects } from "../lib/saves";

type Props = {
  projectId: string;
  variant?: "icon" | "full";
  className?: string;
};

export default function SaveButton({
  projectId,
  variant = "icon",
  className = "",
}: Props) {
  const { isSaved } = useSavedProjects();
  const [mounted, setMounted] = useState(false);
  const [pulse, setPulse] = useState(false);

  useEffect(() => setMounted(true), []);

  const active = mounted && isSaved(projectId);

  const onClick = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    toggleSavedProject(projectId);
    setPulse(true);
    window.setTimeout(() => setPulse(false), 280);
  };

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        aria-label={active ? "حذف از ذخیره‌شده‌ها" : "ذخیره پروژه"}
        className={`flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-black transition ${
          active
            ? "border-[#e2c25f] bg-[#fff8e1] text-[#7a5b00]"
            : "border-[#e2dbcf] bg-white text-[#1c1c1c] hover:border-[#067362] hover:text-[#067362]"
        } ${className}`}
      >
        <Bookmark filled={active} pulse={pulse} />
        {active ? "ذخیره شد" : "ذخیره برای بعد"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? "حذف از ذخیره‌شده‌ها" : "ذخیره پروژه"}
      className={`grid h-9 w-9 place-items-center rounded-full border backdrop-blur transition ${
        active
          ? "border-[#e2c25f] bg-[#fff8e1] text-[#7a5b00]"
          : "border-white/70 bg-white/85 text-[#1c1c1c] hover:border-[#067362] hover:text-[#067362]"
      } ${className}`}
    >
      <Bookmark filled={active} pulse={pulse} />
    </button>
  );
}

function Bookmark({ filled, pulse }: { filled: boolean; pulse: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={pulse ? "scale-125 transition" : "transition"}
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}
