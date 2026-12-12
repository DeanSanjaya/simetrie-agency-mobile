import { Platform } from "react-native";

const rawApiUrl = (process.env.EXPO_PUBLIC_API_URL || "").trim();

export const API_BASE_URL =
  rawApiUrl ||
  (Platform.OS === "android"
    ? "http://10.0.2.2:4000/api"
    : "http://localhost:4000/api");

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

/** Build full URL for backend static assets like /uploads/... */
export function getAssetUrl(path?: string | null): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Format numeric value into Indonesian Rupiah string (e.g. "Rp 1.500.000"). */
export function formatRupiah(value?: number | string | null): string {
  const num = Number(value) || 0;
  return `Rp ${Math.round(num).toLocaleString("id-ID")}`;
}

/** Format a date / ISO timestamp into readable Indonesian date (e.g. "18 Nov 2026"). */
export function formatDate(
  dateStr?: string | null,
  fallback = "—",
): string {
  if (!dateStr) return fallback;
  const isoDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
  const date = isoDateOnly
    ? (() => {
        const [y, m, d] = dateStr.split("-").map(Number);
        return new Date(y, m - 1, d);
      })()
    : new Date(dateStr);

  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Format a timestamp into Indonesian date + time (e.g. "18 Nov, 14:30"). */
export function formatDateTime(
  dateStr?: string | null,
  fallback = "",
): string {
  if (!dateStr) return fallback;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Format a timestamp as concise relative Indonesian duration. */
export function formatRelativeTime(dateStr: string): string {
  const time = new Date(dateStr).getTime();
  if (Number.isNaN(time)) return "";
  const diffMs = Math.max(0, Date.now() - time);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Baru saja";
  if (mins < 60) return `${mins} mnt lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  const days = Math.floor(hrs / 24);
  return `${days} hari lalu`;
}

export function getInitials(name?: string | null): string {
  if (!name) return "U";
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
