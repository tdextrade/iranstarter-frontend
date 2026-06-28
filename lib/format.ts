const RTF = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat("fa-IR", { numeric: "auto" }) : null;

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 60 * 60 * 24 * 365],
  ["month", 60 * 60 * 24 * 30],
  ["week", 60 * 60 * 24 * 7],
  ["day", 60 * 60 * 24],
  ["hour", 60 * 60],
  ["minute", 60],
  ["second", 1],
];

export const timeAgo = (value: string | number | Date): string => {
  const date = value instanceof Date ? value : new Date(value);
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSeconds);

  for (const [unit, seconds] of UNITS) {
    if (abs >= seconds || unit === "second") {
      const amount = Math.round(diffSeconds / seconds);
      if (!RTF) return `${amount} ${unit}`;
      return RTF.format(amount, unit);
    }
  }
  return "";
};

export const faNumber = (value: number) =>
  new Intl.NumberFormat("fa-IR").format(value);

export const normalizeDigits = (value: string) =>
  value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632));

export const compactToman = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) return "۰ تومان";
  if (value >= 1_000_000_000) {
    return `${faNumber(Math.round(value / 100_000_000) / 10)} میلیارد تومان`;
  }
  if (value >= 1_000_000) {
    return `${faNumber(Math.round(value / 100_000) / 10)} میلیون تومان`;
  }
  if (value >= 1_000) {
    return `${faNumber(Math.round(value / 100) / 10)} هزار تومان`;
  }
  return `${faNumber(value)} تومان`;
};

export const initials = (name?: string) => {
  if (!name) return "؟";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part.charAt(0)).join("") || "؟";
};
