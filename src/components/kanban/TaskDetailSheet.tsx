import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckSquare,
  ExternalLink,
  Pencil,
  Plus,
  Square,
  Trash2,
} from "lucide-react-native";
import { getApiErrorMessage, tasksApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { TASK_STATUSES } from "@/utils/constants";
import { formatDate } from "@/utils/formatters";
import { openSafeUrl } from "@/utils/safeLinking";
import type { Task, TaskChecklistItem, TaskStatus } from "@/types";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { PriorityBadge, StatusBadge } from "../ui/Badges";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";

interface TaskDetailSheetProps {
  task: Task | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
}

export function TaskDetailSheet({
  task,
  onClose,
  onEdit,
}: TaskDetailSheetProps) {
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [newCheck, setNewCheck] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const moveMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: TaskStatus }) =>
      tasksApi.move(id, status, 0),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["kanban"] });
      qc.invalidateQueries({ queryKey: ["portal-tasks"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      showToast("Status task dipindahkan.", "success");
      onClose();
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => tasksApi.delete(id),
    onSuccess: () => {
      setConfirmDelete(false);
      qc.invalidateQueries({ queryKey: ["kanban"] });
      qc.invalidateQueries({ queryKey: ["portal-tasks"] });
      showToast("Task dihapus.", "success");
      onClose();
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const addCheckMutation = useMutation({
    mutationFn: () => tasksApi.addChecklist(task!.id, newCheck.trim()),
    onSuccess: () => {
      setNewCheck("");
      qc.invalidateQueries({ queryKey: ["kanban"] });
      showToast("Item checklist ditambahkan.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const toggleCheckMutation = useMutation({
    mutationFn: (item: TaskChecklistItem) =>
      tasksApi.updateChecklist(task!.id, item.id, { isDone: !item.isDone }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["kanban"] }),
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteCheckMutation = useMutation({
    mutationFn: (itemId: number) => tasksApi.deleteChecklist(task!.id, itemId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["kanban"] }),
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  if (!task) return null;

  return (
    <>
      <BottomSheetModal
        visible={Boolean(task)}
        onClose={onClose}
        title={task.title}
      >
        <View style={styles.badgeRow}>
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
          <View style={styles.topActions}>
            <Pressable
              onPress={() => {
                onClose();
                onEdit(task);
              }}
              hitSlop={8}
            >
              <Pencil size={17} color={colors.textSecondary} />
            </Pressable>
            <Pressable onPress={() => setConfirmDelete(true)} hitSlop={8}>
              <Trash2 size={17} color={colors.danger} />
            </Pressable>
          </View>
        </View>

        <Text style={[styles.meta, { color: colors.textMuted }]}>
          Proyek: {task.project?.name || "—"} • Assignee: {task.assignee || "—"}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          Deadline: {formatDate(task.dueDate)}
        </Text>

        {task.description ? (
          <Text style={[styles.desc, { color: colors.textSecondary }]}>
            {task.description}
          </Text>
        ) : null}

        {task.resultUrl ? (
          <Pressable
            onPress={() => openSafeUrl(task.resultUrl)}
            style={[styles.linkBtn, { backgroundColor: colors.brandSoft }]}
          >
            <ExternalLink size={14} color={colors.brand} />
            <Text style={[styles.linkText, { color: colors.brand }]}>
              Buka Link Hasil
            </Text>
          </Pressable>
        ) : null}

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Pindah Status Cepat
        </Text>
        <View style={styles.statusGrid}>
          {TASK_STATUSES.map((st) => {
            const active = task.status === st;
            return (
              <Pressable
                key={st}
                disabled={active || moveMutation.isPending}
                onPress={() => moveMutation.mutate({ id: task.id, status: st })}
                style={[
                  styles.statusBtn,
                  {
                    backgroundColor: active ? colors.brand : colors.elevated,
                    borderColor: active ? colors.brand : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusBtnText,
                    { color: active ? "#ffffff" : colors.text },
                  ]}
                >
                  {st}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Checklist ({task.checklists?.length ?? 0})
        </Text>

        <View style={styles.addCheckRow}>
          <Input
            placeholder="Tambah item checklist..."
            value={newCheck}
            onChangeText={setNewCheck}
            containerStyle={{ flex: 1, marginBottom: 0 }}
          />
          <Button
            title="+"
            size="md"
            icon={<Plus size={16} color="#ffffff" />}
            disabled={!newCheck.trim()}
            loading={addCheckMutation.isPending}
            onPress={() => addCheckMutation.mutate()}
          />
        </View>

        <View style={styles.checkList}>
          {(task.checklists ?? []).map((item) => (
            <View
              key={item.id}
              style={[
                styles.checkRow,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Pressable
                onPress={() => toggleCheckMutation.mutate(item)}
                style={styles.checkMain}
              >
                {item.isDone ? (
                  <CheckSquare size={18} color={colors.success} />
                ) : (
                  <Square size={18} color={colors.textMuted} />
                )}
                <Text
                  style={[
                    styles.checkTitle,
                    {
                      color: item.isDone ? colors.textMuted : colors.text,
                      textDecorationLine: item.isDone ? "line-through" : "none",
                    },
                  ]}
                >
                  {item.title}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => deleteCheckMutation.mutate(item.id)}
                hitSlop={8}
              >
                <Trash2 size={15} color={colors.danger} />
              </Pressable>
            </View>
          ))}
        </View>
      </BottomSheetModal>

      <ConfirmDialog
        visible={confirmDelete}
        title="Hapus Task"
        message={`Yakin ingin menghapus task "${task.title}"?`}
        confirmText="Hapus"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(task.id)}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  topActions: { flexDirection: "row", gap: 14, marginLeft: "auto" },
  meta: { fontSize: 12, marginBottom: 3 },
  desc: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  linkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 10,
  },
  linkText: { fontSize: 12, fontWeight: "600" },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginTop: 16,
    marginBottom: 8,
  },
  statusGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statusBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBtnText: { fontSize: 12, fontWeight: "600" },
  addCheckRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  checkList: { gap: 8 },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  checkMain: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  checkTitle: { fontSize: 13, flex: 1 },
});
