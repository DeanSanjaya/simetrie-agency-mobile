import { MONTH_NAMES } from "../constants";

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "/": "&#x2F;",
};

/**
 * Escapes HTML special characters to prevent XSS / HTML injection
 * inside expo-print PDF templates.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[&<>"'/]/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

export function formatIndonesianDateLong(input?: string | Date): string {
  const date = input ? new Date(input) : new Date();
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  return `${safe.getDate()} ${MONTH_NAMES[safe.getMonth()]} ${safe.getFullYear()}`;
}

export function formatIndonesianDateSlash(input?: string | Date): string {
  const date = input ? new Date(input) : new Date();
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  const dd = String(safe.getDate()).padStart(2, "0");
  const mm = String(safe.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${safe.getFullYear()}`;
}

export function formatRupiahPdf(value?: number | null): string {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return "-";
  }
  const rounded = Math.round(Number(value));
  return `Rp. ${rounded.toLocaleString("id-ID")},-`;
}
