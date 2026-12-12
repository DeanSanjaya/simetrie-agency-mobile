import React, { useEffect } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Bell, Moon, Sun } from "lucide-react-native";
import { notificationsApi } from "../../api";
import { useAuthStore } from "../../store/authStore";
import { useTheme, useThemeStore } from "../../store/themeStore";
import { Avatar } from "./Badges";

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightSlot?: React.ReactNode;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  rightSlot,
}: AppHeaderProps) {
  const router = useRouter();
  const colors = useTheme();
  const darkMode = useThemeStore((s) => s.darkMode);
  const toggleDarkMode = useThemeStore((s) => s.toggleDarkMode);
  const user = useAuthStore((s) => s.user);

  const { data: notifData, refetch } = useQuery({
    queryKey: ["notifications"],
    queryFn: notificationsApi.getAll,
    enabled: Boolean(user),
    refetchInterval: 20_000,
  });

  useEffect(() => {
    if (!user) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refetch();
      }
    });
    return () => sub.remove();
  }, [user, refetch]);

  const unreadCount = notifData?.unreadCount ?? 0;

  return (
    <View
      style={[
        styles.header,
        { backgroundColor: colors.card, borderBottomColor: colors.border },
      ]}
    >
      <View style={styles.left}>
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            style={[styles.iconBtn, { backgroundColor: colors.elevated }]}
          >
            <ArrowLeft size={18} color={colors.text} />
          </Pressable>
        ) : (
          <Image
            source={require("../../../assets/logo.webp")}
            style={styles.brandLogo}
            contentFit="contain"
          />
        )}
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[styles.subtitle, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.right}>
        {rightSlot}
        <Pressable
          onPress={toggleDarkMode}
          hitSlop={8}
          style={[styles.iconBtn, { backgroundColor: colors.elevated }]}
        >
          {darkMode ? (
            <Sun size={18} color={colors.warning} />
          ) : (
            <Moon size={18} color={colors.textSecondary} />
          )}
        </Pressable>

        <Pressable
          onPress={() => router.push("/notifications")}
          hitSlop={8}
          style={[styles.iconBtn, { backgroundColor: colors.elevated }]}
        >
          <Bell size={18} color={colors.textSecondary} />
          {unreadCount > 0 ? (
            <View style={[styles.badge, { backgroundColor: colors.danger }]}>
              <Text style={styles.badgeText}>
                {unreadCount > 99 ? "99+" : unreadCount}
              </Text>
            </View>
          ) : null}
        </Pressable>

        {!showBack ? (
          <Pressable onPress={() => router.push("/settings")} hitSlop={4}>
            <Avatar
              name={user?.name}
              imageUrl={user?.avatarUrl || user?.logoUrl}
              size={32}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  brandLogo: {
    width: 28,
    height: 28,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
  },
});
