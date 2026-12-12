import React from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react-native";
import { getApiErrorMessage, notificationsApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { formatRelativeTime } from "@/utils/formatters";
import type { AppNotification } from "@/types";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Button } from "@/components/ui/Button";

export default function NotificationsScreen() {
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const { data, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["notifications"],
    queryFn: notificationsApi.getAll,
  });

  const markOneMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markAsRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationsApi.markAllAsRead,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      showToast("Semua notifikasi ditandai terbaca.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <ScreenContainer>
      <AppHeader
        title="Notifikasi"
        subtitle={`${unreadCount} belum dibaca`}
        showBack
        rightSlot={
          unreadCount > 0 ? (
            <Button
              title="Baca Semua"
              size="sm"
              variant="outline"
              icon={<CheckCheck size={14} color={colors.brand} />}
              loading={markAllMutation.isPending}
              onPress={() => markAllMutation.mutate()}
            />
          ) : null
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item: AppNotification) => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              tintColor={colors.brand}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                if (!item.isRead) markOneMutation.mutate(item.id);
              }}
              style={[
                styles.item,
                {
                  backgroundColor: item.isRead ? colors.card : colors.brandSoft,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.rowHeader}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>
                  {item.title}
                </Text>
                {!item.isRead ? (
                  <View
                    style={[styles.dot, { backgroundColor: colors.brand }]}
                  />
                ) : null}
              </View>
              <Text style={[styles.itemMsg, { color: colors.textSecondary }]}>
                {item.message}
              </Text>
              <Text style={[styles.itemTime, { color: colors.textMuted }]}>
                {formatRelativeTime(item.createdAt)}
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              title="Belum ada notifikasi"
              description="Aktivitas proyek, tugas, invoice, dan bonus akan muncul di sini."
              icon={<Bell size={24} color={colors.textMuted} />}
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  item: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 4,
  },
  itemTitle: { fontSize: 14, fontWeight: "700", flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  itemMsg: { fontSize: 13, lineHeight: 18 },
  itemTime: { fontSize: 11, marginTop: 6 },
});
