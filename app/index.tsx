import React from "react";
import { Redirect } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { getDefaultRoute } from "@/utils/roles";
import { LoadingState } from "@/components/ui/LoadingState";
import { ScreenContainer } from "@/components/ui/ScreenContainer";

export default function IndexScreen() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const user = useAuthStore((s) => s.user);

  if (!isHydrated) {
    return (
      <ScreenContainer>
        <LoadingState message="Memeriksa sesi..." />
      </ScreenContainer>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href={getDefaultRoute(user.role)} />;
}
