import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Plus,
  Send,
  Trash2,
} from "lucide-react-native";
import { getApiErrorMessage, projectsApi } from "@/api";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { DELIVERABLE_CATEGORIES } from "@/utils/constants";
import { formatDate, formatDateTime, formatRupiah } from "@/utils/formatters";
import { openSafeUrl } from "@/utils/safeLinking";
import { isClientRole } from "@/utils/roles";
import type { CommentStatusTag, DeliverableCategory, Project } from "@/types";
import { Card } from "../ui/Card";
import { Avatar, Badge, StatusBadge } from "../ui/Badges";
import { Input } from "../ui/Input";
import { SelectModal } from "../ui/SelectModal";
import { Button } from "../ui/Button";
import { BottomSheetModal } from "../ui/BottomSheetModal";
import { ConfirmDialog } from "../ui/ConfirmDialog";

const TAG_OPTIONS: Array<{ label: string; value: CommentStatusTag }> = [
  { label: "Catatan", value: "note" },
  { label: "Feedback", value: "feedback" },
  { label: "Perlu Revisi", value: "revision" },
  { label: "Disetujui", value: "approved" },
];

export function ProjectOverviewTab({
  project,
  userRole,
  canCompleteProject = false,
  canManageDeliverables = false,
  canComment = false,
}: {
  project: Project;
  userRole?: string;
  canCompleteProject?: boolean;
  canManageDeliverables?: boolean;
  canComment?: boolean;
}) {
  const colors = useTheme();
  const qc = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const isClient = isClientRole(userRole);
  const allowedTags = isClient
    ? TAG_OPTIONS.filter((t) => t.value !== "note")
    : TAG_OPTIONS.filter((t) => t.value !== "revision");

  const [delivOpen, setDelivOpen] = useState(false);
  const [delivTitle, setDelivTitle] = useState("");
  const [delivUrl, setDelivUrl] = useState("");
  const [delivCat, setDelivCat] = useState<DeliverableCategory>("Design");
  const [delivDesc, setDelivDesc] = useState("");
  const [confirmComplete, setConfirmComplete] = useState(false);

  const [commentMsg, setCommentMsg] = useState("");
  const [commentTag, setCommentTag] = useState<CommentStatusTag>(
    isClient ? "feedback" : "note",
  );

  const deliverablesQ = useQuery({
    queryKey: ["project-deliverables", project.id],
    queryFn: () => projectsApi.getDeliverables(project.id),
  });

  const commentsQ = useQuery({
    queryKey: ["project-comments", project.id],
    queryFn: () => projectsApi.getComments(project.id),
  });

  const completeMutation = useMutation({
    mutationFn: () => projectsApi.complete(project.id),
    onSuccess: () => {
      setConfirmComplete(false);
      qc.invalidateQueries({ queryKey: ["project", project.id] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      showToast("Proyek ditandai selesai!", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const addDelivMutation = useMutation({
    mutationFn: () =>
      projectsApi.addDeliverable(project.id, {
        title: delivTitle.trim(),
        url: delivUrl.trim(),
        category: delivCat,
        description: delivDesc.trim() || undefined,
      }),
    onSuccess: () => {
      setDelivOpen(false);
      setDelivTitle("");
      setDelivUrl("");
      setDelivDesc("");
      qc.invalidateQueries({ queryKey: ["project-deliverables", project.id] });
      showToast("Deliverable ditambahkan.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteDelivMutation = useMutation({
    mutationFn: (id: number) => projectsApi.deleteDeliverable(project.id, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-deliverables", project.id] });
      showToast("Deliverable dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const addCommentMutation = useMutation({
    mutationFn: () =>
      projectsApi.addComment(project.id, {
        message: commentMsg.trim(),
        statusTag: commentTag,
      }),
    onSuccess: () => {
      setCommentMsg("");
      qc.invalidateQueries({ queryKey: ["project-comments", project.id] });
      showToast("Komentar terkirim.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deliverables = deliverablesQ.data ?? [];
  const comments = commentsQ.data ?? [];

  return (
    <View style={styles.wrap}>
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <StatusBadge status={project.status} />
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            Deadline: {formatDate(project.dueDate)}
          </Text>
        </View>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          {project.description || "Tidak ada deskripsi proyek."}
        </Text>

        <View style={styles.progressBox}>
          <View style={styles.rowBetween}>
            <Text style={[styles.metaLabel, { color: colors.textMuted }]}>
              Progress Pengerjaan
            </Text>
            <Text style={[styles.pctText, { color: colors.brand }]}>
              {project.progress ?? 0}%
            </Text>
          </View>
          <View style={[styles.progressBg, { backgroundColor: colors.elevated }]}>
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: colors.brand,
                  width: `${Math.min(100, Math.max(0, project.progress || 0))}%`,
                },
              ]}
            />
          </View>
        </View>

        {!project.isInternal && !isClient ? (
          <View style={[styles.budgetRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.metaLabel, { color: colors.textMuted }]}>
              Net Budget
            </Text>
            <Text style={[styles.budgetVal, { color: colors.text }]}>
              {formatRupiah(project.budget)}
            </Text>
          </View>
        ) : null}

        {canCompleteProject && project.status !== "Completed" ? (
          <Button
            title="Selesaikan Proyek"
            variant="secondary"
            size="sm"
            icon={<CheckCircle2 size={15} color={colors.success} />}
            onPress={() => setConfirmComplete(true)}
            style={styles.completeBtn}
          />
        ) : null}
      </Card>

      {(project.members?.length ?? 0) > 0 ? (
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Tim Proyek ({project.members?.length})
          </Text>
          <View style={styles.membersList}>
            {project.members!.map((m) => (
              <View key={m.userId} style={styles.memberRow}>
                <Avatar
                  name={m.user?.name}
                  imageUrl={m.user?.avatarUrl}
                  size={34}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.memberName, { color: colors.text }]}>
                    {m.user?.name || m.userId}
                  </Text>
                  <Text style={[styles.memberRole, { color: colors.textMuted }]}>
                    {m.taskRole || m.user?.role || "Member"}
                  </Text>
                </View>
                {m.isPic ? <Badge label="PIC" tone="brand" /> : null}
              </View>
            ))}
          </View>
        </Card>
      ) : null}

      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Deliverables ({deliverables.length})
          </Text>
          {canManageDeliverables ? (
            <Pressable
              onPress={() => setDelivOpen(true)}
              style={[styles.miniBtn, { backgroundColor: colors.brandSoft }]}
            >
              <Plus size={14} color={colors.brand} />
              <Text style={[styles.miniBtnText, { color: colors.brand }]}>
                Tambah
              </Text>
            </Pressable>
          ) : null}
        </View>

        {deliverables.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            Belum ada deliverable.
          </Text>
        ) : (
          <View style={styles.listGap}>
            {deliverables.map((d) => (
              <View
                key={d.id}
                style={[
                  styles.subCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Badge label={d.category} tone="purple" />
                  <View style={styles.iconRow}>
                    <Pressable
                      onPress={async () => {
                        const ok = await openSafeUrl(d.url);
                        if (!ok) showToast("URL tidak valid.", "error");
                      }}
                      hitSlop={8}
                    >
                      <ExternalLink size={15} color={colors.brand} />
                    </Pressable>
                    {canManageDeliverables ? (
                      <Pressable
                        onPress={() => deleteDelivMutation.mutate(d.id)}
                        hitSlop={8}
                      >
                        <Trash2 size={15} color={colors.danger} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                <Text style={[styles.subTitle, { color: colors.text }]}>
                  {d.title}
                </Text>
                {d.description ? (
                  <Text style={[styles.subDesc, { color: colors.textMuted }]}>
                    {d.description}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card style={styles.card}>
        <View style={styles.commentHead}>
          <MessageSquare size={16} color={colors.brand} />
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>
            Diskusi & Komentar ({comments.length})
          </Text>
        </View>

        {canComment ? (
          <>
            <SelectModal
              label="Tag Komentar"
              value={commentTag}
              searchable={false}
              options={allowedTags}
              onSelect={(v) => setCommentTag(v as CommentStatusTag)}
            />
            <Input
              placeholder="Tulis catatan, feedback, atau revisi..."
              multiline
              value={commentMsg}
              onChangeText={setCommentMsg}
            />
            <Button
              title="Kirim Komentar"
              size="sm"
              icon={<Send size={14} color="#ffffff" />}
              loading={addCommentMutation.isPending}
              disabled={!commentMsg.trim()}
              onPress={() => addCommentMutation.mutate()}
            />
          </>
        ) : null}

        <View style={[styles.listGap, { marginTop: 14 }]}>
          {comments.map((c) => (
            <View
              key={c.id}
              style={[
                styles.subCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.memberName, { color: colors.text }]}>
                  {c.authorName}
                </Text>
                <StatusBadge status={c.statusTag} />
              </View>
              <Text style={[styles.commentBody, { color: colors.textSecondary }]}>
                {c.message}
              </Text>
              <Text style={[styles.timeText, { color: colors.textMuted }]}>
                {formatDateTime(c.createdAt)}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <BottomSheetModal
        visible={delivOpen}
        onClose={() => setDelivOpen(false)}
        title="Tambah Deliverable"
      >
        <Input
          label="Judul Deliverable"
          placeholder="Contoh: Final Desain Banner"
          value={delivTitle}
          onChangeText={setDelivTitle}
        />
        <Input
          label="Link / URL"
          placeholder="https://drive.google.com/..."
          autoCapitalize="none"
          keyboardType="url"
          value={delivUrl}
          onChangeText={setDelivUrl}
        />
        <SelectModal
          label="Kategori"
          value={delivCat}
          searchable={false}
          options={DELIVERABLE_CATEGORIES.map((c) => ({ label: c, value: c }))}
          onSelect={(v) => setDelivCat(v as DeliverableCategory)}
        />
        <Input
          label="Deskripsi (Opsional)"
          multiline
          value={delivDesc}
          onChangeText={setDelivDesc}
        />
        <Button
          title="Simpan Deliverable"
          loading={addDelivMutation.isPending}
          disabled={!delivTitle.trim() || !delivUrl.trim()}
          onPress={() => addDelivMutation.mutate()}
          fullWidth
        />
      </BottomSheetModal>

      <ConfirmDialog
        visible={confirmComplete}
        title="Selesaikan Proyek"
        message="Menandai proyek selesai akan memicu distribusi bonus proyek jika memenuhi syarat. Lanjutkan?"
        confirmText="Ya, Selesaikan"
        loading={completeMutation.isPending}
        onConfirm={() => completeMutation.mutate()}
        onCancel={() => setConfirmComplete(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  card: { padding: 14 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  metaText: { fontSize: 12 },
  desc: { fontSize: 13, lineHeight: 19, marginTop: 10 },
  progressBox: { marginTop: 14 },
  metaLabel: { fontSize: 12, fontWeight: "600" },
  pctText: { fontSize: 13, fontWeight: "800" },
  progressBg: { height: 7, borderRadius: 4, marginTop: 6, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 4 },
  budgetRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  budgetVal: { fontSize: 15, fontWeight: "800" },
  completeBtn: { marginTop: 12 },
  sectionTitle: { fontSize: 15, fontWeight: "700", marginBottom: 10 },
  membersList: { gap: 10 },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  memberName: { fontSize: 13, fontWeight: "700" },
  memberRole: { fontSize: 11, marginTop: 1 },
  miniBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  miniBtnText: { fontSize: 12, fontWeight: "600" },
  emptyText: { fontSize: 13, marginTop: 8 },
  listGap: { gap: 10, marginTop: 10 },
  subCard: { padding: 12, borderRadius: 10, borderWidth: 1 },
  iconRow: { flexDirection: "row", gap: 12 },
  subTitle: { fontSize: 14, fontWeight: "700", marginTop: 6 },
  subDesc: { fontSize: 12, marginTop: 3 },
  commentHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  commentBody: { fontSize: 13, lineHeight: 18, marginTop: 6 },
  timeText: { fontSize: 11, marginTop: 6 },
});
