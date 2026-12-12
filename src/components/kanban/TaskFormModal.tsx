import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi, getApiErrorMessage, projectsApi, tasksApi } from "@/api";
import { useToastStore } from "@/store/toastStore";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/utils/constants";
import type { Task, TaskPriority, TaskStatus } from "@/types";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { Input } from "../ui/Input";
import { SelectModal } from "../ui/SelectModal";
import { Button } from "../ui/Button";

interface TaskFormModalProps {
  visible: boolean;
  onClose: () => void;
  defaultStatus?: TaskStatus;
  editingTask?: Task | null;
}

export function TaskFormModal({
  visible,
  onClose,
  defaultStatus = "Todo",
  editingTask,
}: TaskFormModalProps) {
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [dueDate, setDueDate] = useState("");
  const [resultUrl, setResultUrl] = useState("");

  const projectsQ = useQuery({
    queryKey: ["projects-select"],
    queryFn: () => projectsApi.getAll({ excludeCompleted: true }),
    enabled: visible,
  });

  const teamQ = useQuery({
    queryKey: ["team-select"],
    queryFn: authApi.getTeam,
    enabled: visible,
  });

  useEffect(() => {
    if (!visible) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description || "");
      setProjectId(editingTask.projectId);
      setAssignee(editingTask.assignee || "");
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
      setDueDate(editingTask.dueDate ? editingTask.dueDate.slice(0, 10) : "");
      setResultUrl(editingTask.resultUrl || "");
    } else {
      setTitle("");
      setDescription("");
      setProjectId("");
      setAssignee("");
      setPriority("Medium");
      setStatus(defaultStatus);
      setDueDate("");
      setResultUrl("");
    }
  }, [visible, editingTask, defaultStatus]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        projectId,
        assignee: assignee.trim(),
        priority,
        status,
        dueDate: dueDate.trim() || null,
        resultUrl: resultUrl.trim() || null,
      };
      return editingTask
        ? tasksApi.update(editingTask.id, payload)
        : tasksApi.create(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["kanban"] });
      qc.invalidateQueries({ queryKey: ["portal-tasks"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      onClose();
      showToast(
        editingTask ? "Task diperbarui." : "Task baru ditambahkan.",
        "success",
      );
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={editingTask ? "Edit Task" : "Buat Task Baru"}
    >
      <Input label="Judul Task" value={title} onChangeText={setTitle} />
      <SelectModal
        label="Proyek"
        placeholder="Pilih proyek..."
        value={projectId}
        options={(projectsQ.data ?? []).map((p) => ({
          label: p.name,
          value: p.id,
          subtitle: p.client?.name || "Internal",
        }))}
        onSelect={setProjectId}
      />
      <SelectModal
        label="Assignee (Penanggung Jawab)"
        placeholder="Pilih anggota tim..."
        value={assignee}
        options={(teamQ.data ?? []).map((u) => ({
          label: u.name,
          value: u.name,
          subtitle: u.role,
        }))}
        onSelect={setAssignee}
      />
      <SelectModal
        label="Prioritas"
        value={priority}
        searchable={false}
        options={TASK_PRIORITIES.map((p) => ({ label: p, value: p }))}
        onSelect={(v) => setPriority(v as TaskPriority)}
      />
      <SelectModal
        label="Status"
        value={status}
        searchable={false}
        options={TASK_STATUSES.map((s) => ({ label: s, value: s }))}
        onSelect={(v) => setStatus(v as TaskStatus)}
      />
      <Input
        label="Deadline (YYYY-MM-DD)"
        placeholder="2026-12-31"
        value={dueDate}
        onChangeText={setDueDate}
      />
      <Input
        label="Link Hasil / Result URL (Opsional)"
        placeholder="https://..."
        autoCapitalize="none"
        keyboardType="url"
        value={resultUrl}
        onChangeText={setResultUrl}
      />
      <Input
        label="Deskripsi"
        multiline
        value={description}
        onChangeText={setDescription}
      />
      <Button
        title={editingTask ? "Simpan Perubahan" : "Buat Task"}
        loading={saveMutation.isPending}
        disabled={!title.trim() || !projectId || !assignee.trim()}
        onPress={() => saveMutation.mutate()}
        fullWidth
      />
    </BottomSheetModal>
  );
}
