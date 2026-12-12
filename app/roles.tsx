import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react-native";
import { getApiErrorMessage, rolesApi } from "@/api";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { isAdminRole, isCreativeDirectorRole } from "@/utils/roles";
import type { Role } from "@/types";
import { RoleGuard } from "@/components/ui/RoleGuard";
import { ScreenContainer } from "@/components/ui/ScreenContainer";
import { AppHeader } from "@/components/ui/AppHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { LoadingState } from "@/components/ui/LoadingState";
import { EmptyState } from "@/components/ui/EmptyState";

export default function RolesScreen() {
  const colors = useTheme();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = isAdminRole(user?.role);
  const showToast = useToastStore((s) => s.showToast);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const rolesQ = useQuery({
    queryKey: ["roles-all"],
    queryFn: rolesApi.getAll,
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? rolesApi.update(editing.id, {
            name: name.trim(),
            description: description.trim() || undefined,
          })
        : rolesApi.create({
            name: name.trim(),
            description: description.trim() || undefined,
          }),
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["roles-all"] });
      showToast(editing ? "Role diperbarui." : "Role ditambahkan.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => rolesApi.delete(id),
    onSuccess: () => {
      setDeleting(null);
      qc.invalidateQueries({ queryKey: ["roles-all"] });
      showToast("Role dihapus.", "success");
    },
    onError: (err) => showToast(getApiErrorMessage(err), "error"),
  });

  return (
    <RoleGuard allow={(r) => isAdminRole(r) || isCreativeDirectorRole(r)}>
      <ScreenContainer>
        <AppHeader
          title="Roles"
          subtitle="Manajemen role tim"
          showBack
          rightSlot={
            isAdmin ? (
              <Button
                title="Role"
                size="sm"
                icon={<Plus size={14} color="#ffffff" />}
                onPress={() => {
                  setEditing(null);
                  setName("");
                  setDescription("");
                  setOpen(true);
                }}
              />
            ) : null
          }
        />

        {rolesQ.isLoading ? (
          <LoadingState />
        ) : (
          <FlatList
            data={rolesQ.data ?? []}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={rolesQ.isRefetching}
                onRefresh={() => {
                  rolesQ.refetch();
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
                    <ShieldCheck size={18} color={colors.brand} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.name, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.desc, { color: colors.textMuted }]}>
                      {item.description || "Tidak ada deskripsi"}
                    </Text>
                  </View>
                  {isAdmin ? (
                    <View style={styles.actions}>
                      <Pressable
                        onPress={() => {
                          setEditing(item);
                          setName(item.name);
                          setDescription(item.description || "");
                          setOpen(true);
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
            ListEmptyComponent={<EmptyState title="Belum ada role" />}
          />
        )}

        <BottomSheetModal
          visible={open}
          onClose={() => setOpen(false)}
          title={editing ? "Edit Role" : "Tambah Role"}
        >
          <Input label="Nama Role" value={name} onChangeText={setName} />
          <Input
            label="Deskripsi (Opsional)"
            multiline
            value={description}
            onChangeText={setDescription}
          />
          <Button
            title="Simpan Role"
            loading={saveMutation.isPending}
            disabled={!name.trim()}
            onPress={() => saveMutation.mutate()}
            fullWidth
          />
        </BottomSheetModal>

        <ConfirmDialog
          visible={Boolean(deleting)}
          title="Hapus Role"
          message={`Yakin ingin menghapus role "${deleting?.name}"?`}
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
  list: { padding: 16, gap: 10 },
  card: { padding: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontSize: 15, fontWeight: "700" },
  desc: { fontSize: 12, marginTop: 2 },
  actions: { flexDirection: "row", gap: 14 },
});
