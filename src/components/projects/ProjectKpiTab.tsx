import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Target, Trash2 } from "lucide-react-native";
import { getApiErrorMessage, projectsApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { isClientRole } from "@/utils/roles";
import type { ProjectKpiItem } from "@/types";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { LoadingState } from "../ui/LoadingState";
import { EmptyState } from "../ui/EmptyState";

export function ProjectKpiTab({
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
  const [editing, setEditing] = useState<ProjectKpiItem | null>(null);
  const [paramName, setParamName] = useState("");
  const [paramValue, setParamValue] = useState("");

  const queryKey = ["project-kpis", projectId];
  const kpisQ = useQuery({
    queryKey,
    queryFn: () => projectsApi.getKpis(projectId),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? projectsApi.updateKpi(projectId, editing.id, {
            parameterName: paramName.trim(),
            parameterValue: paramValue.trim(),
          })
        : projectsApi.addKpi(projectId, {
            parameterName: paramName.trim(),
            parameterValue: paramValue.trim(),
          }),
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey });
      showToast(editing ? "KPI diperbarui." : "KPI ditambahkan.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (kpiId: number) => projectsApi.deleteKpi(projectId, kpiId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      showToast("KPI dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  if (kpisQ.isLoading) return <LoadingState />;
  const kpis = Array.isArray(kpisQ.data) ? kpisQ.data : [];

  return (
    <View style={styles.wrap}>
      {!isClient ? (
        <Button
          title="Tambah Parameter KPI"
          size="sm"
          icon={<Plus size={14} color="#ffffff" />}
          onPress={() => {
            setEditing(null);
            setParamName("");
            setParamValue("");
            setOpen(true);
          }}
        />
      ) : null}

      {kpis.length === 0 ? (
        <EmptyState
          title="Belum ada KPI proyek"
          icon={<Target size={24} color={colors.textMuted} />}
        />
      ) : (
        kpis.map((k) => (
          <Card key={k.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.textMuted }]}>
                  {k.parameterName}
                </Text>
                <Text style={[styles.val, { color: colors.text }]}>
                  {k.parameterValue}
                </Text>
              </View>
              {!isClient ? (
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => {
                      setEditing(k);
                      setParamName(k.parameterName);
                      setParamValue(k.parameterValue);
                      setOpen(true);
                    }}
                    hitSlop={8}
                  >
                    <Pencil size={15} color={colors.textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => deleteMutation.mutate(k.id)}
                    hitSlop={8}
                  >
                    <Trash2 size={15} color={colors.danger} />
                  </Pressable>
                </View>
              ) : null}
            </View>
          </Card>
        ))
      )}

      <BottomSheetModal
        visible={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit KPI Proyek" : "Tambah KPI Proyek"}
      >
        <Input
          label="Nama Parameter KPI"
          placeholder="Contoh: Target Reach / Leads"
          value={paramName}
          onChangeText={setParamName}
        />
        <Input
          label="Nilai / Target"
          placeholder="Contoh: 100.000 Impressions"
          value={paramValue}
          onChangeText={setParamValue}
        />
        <Button
          title="Simpan KPI"
          loading={saveMutation.isPending}
          disabled={!paramName.trim() || !paramValue.trim()}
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
    gap: 10,
  },
  name: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  val: { fontSize: 15, fontWeight: "700", marginTop: 4 },
  actions: { flexDirection: "row", gap: 14 },
});
