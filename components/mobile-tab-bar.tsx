"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Tab = {
  href: string;
  label: string;
  icon: React.ReactNode;
  match: (path: string) => boolean;
};

const HomeIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path
      d="M3 10.5 12 3l9 7.5M5 9.5V20h5v-5h4v5h5V9.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CompassIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="m15.5 8.5-2 5-5 2 2-5 5-2Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

const PlusIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path
      d="M12 5v14M5 12h14"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

const BookmarkIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path
      d="M6 4h12v16l-6-4-6 4V4Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

const UserIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
    <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M5 20c0-3.3 3.1-6 7-6s7 2.7 7 6"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const TABS: Tab[] = [
  { href: "/", label: "خانه", icon: <HomeIcon />, match: (p) => p === "/" },
  {
    href: "/discover",
    label: "کشف",
    icon: <CompassIcon />,
    match: (p) => p.startsWith("/discover") || p.startsWith("/category"),
  },
  {
    href: "/start-project",
    label: "",
    icon: <PlusIcon />,
    match: (p) => p.startsWith("/start-project"),
  },
  {
    href: "/dashboard/saved",
    label: "ذخیره",
    icon: <BookmarkIcon />,
    match: (p) => p.startsWith("/dashboard/saved"),
  },
  {
    href: "/dashboard",
    label: "داشبورد",
    icon: <UserIcon />,
    match: (p) => p === "/dashboard" || p.startsWith("/dashboard/"),
  },
];

export default function MobileTabBar() {
  const pathname = usePathname() || "/";

  return (
    <nav
      aria-label="ناوبری پایین"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e7e2d6] bg-white/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-2 py-1.5">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          const isCenter = tab.href === "/start-project";
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                className="flex flex-col items-center gap-0.5 py-1"
              >
                <span
                  className={`grid place-items-center rounded-full transition ${
                    isCenter
                      ? "h-9 w-9 bg-[#067362] text-white shadow-[0_8px_18px_rgba(6,115,98,0.28)]"
                      : active
                        ? "text-[#067362]"
                        : "text-[#8a8378]"
                  }`}
                >
                  {tab.icon}
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    active ? "text-[#067362]" : "text-[#8a8378]"
                  }`}
                >
                  {tab.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
