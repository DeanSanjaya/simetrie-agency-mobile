import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BriefcaseBusiness, FolderKanban, Pencil, Plus, Trash2 } from "lucide-react-native";
import { getApiErrorMessage, servicesApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { isAdminRole, isCreativeDirectorRole } from "@/utils/roles";
import type { Service } from "@/types";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/Badges";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ServicesScreen() {
  const router = useRouter();
  const colors = useTheme();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = isAdminRole(user?.role);
  const showToast = useToastStore((s) => s.showToast);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [deleting, setDeleting] = useState<Service | null>(null);
  const [projectsModalService, setProjectsModalService] =
    useState<Service | null>(null);

  const servicesQ = useQuery({
    queryKey: ["services"],
    queryFn: servicesApi.getAll,
  });

  const activeProjectsQ = useQuery({
    queryKey: ["service-projects", projectsModalService?.id],
    queryFn: () => servicesApi.getActiveProjects(projectsModalService!.id),
    enabled: Boolean(projectsModalService?.id),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? servicesApi.update(editing.id, { name: name.trim(), description: description.trim() })
        : servicesApi.create({ name: name.trim(), description: description.trim(), icon: "Sparkles" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["services"] });
      setFormOpen(false);
      showToast(
        editing ? "Layanan diperbarui." : "Layanan ditambahkan.",
        "success",
      );
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => servicesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["services"] });
      setDeleting(null);
      showToast("Layanan dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const services = servicesQ.data ?? [];

  return (
    <RoleGuard allow={(r) => isAdminRole(r) || isCreativeDirectorRole(r)}>
      <ScreenContainer>
        <AppHeader
          title="Services"
          subtitle="Daftar layanan agency"
          showBack
          rightSlot={
            isAdmin ? (
              <Button
                title="Layanan"
                size="sm"
                icon={<Plus size={14} color="#ffffff" />}
                onPress={() => {
                  setEditing(null);
                  setName("");
                  setDescription("");
                  setFormOpen(true);
                }}
              />
            ) : null
          }
        />

        {servicesQ.isLoading ? (
          <LoadingState />
        ) : (
          <FlatList
            data={services}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={servicesQ.isRefetching}
                onRefresh={() => {
                  servicesQ.refetch();
                }}
                tintColor={colors.brand}
              />
            }
            renderItem={({ item }) => (
              <Card style={styles.card}>
                <View style={styles.row}>
                  <View
                    style={[styles.iconBox, { backgroundColor: colors.brandSoft }]}
                  >
                    <BriefcaseBusiness size={18} color={colors.brand} />
                  </View>
                  <View style={styles.info}>
                    <Text style={[styles.name, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text
                      style={[styles.desc, { color: colors.textMuted }]}
                      numberOfLines={2}
                    >
                      {item.description || "Tidak ada deskripsi"}
                    </Text>
                  </View>
                </View>

                <View style={[styles.footer, { borderTopColor: colors.border }]}>
                  <Pressable
                    onPress={() => setProjectsModalService(item)}
                    style={[
                      styles.projBadge,
                      { backgroundColor: colors.elevated },
                    ]}
                  >
                    <FolderKanban size={13} color={colors.brand} />
                    <Text style={[styles.projText, { color: colors.brand }]}>
                      {item.activeProjectsCount} Proyek Aktif
                    </Text>
                  </Pressable>

                  {isAdmin ? (
                    <View style={styles.actions}>
                      <Pressable
                        onPress={() => {
                          setEditing(item);
                          setName(item.name);
                          setDescription(item.description || "");
                          setFormOpen(true);
                        }}
                        hitSlop={8}
                      >
                        <Pencil size={16} color={colors.textSecondary} />
                      </Pressable>
                      <Pressable onPress={() => setDeleting(item)} hitSlop={8}>
                        <Trash2 size={16} color={colors.danger} />
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              </Card>
            )}
            ListEmptyComponent={<EmptyState title="Belum ada layanan" />}
          />
        )}

        <BottomSheetModal
          visible={formOpen}
          onClose={() => setFormOpen(false)}
          title={editing ? "Edit Layanan" : "Tambah Layanan"}
        >
          <Input
            label="Nama Layanan"
            placeholder="Contoh: Social Media Management"
            value={name}
            onChangeText={setName}
          />
          <Input
            label="Deskripsi"
            multiline
            value={description}
            onChangeText={setDescription}
          />
          <Button
            title={editing ? "Simpan Perubahan" : "Tambah Layanan"}
            loading={saveMutation.isPending}
            disabled={!name.trim()}
            onPress={() => saveMutation.mutate()}
            fullWidth
          />
        </BottomSheetModal>

        <BottomSheetModal
          visible={Boolean(projectsModalService)}
          onClose={() => setProjectsModalService(null)}
          title={`Proyek — ${projectsModalService?.name || ""}`}
        >
          {activeProjectsQ.isLoading ? (
            <LoadingState />
          ) : (activeProjectsQ.data ?? []).length === 0 ? (
            <EmptyState title="Belum ada proyek aktif untuk layanan ini" />
          ) : (
            <View style={{ gap: 10 }}>
              {(activeProjectsQ.data ?? []).map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    setProjectsModalService(null);
                    router.push(`/projects/${p.id}` as never);
                  }}
                  style={[
                    styles.activeProjRow,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.name, { color: colors.text }]}>
                      {p.name}
                    </Text>
                    <Text style={[styles.desc, { color: colors.textMuted }]}>
                      {p.client?.name || "Internal"} • {p.progress}%
                    </Text>
                  </View>
                  <StatusBadge status={p.status} />
                </Pressable>
              ))}
            </View>
          )}
        </BottomSheetModal>

        <ConfirmDialog
          visible={Boolean(deleting)}
          title="Hapus Layanan"
          message={`Yakin ingin menghapus layanan "${deleting?.name}"?`}
          confirmText="Hapus"
          destructive
          loading={deleteMutation.isPending}
          onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
          onCancel={() => setDeleting(null)}
        />
      </ScreenContainer>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  card: { padding: 14 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: "700" },
  desc: { fontSize: 12, marginTop: 3, lineHeight: 17 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  projBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  projText: { fontSize: 12, fontWeight: "600" },
  actions: { flexDirection: "row", gap: 14 },
  activeProjRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
});
