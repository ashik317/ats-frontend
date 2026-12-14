import type { Job, UserRef, User } from "./types";

export function fullName(user: Pick<UserRef, "first_name" | "last_name" | "email"> | null | undefined) {
  if (!user) return "—";
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  return name || user.email;
}

export function initials(user: Pick<User, "first_name" | "last_name" | "email"> | null | undefined) {
  if (!user) return "?";
  const parts = [user.first_name, user.last_name].filter(Boolean) as string[];
  if (parts.length) return parts.map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return user.email.slice(0, 2).toUpperCase();
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function timeAgo(value: string) {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return formatDate(value);
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatSalary(job: Pick<Job, "salary_min" | "salary_max" | "currency">) {
  const fmt = (n: number) => Number(n).toLocaleString();
  const { salary_min: min, salary_max: max, currency } = job;
  if (min != null && max != null) return `${currency} ${fmt(min)} – ${fmt(max)}`;
  if (min != null) return `From ${currency} ${fmt(min)}`;
  if (max != null) return `Up to ${currency} ${fmt(max)}`;
  return null;
}

/** For <input type="datetime-local">: local time without seconds. */
export function toLocalInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function fromLocalInput(value: string) {
  return value ? new Date(value).toISOString() : null;
}

/** Only follow links inside this site after login. */
export function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}
