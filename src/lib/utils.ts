import { clsx, type ClassValue } from "clsx";
import { format, isValid, parse } from "date-fns";

const INDIA_LOCALE = "en-IN";
const INDIA_TIME_ZONE = "Asia/Kolkata";
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function normalizeText(value: string | null | undefined) {
  return (value ?? "").trim();
}

export function normalizeHeader(value: string) {
  return normalizeText(value)
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

export function normalizeEmail(value: string | null | undefined) {
  const email = normalizeText(value).toLowerCase();
  return email || null;
}

export function normalizePhone(value: string | null | undefined) {
  const digits = normalizeText(value).replace(/[^\d+]/g, "");
  return digits || null;
}

export function normalizeCompany(value: string | null | undefined) {
  const company = normalizeText(value).toLowerCase();
  return company || null;
}

export function titleCase(value: string) {
  return value
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function parseDisplayDate(value: string | Date) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (DATE_ONLY_PATTERN.test(value)) {
    return new Date(`${value}T00:00:00+05:30`);
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatInIndiaTime(date: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(INDIA_LOCALE, {
    timeZone: INDIA_TIME_ZONE,
    ...options,
  }).format(date);
}

function getIndiaDateTimeParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat(INDIA_LOCALE, {
    timeZone: INDIA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";

  return {
    year: pick("year"),
    month: pick("month"),
    day: pick("day"),
    hour: pick("hour"),
    minute: pick("minute"),
    second: pick("second"),
  };
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "Not set";
  const date = parseDisplayDate(value);
  if (!date) return String(value);
  return formatInIndiaTime(date, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "Not available";
  const date = parseDisplayDate(value);
  if (!date) return String(value);
  return formatInIndiaTime(date, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function todayIsoDate() {
  const { year, month, day } = getIndiaDateTimeParts();
  return `${year}-${month}-${day}`;
}

export function parseDateValue(value: string | null | undefined) {
  const raw = normalizeText(value);
  if (!raw) return null;

  const candidates = [
    "yyyy-MM-dd",
    "dd-MM-yyyy",
    "dd/MM/yyyy",
    "MM/dd/yyyy",
    "dd MMM yyyy",
    "MMM dd, yyyy",
  ];

  for (const pattern of candidates) {
    const parsed = parse(raw, pattern, new Date());
    if (isValid(parsed)) {
      return format(parsed, "yyyy-MM-dd");
    }
  }

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return format(date, "yyyy-MM-dd");
}

export function compactText(value: string | null | undefined, maxLength = 120) {
  const text = normalizeText(value);
  if (!text) return "Not provided";
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 3))}...`;
}

export function generateLeadCode() {
  const { year, month, day, hour, minute, second } = getIndiaDateTimeParts();
  const stamp = `${year}${month}${day}${hour}${minute}${second}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `LD-${stamp}-${suffix}`;
}
