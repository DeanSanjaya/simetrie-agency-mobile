export interface ThemeColors {
  isDark: boolean;
  brand: string;
  brandDark: string;
  brandLight: string;
  brandSoft: string;
  surface: string;
  card: string;
  elevated: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  purple: string;
  purpleSoft: string;
}

export const LIGHT_COLORS: ThemeColors = {
  isDark: false,
  brand: "#20AACE",
  brandDark: "#1789a8",
  brandLight: "#3fbddd",
  brandSoft: "#effafc",
  surface: "#f8fafc",
  card: "#ffffff",
  elevated: "#f1f5f9",
  border: "#e2e8f0",
  text: "#1e293b",
  textSecondary: "#475569",
  textMuted: "#64748b",
  success: "#059669",
  successSoft: "#ecfdf5",
  warning: "#d97706",
  warningSoft: "#fffbeb",
  danger: "#e11d48",
  dangerSoft: "#fff1f2",
  info: "#0284c7",
  infoSoft: "#f0f9ff",
  purple: "#7c3aed",
  purpleSoft: "#f5f3ff",
};

export const DARK_COLORS: ThemeColors = {
  isDark: true,
  brand: "#38bdf8",
  brandDark: "#20AACE",
  brandLight: "#7dd3fc",
  brandSoft: "rgba(56, 189, 248, 0.14)",
  surface: "#0b1118",
  card: "#111a24",
  elevated: "#0d151f",
  border: "#1e293b",
  text: "#f1f5f9",
  textSecondary: "#cbd5e1",
  textMuted: "#94a3b8",
  success: "#34d399",
  successSoft: "rgba(52, 211, 153, 0.14)",
  warning: "#fbbf24",
  warningSoft: "rgba(251, 191, 36, 0.14)",
  danger: "#fb7185",
  dangerSoft: "rgba(251, 113, 133, 0.14)",
  info: "#38bdf8",
  infoSoft: "rgba(56, 189, 248, 0.14)",
  purple: "#a78bfa",
  purpleSoft: "rgba(167, 139, 250, 0.14)",
};
