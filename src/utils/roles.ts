export function normalizeRole(role?: string | null): string {
  return (role || "").toLowerCase().trim();
}

export function isAdminRole(role?: string | null): boolean {
  return normalizeRole(role) === "admin";
}

export function isMarketingRole(role?: string | null): boolean {
  return normalizeRole(role) === "marketing";
}

export function isCreativeDirectorRole(role?: string | null): boolean {
  const r = normalizeRole(role);
  return r.includes("direct") || r.includes("direkt");
}

export function isClientRole(role?: string | null): boolean {
  return normalizeRole(role) === "client";
}

export function isTalentRole(role?: string | null): boolean {
  const r = normalizeRole(role);
  if (!r) return false;
  return (
    !isAdminRole(r) &&
    !isCreativeDirectorRole(r) &&
    !isMarketingRole(r) &&
    !isClientRole(r)
  );
}

export function canAccessWallet(role?: string | null): boolean {
  return !isCreativeDirectorRole(role) && !isClientRole(role);
}

export function getDisplayRole(role?: string | null): string {
  if (isAdminRole(role)) return "Administrator";
  if (isMarketingRole(role)) return "Marketing";
  if (isCreativeDirectorRole(role)) return "Creative Director";
  if (isClientRole(role)) return "Client";
  return role?.trim() || "Team Member";
}

export type AppTabRoute =
  | "/(tabs)/overview"
  | "/(tabs)/beranda"
  | "/(tabs)/my-dashboard"
  | "/(tabs)/clients";

export function getDefaultRoute(role?: string | null): AppTabRoute {
  if (isAdminRole(role) || isCreativeDirectorRole(role)) return "/(tabs)/overview";
  if (isClientRole(role)) return "/(tabs)/beranda";
  if (isTalentRole(role)) return "/(tabs)/my-dashboard";
  return "/(tabs)/clients";
}
