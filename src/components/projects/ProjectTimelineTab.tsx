import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Pencil, Plus, Trash2 } from "lucide-react-native";
import { getApiErrorMessage, projectsApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { formatDate } from "@/utils/formatters";
import { isClientRole } from "@/utils/roles";
import type { ProjectTimeline, TimelineStatus } from "@/types";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/Badges";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { SelectModal } from "../ui/SelectModal";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { LoadingState } from "../ui/LoadingState";
import { EmptyState } from "../ui/EmptyState";

const STATUSES: TimelineStatus[] = ["Planned", "In Progress", "Done"];

export function ProjectTimelineTab({
  projectId,
  userRole,
}: {
  projectId: string;
  userRole?: string;
}) {
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const isClient = isClientRole(userRole);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectTimeline | null>(null);
  const [title, setTitle] = useState("");
  const [phase, setPhase] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState<TimelineStatus>("Planned");
  const [notes, setNotes] = useState("");

  const queryKey = ["project-timelines", projectId];
  const timelinesQ = useQuery({
    queryKey,
    queryFn: () => projectsApi.getTimelines(projectId),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        phase: phase.trim() || "Execution",
        startDate: startDate.trim(),
        endDate: endDate.trim(),
        color: "#20AACE",
        status,
        notes: notes.trim() || undefined,
      };
      return editing
        ? projectsApi.updateTimeline(projectId, editing.id, payload)
        : projectsApi.createTimeline(projectId, payload);
    },
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey });
      showToast(
        editing ? "Timeline diperbarui." : "Timeline ditambahkan.",
        "success",
      );
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectsApi.deleteTimeline(projectId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      showToast("Timeline dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setPhase("Production");
    setStartDate(new Date().toISOString().slice(0, 10));
    setEndDate(new Date().toISOString().slice(0, 10));
    setStatus("Planned");
    setNotes("");
    setOpen(true);
  };

  const openEdit = (t: ProjectTimeline) => {
    setEditing(t);
    setTitle(t.title);
    setPhase(t.phase);
    setStartDate(t.startDate.slice(0, 10));
    setEndDate(t.endDate.slice(0, 10));
    setStatus(t.status);
    setNotes(t.notes || "");
    setOpen(true);
  };

  if (timelinesQ.isLoading) return <LoadingState />;
  const list = timelinesQ.data ?? [];

  return (
    <View style={styles.wrap}>
      {!isClient ? (
        <Button
          title="Tambah Milestone Timeline"
          size="sm"
          icon={<Plus size={14} color="#ffffff" />}
          onPress={openCreate}
        />
      ) : null}

      {list.length === 0 ? (
        <EmptyState
          title="Belum ada timeline"
          icon={<Calendar size={24} color={colors.textMuted} />}
        />
      ) : (
        list.map((t) => (
          <Card key={t.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={[styles.phase, { color: colors.brand }]}>
                {t.phase}
              </Text>
              <StatusBadge status={t.status} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{t.title}</Text>
            <Text style={[styles.date, { color: colors.textMuted }]}>
              {formatDate(t.startDate)} — {formatDate(t.endDate)}
            </Text>
            {t.notes ? (
              <Text style={[styles.notes, { color: colors.textSecondary }]}>
                {t.notes}
              </Text>
            ) : null}
            {!isClient ? (
              <View style={[styles.actions, { borderTopColor: colors.border }]}>
                <Pressable onPress={() => openEdit(t)} hitSlop={8}>
                  <Pencil size={15} color={colors.textSecondary} />
                </Pressable>
                <Pressable
                  onPress={() => deleteMutation.mutate(t.id)}
                  hitSlop={8}
                >
                  <Trash2 size={15} color={colors.danger} />
                </Pressable>
              </View>
            ) : null}
          </Card>
        ))
      )}

      <BottomSheetModal
        visible={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Timeline" : "Tambah Timeline"}
      >
        <Input label="Judul Milestone" value={title} onChangeText={setTitle} />
        <Input label="Fase" value={phase} onChangeText={setPhase} />
        <Input
          label="Tanggal Mulai (YYYY-MM-DD)"
          value={startDate}
          onChangeText={setStartDate}
        />
        <Input
          label="Tanggal Selesai (YYYY-MM-DD)"
          value={endDate}
          onChangeText={setEndDate}
        />
        <SelectModal
          label="Status"
          value={status}
          searchable={false}
          options={STATUSES.map((s) => ({ label: s, value: s }))}
          onSelect={(v) => setStatus(v as TimelineStatus)}
        />
        <Input
          label="Catatan (Opsional)"
          multiline
          value={notes}
          onChangeText={setNotes}
        />
        <Button
          title="Simpan"
          loading={saveMutation.isPending}
          disabled={!title.trim() || !startDate.trim() || !endDate.trim()}
          onPress={() => saveMutation.mutate()}
          fullWidth
        />
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  card: { padding: 14 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  phase: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  title: { fontSize: 15, fontWeight: "700", marginTop: 4 },
  date: { fontSize: 12, marginTop: 4 },
  notes: { fontSize: 12, marginTop: 6, lineHeight: 17 },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 16,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
});
