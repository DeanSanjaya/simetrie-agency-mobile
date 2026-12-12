import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileText, Plus, Trash2 } from "lucide-react-native";
import { getApiErrorMessage, projectsApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { MONTH_NAMES } from "@/utils/constants";
import { openSafeUrl } from "@/utils/safeLinking";
import { isClientRole } from "@/utils/roles";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { SelectModal } from "../ui/SelectModal";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { LoadingState } from "../ui/LoadingState";
import { EmptyState } from "../ui/EmptyState";

export function ProjectReportsTab({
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
  const [title, setTitle] = useState("");
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [documentUrl, setDocumentUrl] = useState("");
  const [summary, setSummary] = useState("");

  const queryKey = ["project-reports", projectId];
  const reportsQ = useQuery({
    queryKey,
    queryFn: () => projectsApi.getReports(projectId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      projectsApi.createReport(projectId, {
        title: title.trim(),
        reportMonth: Number(month),
        reportYear: Number(year),
        documentUrl: documentUrl.trim(),
        summary: summary.trim() || undefined,
      }),
    onSuccess: () => {
      setOpen(false);
      setTitle("");
      setDocumentUrl("");
      setSummary("");
      qc.invalidateQueries({ queryKey });
      showToast("Laporan bulanan ditambahkan.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectsApi.deleteReport(projectId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      showToast("Laporan dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  if (reportsQ.isLoading) return <LoadingState />;
  const reports = reportsQ.data ?? [];

  return (
    <View style={styles.wrap}>
      {!isClient ? (
        <Button
          title="Tambah Laporan Bulanan"
          size="sm"
          icon={<Plus size={14} color="#ffffff" />}
          onPress={() => setOpen(true)}
        />
      ) : null}

      {reports.length === 0 ? (
        <EmptyState
          title="Belum ada laporan bulanan"
          icon={<FileText size={24} color={colors.textMuted} />}
        />
      ) : (
        reports.map((r) => (
          <Card key={r.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={[styles.period, { color: colors.brand }]}>
                {MONTH_NAMES[(r.reportMonth - 1) % 12]} {r.reportYear}
              </Text>
              <View style={styles.actions}>
                <Pressable
                  onPress={async () => {
                    const ok = await openSafeUrl(r.documentUrl);
                    if (!ok) showToast("URL dokumen tidak valid.", "error");
                  }}
                  hitSlop={8}
                >
                  <ExternalLink size={16} color={colors.brand} />
                </Pressable>
                {!isClient ? (
                  <Pressable
                    onPress={() => deleteMutation.mutate(r.id)}
                    hitSlop={8}
                  >
                    <Trash2 size={16} color={colors.danger} />
                  </Pressable>
                ) : null}
              </View>
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{r.title}</Text>
            {r.summary ? (
              <Text style={[styles.summary, { color: colors.textSecondary }]}>
                {r.summary}
              </Text>
            ) : null}
          </Card>
        ))
      )}

      <BottomSheetModal
        visible={open}
        onClose={() => setOpen(false)}
        title="Tambah Laporan Bulanan"
      >
        <Input label="Judul Laporan" value={title} onChangeText={setTitle} />
        <SelectModal
          label="Bulan"
          value={month}
          searchable={false}
          options={MONTH_NAMES.map((m, i) => ({
            label: m,
            value: String(i + 1),
          }))}
          onSelect={setMonth}
        />
        <Input
          label="Tahun"
          keyboardType="numeric"
          value={year}
          onChangeText={setYear}
        />
        <Input
          label="URL Dokumen (Google Drive / PDF)"
          placeholder="https://..."
          autoCapitalize="none"
          keyboardType="url"
          value={documentUrl}
          onChangeText={setDocumentUrl}
        />
        <Input
          label="Ringkasan (Opsional)"
          multiline
          value={summary}
          onChangeText={setSummary}
        />
        <Button
          title="Simpan Laporan"
          loading={createMutation.isPending}
          disabled={!title.trim() || !documentUrl.trim()}
          onPress={() => createMutation.mutate()}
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
  period: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  actions: { flexDirection: "row", gap: 14 },
  title: { fontSize: 15, fontWeight: "700", marginTop: 4 },
  summary: { fontSize: 12, marginTop: 4, lineHeight: 17 },
});
