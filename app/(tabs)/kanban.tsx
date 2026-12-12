import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckSquare, Kanban, Plus } from "lucide-react-native";
import { projectsApi, tasksApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { TASK_STATUSES } from "@/utils/constants";
import { formatDate } from "@/utils/formatters";
import {
  isAdminRole,
  isCreativeDirectorRole,
  isTalentRole,
} from "@/utils/roles";
import type { Task, TaskStatus } from "@/types";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { PriorityBadge } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { SelectModal } from "@/components/ui/SelectModal";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";
import { TaskFormModal } from "@/components/kanban/TaskFormModal";
import { TaskDetailSheet } from "@/components/kanban/TaskDetailSheet";

export default function KanbanScreen() {
  const colors = useTheme();

  const [activeColumn, setActiveColumn] = useState<TaskStatus>("Todo");
  const [projectFilter, setProjectFilter] = useState<string>("");
  const [hideCompletedProjects, setHideCompletedProjects] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const projectsQ = useQuery({
    queryKey: ["kanban-projects-filter"],
    queryFn: () => projectsApi.getAll(),
  });

  const kanbanQ = useQuery({
    queryKey: ["kanban", projectFilter, hideCompletedProjects],
    queryFn: () =>
      tasksApi.getKanban({
        projectId: projectFilter || undefined,
        hideCompletedProjects,
        doneDays: 14,
      }),
  });

  const deadlinesQ = useQuery({
    queryKey: ["upcoming-deadlines-kanban"],
    queryFn: () => tasksApi.getUpcomingDeadlines(),
  });

  const columnsMap = useMemo(() => {
    const d = kanbanQ.data;
    return {
      Todo: d?.todo ?? [],
      "In progress": d?.inProgress ?? [],
      "On review": d?.onReview ?? [],
      Done: d?.done ?? [],
    } as Record<TaskStatus, Task[]>;
  }, [kanbanQ.data]);

  const allTasks = useMemo(
    () => [
      ...columnsMap.Todo,
      ...columnsMap["In progress"],
      ...columnsMap["On review"],
      ...columnsMap.Done,
    ],
    [columnsMap],
  );

  const selectedTask =
    allTasks.find((t) => t.id === selectedTaskId) ?? null;

  const currentTasks = columnsMap[activeColumn] ?? [];
  const totalAlerts = deadlinesQ.data?.totalAlerts ?? 0;

  return (
    <RoleGuard
      allow={(r) =>
        isAdminRole(r) || isCreativeDirectorRole(r) || isTalentRole(r)
      }
    >
      <ScreenContainer>
        <AppHeader
          title="Kanban Board"
          subtitle={`${allTasks.length} total task`}
          rightSlot={
            <Button
              title="Task"
              size="sm"
              icon={<Plus size={14} color="#ffffff" />}
              onPress={() => {
                setEditingTask(null);
                setFormOpen(true);
              }}
            />
          }
        />

        <View style={styles.controls}>
          {totalAlerts > 0 ? (
            <View
              style={[
                styles.alertBar,
                {
                  backgroundColor: colors.warningSoft,
                  borderColor: colors.warning,
                },
              ]}
            >
              <AlertTriangle size={14} color={colors.warning} />
              <Text style={[styles.alertText, { color: colors.text }]}>
                {totalAlerts} task mendekati/melewati deadline
              </Text>
            </View>
          ) : null}

          <SelectModal
            placeholder="Semua Proyek"
            value={projectFilter}
            options={[
              { label: "Semua Proyek", value: "" },
              ...(projectsQ.data ?? []).map((p) => ({
                label: p.name,
                value: p.id,
              })),
            ]}
            onSelect={setProjectFilter}
          />

          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textSecondary }]}>
              Sembunyikan Proyek Selesai
            </Text>
            <Switch
              value={hideCompletedProjects}
              onValueChange={setHideCompletedProjects}
              trackColor={{ false: colors.border, true: colors.brand }}
              thumbColor="#ffffff"
            />
          </View>

          <View style={styles.colTabs}>
            {TASK_STATUSES.map((st) => {
              const active = activeColumn === st;
              const count = columnsMap[st]?.length ?? 0;
              return (
                <Pressable
                  key={st}
                  onPress={() => setActiveColumn(st)}
                  style={[
                    styles.colTab,
                    {
                      backgroundColor: active ? colors.brand : colors.card,
                      borderColor: active ? colors.brand : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.colTabText,
                      { color: active ? "#ffffff" : colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {st} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {kanbanQ.isLoading ? (
          <LoadingState />
        ) : (
          <FlatList
            data={currentTasks}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={kanbanQ.isRefetching}
                onRefresh={() => {
                  kanbanQ.refetch();
                }}
                tintColor={colors.brand}
              />
            }
            renderItem={({ item }) => {
              const totalCheck = item.checklists?.length ?? 0;
              const doneCheck =
                item.checklists?.filter((c) => c.isDone).length ?? 0;
              return (
                <Pressable onPress={() => setSelectedTaskId(item.id)}>
                  <Card style={styles.taskCard}>
                    <View style={styles.cardTop}>
                      <Text
                        style={[styles.taskTitle, { color: colors.text }]}
                        numberOfLines={2}
                      >
                        {item.title}
                      </Text>
                      <PriorityBadge priority={item.priority} />
                    </View>
                    <Text
                      style={[styles.projectName, { color: colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {item.project?.name || "Proyek"} • {item.assignee || "Unassigned"}
                    </Text>
                    <View style={styles.cardFoot}>
                      <Text style={[styles.dueText, { color: colors.textMuted }]}>
                        {formatDate(item.dueDate)}
                      </Text>
                      {totalCheck > 0 ? (
                        <View style={styles.checkBadge}>
                          <CheckSquare size={12} color={colors.brand} />
                          <Text
                            style={[styles.checkText, { color: colors.brand }]}
                          >
                            {doneCheck}/{totalCheck}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </Card>
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                title={`Tidak ada task di "${activeColumn}"`}
                icon={<Kanban size={24} color={colors.textMuted} />}
              />
            }
          />
        )}

        <TaskFormModal
          visible={formOpen}
          onClose={() => setFormOpen(false)}
          defaultStatus={activeColumn}
          editingTask={editingTask}
        />

        <TaskDetailSheet
          task={selectedTask}
          onClose={() => setSelectedTaskId(null)}
          onEdit={(t) => {
            setEditingTask(t);
            setFormOpen(true);
          }}
        />
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  controls: { paddingHorizontal: 16, paddingTop: 12 },
  alertBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  alertText: { fontSize: 12, fontWeight: "600", flex: 1 },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: -4,
    marginBottom: 10,
  },
  switchLabel: { fontSize: 12, fontWeight: "600" },
  colTabs: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 8,
  },
  colTab: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  colTabText: { fontSize: 11, fontWeight: "700" },
  listContent: { padding: 16, paddingTop: 6, gap: 10 },
  taskCard: { padding: 14 },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  taskTitle: { fontSize: 14, fontWeight: "700", flex: 1 },
  projectName: { fontSize: 12, marginTop: 4 },
  cardFoot: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  dueText: { fontSize: 11 },
  checkBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  checkText: { fontSize: 11, fontWeight: "700" },
});
