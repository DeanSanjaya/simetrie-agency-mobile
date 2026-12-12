import React, { useEffect } from "react";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../store/authStore";
import { getDefaultRoute } from "../../utils/roles";
import { LoadingState } from "./LoadingState";

interface RoleGuardProps {
  allow: (role?: string | null) => boolean;
  children: React.ReactNode;
}

/**
 * Defense-in-depth route guard: enforces role access inside restricted screens
 * even if navigated to directly via deep link or programmatic push.
 */
export function RoleGuard({ allow, children }: RoleGuardProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  const permitted = Boolean(user && allow(user.role));

  useEffect(() => {
    if (!isHydrated) return;
    if (!user) {
      router.replace("/(auth)/login");
      return;
    }
    if (!permitted) {
      router.replace(getDefaultRoute(user.role));
    }
  }, [isHydrated, user, permitted, router]);

  if (!isHydrated || !user || !permitted) {
    return <LoadingState message="Memeriksa hak akses..." />;
  }

  return <>{children}</>;
}
