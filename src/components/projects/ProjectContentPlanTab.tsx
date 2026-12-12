import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckSquare, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react-native";
import { getApiErrorMessage, projectsApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { formatDate } from "@/utils/formatters";
import { openSafeUrl } from "@/utils/safeLinking";
import { isClientRole } from "@/utils/roles";
import type { ProjectContentPlan } from "@/types";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/Badges";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { SelectModal } from "../ui/SelectModal";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { LoadingState } from "../ui/LoadingState";
import { EmptyState } from "../ui/EmptyState";

export function ProjectContentPlanTab({
  projectId,
  userRole,
  canManage = false,
}: {
  projectId: string;
  userRole?: string;
  canManage?: boolean;
}) {
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const isClient = isClientRole(userRole);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectContentPlan | null>(null);
  const [title, setTitle] = useState("");
  const [publishDate, setPublishDate] = useState("");
  const [platform, setPlatform] = useState("Instagram");
  const [contentFormat, setContentFormat] = useState("Reels");
  const [caption, setCaption] = useState("");
  const [visualBrief, setVisualBrief] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");

  const [reviewPlan, setReviewPlan] = useState<ProjectContentPlan | null>(null);
  const [reviewStatus, setReviewStatus] = useState<
    "Approved" | "Revision" | "Rejection"
  >("Approved");
  const [clientNotes, setClientNotes] = useState("");

  const queryKey = ["project-content-plans", projectId];
  const plansQ = useQuery({
    queryKey,
    queryFn: () => projectsApi.getContentPlans(projectId),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        publishDate: publishDate.trim(),
        platform: platform.trim() || "Instagram",
        contentFormat: contentFormat.trim() || "Feed",
        caption: caption.trim() || undefined,
        visualBrief: visualBrief.trim() || undefined,
        referenceUrl: referenceUrl.trim() || undefined,
      };
      return editing
        ? projectsApi.updateContentPlan(projectId, editing.id, payload)
        : projectsApi.createContentPlan(projectId, payload);
    },
    onSuccess: () => {
      setFormOpen(false);
      qc.invalidateQueries({ queryKey });
      showToast(
        editing ? "Content Plan diperbarui." : "Content Plan ditambahkan.",
        "success",
      );
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      projectsApi.reviewContentPlan(projectId, reviewPlan!.id, {
        status: reviewStatus,
        clientNotes: clientNotes.trim() || undefined,
      }),
    onSuccess: () => {
      setReviewPlan(null);
      setClientNotes("");
      qc.invalidateQueries({ queryKey });
      showToast("Review Content Plan berhasil disimpan.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectsApi.deleteContentPlan(projectId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      showToast("Content Plan dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  if (plansQ.isLoading) return <LoadingState />;
  const plans = plansQ.data ?? [];

  return (
    <View style={styles.wrap}>
      {canManage ? (
        <Button
          title="Tambah Content Plan"
          size="sm"
          icon={<Plus size={14} color="#ffffff" />}
          onPress={() => {
            setEditing(null);
            setTitle("");
            setPublishDate(new Date().toISOString().slice(0, 10));
            setPlatform("Instagram");
            setContentFormat("Reels");
            setCaption("");
            setVisualBrief("");
            setReferenceUrl("");
            setFormOpen(true);
          }}
        />
      ) : null}

      {plans.length === 0 ? (
        <EmptyState title="Belum ada Content Plan" />
      ) : (
        plans.map((p) => (
          <Card key={p.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={[styles.meta, { color: colors.brand }]}>
                {p.platform} • {p.contentFormat}
              </Text>
              <StatusBadge status={p.status} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{p.title}</Text>
            <Text style={[styles.date, { color: colors.textMuted }]}>
              Jadwal Tayang: {formatDate(p.publishDate)}
            </Text>
            {p.visualBrief ? (
              <Text style={[styles.body, { color: colors.textSecondary }]}>
                Brief: {p.visualBrief}
              </Text>
            ) : null}
            {p.clientNotes ? (
              <Text style={[styles.notes, { color: colors.warning }]}>
                Catatan Klien: {p.clientNotes}
              </Text>
            ) : null}

            <View style={[styles.footer, { borderTopColor: colors.border }]}>
              {p.referenceUrl ? (
                <Pressable
                  onPress={() => openSafeUrl(p.referenceUrl)}
                  style={styles.linkBtn}
                >
                  <ExternalLink size={14} color={colors.brand} />
                  <Text style={[styles.linkText, { color: colors.brand }]}>
                    Referensi
                  </Text>
                </Pressable>
              ) : (
                <View />
              )}

              <View style={styles.actions}>
                {isClient ? (
                  <Button
                    title="Review"
                    size="sm"
                    icon={<CheckSquare size={14} color="#ffffff" />}
                    onPress={() => {
                      setReviewPlan(p);
                      setReviewStatus("Approved");
                      setClientNotes(p.clientNotes || "");
                    }}
                  />
                ) : canManage ? (
                  <>
                    <Pressable
                      onPress={() => {
                        setEditing(p);
                        setTitle(p.title);
                        setPublishDate(p.publishDate.slice(0, 10));
                        setPlatform(p.platform);
                        setContentFormat(p.contentFormat);
                        setCaption(p.caption || "");
                        setVisualBrief(p.visualBrief || "");
                        setReferenceUrl(p.referenceUrl || "");
                        setFormOpen(true);
                      }}
                      hitSlop={8}
                    >
                      <Pencil size={15} color={colors.textSecondary} />
                    </Pressable>
                    <Pressable
                      onPress={() => deleteMutation.mutate(p.id)}
                      hitSlop={8}
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  </>
                ) : null}
              </View>
            </View>
          </Card>
        ))
      )}

      <BottomSheetModal
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Content Plan" : "Tambah Content Plan"}
      >
        <Input label="Judul Konten" value={title} onChangeText={setTitle} />
        <Input
          label="Tanggal Tayang (YYYY-MM-DD)"
          value={publishDate}
          onChangeText={setPublishDate}
        />
        <Input label="Platform" value={platform} onChangeText={setPlatform} />
        <Input
          label="Format Konten"
          value={contentFormat}
          onChangeText={setContentFormat}
        />
        <Input
          label="Visual Brief"
          multiline
          value={visualBrief}
          onChangeText={setVisualBrief}
        />
        <Input
          label="Caption"
          multiline
          value={caption}
          onChangeText={setCaption}
        />
        <Input
          label="URL Referensi (Opsional)"
          autoCapitalize="none"
          keyboardType="url"
          value={referenceUrl}
          onChangeText={setReferenceUrl}
        />
        <Button
          title="Simpan Content Plan"
          loading={saveMutation.isPending}
          disabled={!title.trim() || !publishDate.trim()}
          onPress={() => saveMutation.mutate()}
          fullWidth
        />
      </BottomSheetModal>

      <BottomSheetModal
        visible={Boolean(reviewPlan)}
        onClose={() => setReviewPlan(null)}
        title={`Review: ${reviewPlan?.title || ""}`}
      >
        <SelectModal
          label="Keputusan Review"
          value={reviewStatus}
          searchable={false}
          options={[
            { label: "Approved (Setujui)", value: "Approved" },
            { label: "Revision (Minta Revisi)", value: "Revision" },
            { label: "Rejection (Tolak)", value: "Rejection" },
          ]}
          onSelect={(v) =>
            setReviewStatus(v as "Approved" | "Revision" | "Rejection")
          }
        />
        <Input
          label="Catatan untuk Tim"
          multiline
          value={clientNotes}
          onChangeText={setClientNotes}
        />
        <Button
          title="Kirim Review"
          loading={reviewMutation.isPending}
          onPress={() => reviewMutation.mutate()}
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
  meta: { fontSize: 11, fontWeight: "700" },
  title: { fontSize: 15, fontWeight: "700", marginTop: 4 },
  date: { fontSize: 12, marginTop: 3 },
  body: { fontSize: 12, marginTop: 6, lineHeight: 17 },
  notes: { fontSize: 12, marginTop: 6, fontWeight: "600" },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  linkBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  linkText: { fontSize: 12, fontWeight: "600" },
  actions: { flexDirection: "row", gap: 14, alignItems: "center" },
});
