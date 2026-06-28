"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  title: string;
  text?: string;
  url?: string;
  className?: string;
  variant?: "icon" | "full";
};

export default function ShareMenu({
  title,
  text,
  url,
  className = "",
  variant = "full",
}: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState(url ?? "");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setShareUrl(url ?? window.location.href);
  }, [url]);

  useEffect(() => {
    if (!open) return;
    const handler = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("click", handler);
    return () => window.removeEventListener("click", handler);
  }, [open]);

  const onClick = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch {
        // fall through to menu
      }
    }
    setOpen((prev) => !prev);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const encoded = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);

  const links = [
    {
      label: "تلگرام",
      href: `https://t.me/share/url?url=${encoded}&text=${encodedTitle}`,
    },
    {
      label: "واتساپ",
      href: `https://wa.me/?text=${encodedTitle}%20${encoded}`,
    },
    {
      label: "توییتر / X",
      href: `https://twitter.com/intent/tweet?url=${encoded}&text=${encodedTitle}`,
    },
    {
      label: "ایمیل",
      href: `mailto:?subject=${encodedTitle}&body=${encoded}`,
    },
  ];

  const triggerClass =
    variant === "icon"
      ? `grid h-9 w-9 place-items-center rounded-full border border-white/70 bg-white/85 text-[#1c1c1c] backdrop-blur transition hover:border-[#067362] hover:text-[#067362] ${className}`
      : `flex w-full items-center justify-center gap-2 rounded-2xl border border-[#e2dbcf] bg-white px-4 py-2.5 text-sm font-black text-[#1c1c1c] transition hover:border-[#067362] hover:text-[#067362] ${className}`;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={onClick}
        aria-label="اشتراک‌گذاری پروژه"
        aria-haspopup="menu"
        aria-expanded={open}
        className={triggerClass}
      >
        <Icon />
        {variant === "full" ? "اشتراک‌گذاری" : null}
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute end-0 z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-[#e2dbcf] bg-white shadow-[0_24px_60px_rgba(0,0,0,0.12)]"
          onClick={(event) => event.stopPropagation()}
        >
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="block px-4 py-2.5 text-sm font-bold text-[#1c1c1c] transition hover:bg-[#f4fbf7] hover:text-[#067362]"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={copy}
            className="block w-full px-4 py-2.5 text-right text-sm font-bold text-[#1c1c1c] transition hover:bg-[#f4fbf7] hover:text-[#067362]"
          >
            {copied ? "لینک کپی شد ✓" : "کپی لینک"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Icon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}
