import React, { useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { FolderKanban, Plus, Search } from "lucide-react-native";
import { projectsApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDate, formatRupiah } from "@/utils/formatters";
import { isClientRole, isCreativeDirectorRole } from "@/utils/roles";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badges";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ProjectsScreen() {
  const router = useRouter();
  const { clientId } = useLocalSearchParams<{ clientId?: string }>();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const isClient = isClientRole(user?.role);
  const isCD = isCreativeDirectorRole(user?.role);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [internalOnly, setInternalOnly] = useState(!isClient && !clientId);
  const [excludeCompleted, setExcludeCompleted] = useState(true);
  const canCreateProject = !isClient && (internalOnly || isCD);

  useEffect(() => {
    if (clientId) {
      setInternalOnly(false);
    }
  }, [clientId]);

  const projectsQ = useQuery({
    queryKey: [
      "projects",
      debouncedSearch,
      internalOnly,
      excludeCompleted,
      isClient,
      clientId,
    ],
    queryFn: () =>
      projectsApi.getPaginated({
        page: 1,
        limit: 50,
        q: debouncedSearch.trim() || undefined,
        clientId: clientId || undefined,
        isInternal: isClient || clientId ? undefined : internalOnly ? true : undefined,
        excludeCompleted,
      }),
  });

  const projects = projectsQ.data?.data ?? [];

  return (
    <ScreenContainer>
      <AppHeader
        title={isClient ? "Projects" : internalOnly ? "Proyek Internal" : "Semua Proyek"}
        subtitle={`${projectsQ.data?.meta?.total ?? projects.length} proyek`}
        rightSlot={
          canCreateProject ? (
            <Button
              title={internalOnly ? "Internal" : "Proyek"}
              size="sm"
              icon={<Plus size={14} color="#ffffff" />}
              onPress={() =>
                router.push(
                  (internalOnly || !isCD
                    ? "/projects/new?internal=true"
                    : "/projects/new") as never,
                )
              }
            />
          ) : null
        }
      />

      <View style={styles.toolbar}>
        <Input
          placeholder="Cari nama proyek atau layanan..."
          value={search}
          onChangeText={setSearch}
          containerStyle={styles.searchBox}
          rightElement={<Search size={16} color={colors.textMuted} />}
        />

        <View style={styles.filterRow}>
          {!isClient ? (
            <View style={styles.switchItem}>
              <Text style={[styles.switchLabel, { color: colors.textSecondary }]}>
                Internal saja
              </Text>
              <Switch
                value={internalOnly}
                onValueChange={setInternalOnly}
                trackColor={{ false: colors.border, true: colors.brand }}
                thumbColor="#ffffff"
              />
            </View>
          ) : null}

          <View style={styles.switchItem}>
            <Text style={[styles.switchLabel, { color: colors.textSecondary }]}>
              Sembunyikan Selesai
            </Text>
            <Switch
              value={excludeCompleted}
              onValueChange={setExcludeCompleted}
              trackColor={{ false: colors.border, true: colors.brand }}
              thumbColor="#ffffff"
            />
          </View>
        </View>
      </View>

      {projectsQ.isLoading ? (
        <LoadingState />
      ) : (
        <FlatList
          data={projects}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={projectsQ.isRefetching}
              onRefresh={() => {
                projectsQ.refetch();
              }}
              tintColor={colors.brand}
            />
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push(`/projects/${item.id}` as never)}>
              <Card style={styles.card}>
                <View style={styles.cardHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={1}>
                      {item.isInternal ? "Proyek Internal" : item.client?.name || "Klien"} •{" "}
                      {item.service}
                    </Text>
                  </View>
                  <StatusBadge status={item.status} />
                </View>

                <View style={styles.progressRow}>
                  <View style={[styles.progressBg, { backgroundColor: colors.elevated }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          backgroundColor: colors.brand,
                          width: `${Math.min(100, Math.max(0, item.progress || 0))}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.pct, { color: colors.textSecondary }]}>
                    {item.progress ?? 0}%
                  </Text>
                </View>

                <View style={[styles.footer, { borderTopColor: colors.border }]}>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    Deadline: {formatDate(item.dueDate)}
                  </Text>
                  {!item.isInternal ? (
                    <Text style={[styles.budget, { color: colors.text }]}>
                      {formatRupiah(item.budget)}
                    </Text>
                  ) : null}
                </View>
              </Card>
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              title="Belum ada proyek"
              description="Coba ubah filter atau buat proyek baru."
              icon={<FolderKanban size={24} color={colors.textMuted} />}
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  toolbar: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  searchBox: { marginBottom: 8 },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  switchItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  switchLabel: { fontSize: 12, fontWeight: "600" },
  listContent: { padding: 16, paddingTop: 6, gap: 12 },
  card: { padding: 14 },
  cardHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  title: { fontSize: 15, fontWeight: "700" },
  sub: { fontSize: 12, marginTop: 2 },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  progressBg: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 3 },
  pct: { fontSize: 12, fontWeight: "700", width: 38, textAlign: "right" },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  meta: { fontSize: 12 },
  budget: { fontSize: 13, fontWeight: "700" },
});
