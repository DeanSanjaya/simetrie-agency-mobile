import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, FolderKanban, ListTodo } from "lucide-react-native";
import { getApiErrorMessage, portalApi, tasksApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { isAdminRole, isTalentRole } from "@/utils/roles";
import { TASK_STATUSES } from "@/utils/constants";
import { formatDate } from "@/utils/formatters";
import type { TaskStatus } from "@/types";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { PriorityBadge, StatusBadge } from "@/components/ui/Badges";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function MyDashboardScreen() {
  const router = useRouter();
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const summaryQ = useQuery({
    queryKey: ["portal-summary"],
    queryFn: portalApi.getSummary,
  });

  const projectsQ = useQuery({
    queryKey: ["portal-projects"],
    queryFn: portalApi.getProjects,
  });

  const tasksQ = useQuery({
    queryKey: ["portal-tasks"],
    queryFn: portalApi.getTasks,
  });

  const deadlinesQ = useQuery({
    queryKey: ["upcoming-deadlines-mine"],
    queryFn: () => tasksApi.getUpcomingDeadlines(true),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: TaskStatus }) =>
      tasksApi.updateStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["portal-tasks"] });
      qc.invalidateQueries({ queryKey: ["portal-summary"] });
      qc.invalidateQueries({ queryKey: ["kanban"] });
      showToast("Status tugas diperbarui.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const isRefreshing =
    summaryQ.isRefetching || projectsQ.isRefetching || tasksQ.isRefetching;

  const handleRefresh = () => {
    summaryQ.refetch();
    projectsQ.refetch();
    tasksQ.refetch();
    deadlinesQ.refetch();
  };

  const summary = summaryQ.data;
  const projects = projectsQ.data ?? [];
  const tasks = (tasksQ.data ?? []).filter(
    (t) => statusFilter === "all" || t.status === statusFilter,
  );
  const alertCount = deadlinesQ.data?.totalAlerts ?? 0;

  return (
    <RoleGuard allow={(r) => isAdminRole(r) || isTalentRole(r)}>
      <ScreenContainer>
        <AppHeader title="My Dashboard" subtitle="Tugas & proyek saya" />

        {summaryQ.isLoading ? (
          <LoadingState />
        ) : (
          <ScreenContainer
            scroll
            edges={[]}
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
          >
            {alertCount > 0 ? (
              <Card
                style={[
                  styles.alertCard,
                  {
                    backgroundColor: colors.warningSoft,
                    borderColor: colors.warning,
                  },
                ]}
              >
                <View style={styles.alertRow}>
                  <AlertTriangle size={18} color={colors.warning} />
                  <Text style={[styles.alertText, { color: colors.text }]}>
                    Ada {alertCount} tugas yang melewati atau mendekati deadline!
                  </Text>
                </View>
              </Card>
            ) : null}

            <View style={styles.statsRow}>
              <Card style={styles.statCard}>
                <ListTodo size={18} color={colors.brand} />
                <Text style={[styles.statVal, { color: colors.text }]}>
                  {summary?.totalTasks ?? 0}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  Total Tugas
                </Text>
              </Card>
              <Card style={styles.statCard}>
                <CheckCircle2 size={18} color={colors.success} />
                <Text style={[styles.statVal, { color: colors.text }]}>
                  {summary?.doneTasks ?? 0}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  Selesai ({summary?.completionRate ?? 0}%)
                </Text>
              </Card>
              <Card style={styles.statCard}>
                <FolderKanban size={18} color={colors.info} />
                <Text style={[styles.statVal, { color: colors.text }]}>
                  {summary?.totalProjects ?? 0}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                  Proyek
                </Text>
              </Card>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Tugas Saya
            </Text>

            <View style={styles.filterRow}>
              {["all", ...TASK_STATUSES].map((st) => {
                const active = statusFilter === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => setStatusFilter(st)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.brand : colors.card,
                        borderColor: active ? colors.brand : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? "#ffffff" : colors.textSecondary },
                      ]}
                    >
                      {st === "all" ? "Semua" : st}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Card padded={false} style={styles.listCard}>
              {tasks.length === 0 ? (
                <EmptyState title="Belum ada tugas" />
              ) : (
                tasks.map((task, idx) => (
                  <View
                    key={task.id}
                    style={[
                      styles.taskRow,
                      idx < tasks.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.taskTop}>
                      <Text style={[styles.taskTitle, { color: colors.text }]}>
                        {task.title}
                      </Text>
                      <PriorityBadge priority={task.priority} />
                    </View>
                    <Text style={[styles.taskMeta, { color: colors.textMuted }]}>
                      {task.project?.name || "Proyek"} • Deadline:{" "}
                      {formatDate(task.dueDate)}
                    </Text>
                    <View style={styles.taskActions}>
                      <StatusBadge status={task.status} />
                      <View style={styles.quickStatusRow}>
                        {TASK_STATUSES.filter((s) => s !== task.status).map(
                          (nextSt) => (
                            <Pressable
                              key={nextSt}
                              onPress={() =>
                                updateStatusMutation.mutate({
                                  id: task.id,
                                  status: nextSt,
                                })
                              }
                              style={[
                                styles.quickBtn,
                                {
                                  backgroundColor: colors.elevated,
                                  borderColor: colors.border,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.quickBtnText,
                                  { color: colors.textSecondary },
                                ]}
                              >
                                → {nextSt}
                              </Text>
                            </Pressable>
                          ),
                        )}
                      </View>
                    </View>
                  </View>
                ))
              )}
            </Card>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Proyek Saya
            </Text>
            <Card padded={false}>
              {projects.length === 0 ? (
                <EmptyState title="Belum ada proyek" />
              ) : (
                projects.map((p, idx) => (
                  <Pressable
                    key={p.id}
                    onPress={() => router.push(`/projects/${p.id}` as never)}
                    style={[
                      styles.projRow,
                      idx < projects.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.taskTitle, { color: colors.text }]}>
                        {p.name}
                      </Text>
                      <Text style={[styles.taskMeta, { color: colors.textMuted }]}>
                        {p.service} • Progress {p.progress}%
                      </Text>
                    </View>
                    <StatusBadge status={p.status} />
                  </Pressable>
                ))
              )}
            </Card>
          </ScreenContainer>
        )}
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  alertCard: { marginBottom: 14, padding: 12 },
  alertRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  alertText: { flex: 1, fontSize: 13, fontWeight: "600" },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  statCard: { flex: 1, padding: 12, gap: 6 },
  statVal: { fontSize: 20, fontWeight: "800" },
  statLabel: { fontSize: 11, fontWeight: "600" },
  sectionTitle: { fontSize: 15, fontWeight: "700", marginBottom: 10 },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: "600" },
  listCard: { marginBottom: 20 },
  taskRow: { padding: 14 },
  taskTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  taskTitle: { fontSize: 14, fontWeight: "700", flex: 1 },
  taskMeta: { fontSize: 12, marginTop: 4 },
  taskActions: { marginTop: 10, gap: 8 },
  quickStatusRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  quickBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  quickBtnText: { fontSize: 11, fontWeight: "600" },
  projRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    gap: 10,
  },
});
